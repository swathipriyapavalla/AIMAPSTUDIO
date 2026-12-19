import { z } from "zod";
export const generationSchema = z.object({
  projectId: z.string().uuid().optional(),
  sourcePath: z.string().min(5).max(500),
  roomType: z.enum(["living_room","bedroom","kitchen","bathroom","dining_room","other"]),
  style: z.enum(["modern","minimalist","luxury","scandinavian","traditional","industrial","japandi","contemporary"]),
  prompt: z.string().max(600).optional().default("")
});
export const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_BYTES || 10 * 1024 * 1024);
export const ALLOWED_MIME = ["image/jpeg","image/png","image/webp"];
