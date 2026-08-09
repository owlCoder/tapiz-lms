import { describe, expect, it } from "vitest";
import {
  assistantHomeRoute,
  assistantRoutes,
  legacyAssistantRouteRedirects,
} from "./routeCatalog";

describe("assistant route catalog", () => {
  it("uses concise, product-facing canonical URLs", () => {
    expect(assistantHomeRoute).toBe("/overview");
    expect(assistantRoutes.tasks).toBe("/tasks");
    expect(assistantRoutes.courses).toBe("/courses");
    expect(assistantRoutes.docs).toBe("/docs");
    expect(assistantRoutes.decks).toBe("/decks");
    expect(assistantRoutes.scoresheets).toBe("/scoresheets");
  });

  it("does not assign one canonical URL to multiple pages", () => {
    const routes = Object.values(assistantRoutes);
    expect(new Set(routes).size).toBe(routes.length);
  });

  it("keeps every legacy URL separate from its canonical destination", () => {
    for (const [legacySegment, canonicalRoute] of legacyAssistantRouteRedirects) {
      expect(`/assistant/${legacySegment}`).not.toBe(canonicalRoute);
    }
  });

  it("redirects both generations of role-prefixed product URLs", () => {
    expect(legacyAssistantRouteRedirects).toContainEqual(["docs", "/docs"]);
    expect(legacyAssistantRouteRedirects).toContainEqual(["documents", "/docs"]);
    expect(legacyAssistantRouteRedirects).toContainEqual(["decks", "/decks"]);
    expect(legacyAssistantRouteRedirects).toContainEqual(["slides", "/decks"]);
  });
});
