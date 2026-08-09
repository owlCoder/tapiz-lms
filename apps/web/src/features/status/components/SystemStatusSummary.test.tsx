import { render, screen, within } from "@testing-library/react";
import type { TFunction } from "i18next";
import { describe, expect, it, vi } from "vitest";
import type { SystemHealthStatusData } from "../models/SystemStatus";
import { SystemStatusSummary } from "./SystemStatusSummary";

vi.mock("../../../shared/hooks/useLanguage", () => ({
  useLanguage: () => ({ language: "en" }),
}));

const t = ((key: string, options?: { value?: string }) => (
  key === "status.checkedAt" ? `checked:${options?.value ?? ""}` : key
)) as TFunction;

function snapshot(): SystemHealthStatusData {
  return {
    overall: "degraded",
    checkedAt: "2026-08-08T10:15:00.000Z",
    staleAfterSeconds: 1_000_000_000,
    components: {
      api: { status: "operational", checkMode: "request", detailCode: "responding" },
      database: { status: "operational", checkMode: "readiness", detailCode: "connected" },
      cache: { status: "degraded", checkMode: "readiness", detailCode: "db_fallback" },
      email: { status: "operational", checkMode: "readiness", detailCode: "smtp_reachable" },
      storage: { status: "operational", checkMode: "readiness", detailCode: "provider_reachable" },
      pdf: { status: "unavailable", checkMode: "liveness", detailCode: "service_unreachable" },
      excel: { status: "operational", checkMode: "liveness", detailCode: "service_responding" },
      calendar: { status: "operational", checkMode: "built_in", detailCode: "local_ics_export" },
    },
  };
}

describe("SystemStatusSummary", () => {
  it("renders all five requested integrations, including the local calendar capability", () => {
    const { container } = render(
      <SystemStatusSummary snapshot={snapshot()} isLoading={false} isError={false} mode="components" t={t} />,
    );

    for (const key of ["email", "storage", "pdf", "excel", "calendar"]) {
      expect(screen.getByRole("heading", { name: `status.components.${key}.name` })).toBeInTheDocument();
    }
    expect(container.querySelectorAll("article")).toHaveLength(8);
    const calendarCard = screen.getByRole("heading", { name: "status.components.calendar.name" }).closest("article");
    expect(calendarCard).not.toBeNull();
    expect(within(calendarCard as HTMLElement).getByText("status.states.operational")).toBeInTheDocument();
  });

  it("uses the server timestamp instead of the browser's current time", () => {
    render(<SystemStatusSummary snapshot={snapshot()} isLoading={false} isError={false} mode="overall" t={t} />);

    const expected = new Date("2026-08-08T10:15:00.000Z").toLocaleString("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
    });
    expect(screen.getByText(`checked:${expected}`)).toBeInTheDocument();
  });

  it("marks only the LMS API unavailable when the status request fails", () => {
    render(<SystemStatusSummary isLoading={false} isError mode="components" t={t} />);

    const apiCard = screen.getByRole("heading", { name: "status.components.api.name" }).closest("article");
    const emailCard = screen.getByRole("heading", { name: "status.components.email.name" }).closest("article");
    expect(within(apiCard as HTMLElement).getByText("status.states.unavailable")).toBeInTheDocument();
    expect(within(emailCard as HTMLElement).getByText("status.states.unknown")).toBeInTheDocument();
  });
});
