
export type ImageProviderMode = "mock" | "replicate";

export type ImageGenerationInput = {
  imageUrl: string;
  prompt: string;
};

export type ImageProviderSubmission = {
  id: string;
  status: string;
};

export type ImageProviderResult = {
  id: string;
  status: string;
  output?: unknown;
  error?: string;
};

export interface ImageProvider {
  readonly mode: ImageProviderMode;

  submit(
    input: ImageGenerationInput,
  ): Promise<ImageProviderSubmission>;

  getResult(
    jobId: string,
  ): Promise<ImageProviderResult>;
}
