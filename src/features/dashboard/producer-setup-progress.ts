export type Step = "profile" | "payments" | "upload" | "license" | "publish" | "share";
export type ProducerSetupProgress = Record<Step, boolean> & { beatId: string | null; storePath: string | null };
export const setupSteps: Step[] = ["profile", "payments", "upload", "license", "publish", "share"];
export function nextSetupStep(progress: ProducerSetupProgress) {
  return setupSteps.find((step) => !progress[step]);
}

