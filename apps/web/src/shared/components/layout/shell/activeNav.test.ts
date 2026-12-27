import { describe, expect, it } from "vitest";
import type { NavEntry } from "../../../../types/NavItem";
import { findActiveItem } from "./activeNav";

const item = (to: string) => ({ label: to, to, icon: null });
const entries: NavEntry[] = [
  { kind: "item", item: item("/dashboard") },
  { kind: "group", group: { key: "g", label: "g", icon: null, items: [item("/dashboard/grades"), item("/content-library")] } },
];

describe("findActiveItem", () => {
  it("prefers the exact address", () => {
    expect(findActiveItem(entries, "/dashboard/grades")?.to).toBe("/dashboard/grades");
  });

  it("falls back to the closest parent page", () => {
    expect(findActiveItem(entries, "/dashboard/grades/42")?.to).toBe("/dashboard/grades");
  });

  it("does not let a role's home swallow every address below it", () => {
    expect(findActiveItem(entries, "/dashboard/unknown")).toBeUndefined();
  });
});
