import { act, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Subject } from "../../../../shared/models/Subject";
import { readSwitcher, setActiveSubjectId } from "../../../subject-switcher/store";
import { SubjectSelector } from "./SubjectSelector";

const { useMySubjects, useEnrolledSubjects } = vi.hoisted(() => ({
  useMySubjects: vi.fn(),
  useEnrolledSubjects: vi.fn(),
}));

vi.mock("../../../../features/subjects", () => ({ useMySubjects, useEnrolledSubjects }));
vi.mock("../../../../i18n/useNamespace", () => ({ useNamespace: () => ({ t: (key: string) => key }) }));
const subjects: Subject[] = [
  { id: 1, name: "Matematika", code: "MAT", academicYear: "2025/26", sortOrder: 2, absenceThreshold: 3, sessionTypeLimits: {}, weeklyHours: {}, studyProgramId: null, minAttendancePct: null, qrRotateIntervalSec: null, isActive: true, allowSelfEnrollment: false, smer: "", createdAt: "2026-01-01" },
  { id: 2, name: "Programiranje", code: "PRG", academicYear: "2025/26", sortOrder: 1, absenceThreshold: 3, sessionTypeLimits: {}, weeklyHours: {}, studyProgramId: null, minAttendancePct: null, qrRotateIntervalSec: null, isActive: true, allowSelfEnrollment: false, smer: "", createdAt: "2026-01-01" },
];

describe("SubjectSelector with the top bar switcher", () => {
  beforeEach(() => {
    useMySubjects.mockReturnValue({ data: subjects, isLoading: false });
    useEnrolledSubjects.mockReturnValue({ data: subjects, isLoading: false });
  });

  it("starts from the chosen subject and follows a later choice", async () => {
    setActiveSubjectId(2);
    const onChange = vi.fn();
    render(<SubjectSelector role="assistant" value={null} onChange={onChange} />);

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(2));
    expect(readSwitcher().choices?.map((s) => s.id)).toEqual([2, 1]);
    act(() => setActiveSubjectId(1));
    expect(onChange).toHaveBeenLastCalledWith(1);
  });

  it("falls back to the first sorted subject and keeps the stored choice", async () => {
    setActiveSubjectId(999);
    const onChange = vi.fn();
    const { unmount } = render(<SubjectSelector role="student" value={null} onChange={onChange} />);

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(2));
    expect(localStorage.getItem("tapiz:active-subject")).toBe("999");
    unmount();
    expect(readSwitcher().choices).toBeNull();
  });
});
