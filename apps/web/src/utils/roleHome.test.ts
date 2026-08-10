import { describe, expect, it } from "vitest";
import { roleHome } from "./roleHome";

describe("roleHome", () => {
  it("uses a role-neutral landing URL for teaching staff", () => {
    expect(roleHome("assistant")).toBe("/overview");
  });

  it("uses the shared role-neutral landing URL for privileged roles", () => {
    expect(roleHome("student")).toBe("/dashboard");
    expect(roleHome("faculty_manager")).toBe("/overview");
    expect(roleHome("super_admin")).toBe("/overview");
  });
});
