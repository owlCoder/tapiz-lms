import { describe, expect, it } from "vitest";
import type { SystemHealthStatusData } from "../models/SystemStatus";
import { resolveExportIntegrationAvailability } from "./useExportIntegrationAvailability";

function snapshot(pdf: "operational" | "unavailable", excel: "operational" | "unavailable"): SystemHealthStatusData {
  const component = { status: "operational" as const, checkMode: "readiness" as const, detailCode: "connected" as const };
  return {
    overall: pdf === "unavailable" || excel === "unavailable" ? "degraded" : "operational",
    checkedAt: "2026-08-08T10:00:00.000Z",
    staleAfterSeconds: 180,
    components: {
      api: { ...component, checkMode: "request", detailCode: "responding" },
      database: component,
      cache: component,
      email: component,
      storage: component,
      pdf: { status: pdf, checkMode: "liveness", detailCode: pdf === "unavailable" ? "service_unreachable" : "service_responding" },
      excel: { status: excel, checkMode: "liveness", detailCode: excel === "unavailable" ? "service_unreachable" : "service_responding" },
      calendar: { status: "operational", checkMode: "built_in", detailCode: "local_ics_export" },
    },
  };
}

describe("resolveExportIntegrationAvailability", () => {
  it("blocks only the unavailable export integration", () => {
    expect(resolveExportIntegrationAvailability(snapshot("unavailable", "operational"), false, false)).toEqual({
      excelAvailable: true,
      pdfAvailable: false,
    });
    expect(resolveExportIntegrationAvailability(snapshot("operational", "unavailable"), false, false)).toEqual({
      excelAvailable: false,
      pdfAvailable: true,
    });
  });

  it("does not block direct requests for stale, missing, or failed status checks", () => {
    const expected = { excelAvailable: true, pdfAvailable: true };
    expect(resolveExportIntegrationAvailability(snapshot("unavailable", "unavailable"), false, true)).toEqual(expected);
    expect(resolveExportIntegrationAvailability(snapshot("unavailable", "unavailable"), true, false)).toEqual(expected);
    expect(resolveExportIntegrationAvailability(undefined, false, false)).toEqual(expected);
  });
});
