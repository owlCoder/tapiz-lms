import { afterEach, describe, expect, it } from "vitest";
import { hasUnseenWhatsNew, markWhatsNewSeen } from "./storage";

describe("what's new mark", () => {
  afterEach(() => localStorage.clear());

  it("goes once the release is seen, though the app version has no platform suffix", () => {
    expect(hasUnseenWhatsNew("2.261226")).toBe(true);
    markWhatsNewSeen("2.261226-w");
    expect(hasUnseenWhatsNew("2.261226")).toBe(false);
    expect(hasUnseenWhatsNew("2.271226")).toBe(true);
  });
});
