import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import StudentTrendPage from "./StudentTrendPage";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
  initReactI18next: { type: "3rdParty", init: () => {} },
}));

vi.mock("../../../shared/hooks/useDebounce", () => ({
  useDebounce: <T,>(value: T) => value,
}));

vi.mock("@tapizlabs/ui", async () => {
  const actual = await vi.importActual<typeof import("@tapizlabs/ui")>("@tapizlabs/ui");
  return {
    ...actual,
    PageHeader: ({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) => (
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
        {action}
      </div>
    ),
    InfoBanner: ({ text }: { text: string }) => <div>{text}</div>,
    User: () => <span>user-icon</span>,
    Book: () => <span>book-icon</span>,
    Search: () => <span>search-icon</span>,
    X: () => <span>x-icon</span>,
  };
});

vi.mock("../../../shared/components/layout/avatar/UserInitialsAvatar", () => ({
  UserInitialsAvatar: () => <div>avatar</div>,
}));

vi.mock("../../../shared/components/ui/skeleton/StudentsTrendSkeleton", () => ({
  SkeletonStudentsTrendPage: () => <div>loading</div>,
}));

vi.mock("../../../features/plan", () => ({
  PlanGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));


vi.mock("../../../features/students", () => ({
  useStudents: () => ({
    data: {
      data: [
        {
          id: 100,
          firstName: "Mika",
          lastName: "Mikic",
          smer: "WrongMajor",
          indexNumber: 5,
          enrollmentYear: 2001,
          email: "mika@example.com",
        },
      ],
      total: 1,
      totalPages: 1,
    },
    isLoading: false,
  }),
  useStudentFilterOptions: () => ({
    data: {
      smerOptions: ["CS", "SE"],
      enrollmentYearOptions: [2025, 2024],
    },
  }),
}));

vi.mock("../../../features/subjects", () => ({
  useMySubjects: () => ({
    data: [
      { id: 1, name: "Algorithms", academicYear: "2024/25" },
      { id: 2, name: "Databases", academicYear: "2024/25" },
    ],
    isLoading: false,
  }),
  useSubjectStudents: () => ({
    data: [{ student: { id: 100 } }],
    isLoading: false,
  }),
}));

vi.mock("../../../features/analytics", () => ({
  StudentPicker: ({
    students,
    selectedStudentId,
    onSelectStudent,
  }: {
    students: Array<{ id: number; firstName: string }>;
    selectedStudentId: number | null;
    onSelectStudent: (studentId: number) => void;
  }) => (
    <div>
      {students.map((student) => (
        <button key={student.id} type="button" onClick={() => onSelectStudent(student.id)}>
          {student.firstName}{selectedStudentId === student.id ? "-selected" : ""}
        </button>
      ))}
    </div>
  ),
  SubjectDataFetcher: ({ subject }: { subject: { name: string } }) => <div>card:{subject.name}</div>,
  StudentProgressSection: ({ subjectId, subjectName }: { subjectId: number; subjectName: string }) => (
    <div>progress:{subjectId}:{subjectName}</div>
  ),
}));

describe("StudentTrendPage", () => {
  it("uses filter-options data for select choices and renders only the selected subject cards", () => {
    render(<StudentTrendPage />);

    /*
     * The themed Select renders only the current value; its options exist once the listbox is
     * opened. So each choice list is asserted by opening it rather than by reading the trigger.
     */
    const selects = screen.getAllByRole("combobox");

    fireEvent.click(selects[0]);
    expect(screen.getByRole("listbox").textContent).toContain("CS");
    expect(screen.getByRole("listbox").textContent).not.toContain("WrongMajor");
    fireEvent.keyDown(screen.getByRole("listbox"), { key: "Escape" });

    fireEvent.click(selects[1]);
    expect(screen.getByRole("listbox").textContent).toContain("2025");
    expect(screen.getByRole("listbox").textContent).not.toContain("2001");
    fireEvent.keyDown(screen.getByRole("listbox"), { key: "Escape" });

    fireEvent.click(screen.getByRole("button", { name: "Mika" }));

    expect(screen.getByText("card:Algorithms")).toBeInTheDocument();
    expect(screen.getByText("card:Databases")).toBeInTheDocument();

    fireEvent.click(selects[2]);
    fireEvent.click(screen.getByRole("option", { name: /Databases/ }));
    fireEvent.click(screen.getByRole("button", { name: "Mika" }));

    expect(screen.getByText("progress:2:Databases")).toBeInTheDocument();
    expect(screen.queryByText("card:Algorithms")).toBeNull();
    expect(screen.getByText("card:Databases")).toBeInTheDocument();
  });
});


