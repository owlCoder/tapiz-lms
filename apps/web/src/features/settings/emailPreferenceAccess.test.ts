import { describe, expect, it } from "vitest";
import { canSetEmailPreferences } from "./emailPreferenceAccess";

/**
 * THE BUG THIS PINS: the settings page hid the notifications tab with `role !== "assistant"`.
 * #71 shipped `digestCadence` on students as well as assistants, with its own endpoint and its own
 * SDK method, so a student had a stored mail preference that no screen could change. A feature that
 * writes a column nobody can reach is indistinguishable from one that was never finished.
 *
 * The opposite error is just as real, so both directions are asserted: managers and admins have no
 * preferences endpoint, and showing them the panel means every request in it answers 403.
 */
describe("email preference access", () => {
  it("lets a student reach the digest cadence that #71 gave them", () => {
    expect(canSetEmailPreferences("student")).toBe(true);
  });

  it("keeps the assistant's existing access", () => {
    expect(canSetEmailPreferences("assistant")).toBe(true);
  });

  it.each(["faculty_manager", "super_admin"] as const)(
    "hides the panel from %s, who has no preferences endpoint",
    (role) => {
      expect(canSetEmailPreferences(role)).toBe(false);
    },
  );

  it("hides the panel before the session has resolved", () => {
    // `user` is undefined on the first render after a reload. Defaulting to visible would flash a
    // panel that then vanishes, and would fire a request with no role attached.
    expect(canSetEmailPreferences(undefined)).toBe(false);
  });
});
