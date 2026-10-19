import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SessionAttendancePanel } from "./SessionAttendancePanel";
import { useAttendancePageActions } from "../../hooks/useAttendancePageActions";
import type { Session } from "../../../../shared/models/Session";
import type { Student } from "../../../../shared/models/Student";
import type { Attendance } from "../../../../shared/models/Attendance";

const api = vi.hoisted(() => ({ getBySession: vi.fn(), getSessionRoster: vi.fn(), manualAdd: vi.fn(), manualAddBulk: vi.fn() }));
vi.mock("@tapizlabs/sdk/attendance", () => ({ attendanceService: api }));
vi.mock("react-i18next", async importOriginal => ({ ...await importOriginal<typeof import("react-i18next")>(), useTranslation: () => ({ t: (key: string, options?: { count?: number; number?: number }) =>
  options?.count !== undefined ? `${key}:${options.count}` : options?.number !== undefined ? `${key}:${options.number}` : key }) }));
vi.mock("../../../../utils/date", () => ({ formatDate: () => "19.10.26" }));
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
function mount(withActions = false) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } }); clients.push(client);
  function Harness() {
    const actions = useAttendancePageActions({ subjectId: 7, t: translate as never, showToast: vi.fn(), resolveApiSuccess: () => "Saved" });
    return <SessionAttendancePanel sessions={sessions} enrolledStudents={students} onAdd={withActions ? actions.handleManualAdd : onAdd}
      onAddBulk={withActions ? actions.handleManualAddBulk : vi.fn()} onDeleteRequest={onDelete} />;
  }
  return render(<QueryClientProvider client={client}><Harness /></QueryClientProvider>);
}
function selectSession(id = 1) { fireEvent.change(screen.getByLabelText("qr.page.numberLabel"), { target: { value: String(id) } }); }
function findNatasa() { fireEvent.change(screen.getByLabelText("filters.searchPlaceholder"), { target: { value: "Nataša" } }); return screen.getByRole("button", { name: /Nataša/ }); }
beforeEach(() => { Object.values(api).forEach(fn => fn.mockReset()); onAdd.mockReset(); onDelete.mockReset();
  api.getBySession.mockResolvedValue({ data: [] }); api.getSessionRoster.mockResolvedValue({ data: [] }); });
afterEach(() => clients.splice(0).forEach(client => client.clear()));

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

  it("distinguishes co-assistants and clears the session when its type changes", async () => {
    mount();
    expect(screen.getByRole("option", { name: /Ana Prva.*19\.10\.26/ })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /Boris Drugi.*19\.10\.26/ })).toBeInTheDocument();
    selectSession(); await screen.findByText("panel.presentHeader:0");
    fireEvent.change(screen.getByLabelText("qr.page.typeLabel"), { target: { value: "Predavanja" } });
    expect(screen.getByLabelText("qr.page.numberLabel")).toHaveValue("");
    expect(screen.queryByText("panel.presentHeader:0")).not.toBeInTheDocument();
  });
});
