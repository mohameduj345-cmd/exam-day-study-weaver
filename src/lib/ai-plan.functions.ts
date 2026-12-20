import { createServerFn } from "@tanstack/react-start";
import { planRequestSchema, type PlanResult } from "./ai-plan";
import { generateStudyPlan } from "./ai-plan.server";

export const createStudyPlan = createServerFn({ method: "POST" })
  .inputValidator((data) => planRequestSchema.parse(data))
  .handler(async ({ data }): Promise<PlanResult> => generateStudyPlan(data));
