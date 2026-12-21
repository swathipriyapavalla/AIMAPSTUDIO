
import {
  ImageProvider,
  ImageGenerationInput,
  ImageProviderResult,
  ImageProviderSubmission,
} from "./types";

export class ReplicateImageProvider implements ImageProvider {
  readonly mode = "replicate" as const;

  async submit(
    input: ImageGenerationInput,
  ): Promise<ImageProviderSubmission> {
    const token = process.env.REPLICATE_API_TOKEN;
    const version = process.env.REPLICATE_MODEL_VERSION;

    if (!token || !version) {
      throw new Error("AI_PROVIDER_NOT_CONFIGURED");
    }

    const response = await fetch(
      "https://api.replicate.com/v1/predictions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          version,
          input: {
            image: input.imageUrl,
            prompt: input.prompt,
          },
        }),
        cache: "no-store",
      },
    );

    if (!response.ok) {
      throw new Error(`AI_PROVIDER_ERROR_${response.status}`);
    }

    const result = await response.json();

    if (!result.id || typeof result.id !== "string") {
      throw new Error("INVALID_PROVIDER_RESPONSE");
    }

    return {
      id: result.id,
      status: result.status || "starting",
    };
  }

  async getResult(jobId: string): Promise<ImageProviderResult> {
    const token = process.env.REPLICATE_API_TOKEN;

    if (!token) {
      throw new Error("AI_PROVIDER_NOT_CONFIGURED");
    }

    const response = await fetch(
      `https://api.replicate.com/v1/predictions/${encodeURIComponent(jobId)}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      },
    );

    if (!response.ok) {
      throw new Error(`AI_PROVIDER_ERROR_${response.status}`);
    }

    const result = await response.json();

    return {
      id: result.id,
      status: result.status,
      output: result.output,
      error: result.error,
    };
  }
}
