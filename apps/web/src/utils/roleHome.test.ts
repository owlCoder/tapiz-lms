import { describe, expect, it } from "vitest";
import { roleHome } from "./roleHome";

describe("roleHome", () => {
  it("uses a role-neutral landing URL for teaching staff", () => {
    expect(roleHome("assistant")).toBe("/overview");
  });

  it("preserves the established landing URLs for other roles", () => {
    expect(roleHome("student")).toBe("/dashboard");
    expect(roleHome("faculty_manager")).toBe("/faculty-manager");
    expect(roleHome("super_admin")).toBe("/super-admin");
  });
});
