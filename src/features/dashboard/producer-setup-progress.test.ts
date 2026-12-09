import { describe, expect, it } from "vitest";
import { nextSetupStep, type ProducerSetupProgress } from "./producer-setup-progress";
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
});
