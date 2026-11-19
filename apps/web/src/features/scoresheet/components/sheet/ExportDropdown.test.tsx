import { act, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExportDropdown } from "./ExportDropdown";

const getStatus = vi.hoisted(() => vi.fn());
vi.mock("@tapizlabs/sdk/system", () => ({ systemService: { getHealthStatus: getStatus } }));
vi.mock("../../../../i18n/useNamespace", () => ({ useNamespace: () => ({ t: (key: string) => key }) }));

let client: QueryClient;
afterEach(() => { client?.clear(); vi.useRealTimers(); });

describe("export service checks", () => {
  it("checks on menu opening, blocks only a known unavailable format, and never polls", async () => {
    vi.useFakeTimers();
    getStatus.mockResolvedValue({ data: { checkedAt: new Date().toISOString(), staleAfterSeconds: 180,
      components: { excel: { status: "operational" }, pdf: { status: "unavailable" } } } });
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={client}><ExportDropdown onExcelExport={vi.fn()} onPdfExport={vi.fn()}
      exportingExcel={false} exportingPdf={false} /></QueryClientProvider>);
    await act(async () => { await vi.advanceTimersByTimeAsync(120_000); });
    expect(getStatus).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "exportDropdown" }));
    await act(async () => { await vi.advanceTimersByTimeAsync(50); });
    expect(getStatus).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("menuitem", { name: "exportExcel" })).toBeEnabled();
    expect(screen.getByRole("menuitem", { name: "workspace.unavailableAction" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "exportDropdown" }));
    await act(async () => { await vi.advanceTimersByTimeAsync(240_000); });
    expect(getStatus).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "exportDropdown" }));
    await act(async () => { await vi.advanceTimersByTimeAsync(50); });
    expect(getStatus).toHaveBeenCalledTimes(2);
  });
});
