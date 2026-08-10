import { describe, expect, it } from "vitest";
import {
  adminRoutes,
  assistantHomeRoute,
  assistantRoutes,
  facultyManagerRoutes,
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

  it("keeps administrator URLs role-neutral", () => {
    expect(adminRoutes.home).toBe("/overview");
    expect(adminRoutes.institutions).toBe("/institutions");
    expect(adminRoutes.dataQuality).toBe("/data-quality");
    expect(facultyManagerRoutes.home).toBe("/overview");
    expect(facultyManagerRoutes.costs).toBe("/costs");
    expect(facultyManagerRoutes.resourceBooking).toBe("/resource-booking");
    for (const route of Object.values({ ...adminRoutes, ...facultyManagerRoutes })) {
      expect(route).not.toMatch(/super-admin|faculty-manager/);
    }
  });
});
