import { fireEvent, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Subject } from "../../../../shared/models/Subject";
import { SubjectSelector } from "./SubjectSelector";

const { useMySubjects, useEnrolledSubjects, usePlan } = vi.hoisted(() => ({
  useMySubjects: vi.fn(),
  useEnrolledSubjects: vi.fn(),
  usePlan: vi.fn(),
}));

vi.mock("../../../../features/subjects", () => ({ useMySubjects, useEnrolledSubjects }));
vi.mock("../../../../features/plan", () => ({ usePlan }));
vi.mock("../../../../i18n/useNamespace", () => ({ useNamespace: () => ({ t: (key: string) => key }) }));
vi.mock("../../shared/SubjectPicker", () => ({
  SubjectPicker: ({ subjects, selectedId, onSelect }: { subjects: Subject[]; selectedId: number | null; onSelect: (id: number) => void }) => (
    <div>
      <output data-testid="selected-subject">{selectedId ?? ""}</output>
      {subjects.map((subject) => (
        <button key={subject.id} type="button" onClick={() => onSelect(subject.id)}>{subject.name}</button>
      ))}
    </div>
  ),
}));

const subjects: Subject[] = [
  { id: 1, name: "Matematika", code: "MAT", academicYear: "2025/26", sortOrder: 2, absenceThreshold: 3, sessionTypeLimits: {}, weeklyHours: {}, studyProgramId: null, minAttendancePct: null, qrRotateIntervalSec: null, isActive: true, allowSelfEnrollment: false, smer: "", createdAt: "2026-01-01" },
  { id: 2, name: "Programiranje", code: "PRG", academicYear: "2025/26", sortOrder: 1, absenceThreshold: 3, sessionTypeLimits: {}, weeklyHours: {}, studyProgramId: null, minAttendancePct: null, qrRotateIntervalSec: null, isActive: true, allowSelfEnrollment: false, smer: "", createdAt: "2026-01-01" },
];

describe("SubjectSelector persistence", () => {
  beforeEach(() => {
    localStorage.clear();
    usePlan.mockReturnValue({ isStarter: false });
    useMySubjects.mockReturnValue({ data: subjects, isLoading: false });
    useEnrolledSubjects.mockReturnValue({ data: subjects, isLoading: false });
  });

  it("restores a valid role-specific subject and persists a later choice", async () => {
    localStorage.setItem("tapiz:selected-subject:assistant", "2");
    const onChange = vi.fn();
    const { getByRole } = render(<SubjectSelector role="assistant" value={null} onChange={onChange} />);

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(2));
    fireEvent.click(getByRole("button", { name: "Matematika" }));
    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(localStorage.getItem("tapiz:selected-subject:assistant")).toBe("1");
  });

  it("falls back to the first sorted subject when the stored subject is unavailable", async () => {
    localStorage.setItem("tapiz:selected-subject:student", "999");
    const onChange = vi.fn();
    render(<SubjectSelector role="student" value={null} onChange={onChange} />);

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(2));
    expect(localStorage.getItem("tapiz:selected-subject:student")).toBe("2");
  });
});
