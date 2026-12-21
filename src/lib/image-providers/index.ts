
import type {
  ImageProvider,
  ImageProviderMode,
} from "./types";

import { MockImageProvider } from "./mock-provider";
import { ReplicateImageProvider } from "./replicate-provider";

export function getImageProvider(
  mode: ImageProviderMode,
): ImageProvider {
  switch (mode) {
    case "mock":
      return new MockImageProvider();

    case "replicate":
      return new ReplicateImageProvider();

    default:
      throw new Error("UNSUPPORTED_IMAGE_PROVIDER");
  }
}
