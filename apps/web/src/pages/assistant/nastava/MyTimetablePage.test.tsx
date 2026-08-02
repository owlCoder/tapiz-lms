import { fireEvent, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MyTimetablePage from "./MyTimetablePage";

const { useMyTimetable, useMyTimetableForYear } = vi.hoisted(() => ({
  useMyTimetable: vi.fn(),
  useMyTimetableForYear: vi.fn(),
}));

vi.mock("../../../i18n/useNamespace", () => ({ useNamespace: () => ({ t: (key: string) => key }) }));
vi.mock("../../../features/auth/hooks/useAuth", () => ({ useAuth: () => ({ user: { facultyId: 7 } }) }));
vi.mock("../../../features/auth", () => ({ authService: { getStudyProgramsByFaculty: vi.fn().mockResolvedValue({ data: [{ id: 42, name: "Softversko inženjerstvo" }] }) } }));
vi.mock("../../../shared/hooks/useToast", () => ({ useToast: () => ({ showToast: vi.fn() }) }));
vi.mock("../../../features/admin", () => ({ adminInputClass: "", Field: ({ label, children }: { label: string; children: React.ReactNode }) => <label>{label}{children}</label> }));
vi.mock("../../../features/timetable", () => ({
  useMyTimetable,
  useMyTimetableForYear,
  ChangeRequestForm: () => null,
  WeeklyTimetableGrid: () => <div data-testid="timetable-grid" />,
}));
vi.mock("@tanstack/react-query", () => ({ useQuery: () => ({ data: [{ id: 42, name: "Softversko inženjerstvo" }] }) }));
vi.mock("@tapizlabs/ui", () => ({
  Button: ({ children, onClick, disabled, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => <button {...props} disabled={disabled} onClick={onClick}>{children}</button>,
  InfoBanner: ({ text }: { text: string }) => <div>{text}</div>,
  Select: (props: React.SelectHTMLAttributes<HTMLSelectElement>) => <select {...props} />,
  SidePanel: ({ isOpen, title, children, footer }: { isOpen: boolean; title: string; children: React.ReactNode; footer: React.ReactNode }) => isOpen ? <aside><h2>{title}</h2>{children}{footer}</aside> : null,
  SlidersHorizontal: () => null,
  Download: () => null,
  CalendarMonth: () => null,
  Check: () => null,
  RotateCcw: () => null,
  PageHeader: ({ title, subtitle, actions, aside }: { title: string; subtitle: string; actions: React.ReactNode; aside: React.ReactNode }) => <header><h1>{title}</h1><p>{subtitle}</p>{actions}{aside}</header>,
}));

describe("assistant timetable filters", () => {
  beforeEach(() => {
    useMyTimetable.mockReturnValue({ data: [], isLoading: false });
    useMyTimetableForYear.mockReturnValue({ data: [], isLoading: false });
  });

  it("uses a side-panel filter and sends program, semester and dropdown year", async () => {
    const { getByRole, getByLabelText } = render(<MyTimetablePage />);
    fireEvent.click(getByRole("button", { name: "myTimetable.filterAction" }));

    const program = getByLabelText("generate.studyProgramLabel") as HTMLSelectElement;
    const year = getByLabelText("generate.academicYearLabel") as HTMLSelectElement;
    expect(year.tagName).toBe("SELECT");
    fireEvent.change(program, { target: { value: "42" } });
    fireEvent.click(getByRole("button", { name: "3" }));
    fireEvent.click(getByRole("button", { name: "myTimetable.applyFilters" }));

    await waitFor(() => expect(useMyTimetable).toHaveBeenLastCalledWith(42, 3, year.value));
    expect(document.querySelector("aside")).toBeNull();
  });
});
