import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { signedSourceUrl, saveRemoteImage } from "@/lib/storage";
import { buildInteriorPrompt } from "@/lib/ai/replicate";
import { settleCredit } from "@/lib/credits";
import {
  getImageProvider,
} from "@/lib/image-providers";
import type { ImageProviderMode } from "@/lib/image-providers/types";

const BUCKET = "interior-private";

export async function POST(req: Request) {
  const secret = process.env.INTERNAL_JOB_SECRET;

  if (!secret || req.headers.get("x-internal-secret") !== secret) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const imageMode = process.env.IMAGE_GENERATION_MODE ?? "replicate";

  if (!["mock", "replicate"].includes(imageMode)) {
    return NextResponse.json(
      { error: "IMAGE_GENERATION_MODE must be mock or replicate" },
      { status: 500 },
    );
  }

  const provider = getImageProvider(imageMode as ImageProviderMode);
  const admin = getSupabaseAdmin();
  const { data: jobs, error } = await admin.rpc("claim_generation_jobs", {
    p_limit: 5,
  });

  if (error) {
    return NextResponse.json({ error: "Could not claim jobs" }, { status: 500 });
  }

  const outcomes = [];

  for (const job of jobs || []) {
    const { data: g, error: generationError } = await admin
      .from("generations")
      .select("*")
      .eq("id", job.generation_id)
      .single();

    if (generationError || !g) {
      await admin
        .from("generation_jobs")
        .update({
          completed_at: new Date().toISOString(),
          locked_at: null,
          last_error: "Generation record not found",
        })
        .eq("id", job.job_id);

      outcomes.push({ id: job.generation_id, status: "missing" });
      continue;
    }

    try {
      // MOCK MODE: copy the private source image; never call Replicate.
      if (imageMode === "mock") {
        const { data: sourceFile, error: downloadError } = await admin.storage
          .from(BUCKET)
          .download(g.source_storage_path);

        if (downloadError || !sourceFile) {
          throw new Error(
            `Could not read source image: ${downloadError?.message || "File missing"}`,
          );
        }

        const extension =
          g.source_storage_path.match(/\.(jpe?g|png|webp)$/i)?.[0]?.toLowerCase() ||
          ".jpg";

        const outputPath = `${g.user_id}/output/${g.id}-mock${extension}`;
        const contentType = sourceFile.type || "image/jpeg";

        const { error: uploadError } = await admin.storage
          .from(BUCKET)
          .upload(outputPath, sourceFile, {
            contentType,
            upsert: true,
          });

        if (uploadError) {
          throw new Error(`Could not save mock preview: ${uploadError.message}`);
        }

        // A mock preview is not a paid generation: refund the reservation.
        await settleCredit(g.id, false);

        const { error: updateGenerationError } = await admin
          .from("generations")
          .update({
            status: "succeeded",
            provider: "mock",
            provider_job_id: null,
            output_storage_path: outputPath,
            credits_charged: 0,
            error_code: null,
            completed_at: new Date().toISOString(),
          })
          .eq("id", g.id);

        if (updateGenerationError) {
          throw new Error(updateGenerationError.message);
        }

        const { error: updateJobError } = await admin
          .from("generation_jobs")
          .update({
            completed_at: new Date().toISOString(),
            locked_at: null,
            last_error: null,
          })
          .eq("id", job.job_id);

        if (updateJobError) {
          throw new Error(updateJobError.message);
        }

        outcomes.push({ id: g.id, status: "mock_preview_created" });
        continue;
      }

      // REAL PROVIDER MODE: existing Replicate workflow.
      if (!g.provider_job_id) {
        await admin
          .from("generations")
          .update({ status: "processing" })
          .eq("id", g.id);

        const imageUrl = await signedSourceUrl(g.source_storage_path);
        const prediction = await provider.submit({
          imageUrl,
          prompt: buildInteriorPrompt(
            g.room_type,
            g.design_style,
            g.prompt || "",
          ),
        });

        await admin
          .from("generations")
          .update({
            provider: "replicate",
            provider_job_id: prediction.id,
            status: "processing",
          })
          .eq("id", g.id);

        await admin
          .from("generation_jobs")
          .update({
            run_after: new Date(Date.now() + 15000).toISOString(),
            locked_at: null,
          })
          .eq("id", job.job_id);

        outcomes.push({ id: g.id, status: "submitted" });
        continue;
      }

      const prediction = await provider.getResult(g.provider_job_id);

      if (["starting", "processing"].includes(prediction.status)) {
        await admin
          .from("generation_jobs")
          .update({
            run_after: new Date(Date.now() + 15000).toISOString(),
            locked_at: null,
          })
          .eq("id", job.job_id);

        outcomes.push({ id: g.id, status: prediction.status });
        continue;
      }

      if (prediction.status === "succeeded") {
        const output = Array.isArray(prediction.output)
          ? prediction.output[0]
          : prediction.output;

        if (typeof output !== "string") {
          throw new Error("Unexpected AI output format");
        }

        const path = `${g.user_id}/output/${g.id}.png`;
        await saveRemoteImage(output, path);

        await admin
          .from("generations")
          .update({
            status: "succeeded",
            output_storage_path: path,
            credits_charged: g.credits_reserved,
            completed_at: new Date().toISOString(),
          })
          .eq("id", g.id);

        await settleCredit(g.id, true);

        await admin
          .from("generation_jobs")
          .update({
            completed_at: new Date().toISOString(),
            locked_at: null,
          })
          .eq("id", job.job_id);

        outcomes.push({ id: g.id, status: "succeeded" });
        continue;
      }

      if (["failed", "canceled"].includes(prediction.status)) {
        await admin
          .from("generations")
          .update({
            status: "failed",
            error_code: "AI_GENERATION_FAILED",
            completed_at: new Date().toISOString(),
          })
          .eq("id", g.id);

        await settleCredit(g.id, false);

        await admin
          .from("generation_jobs")
          .update({
            completed_at: new Date().toISOString(),
            locked_at: null,
            last_error: "Provider generation failed",
          })
          .eq("id", job.job_id);

        outcomes.push({ id: g.id, status: "failed" });
        continue;
      }

      await admin
        .from("generation_jobs")
        .update({
          run_after: new Date(Date.now() + 30000).toISOString(),
          locked_at: null,
        })
        .eq("id", job.job_id);

      outcomes.push({ id: g.id, status: prediction.status });
    } catch (err) {
      const { data: jobRecord } = await admin
        .from("generation_jobs")
        .select("attempts")
        .eq("id", job.job_id)
        .single();

      const attempts = jobRecord?.attempts || 1;
      const terminal = attempts >= 4;
      const errorMessage =
        err instanceof Error ? err.message : String(err);

      if (terminal) {
        await admin
          .from("generations")
          .update({
            status: "failed",
            error_code: "WORKER_FAILED",
            completed_at: new Date().toISOString(),
          })
          .eq("id", g.id);

        await settleCredit(g.id, false);

        await admin
          .from("generation_jobs")
          .update({
            completed_at: new Date().toISOString(),
            locked_at: null,
            last_error: errorMessage,
          })
          .eq("id", job.job_id);
      } else {
        await admin
          .from("generation_jobs")
          .update({
            run_after: new Date(
              Date.now() + Math.min(attempts * 30000, 180000),
            ).toISOString(),
            locked_at: null,
            last_error: errorMessage,
          })
          .eq("id", job.job_id);
      }

      outcomes.push({
        id: g.id,
        status: terminal ? "failed" : "retry_scheduled",
      });
    }
  }

  return NextResponse.json({
    mode: imageMode,
    processed: outcomes.length,
    outcomes,
  });
}