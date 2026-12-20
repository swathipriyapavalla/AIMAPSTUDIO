
import type {
  InteriorWorkflowInput,
  InteriorWorkflowOutput,
} from "./orchestrator";

export async function runMockInteriorDesignWorkflow(
  input: InteriorWorkflowInput
): Promise<InteriorWorkflowOutput> {
  const steps = [
    "room_analyst",
    "design_planner",
    "prompt_engineer",
    "quality_reviewer",
    "design_advisor",
  ];

  const roomAnalysis: InteriorWorkflowOutput["roomAnalysis"] = {
    roomType: input.roomType as InteriorWorkflowOutput["roomAnalysis"]["roomType"],
    visibleElements: [
      "Main seating area",
      "Room walls and flooring",
      "Existing doors and windows",
      "Available natural-light areas",
    ],
    layoutNotes:
      "Simulated analysis. Review the uploaded photograph manually to confirm furniture placement, circulation and architectural details.",
    preservationRules: [
      "Preserve existing room geometry",
      "Keep doors and windows unchanged",
      "Maintain the original camera viewpoint",
      "Do not alter fixed architectural elements",
    ],
    uncertaintyNotes: [
      "This is sample data, not an actual photograph analysis.",
      "Room dimensions and material conditions have not been verified.",
    ],
  };

  const designPlan: InteriorWorkflowOutput["designPlan"] = {
    style: input.style || "Modern contemporary",
    palette: [
      "Warm beige",
      "Soft white",
      "Natural oak",
      "Muted earth tones",
    ],
    materials: [
      "Natural wood finishes",
      "Matte wall paint",
      "Textured upholstery",
      "Durable contemporary flooring",
    ],
    furniture: [
      "Comfortable contemporary sofa",
      "Minimal coffee table",
      "Functional storage furniture",
      "Space-efficient accent seating",
    ],
    lighting:
      "Combine natural daylight, warm ambient lighting and focused task lighting.",
    designBrief:
      `SIMULATED DESIGN PLAN: ${input.brief}`,
  };

  const prompt: InteriorWorkflowOutput["prompt"] = {
    positivePrompt:
      `Photorealistic ${input.style || "modern"} ${input.roomType} interior, warm beige and soft white palette, natural wood accents, balanced furniture placement, realistic materials, layered warm lighting, preserve original room geometry, doors, windows and camera viewpoint. This is a mock prompt for workflow testing.`,
    negativePrompt:
      "Do not change room geometry, remove doors or windows, distort perspective, create impossible furniture, add text or watermarks.",
    modelHints: [
      "Photorealistic interior",
      "Preserve architectural structure",
      "Natural material textures",
      "Balanced lighting",
    ],
  };

  const qualityReview: InteriorWorkflowOutput["qualityReview"] = {
    score: 90,
    checks: [
      {
        name: "Customer brief included",
        passed: true,
        note: "Brief included in simulated design specification.",
      },
      {
        name: "Architecture preservation",
        passed: true,
        note: "Preservation instructions included.",
      },
      {
        name: "Design specificity",
        passed: true,
        note: "Sample materials, furniture and lighting supplied.",
      },
      {
        name: "Real image verification",
        passed: false,
        note: "Not performed in mock mode.",
      },
    ],
    blockers: [],
    readyForGeneration: true,
  };

  const advice: InteriorWorkflowOutput["advice"] = {
    summary:
      "Simulated advice: a warm, contemporary interior using neutral colours, natural wood and layered lighting.",
    recommendations: [
      {
        category: "Colours",
        suggestion: "Use warm beige and soft white.",
        rationale: "Creates a calm and versatile interior palette.",
      },
      {
        category: "Furniture",
        suggestion: "Choose functional furniture with comfortable proportions.",
        rationale: "Supports usability and circulation.",
      },
      {
        category: "Lighting",
        suggestion: "Combine ambient and focused lighting.",
        rationale: "Improves comfort and visual balance.",
      },
    ],
    customerQuestions: [
      "What is the approximate room size?",
      "What is the preferred furniture budget?",
      "Are there any existing furniture items to retain?",
    ],
  };

  const outputs = [
    roomAnalysis,
    designPlan,
    prompt,
    qualityReview,
    advice,
  ];

  for (let i = 0; i < steps.length; i++) {
    await input.onStep?.(steps[i], "running");
    await input.onStep?.(steps[i], "succeeded", outputs[i]);
  }

  return {
    roomAnalysis,
    designPlan,
    prompt,
    qualityReview,
    advice,
  };
}
