import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { releaseCalendarService } from "@tapizlabs/sdk/release-calendar";
import {
  Check,
  Clock,
  FormError,
  Input,
  Plus,
  Select,
  SidePanel,
  Textarea,
  X,
} from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { useManagedSubjects } from "../../../shared/hooks/useContentSourceCatalog";
import type {
  AcademicCalendarBlackout,
  AcademicCalendarCategory,
  AcademicCalendarCopy,
  AcademicCalendarPeriod,
  AcademicPeriodKind,
  CalendarScope,
  ReleaseCalendarEntry,
} from "../types";

type Action = "period" | "blackout" | "release";
type EditableItem = AcademicCalendarPeriod | AcademicCalendarBlackout | null;

interface Props {
  action: Action | null;
  editing: EditableItem;
  scope: CalendarScope;
  copy: AcademicCalendarCopy["modal"];
  common: Pick<AcademicCalendarCopy, "editLabel" | "addEntryLabel">;
  onClose: () => void;
  onCreatePeriod: (input: {
    scope: CalendarScope;
    academicYear: string;
    kind: AcademicPeriodKind;
    categoryKey?: string;
    name: string;
    startsAt: string;
    endsAt: string;
  }) => void;
  onUpdatePeriod: (
    id: number,
    input: {
      academicYear?: string;
      kind?: AcademicPeriodKind;
      categoryKey?: string;
      name?: string;
      startsAt?: string;
      endsAt?: string;
    },
  ) => void;
  onCreateBlackout: (input: {
    scope: CalendarScope;
    name: string;
    reason: string | null;
    startsAt: string;
    endsAt: string;
  }) => void;
  onUpdateBlackout: (
    id: number,
    input: {
      name?: string;
      reason?: string | null;
      startsAt?: string;
      endsAt?: string;
    },
  ) => void;
  onScheduleRelease: (input: {
    contentType: ReleaseCalendarEntry["contentType"];
    contentId: number;
    subjectId: number;
    title: string;
    releaseAt: string;
  }) => void;
  isPending?: boolean;
  error?: string | null;
  initialDate?: string;
  academicYear?: string;
  categories?: AcademicCalendarCategory[];
  initialCategoryKey?: string;
}

function dayStart(value: string) {
  return value ? new Date(`${value}T00:00:00`).toISOString() : "";
}
function dayEnd(value: string) {
  return value ? new Date(`${value}T23:59:59.999`).toISOString() : "";
}
function localDate(value: string | undefined) {
  return value ? value.slice(0, 10) : "";
}

