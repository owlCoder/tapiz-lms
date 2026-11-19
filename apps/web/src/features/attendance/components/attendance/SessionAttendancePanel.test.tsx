import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SessionAttendancePanel } from "./SessionAttendancePanel";
import { useAttendancePageActions } from "../../hooks/useAttendancePageActions";
import type { Session } from "../../../../shared/models/Session";
import type { Student } from "../../../../shared/models/Student";
import type { Attendance } from "../../../../shared/models/Attendance";

const api = vi.hoisted(() => ({ getBySession: vi.fn(), getSessionRoster: vi.fn(), getSessionBuffer: vi.fn(), manualAdd: vi.fn(), manualAddBulk: vi.fn() }));
vi.mock("@tapizlabs/sdk/attendance", () => ({ attendanceService: api }));
vi.mock("react-i18next", async importOriginal => ({ ...await importOriginal<typeof import("react-i18next")>(), useTranslation: () => ({ t: (key: string, options?: { count?: number; number?: number }) =>
  options?.count !== undefined ? `${key}:${options.count}` : options?.number !== undefined ? `${key}:${options.number}` : key }) }));
vi.mock("../../../../utils/date", () => ({ formatDate: () => "19.10.26" }));
vi.mock("../../../auth", () => ({ useAuth: () => ({ user: { sub: 10, role: "assistant" } }) }));
vi.mock("../../../../shared/hooks/useApiError", () => ({ useApiError: () => ({ resolveApiError: () => "Request failed" }) }));
vi.mock("@tapizlabs/ui", async importOriginal => ({ ...await importOriginal<typeof import("@tapizlabs/ui")>(),
  Select: (props: React.SelectHTMLAttributes<HTMLSelectElement>) => <select {...props} />,
}));

const students = Array.from({ length: 131 }, (_, i) => ({ id: i + 1, firstName: i === 129 ? "Nataša" : `Student${i + 1}`,
  lastName: "Test", indexNumber: i + 1, enrollmentYear: 2026, smer: "PR" } as Student));
const sessions = [
  { id: 1, sessionNumber: 1, sessionType: "Računarske vežbe", createdAt: "2026-10-19T12:00:00Z", assistant: { id: 10, firstName: "Ana", lastName: "Prva" } },
  { id: 2, sessionNumber: 1, sessionType: "Računarske vežbe", createdAt: "2026-10-19T12:00:00Z", assistant: { id: 11, firstName: "Boris", lastName: "Drugi" } },
  { id: 3, sessionNumber: 1, sessionType: "Predavanja", createdAt: "2026-10-19T12:00:00Z", assistant: { id: 10, firstName: "Ana", lastName: "Prva" } },
] as Session[];
const record = (student: Student, session = sessions[0]): Attendance => ({ id: student.id, student, session, recordedAt: "2026-10-19T12:00:00Z" });
const translate = (key: string) => key;
const clients: QueryClient[] = [];
const onAdd = vi.fn(), onDelete = vi.fn();
function mount(withActions = false, panelSessions = sessions) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } }); clients.push(client);
  function Harness() {
    const actions = useAttendancePageActions({ subjectId: 7, t: translate as never, showToast: vi.fn(), resolveApiSuccess: () => "Saved" });
    return <SessionAttendancePanel sessions={panelSessions} enrolledStudents={students} onAdd={withActions ? actions.handleManualAdd : onAdd}
      onAddBulk={withActions ? actions.handleManualAddBulk : vi.fn()} onDeleteRequest={onDelete} />;
  }
  return render(<QueryClientProvider client={client}><Harness /></QueryClientProvider>);
}
/** Picks term #1 of computer exercises: Ana's and Boris's realizations together. */
function selectSession() { fireEvent.change(screen.getByLabelText("qr.page.numberLabel"), { target: { value: "1::Računarske vežbe" } }); }
function findNatasa() { fireEvent.change(screen.getByLabelText("filters.searchPlaceholder"), { target: { value: "Nataša" } }); return screen.getByRole("button", { name: /Nataša/ }); }
beforeEach(() => { Object.values(api).forEach(fn => fn.mockReset()); onAdd.mockReset(); onDelete.mockReset();
  api.getBySession.mockResolvedValue({ data: [] }); api.getSessionRoster.mockResolvedValue({ data: [] });
  api.getSessionBuffer.mockResolvedValue({ data: { pending: 0, cacheAvailable: true, lastFlushAt: null } }); });
