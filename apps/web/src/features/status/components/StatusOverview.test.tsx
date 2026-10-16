import { render, renderHook, screen, within } from "@testing-library/react";
import type { TFunction } from "i18next";
import { describe, expect, it, vi } from "vitest";
import type { SystemHealthStatusData } from "../models/SystemStatus";
import { CORE_COMPONENTS, INTEGRATION_COMPONENTS, useStatusView } from "../hooks/useStatusView";
import { StatusComponentGroup } from "./StatusComponentGroup";
import { StatusOverview } from "./StatusOverview";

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

function renderGroups(data: SystemHealthStatusData | undefined, isError: boolean) {
  const { result } = renderHook(() => useStatusView(data, false, isError));
  return render(
    <>
      <StatusComponentGroup label="core" keys={CORE_COMPONENTS} view={result.current} t={t} />
      <StatusComponentGroup label="integrations" keys={INTEGRATION_COMPONENTS} view={result.current} t={t} />
    </>,
  );
}

describe("status page", () => {
  it("lists all eight components, showing impact only for affected ones", () => {
    const { container } = renderGroups(snapshot(), false);

    expect(container.querySelectorAll("li")).toHaveLength(8);
    const pdfRow = screen.getByRole("heading", { name: "status.components.pdf.name" }).closest("li") as HTMLElement;
    expect(within(pdfRow).getByText("status.components.pdf.impact")).toBeInTheDocument();
    const calendarRow = screen.getByRole("heading", { name: "status.components.calendar.name" }).closest("li") as HTMLElement;
    expect(within(calendarRow).getByText("status.states.operational")).toBeInTheDocument();
    expect(within(calendarRow).queryByText("status.components.calendar.impact")).not.toBeInTheDocument();
  });

  it("names the affected components and uses the server timestamp", () => {
    const { result } = renderHook(() => useStatusView(snapshot(), false, false));
    expect(result.current.affected).toEqual(["cache", "pdf"]);

    render(<StatusOverview view={result.current} isError={false} isRefreshing={false} onRefresh={() => {}} t={t} />);
    const expected = new Date("2026-08-08T10:15:00.000Z").toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
    expect(screen.getByText(`checked:${expected}`, { exact: false })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "status.overall.degraded" })).toBeInTheDocument();
  });

  it("marks only the LMS API unavailable when the status request fails", () => {
    renderGroups(undefined, true);

    const apiRow = screen.getByRole("heading", { name: "status.components.api.name" }).closest("li") as HTMLElement;
    const emailRow = screen.getByRole("heading", { name: "status.components.email.name" }).closest("li") as HTMLElement;
    expect(within(apiRow).getByText("status.states.unavailable")).toBeInTheDocument();
    expect(within(emailRow).getByText("status.states.unknown")).toBeInTheDocument();
  });
});