export function AcademicCalendarActionModal({
  action,
  editing,
  scope,
  copy,
  common,
  onClose,
  onCreatePeriod,
  onUpdatePeriod,
  onCreateBlackout,
  onUpdateBlackout,
  onScheduleRelease,
  isPending = false,
  error = null,
  initialDate = "",
  academicYear: selectedAcademicYear = "",
  categories = [],
  initialCategoryKey = "semester",
}: Props) {
  const period = editing && "academicYear" in editing ? editing : null;
  const blackout = editing && "reason" in editing ? editing : null;
  const [name, setName] = useState(period?.name ?? blackout?.name ?? "");
  const [academicYear, setAcademicYear] = useState(
    period?.academicYear ?? selectedAcademicYear,
  );
  const [kind, setKind] = useState<AcademicPeriodKind>(
    period?.kind ??
      (initialCategoryKey in copy.kindOptions
        ? (initialCategoryKey as AcademicPeriodKind)
        : "custom"),
  );
  const [categoryKey, setCategoryKey] = useState(
    period?.categoryKey ?? period?.kind ?? initialCategoryKey,
  );
  const [startsAt, setStartsAt] = useState(
    localDate(period?.startsAt ?? blackout?.startsAt) || initialDate,
  );
  const [endsAt, setEndsAt] = useState(
    localDate(period?.endsAt ?? blackout?.endsAt) || initialDate,
  );
  const [reason, setReason] = useState(blackout?.reason ?? "");
  const [contentType, setContentType] =
    useState<ReleaseCalendarEntry["contentType"]>("material");
  const [contentId, setContentId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [releaseAt, setReleaseAt] = useState("");
  const releaseSubjects = useManagedSubjects(action === "release");
  const releaseSubjectId = Number(subjectId) || null;
  const releaseCatalog = useQuery({
    queryKey: ["release-calendar", "catalog", releaseSubjectId],
    enabled: action === "release" && releaseSubjectId !== null,
    queryFn: () =>
      releaseCalendarService
        .catalog(releaseSubjectId!)
        .then((response) => response.data),
  });
  const releaseOptions = useMemo(
    () =>
      (releaseCatalog.data ?? []).filter(
        (source) => source.contentType === contentType,
      ),
    [contentType, releaseCatalog.data],
  );

  const isEditing = Boolean(editing);
  const canSubmit = useMemo(
    () =>
      action === "release"
        ? Boolean(
            name.trim() &&
            Number(contentId) > 0 &&
            Number(subjectId) > 0 &&
            releaseAt,
          )
        : Boolean(
            name.trim() &&
            startsAt &&
            endsAt &&
            (action !== "period" || /^\d{4}[/-]\d{4}$/.test(academicYear)),
          ),
    [
      action,
      academicYear,
      contentId,
      endsAt,
      name,
      releaseAt,
      startsAt,
      subjectId,
    ],
  );

  const submit = () => {
    if (!canSubmit || !action) return;
    if (action === "period") {
      const input = {
        academicYear,
        kind,
        categoryKey,
        name: name.trim(),
        startsAt: dayStart(startsAt),
        endsAt: dayEnd(endsAt),
      };
      if (editing) onUpdatePeriod(editing.id, input);
      else onCreatePeriod({ scope, ...input });
    } else if (action === "blackout") {
      const input = {
        name: name.trim(),
        reason: reason.trim() || null,
        startsAt: dayStart(startsAt),
        endsAt: dayEnd(endsAt),
      };
      if (editing) onUpdateBlackout(editing.id, input);
      else onCreateBlackout({ scope, ...input });
    } else {
      onScheduleRelease({
        contentType,
        contentId: Number(contentId),
        subjectId: Number(subjectId),
        title: name.trim(),
        releaseAt: new Date(releaseAt).toISOString(),
      });
    }
  };

  const title =
    action === "period"
      ? isEditing
        ? `${common.editLabel}: ${copy.periodTitle}`
        : copy.periodTitle
      : action === "blackout"
        ? isEditing
          ? `${common.editLabel}: ${copy.blackoutTitle}`
          : copy.blackoutTitle
        : copy.releaseTitle;
  return (
    <SidePanel
      isOpen={action !== null}
      onClose={onClose}
      title={title}
      subtitle={isEditing ? common.editLabel : common.addEntryLabel}
      icon={
        action === "release" ? (
          <Clock size={18} />
        ) : isEditing ? (
          <Check size={18} />
        ) : (
          <Plus size={18} />
        )
      }
      closeLabel={copy.cancel}
      width="md"
      footer={
        <div className="flex gap-2">
          <Button
            type="button"
            fullWidth
            variant="primary"
            icon={<Check size={14} />}
            loading={isPending}
            disabled={!canSubmit}
            onClick={submit}
          >
            {copy.submit}
          </Button>
          <Button
            type="button"
            fullWidth
            variant="secondary"
            icon={<X size={14} />}
            onClick={onClose}
          >
            {copy.cancel}
          </Button>
        </div>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label className="block text-xs font-medium text-txt-2">
          {copy.name}
          <Input
            className="mt-1"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoFocus
          />
        </label>
        {action === "period" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-txt-2">
              {copy.academicYear}
              <Input
                className="mt-1"
                placeholder="2026/2027"
                value={academicYear}
                onChange={(event) => setAcademicYear(event.target.value)}
              />
            </label>
            <label className="block text-xs font-medium text-txt-2 sm:col-span-2">
              {copy.kind}
              <Select
                className="mt-1"
                value={categoryKey}
                onChange={(event) => {
                  const next = event.target.value;
                  setCategoryKey(next);
                  setKind(
                    next in copy.kindOptions
                      ? (next as AcademicPeriodKind)
                      : "custom",
                  );
                }}
              >
                {categories.length > 0
                  ? categories.map((category) => (
                      <option key={category.key} value={category.key}>
                        {category.label}
                      </option>
                    ))
                  : Object.entries(copy.kindOptions).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
              </Select>
            </label>
          </div>
        )}
        {action !== "release" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-txt-2">
              {categoryKey === "semester"
                ? copy.semesterStartsAt
                : copy.startsAt}
              <Input
                className="mt-1"
                type="date"
                value={startsAt}
                onChange={(event) => setStartsAt(event.target.value)}
              />
            </label>
            <label className="block text-xs font-medium text-txt-2">
              {categoryKey === "semester" ? copy.semesterEndsAt : copy.endsAt}
              <Input
                className="mt-1"
                type="date"
                value={endsAt}
                onChange={(event) => setEndsAt(event.target.value)}
              />
            </label>
          </div>
        )}
        {action === "blackout" && (
          <label className="block text-xs font-medium text-txt-2">
            {copy.reason}
            <Textarea
              className="mt-1"
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </label>
        )}
        {action === "release" && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-medium text-txt-2">
                {copy.subjectId}
                <Select
                  className="mt-1"
                  value={subjectId}
                  onChange={(event) => {
                    setSubjectId(event.target.value);
                    setContentId("");
                    setName("");
                  }}
                >
                  <option value="">—</option>
                  {(releaseSubjects.data ?? []).map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.code} · {subject.name}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="block text-xs font-medium text-txt-2">
                {copy.contentType}
                <Select
                  className="mt-1"
                  value={contentType}
                  onChange={(event) => {
                    setContentType(
                      event.target.value as ReleaseCalendarEntry["contentType"],
                    );
                    setContentId("");
                    setName("");
                  }}
                >
                  {Object.entries(copy.contentTypes).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </label>
            </div>
            <label className="block text-xs font-medium text-txt-2">
              {copy.contentId}
              <Select
                className="mt-1"
                value={contentId}
                disabled={!releaseSubjectId || releaseCatalog.isLoading}
                onChange={(event) => {
                  const nextId = event.target.value;
                  setContentId(nextId);
                  const selected = releaseOptions.find(
                    (source) => source.contentId === Number(nextId),
                  );
                  if (selected) setName(selected.title);
                }}
              >
                <option value="">—</option>
                {releaseOptions.map((source) => (
                  <option
                    key={`${source.contentType}:${source.contentId}`}
                    value={source.contentId}
                  >
                    {source.title}
                  </option>
                ))}
              </Select>
            </label>
            <label className="block text-xs font-medium text-txt-2">
              {copy.releaseAt}
              <Input
                className="mt-1"
                type="datetime-local"
                value={releaseAt}
                onChange={(event) => setReleaseAt(event.target.value)}
              />
            </label>
          </>
        )}
        <FormError message={error} />
      </form>
    </SidePanel>
  );
}
