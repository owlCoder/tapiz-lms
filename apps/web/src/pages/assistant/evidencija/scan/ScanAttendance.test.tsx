import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ScanRoster } from "./ScanRoster";
import { ScanSessionCreate } from "./ScanSessionCreate";
import type { Session } from "../../../../shared/models/Session";

const { roster, generate } = vi.hoisted(() => ({ roster: vi.fn(), generate: vi.fn() }));
vi.mock("@tapizlabs/sdk/attendance", () => ({ attendanceService: { getSessionRoster: roster }, sessionService: { generate } }));
vi.mock("../../../../utils/date", () => ({ dateLocale: () => "en-US" }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string, options?: { count?: number }) => options?.count !== undefined ? `${key}:${options.count}` : key }) }));
vi.mock("../../../../shared/hooks/useApiError", () => ({ useApiError: () => ({ resolveApiError: () => "Request failed" }) }));
const clients: QueryClient[] = [];
const wrapper = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  clients.push(client);
  return ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};
const row = (id: number) => ({ student: { id, firstName: `Student${id}`, lastName: "Test", indexNumber: id, smer: "PR", enrollmentYear: 2026 }, recordedAt: "2026-10-18T12:00:00Z" });
beforeEach(() => { roster.mockReset(); generate.mockReset(); });
afterEach(() => { clients.splice(0).forEach(client => client.clear()); });

describe("attendance scanner", () => {
  it("shows the complete session roster, deduplicating immediate scan feedback by student id", async () => {
    roster.mockResolvedValue({ data: Array.from({ length: 30 }, (_, i) => row(i + 1)) });
    render(<ScanRoster sessionId={1} recent={[row(1), row(31)]} />, { wrapper: wrapper() });
    await screen.findByText("Student30 Test");
    expect(screen.getAllByRole("listitem")).toHaveLength(31);
    expect(screen.getAllByText("Student1 Test")).toHaveLength(1);
    expect(screen.getByText("Student31 Test")).toBeInTheDocument();
  });

  it("does not show the old session when a slower roster request resolves after switching", async () => {
    let finish!: (value: { data: ReturnType<typeof row>[] }) => void;
    roster.mockImplementation((id: number) => id === 1 ? new Promise(resolve => { finish = resolve; }) : Promise.resolve({ data: [row(20)] }));
    const view = render(<ScanRoster sessionId={1} recent={[]} />, { wrapper: wrapper() });
    await waitFor(() => expect(roster).toHaveBeenCalledWith(1));
    view.rerender(<ScanRoster sessionId={2} recent={[]} />);
    await screen.findByText("Student20 Test");
    await act(async () => { finish({ data: [row(10)] }); });
    expect(screen.queryByText("Student10 Test")).not.toBeInTheDocument();
  });

  it("drops old local feedback after an authoritative roster refresh without hiding newer scans", async () => {
    roster.mockResolvedValue({ data: [row(2)] });
    render(<ScanRoster sessionId={1} recent={[{ ...row(1), receivedAt: 1 }, { ...row(3), receivedAt: Date.now() + 60_000 }]} />, { wrapper: wrapper() });
    await screen.findByText("Student2 Test");
    expect(screen.queryByText("Student1 Test")).not.toBeInTheDocument();
    expect(screen.getByText("Student3 Test")).toBeInTheDocument();
  });

  it("creates a missing session in place and selects the id returned by the API", async () => {
    generate.mockResolvedValue({ data: { sessionId: 42 } });
    const before = vi.fn(), created = vi.fn().mockResolvedValue(undefined);
    render(<ScanSessionCreate subjectId={7} sessions={[{ sessionNumber: 2, sessionType: "Predavanja" } as Session]} onBeforeCreate={before} onCreated={created} />);
    fireEvent.click(screen.getByRole("button", { name: "scanStudents.page.createSession" }));
    expect(screen.getByRole("spinbutton")).toHaveValue(3);
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "scanStudents.page.createAndSelect" }));
    expect(generate).not.toHaveBeenCalled();
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "scanStudents.page.createAndSelect" }));
    await waitFor(() => expect(created).toHaveBeenCalledWith(7, 42));
    expect(generate).toHaveBeenCalledWith(7, 5, "Predavanja");
    expect(before).toHaveBeenCalled();
  });

  it("keeps session creation open with a visible error when the API rejects it", async () => {
    generate.mockRejectedValue(new Error("offline"));
    const created = vi.fn();
    render(<ScanSessionCreate subjectId={7} sessions={[]} onBeforeCreate={() => {}} onCreated={created} />);
    fireEvent.click(screen.getByRole("button", { name: "scanStudents.page.createSession" }));
    fireEvent.click(screen.getByRole("button", { name: "scanStudents.page.createAndSelect" }));
    await screen.findByText("Request failed");
    expect(screen.getByRole("spinbutton")).toBeInTheDocument();
    expect(created).not.toHaveBeenCalled();
  });
});
