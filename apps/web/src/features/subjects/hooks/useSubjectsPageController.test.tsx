import { renderHook, act } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

const showToast = vi.fn();
const setQueryData = vi.fn();
const invalidateQueries = vi.fn();
const activateMutate = vi.fn();
const deactivateMutate = vi.fn();
const unenrollAsync = vi.fn();

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({
    setQueryData,
    invalidateQueries,
  }),
}));

vi.mock("../../../shared/hooks/useToast", () => ({
  useToast: () => ({ showToast }),
}));

vi.mock("../../../shared/hooks/useDebounce", () => ({
  useDebounce: <T,>(value: T) => value,
}));

vi.mock("./useSubjectForm", () => ({
  useSubjectForm: () => ({ reset: vi.fn() }),
}));

vi.mock("./useSubjectQueries", () => ({
  useMySubjects: () => ({ data: [{ id: 1, name: "Math", sortOrder: 0 }], isLoading: false }),
  useInactiveSubjects: () => ({ data: [], isLoading: false }),
  useActivateSubject: () => ({ mutate: activateMutate }),
  useDeactivateSubject: () => ({ mutate: deactivateMutate }),
  useUnenrollStudent: () => ({ mutate: vi.fn(), mutateAsync: unenrollAsync }),
  useSubjectStudents: () => ({ data: [], isLoading: false }),
  useAvailableStudents: () => ({ data: { data: [], total: 0, totalPages: 1 }, isLoading: false }),
}));

vi.mock("../services", () => ({
  subjectService: {
    getStudents: vi.fn(),
    reorder: vi.fn(),
    enrollStudentBulk: vi.fn(),
    update: vi.fn(),
  },
}));

import { useSubjectsPageController } from "./useSubjectsPageController";

describe("useSubjectsPageController", () => {
  beforeEach(() => {
    showToast.mockReset();
    setQueryData.mockReset();
    invalidateQueries.mockReset();
    activateMutate.mockReset();
    deactivateMutate.mockReset();
    unenrollAsync.mockReset();
  });

  it("finishes a batch removal and reports the students that failed", async () => {
    unenrollAsync.mockImplementation(({ studentId }) => (studentId === 2 ? Promise.reject(new Error("boom")) : Promise.resolve()));

    const { result } = renderHook(() => useSubjectsPageController());

    act(() => {
      result.current.selectSubject({ id: 1, name: "Math" } as never);
    });

    await act(async () => {
      await result.current.handleBatchUnenroll([1, 2, 3]);
    });

    expect(unenrollAsync).toHaveBeenCalledTimes(3);
    expect(result.current.batchUnenrollLoading).toBe(false);
    expect(showToast).toHaveBeenCalledWith("toasts.bulkUnenrolledPartial", false);
  });

  it("uses the activation error fallback toast instead of the success message", () => {
    activateMutate.mockImplementation((_subjectId, options) => {
      options?.onError?.(new Error("boom"));
    });

    const { result } = renderHook(() => useSubjectsPageController());

    act(() => {
      result.current.setConfirmActivate({ id: 1, name: "Math" } as never);
    });

    act(() => {
      result.current.handleActivate();
    });

    expect(showToast).toHaveBeenCalledWith("toasts.activateError", false);
  });

  it("uses the deactivation error fallback toast instead of the success message", () => {
    deactivateMutate.mockImplementation((_subjectId, options) => {
      options?.onError?.(new Error("boom"));
    });

    const { result } = renderHook(() => useSubjectsPageController());

    act(() => {
      result.current.setConfirmDeactivate({ id: 1, name: "Math" } as never);
    });

    act(() => {
      result.current.handleDeactivate();
    });

    expect(showToast).toHaveBeenCalledWith("toasts.deactivateError", false);
  });
});
