import { dateLocale, isoToLocalDatetimeInput, localDatetimeToIso } from "../../../../../utils/date";
import type { PracticalActivityDetailDto } from "../../../models/PracticalActivity";
import type { ActivityFormState } from "./types";

export function formatDate(value: string | null) {
  if (!value) return "-";
  return new Date(value).toLocaleString(dateLocale(), {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function emptyActivityForm(): ActivityFormState {
  return {
    title: "",
    activityType: "kolokvijum",
    description: "",
    visibleFrom: "",
    uploadsOpenAt: "",
    uploadsCloseAt: "",
    maxFileSizeMb: "10",
    allowedMimeTypes: [],
  };
}

export function formFromDetail(detail: PracticalActivityDetailDto): ActivityFormState {
  return {
    title: detail.title,
    activityType: detail.activityType,
    description: detail.description,
    visibleFrom: isoToLocalDatetimeInput(detail.visibleFrom),
    uploadsOpenAt: isoToLocalDatetimeInput(detail.uploadsOpenAt),
    uploadsCloseAt: isoToLocalDatetimeInput(detail.uploadsCloseAt),
    maxFileSizeMb: String(detail.maxFileSizeMb),
    allowedMimeTypes: detail.allowedMimeTypes,
  };
}

export function toActivityPayload(form: ActivityFormState) {
  return {
    title: form.title,
    activityType: form.activityType,
    description: form.description,
    visibleFrom: localDatetimeToIso(form.visibleFrom),
    uploadsOpenAt: localDatetimeToIso(form.uploadsOpenAt),
    uploadsCloseAt: localDatetimeToIso(form.uploadsCloseAt),
    maxFileSizeMb: parseInt(form.maxFileSizeMb, 10) || 10,
    allowedMimeTypes: form.allowedMimeTypes,
  };
}
