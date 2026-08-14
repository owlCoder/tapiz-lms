import apiClient from "../../client/apiClient";
import { getTapizSdkConfig } from "../../config/sdkConfig";
export type AcademicCalendarScope = {
  type: "university" | "faculty";
  id: number;
};
export type AcademicCalendarPeriodKind =
  | "semester"
  | "teaching"
  | "non_working"
  | "make_up"
  | "exam"
  | "important"
  | "term"
  | "enrollment"
  | "holiday"
  | "custom";
export type AcademicCalendarPeriod = {
  id: number;
  scope: AcademicCalendarScope;
  academicYear: string;
  kind: AcademicCalendarPeriodKind;
  categoryKey: string;
  name: string;
  startsAt: string;
  endsAt: string;
  createdAt: string;
  updatedAt: string;
};
export type AcademicCalendarBlackout = {
  id: number;
  scope: AcademicCalendarScope;
  name: string;
  reason: string | null;
  startsAt: string;
  endsAt: string;
  createdAt: string;
  updatedAt: string;
};
export type AcademicCalendarCategory = {
  key: string;
  label: string;
  color: string;
  sortOrder: number;
  isCustom: boolean;
  createdAt: string | null;
  updatedAt: string | null;
};
export type AcademicCalendar = {
  scope: AcademicCalendarScope;
  periods: AcademicCalendarPeriod[];
  blackouts: AcademicCalendarBlackout[];
  categories: AcademicCalendarCategory[];
};
export type AcademicCalendarCategoryInput = {
  facultyId: number;
  key: string;
  label: string;
  color: string;
  sortOrder: number;
};
export type AcademicCalendarCsvImport = {
  facultyId: number;
  academicYear: string;
  csv: string;
};
export const academicCalendarService = {
  list: (
    scope: AcademicCalendarScope,
    range?: { startsAt?: string; endsAt?: string; academicYear?: string },
  ) =>
    apiClient.get<AcademicCalendar>("/academic-calendar", {
      params: {
        [scope.type === "faculty" ? "facultyId" : "universityId"]: scope.id,
        ...range,
      },
    }),
  createPeriod: (
    input: Omit<
      AcademicCalendarPeriod,
      "id" | "createdAt" | "updatedAt" | "categoryKey"
    > & { categoryKey?: string },
  ) =>
    apiClient.post<AcademicCalendarPeriod>("/academic-calendar/periods", input),
  updatePeriod: (
    id: number,
    input: Partial<
      Omit<AcademicCalendarPeriod, "id" | "scope" | "createdAt" | "updatedAt">
    >,
  ) =>
    apiClient.patch<AcademicCalendarPeriod>(
      `/academic-calendar/periods/${id}`,
      input,
    ),
  deletePeriod: (id: number) =>
    apiClient.delete<{ ok: true }>(`/academic-calendar/periods/${id}`),
  createBlackout: (
    input: Omit<AcademicCalendarBlackout, "id" | "createdAt" | "updatedAt">,
  ) =>
    apiClient.post<AcademicCalendarBlackout>(
      "/academic-calendar/blackouts",
      input,
    ),
  updateBlackout: (
    id: number,
    input: Partial<
      Omit<AcademicCalendarBlackout, "id" | "scope" | "createdAt" | "updatedAt">
    >,
  ) =>
    apiClient.patch<AcademicCalendarBlackout>(
      `/academic-calendar/blackouts/${id}`,
      input,
    ),
  deleteBlackout: (id: number) =>
    apiClient.delete<{ ok: true }>(`/academic-calendar/blackouts/${id}`),
  categories: (facultyId: number) =>
    apiClient.get<AcademicCalendarCategory[]>("/academic-calendar/categories", {
      params: { facultyId },
    }),
  createCategory: (input: AcademicCalendarCategoryInput) =>
    apiClient.post<AcademicCalendarCategory>(
      "/academic-calendar/categories",
      input,
    ),
  updateCategory: (
    key: string,
    facultyId: number,
    input: Partial<Omit<AcademicCalendarCategoryInput, "facultyId" | "key">>,
  ) =>
    apiClient.patch<AcademicCalendarCategory>(
      `/academic-calendar/categories/${encodeURIComponent(key)}`,
      input,
      { params: { facultyId } },
    ),
  deleteCategory: (key: string, facultyId: number) =>
    apiClient.delete<{ ok: true }>(
      `/academic-calendar/categories/${encodeURIComponent(key)}`,
      { params: { facultyId } },
    ),
  exportCsv: async (
    facultyId: number,
    academicYear: string,
    fileName = `akademski-kalendar-${academicYear.replace("/", "-")}.csv`,
  ) => {
    const response = await apiClient.get<Blob>(
      "/academic-calendar/export.csv",
      { params: { facultyId, academicYear }, responseType: "blob" },
    );
    await getTapizSdkConfig().downloads.downloadBlob(response.data, fileName);
  },
  importCsv: (input: AcademicCalendarCsvImport) =>
    apiClient.post<AcademicCalendar>("/academic-calendar/import.csv", input),
  importCsvFile: async (facultyId: number, academicYear: string, file: Blob) =>
    apiClient.post<AcademicCalendar>("/academic-calendar/import.csv", {
      facultyId,
      academicYear,
      csv: await file.text(),
    }),
  copyTemplate: (input: {
    facultyId: number;
    sourceAcademicYear: string;
    targetAcademicYear: string;
  }) =>
    apiClient.post<AcademicCalendar>("/academic-calendar/copy-template", input),
  fetchPdf: async (
    facultyId: number,
    academicYear: string,
    locale: "sr" | "sr-Cyrl" | "en" | "fr" | "hu" = "sr-Cyrl",
  ) => {
    const response = await apiClient.get<Blob>(
      "/academic-calendar/export.pdf",
      { params: { facultyId, academicYear, locale }, responseType: "blob" },
    );
    return response.data;
  },
  exportPdf: async (
    facultyId: number,
    academicYear: string,
    locale: "sr" | "sr-Cyrl" | "en" | "fr" | "hu" = "sr-Cyrl",
    fileName = `akademski-kalendar-${academicYear.replace("/", "-")}.pdf`,
  ) => {
    const response = await apiClient.get<Blob>(
      "/academic-calendar/export.pdf",
      { params: { facultyId, academicYear, locale }, responseType: "blob" },
    );
    await getTapizSdkConfig().downloads.downloadBlob(response.data, fileName);
  },
};
