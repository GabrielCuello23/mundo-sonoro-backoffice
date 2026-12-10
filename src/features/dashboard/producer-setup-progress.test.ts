import { describe, expect, it } from "vitest";
import { nextSetupStep, setupRequirementTarget, type ProducerSetupProgress } from "./producer-setup-progress";
const empty: ProducerSetupProgress = { profile: false, payments: false, upload: false, license: false, publish: false, share: false, beatId: null, storePath: null };
describe("producer setup priority", () => {
  it("guides new users to identity and payments before publishing", () => {
    expect(nextSetupStep(empty)).toBe("profile");
    expect(nextSetupStep({ ...empty, profile: true, upload: true })).toBe("payments");
  });
  it("resumes at the first unfinished step using saved progress", () => {
    expect(nextSetupStep({ ...empty, profile: true, payments: true, upload: true })).toBe("license");
    expect(nextSetupStep({ ...empty, profile: true, payments: true, upload: true, license: true })).toBe("publish");
    expect(nextSetupStep({ ...empty, profile: true, payments: true, upload: true, license: true, publish: true })).toBe("share");
  });
  it("finishes only when all six steps are completed", () => {
    expect(nextSetupStep({ ...empty, profile: true, payments: true, upload: true, license: true, publish: true, share: true })).toBeUndefined();
  });
  it("never reopens a completed first-time guide", () => {
    expect(nextSetupStep({ ...empty, completed: true })).toBeUndefined();
  });
  it("links to the actual missing field and to editable license controls", () => {
    expect(setupRequirementTarget("bio", empty)).toBe("/settings/profile#profile-bio");
    expect(setupRequirementTarget("emailVerification", empty)).toBe("/settings/profile#profile-email-verification");
    expect(setupRequirementTarget("enableLicense", { ...empty, beatId: "first-beat" })).toBe("/catalog?edit=first-beat&tab=licenses&setup=1");
    expect(setupRequirementTarget("beatAudio", empty)).toBe("/catalog?create=1&tab=files&setup=1");
  });
});
