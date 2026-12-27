import { describe, expect, it } from "vitest";
import { materialStatus } from "./materialStatus";

const now = new Date("2026-12-27T12:00:00Z");

describe("materialStatus", () => {
  it("tells apart scheduled, expired and visible materials", () => {
    expect(materialStatus({ publishAt: "2027-01-01T00:00:00Z", expiresAt: null }, now)).toBe("scheduled");
    expect(materialStatus({ publishAt: null, expiresAt: "2026-12-01T00:00:00Z" }, now)).toBe("expired");
    expect(materialStatus({ publishAt: "2026-12-01T00:00:00Z", expiresAt: "2027-01-01T00:00:00Z" }, now)).toBe("visible");
    expect(materialStatus({ publishAt: null, expiresAt: null }, now)).toBe("visible");
  });
});
