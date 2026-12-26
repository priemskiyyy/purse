import type { Plan } from "src/types/internal/Plan";

/** Asks what the plan of somebody gives. That may be a question to a shop. */
export type AskPlan = () => Promise<Plan>;
