export type Step = "profile" | "payments" | "upload" | "license" | "publish" | "share";
export type SetupRequirement = "saveProfile" | "displayName" | "username" | "bio" | "emailVerification" | "mercadoPago" | "beatTitle" | "beatAudio" | "saveBeat" | "enableLicense" | "saveLicense" | "audioProcessing" | "publishNow" | "publishBeat" | "copyStore";
export type ProducerSetupProgress = Record<Step, boolean> & {
  beatId: string | null;
  storePath: string | null;
  completed?: boolean;
  requirements?: Record<Step, SetupRequirement[]>;
};
export const setupSteps: Step[] = ["profile", "payments", "upload", "license", "publish", "share"];
export function nextSetupStep(progress: ProducerSetupProgress) {
  if (progress.completed) return undefined;
  return setupSteps.find((step) => !progress[step]);
}

export function setupRequirementTarget(requirement: SetupRequirement, progress: ProducerSetupProgress) {
  const profileFields: Partial<Record<SetupRequirement, string>> = {
    displayName: "profile-display-name", username: "profile-username", bio: "profile-bio",
    emailVerification: "profile-email-verification", mercadoPago: "payments",
  };
  if (profileFields[requirement]) return `/settings/profile#${profileFields[requirement]}`;
  if (requirement === "copyStore") return "/#setup-share";
  const editing = progress.beatId && !["beatTitle", "beatAudio", "saveBeat"].includes(requirement);
  const tab = requirement === "beatAudio" || requirement === "audioProcessing" ? "files" : ["enableLicense", "saveLicense"].includes(requirement) ? "licenses" : "details";
  return `/catalog?${editing ? `edit=${encodeURIComponent(progress.beatId!)}` : "create=1"}&tab=${tab}&setup=1`;
}

