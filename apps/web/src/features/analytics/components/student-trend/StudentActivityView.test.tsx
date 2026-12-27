import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StudentActivityView } from "./StudentActivityView";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
  initReactI18next: { type: "3rdParty", init: () => {} },
}));

vi.mock("../../../../shared/hooks/useDebounce", () => ({ useDebounce: <T,>(value: T) => value }));

const mika = { id: 100, firstName: "Mika", lastName: "Mikic", smer: "WrongMajor", indexNumber: 5, enrollmentYear: 2001, email: "mika@example.com" };
const pera = { id: 101, firstName: "Pera", lastName: "Peric", smer: "CS", indexNumber: 6, enrollmentYear: 2025, email: "pera@example.com" };

vi.mock("../../../students", () => ({
  useStudents: () => ({ data: { data: [mika], total: 1, totalPages: 1 }, isLoading: false }),
  useStudentFilterOptions: () => ({ data: { smerOptions: ["CS", "SE"], enrollmentYearOptions: [2025, 2024] } }),
}));

vi.mock("../../../subjects", () => ({
  useMySubjects: () => ({
    data: [
      { id: 1, name: "Algorithms", academicYear: "2024/25" },
      { id: 2, name: "Databases", academicYear: "2024/25" },
    ],
    isLoading: false,
  }),
  useSubjectStudents: () => ({ data: [{ student: mika }, { student: pera }], isLoading: false }),
}));

vi.mock("./SubjectDataFetcher", () => ({
  SubjectDataFetcher: ({ subject }: { subject: { name: string } }) => <div>card:{subject.name}</div>,
}));

describe("StudentActivityView", () => {
  it("offers the register's majors and years, and lists a chosen subject's whole enrolment", () => {
    render(<StudentActivityView />);
    const selects = screen.getAllByRole("combobox");

    fireEvent.click(selects[0]);
    expect(screen.getByRole("listbox").textContent).toContain("CS");
    expect(screen.getByRole("listbox").textContent).not.toContain("WrongMajor");
    fireEvent.keyDown(screen.getByRole("listbox"), { key: "Escape" });

    fireEvent.click(selects[1]);
    expect(screen.getByRole("listbox").textContent).toContain("2025");
    expect(screen.getByRole("listbox").textContent).not.toContain("2001");
    fireEvent.keyDown(screen.getByRole("listbox"), { key: "Escape" });

    expect(screen.queryByRole("button", { name: /Peric/ })).toBeNull();
    // The first student is already open.
    expect(screen.getByRole("button", { name: /Mikic/ })).toHaveAttribute("aria-current", "true");
    expect(screen.getByText("card:Algorithms")).toBeInTheDocument();
    expect(screen.getByText("card:Databases")).toBeInTheDocument();

    fireEvent.click(selects[2]);
    fireEvent.click(screen.getByRole("option", { name: /Databases/ }));

    expect(screen.getByRole("button", { name: /Peric/ })).toBeInTheDocument();
    expect(screen.queryByText("card:Algorithms")).toBeNull();
    expect(screen.getByText("card:Databases")).toBeInTheDocument();
  });
});
