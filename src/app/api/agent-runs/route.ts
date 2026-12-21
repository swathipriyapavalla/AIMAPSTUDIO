import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser, authError } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { signedSourceUrl } from "@/lib/storage";
import { runInteriorDesignWorkflow } from "@/lib/agents/orchestrator";

export const runtime = "nodejs";
export const maxDuration = 300;
const requestSchema = z.object({
  projectId: z.string().uuid(),
  sourcePath: z.string().min(5).max(500),
  brief: z.string().min(10).max(1800),
  roomType: z.enum(["living_room","bedroom","kitchen","bathroom","dining_room","other"]),
  style: z.string().max(80).optional(),
  generationId: z.string().uuid().optional(),
});

export async function POST(req: Request) {
  let runId: string | undefined;
  try {
    const user = await requireUser();
    const input = requestSchema.parse(await req.json());
    const providerMode =
  process.env.AGENT_PROVIDER_MODE === "mock" ? "mock" : "openai";
    if (!input.sourcePath.startsWith(`${user.id}/source/`)) return NextResponse.json({ error: "Invalid source ownership" }, { status: 403 });
    const { data: project } = await getSupabaseAdmin().from("projects").select("id").eq("id", input.projectId).eq("user_id", user.id).maybeSingle();
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });
    if (input.generationId) {
      const { data: generation } = await getSupabaseAdmin().from("generations").select("id").eq("id", input.generationId).eq("user_id", user.id).maybeSingle();
      if (!generation) return NextResponse.json({ error: "Generation not found" }, { status: 404 });
    }
    const taskCodes = ["room_analyst","design_planner","prompt_engineer","quality_reviewer","design_advisor"];
    const { data: created, error: createError } = await getSupabaseAdmin().from("agent_runs").insert({
      user_id: user.id, project_id: input.projectId, generation_id: input.generationId || null,
      product_code: "interior_studio", workflow_code: "interior_design_v1", status: "running",
      started_at: new Date().toISOString(), input: {
  brief: input.brief,
  roomType: input.roomType,
  style: input.style || null,
  providerMode,
},
    }).select("id").single();
    if (createError || !created) throw createError || new Error("AGENT_RUN_CREATE_FAILED");
    runId = created.id;
    const tasks = taskCodes.map((agent_code, i) => ({ run_id: runId, user_id: user.id, agent_code, sequence_no: i + 1, status: "queued" }));
    const { error: taskError } = await getSupabaseAdmin().from("agent_tasks").insert(tasks);
    if (taskError) throw taskError;

    const imageUrl = await signedSourceUrl(input.sourcePath);
    const output = await runInteriorDesignWorkflow({
      brief: input.brief, roomType: input.roomType, style: input.style, imageUrl,
      onStep: async (agentCode, status, taskOutput, errorCode) => {
        const update: Record<string, unknown> = { status };
        if (status === "running") update.started_at = new Date().toISOString();
        if (status === "succeeded") { update.output = taskOutput; update.completed_at = new Date().toISOString(); }
        if (status === "failed") { update.error_code = errorCode || "AGENT_FAILED"; update.completed_at = new Date().toISOString(); }
        const { error } = await getSupabaseAdmin().from("agent_tasks").update(update).eq("run_id", runId).eq("agent_code", agentCode);
        if (error) throw error;
      },
    });
    if (input.generationId) {
      const { error } = await getSupabaseAdmin().from("generations").update({ prompt: output.prompt.positivePrompt }).eq("id", input.generationId).eq("user_id", user.id);
      if (error) throw error;
    }
    const { error: finishError } = await getSupabaseAdmin().from("agent_runs").update({ status: "succeeded", output, completed_at: new Date().toISOString() }).eq("id", runId);
    if (finishError) throw finishError;
    await notifyN8n({ event: "agent_run.succeeded", runId, userId: user.id, projectId: input.projectId });
    return NextResponse.json({
  id: runId,
  status: "succeeded",
  providerMode,
  output,
});
  } catch (error) {
    if (runId) {
      await getSupabaseAdmin().from("agent_tasks").update({ status: "skipped", completed_at: new Date().toISOString() }).eq("run_id", runId).eq("status", "queued");
      await getSupabaseAdmin().from("agent_runs").update({ status: "failed", error_code: error instanceof Error ? error.message.slice(0, 120) : "AGENT_RUN_FAILED", completed_at: new Date().toISOString() }).eq("id", runId);
      await notifyN8n({ event: "agent_run.failed", runId });
    }
    if (error instanceof z.ZodError) return NextResponse.json({ error: "Invalid request", details: error.issues }, { status: 400 });
    if (error instanceof Error && error.message === "UNAUTHENTICATED") return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    const safeMessage = error instanceof Error && ["OPENAI_API_KEY_NOT_CONFIGURED", "DESIGN_SPEC_REVIEW_BLOCKED", "SOURCE_IMAGE_NOT_AVAILABLE"].includes(error.message) ? error.message : "AGENT_RUN_FAILED";
    return NextResponse.json({ error: safeMessage }, { status: safeMessage === "AGENT_RUN_FAILED" ? 500 : 422 });
  }
}

async function notifyN8n(payload: Record<string, unknown>) {
  const url = process.env.N8N_AGENT_WEBHOOK_URL;
  if (!url) return;
  try {
    await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...(process.env.N8N_AGENT_WEBHOOK_SECRET ? { authorization: `Bearer ${process.env.N8N_AGENT_WEBHOOK_SECRET}` } : {}) }, body: JSON.stringify(payload), signal: AbortSignal.timeout(5000) });
  } catch { /* n8n is an optional side-effect; never fail a completed agent run because it is unavailable. */ }
}
