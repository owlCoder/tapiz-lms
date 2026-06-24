import { renderHook, act } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

const showToast = vi.fn();
const setQueryData = vi.fn();
const invalidateQueries = vi.fn();
const activateMutate = vi.fn();
const deactivateMutate = vi.fn();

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
  useEnrollStudent: () => ({ mutate: vi.fn() }),
  useUnenrollStudent: () => ({ mutate: vi.fn() }),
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
