type ReplicateStart = { id: string; status: string; urls?: { get?: string } };
export async function startReplicatePrediction(input: {
  imageUrl: string; prompt: string;
}): Promise<ReplicateStart> {
  const token = process.env.REPLICATE_API_TOKEN;
  const version = process.env.REPLICATE_MODEL_VERSION;
  if (!token || !version) throw new Error("AI_PROVIDER_NOT_CONFIGURED");
  const response = await fetch("https://api.replicate.com/v1/predictions", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ version, input: { image: input.imageUrl, prompt: input.prompt } }),
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`AI_PROVIDER_ERROR_${response.status}`);
  return await response.json() as ReplicateStart;
}
export async function getReplicatePrediction(id: string) {
  const token = process.env.REPLICATE_API_TOKEN;
  if (!token) throw new Error("AI_PROVIDER_NOT_CONFIGURED");
  const response = await fetch(`https://api.replicate.com/v1/predictions/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${token}` }, cache: "no-store"
  });
  if (!response.ok) throw new Error(`AI_PROVIDER_ERROR_${response.status}`);
  return await response.json() as { id:string; status:string; output?:unknown; error?:string };
}
export function buildInteriorPrompt(roomType: string, style: string, extra: string) {
  return [
    `Redesign this ${roomType.replaceAll("_"," ")} in ${style} interior design style.`,
    "Create a photorealistic interior design concept based on the supplied room photograph.",
    "Preserve the original room geometry, camera viewpoint, walls, windows, doors and major architectural openings as closely as possible.",
    "Keep perspective realistic, use coherent furniture scale, realistic materials and balanced lighting.",
    "Do not add text, logos, watermarks, people or unrealistic structural changes.",
    extra ? `Customer brief: ${extra}` : ""
  ].filter(Boolean).join(" ");
}
