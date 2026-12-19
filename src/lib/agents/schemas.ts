import { z } from "zod";

export const roomAnalysisSchema = z.object({
  roomType: z.enum(["living_room", "bedroom", "kitchen", "bathroom", "dining_room", "other"]),
  visibleElements: z.array(z.string()).max(20),
  layoutNotes: z.string().max(1200),
  preservationRules: z.array(z.string()).max(12),
  uncertaintyNotes: z.array(z.string()).max(8),
});
export const designPlanSchema = z.object({
  style: z.string().min(2).max(80),
  palette: z.array(z.string()).min(2).max(8),
  materials: z.array(z.string()).max(12),
  furniture: z.array(z.string()).max(12),
  lighting: z.string().max(500),
  designBrief: z.string().max(1800),
});
export const promptSchema = z.object({
  positivePrompt: z.string().min(30).max(3500),
  negativePrompt: z.string().max(1200),
  modelHints: z.array(z.string()).max(10),
});
export const qualitySchema = z.object({
  score: z.number().min(0).max(100),
  checks: z.array(z.object({ name: z.string(), passed: z.boolean(), note: z.string() })).max(12),
  blockers: z.array(z.string()).max(10),
  readyForGeneration: z.boolean(),
});
export const advisorSchema = z.object({
  summary: z.string().max(1200),
  recommendations: z.array(z.object({ category: z.string(), suggestion: z.string(), rationale: z.string() })).max(12),
  customerQuestions: z.array(z.string()).max(5),
});
export type RoomAnalysis = z.infer<typeof roomAnalysisSchema>;
export type DesignPlan = z.infer<typeof designPlanSchema>;
export type PromptPlan = z.infer<typeof promptSchema>;
export type QualityReview = z.infer<typeof qualitySchema>;
export type DesignAdvice = z.infer<typeof advisorSchema>;
