
import { describe, expect, it } from "vitest";

import { getImageProvider } from "../../src/lib/image-providers";
import { MockImageProvider } from "../../src/lib/image-providers/mock-provider";
import { ReplicateImageProvider } from "../../src/lib/image-providers/replicate-provider";

describe("Image Provider Factory", () => {
  it("should return MockImageProvider in mock mode", () => {
    const provider = getImageProvider("mock");

    expect(provider).toBeInstanceOf(MockImageProvider);
    expect(provider.mode).toBe("mock");
  });

  it("should return ReplicateImageProvider in replicate mode", () => {
    const provider = getImageProvider("replicate");

    expect(provider).toBeInstanceOf(ReplicateImageProvider);
    expect(provider.mode).toBe("replicate");
  });

  it("should reject unsupported provider modes", () => {
    expect(() =>
      getImageProvider("invalid" as "mock"),
    ).toThrow("UNSUPPORTED_IMAGE_PROVIDER");
  });
});
