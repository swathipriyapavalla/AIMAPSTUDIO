
import type {
  ImageProvider,
  ImageGenerationInput,
  ImageProviderResult,
  ImageProviderSubmission,
} from "./types";

export class MockImageProvider implements ImageProvider {
  readonly mode = "mock" as const;

  async submit(
    _input: ImageGenerationInput,
  ): Promise<ImageProviderSubmission> {
    return {
      id: `mock-${crypto.randomUUID()}`,
      status: "succeeded",
    };
  }

  async getResult(
    jobId: string,
  ): Promise<ImageProviderResult> {
    return {
      id: jobId,
      status: "succeeded",
      output: undefined,
    };
  }
}
