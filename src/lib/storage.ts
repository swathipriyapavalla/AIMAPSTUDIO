import { getSupabaseAdmin } from "@/lib/supabase/admin";
export async function signedSourceUrl(path: string) {
  const { data, error } = await getSupabaseAdmin().storage.from("interior-private").createSignedUrl(path, 300);
  if (error || !data?.signedUrl) throw new Error("SOURCE_IMAGE_NOT_AVAILABLE");
  return data.signedUrl;
}
export async function saveRemoteImage(url: string, destination: string) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error("AI_OUTPUT_DOWNLOAD_FAILED");
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.startsWith("image/")) throw new Error("AI_OUTPUT_NOT_IMAGE");
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.byteLength > 20 * 1024 * 1024) throw new Error("AI_OUTPUT_TOO_LARGE");
  const { error } = await getSupabaseAdmin().storage.from("interior-private").upload(destination, bytes, {
    contentType, upsert: false
  });
  if (error) throw new Error("AI_OUTPUT_STORAGE_FAILED");
}
export async function signedImageUrl(path: string) {
  const { data, error } = await getSupabaseAdmin().storage.from("interior-private").createSignedUrl(path, 300);
  if (error || !data?.signedUrl) throw new Error("IMAGE_NOT_AVAILABLE");
  return data.signedUrl;
}
