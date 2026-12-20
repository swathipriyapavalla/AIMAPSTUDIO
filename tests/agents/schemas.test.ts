import { describe, expect, it } from "vitest";
import {
  roomAnalysisSchema,
  designPlanSchema,
  promptSchema,
  qualitySchema,
  advisorSchema,
} from "../../src/lib/agents/schemas";
describe("interior agent output contracts", () => {
  it("accepts a valid room analysis", () => {
    expect(roomAnalysisSchema.safeParse({ roomType:"living_room", visibleElements:["window"], layoutNotes:"Open plan", preservationRules:["Keep windows"], uncertaintyNotes:[] }).success).toBe(true);
  });
  it("rejects unknown room categories", () => {
    expect(roomAnalysisSchema.safeParse({ roomType:"garage", visibleElements:[], layoutNotes:"", preservationRules:[], uncertaintyNotes:[] }).success).toBe(false);
  });
  it("requires a substantive generation prompt", () => {
    expect(promptSchema.safeParse({ positivePrompt:"too short", negativePrompt:"", modelHints:[] }).success).toBe(false);
  });
  it("bounds quality score and requires readiness", () => {
    expect(qualitySchema.safeParse({ score:101, checks:[], blockers:[], readyForGeneration:true }).success).toBe(false);
  });
  it("validates structured design and advice payloads", () => {
    expect(designPlanSchema.safeParse({ style:"Modern", palette:["ivory","oak"], materials:[], furniture:[], lighting:"Warm", designBrief:"A modern living room" }).success).toBe(true);
    expect(advisorSchema.safeParse({ summary:"A calm scheme", recommendations:[], customerQuestions:[] }).success).toBe(true);
  });
});
