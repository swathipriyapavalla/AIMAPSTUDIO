
import { run, type Agent, type AgentInputItem } from "@openai/agents";
import { runMockInteriorDesignWorkflow } from "./mock-provider";
import {
  roomAnalyst,
  designPlanner,
  promptEngineer,
  qualityReviewer,
  designAdvisor,
} from "./definitions";
import type {
  RoomAnalysis,
  DesignPlan,
  PromptPlan,
  QualityReview,
  DesignAdvice,
} from "./schemas";

export type InteriorWorkflowInput = {
  brief: string;
  roomType: string;
  style?: string;
  imageUrl: string;
  onStep?: (
    agentCode: string,
    status: "running" | "succeeded" | "failed",
    output?: unknown,
    errorCode?: string
  ) => Promise<void>;
};

export type InteriorWorkflowOutput = {
  roomAnalysis: RoomAnalysis;
  designPlan: DesignPlan;
  prompt: PromptPlan;
  qualityReview: QualityReview;
  advice: DesignAdvice;
};

async function execute<T>(
  code: string,
  // The Agents SDK uses invariant generic types across different Zod output schemas.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
agent: Agent<any, any>,
  input: AgentInputItem[] | string,
  onStep: InteriorWorkflowInput["onStep"]
): Promise<T> {
  await onStep?.(code, "running");

  try {
    const result = await run(agent, input, { maxTurns: 5 });

    if (!result.finalOutput) {
      throw new Error("EMPTY_AGENT_OUTPUT");
    }

    const output = result.finalOutput as T;

    await onStep?.(code, "succeeded", output);
    return output;
  } catch (error) {
    await onStep?.(
      code,
      "failed",
      undefined,
      error instanceof Error
        ? error.name
        : "AGENT_EXECUTION_FAILED"
    );

    throw error;
  }
}

export async function runInteriorDesignWorkflow(
  input: InteriorWorkflowInput
): Promise<InteriorWorkflowOutput> {
  if (process.env.AGENT_PROVIDER_MODE === "mock") {
    return runMockInteriorDesignWorkflow(input);
  }

  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY_NOT_CONFIGURED");
  }

  const imageInput: AgentInputItem[] = [
    {
      role: "user",
      content: [
        {
          type: "input_text",
          text: `Customer brief: ${input.brief}
Expected room type: ${input.roomType}
Preferred style: ${input.style || "Use customer brief"}.
Analyze the attached room photo.`,
        },
        {
          type: "input_image",
          image: input.imageUrl,
          detail: "high",
        },
      ],
    },
  ];

  const roomAnalysis = await execute<RoomAnalysis>(
    "room_analyst",
    roomAnalyst,
    imageInput,
    input.onStep
  );

  const designPlan = await execute<DesignPlan>(
    "design_planner",
    designPlanner,
    `Customer brief: ${input.brief}
Preferred style: ${input.style || "Not specified"}
Room analysis: ${JSON.stringify(roomAnalysis)}`,
    input.onStep
  );

  const prompt = await execute<PromptPlan>(
    "prompt_engineer",
    promptEngineer,
    `Customer brief: ${input.brief}
Room analysis: ${JSON.stringify(roomAnalysis)}
Design plan: ${JSON.stringify(designPlan)}`,
    input.onStep
  );

  const qualityReview = await execute<QualityReview>(
    "quality_reviewer",
    qualityReviewer,
    `Customer brief: ${input.brief}
Room analysis: ${JSON.stringify(roomAnalysis)}
Design plan: ${JSON.stringify(designPlan)}
Prompt: ${JSON.stringify(prompt)}`,
    input.onStep
  );

  if (!qualityReview.readyForGeneration) {
    throw new Error("DESIGN_SPEC_REVIEW_BLOCKED");
  }

  const advice = await execute<DesignAdvice>(
    "design_advisor",
    designAdvisor,
    `Customer brief: ${input.brief}
Room analysis: ${JSON.stringify(roomAnalysis)}
Design plan: ${JSON.stringify(designPlan)}`,
    input.onStep
  );

  return {
    roomAnalysis,
    designPlan,
    prompt,
    qualityReview,
    advice,
  };
}