afterEach(() => {
  clients.splice(0).forEach(client => client.clear());
  vi.useRealTimers();
  focusManager.setFocused(undefined);
});

describe("manual session attendance", () => {
  it("shows all 131 attendances and treats Nataša beyond the first 50 as present", async () => {
    api.getBySession.mockResolvedValue({ data: students.map(student => record(student)) });
    mount(); selectSession();
    await screen.findByText("panel.presentHeader:131");
    fireEvent.click(findNatasa());
    expect(onDelete).toHaveBeenCalledWith(expect.objectContaining({ student: expect.objectContaining({ id: 130 }) }));
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("keeps a successful new manual record present after the authoritative refetch", async () => {
    let records: Attendance[] = [];
    api.getBySession.mockImplementation(async () => ({ data: records }));
    api.manualAdd.mockImplementation(async () => { const saved = record(students[129]); records = [saved]; return { data: saved }; });
    mount(true); selectSession(); await screen.findByText("panel.presentHeader:0");
    fireEvent.click(findNatasa());
    await screen.findByText("panel.presentHeader:1");
    await waitFor(() => expect(screen.getByRole("button", { name: /Nataša/ })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: /Nataša/ }));
    expect(onDelete).toHaveBeenCalledOnce(); expect(api.manualAdd).toHaveBeenCalledTimes(1);
  });

  it("reconciles an already-recorded response instead of leaving the student absent", async () => {
    let exists = false;
    api.getBySession.mockImplementation(async () => ({ data: exists ? [record(students[129])] : [] }));
    api.manualAdd.mockImplementation(async () => { exists = true; throw { code: "ATTENDANCE_ALREADY_RECORDED" }; });
    mount(true); selectSession(); await screen.findByText("panel.presentHeader:0");
    fireEvent.click(findNatasa()); await screen.findByText("panel.presentHeader:1");
    await waitFor(() => expect(screen.getByRole("button", { name: /Nataša/ })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: /Nataša/ }));
    expect(onDelete).toHaveBeenCalledOnce(); expect(api.manualAdd).toHaveBeenCalledTimes(1);
  });

  it("shows an accepted buffered QR as present without submitting another manual add", async () => {
    api.getSessionRoster.mockResolvedValue({ data: [{ student: students[129], recordedAt: "2026-10-19T12:00:00Z" }] });
    mount(); selectSession(); await screen.findByText("panel.presentHeader:1");
    expect(findNatasa()).toBeDisabled(); expect(onAdd).not.toHaveBeenCalled();
  });

  it("shows a read failure and offers retry instead of labelling everyone absent", async () => {
    api.getBySession.mockRejectedValue(new Error("offline"));
    mount(); selectSession(); await screen.findByRole("alert");
    expect(screen.queryByText("panel.presentHeader:0")).not.toBeInTheDocument();
    api.getBySession.mockResolvedValue({ data: [record(students[0])] });
    fireEvent.click(screen.getByRole("button", { name: "panel.retry" }));
    await screen.findByText("panel.presentHeader:1");
  });

  it("lists a term once with its co-assistants and clears it when the type changes", async () => {
    mount();
    expect(screen.getByRole("option", { name: /filters\.sessionNumber:1 · Ana Prva, Boris Drugi/ })).toBeInTheDocument();
    selectSession(); await screen.findByText("panel.presentHeader:0");
    // Manual entries default to the signed-in assistant's realization; the other stays selectable.
    expect(screen.getByLabelText("panel.targetLabel")).toHaveValue("1");
    expect(screen.getByRole("option", { name: /Boris Drugi.*19\.10\.26/ })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("qr.page.typeLabel"), { target: { value: "Predavanja" } });
    expect(screen.getByLabelText("qr.page.numberLabel")).toHaveValue("");
    expect(screen.queryByText("panel.presentHeader:0")).not.toBeInTheDocument();
  });

  it("counts a student seen by the co-assistant as present for the term", async () => {
    api.getBySession.mockImplementation(async (sessionId: number) => ({ data: sessionId === 2 ? [record(students[0], sessions[1])] : [] }));
    mount(); selectSession();
    await screen.findByText("panel.presentHeader:1");
    expect(screen.getByText("panel.absentHeader:130")).toBeInTheDocument();
  });

  it("records manual entries into the signed-in assistant's realization", async () => {
    mount(); selectSession(); await screen.findByText("panel.presentHeader:0");
    fireEvent.click(findNatasa());
    await waitFor(() => expect(onAdd).toHaveBeenCalledWith(130, 1));
  });

  it("leaves closed terms idle until explicitly refreshed", async () => {
    vi.useFakeTimers(); focusManager.setFocused(true);
    mount(); selectSession();
    await act(async () => { await vi.advanceTimersByTimeAsync(50); });
    expect(api.getBySession).toHaveBeenCalledTimes(2);
    expect(api.getSessionRoster).toHaveBeenCalledTimes(2);
    expect(api.getSessionBuffer).toHaveBeenCalledTimes(1);
    await act(async () => { await vi.advanceTimersByTimeAsync(120_000); });
    expect(api.getBySession).toHaveBeenCalledTimes(2);
    expect(api.getSessionRoster).toHaveBeenCalledTimes(2);
    expect(api.getSessionBuffer).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "common.refresh" }));
    await act(async () => { await vi.advanceTimersByTimeAsync(50); });
    expect(api.getBySession).toHaveBeenCalledTimes(4);
    expect(api.getSessionRoster).toHaveBeenCalledTimes(4);
    expect(api.getSessionBuffer).toHaveBeenCalledTimes(2);
  });

  it("keeps live realizations refreshing and stops after expiry", async () => {
    vi.useFakeTimers(); focusManager.setFocused(true);
    const live = { ...sessions[0], isActive: true, qrExpiresAt: new Date(Date.now() + 25_000).toISOString() };
    mount(false, [live, sessions[1]]); selectSession();
    await act(async () => { await vi.advanceTimersByTimeAsync(21_000); });
    expect(api.getBySession.mock.calls.filter(([id]) => id === 1)).toHaveLength(3);
    expect(api.getBySession.mock.calls.filter(([id]) => id === 2)).toHaveLength(1);
    await act(async () => { await vi.advanceTimersByTimeAsync(20_000); });
    const calls = api.getBySession.mock.calls.length;
    await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
    expect(api.getBySession).toHaveBeenCalledTimes(calls);
  });

  it("keeps a closed term refreshing until accepted buffered scans are committed", async () => {
    vi.useFakeTimers(); focusManager.setFocused(true);
    let saved = false;
    api.getBySession.mockImplementation(async () => ({ data: saved ? [record(students[0])] : [] }));
    api.getSessionRoster.mockResolvedValue({ data: [{ student: students[0], recordedAt: "2026-10-19T12:00:00Z" }] });
    api.getSessionBuffer.mockImplementation(async () => ({ data: { pending: saved ? 0 : 1, cacheAvailable: true } }));
    mount(); selectSession();
    await act(async () => { await vi.advanceTimersByTimeAsync(21_000); });
    expect(api.getBySession.mock.calls.length).toBeGreaterThan(2);
    saved = true;
    await act(async () => { await vi.advanceTimersByTimeAsync(21_000); });
    const calls = api.getBySession.mock.calls.length;
    await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
    expect(api.getBySession).toHaveBeenCalledTimes(calls);
    expect(screen.getByText("panel.presentHeader:1")).toBeInTheDocument();
  });
});
