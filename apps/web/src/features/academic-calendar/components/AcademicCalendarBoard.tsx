import { useMemo, useRef, useState } from "react";
import {
  ActionMenu,
  Button,
  CalendarMonth,
  CalendarWeek,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Edit,
  EmptyState,
  FileUpload,
  Gear,
  Palette,
  Plus,
  Printer,
  Table,
  SegmentedTabs,
  Surface,
  Trash,
} from "@tapizlabs/ui";
import type {
  AcademicCalendarBlackout,
  AcademicCalendarCategory,
  AcademicCalendarCopy,
  AcademicCalendarData,
  AcademicCalendarPeriod,
  AcademicPeriodKind,
  ReleaseCalendarEntry,
} from "../types";

export interface AcademicCalendarBoardProps {
  data: AcademicCalendarData | null;
  releases: ReleaseCalendarEntry[];
  copy: AcademicCalendarCopy;
  academicYear: string;
  facultyName: string;
  isLoading?: boolean;
  canManage: boolean;
  onAcademicYearChange: (value: string) => void;
  onCreatePeriod: (date?: string) => void;
  onEditLegend: () => void;
  onImportCsv: (file: File) => void;
  onExportCsv: () => void;
  onExportPdf: () => void;
  onPrintPdf: () => void;
  onCopyPreviousYear: () => void;
  onEditPeriod: (item: AcademicCalendarPeriod) => void;
  onEditBlackout: (item: AcademicCalendarBlackout) => void;
  onUnscheduleRelease: (release: ReleaseCalendarEntry) => void;
}

export type CalendarEntry = {
  id: string;
  kind: AcademicPeriodKind;
  title: string;
  startsAt: string;
  endsAt: string;
  categoryKey?: string;
  period?: AcademicCalendarPeriod;
  blackout?: AcademicCalendarBlackout;
};

const DISPLAY_KINDS: AcademicPeriodKind[] = [
  "teaching",
  "non_working",
  "make_up",
  "exam",
  "important",
  "semester",
];
const KIND_PRIORITY: AcademicPeriodKind[] = [
  "non_working",
  "exam",
  "make_up",
  "important",
  "teaching",
  "semester",
  "term",
  "enrollment",
  "holiday",
  "custom",
];

const KIND_STYLES: Record<
  AcademicPeriodKind,
  { cell: string; dot: string; icon: string }
> = {
  semester: {
    cell: "border-primary-300/35 bg-primary-300/10",
    dot: "bg-primary-300",
    icon: "text-primary-300",
  },
  teaching: {
    cell: "border-border/65 bg-surface",
    dot: "bg-success",
    icon: "text-success",
  },
  non_working: {
    cell: "border-danger/35 bg-danger/10",
    dot: "bg-danger",
    icon: "text-danger",
  },
  make_up: {
    cell: "border-warn/40 bg-warn/10",
    dot: "bg-warn",
    icon: "text-warn",
  },
  exam: {
    cell: "border-info/40 bg-info/10",
    dot: "bg-info",
    icon: "text-info",
  },
  important: {
    cell: "border-accent/40 bg-accent/10",
    dot: "bg-accent",
    icon: "text-accent",
  },
  term: {
    cell: "border-border/65 bg-surface",
    dot: "bg-success",
    icon: "text-success",
  },
  enrollment: {
    cell: "border-accent/40 bg-accent/10",
    dot: "bg-accent",
    icon: "text-accent",
  },
  holiday: {
    cell: "border-danger/35 bg-danger/10",
    dot: "bg-danger",
    icon: "text-danger",
  },
  custom: {
    cell: "border-border/65 bg-surface-subtle",
    dot: "bg-txt-3",
    icon: "text-txt-3",
  },
};

function normalizedKind(kind: AcademicPeriodKind): AcademicPeriodKind {
  if (kind === "term") return "teaching";
  if (kind === "enrollment" || kind === "custom") return "important";
  if (kind === "holiday") return "non_working";
  return kind;
}

function isoDay(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function entriesForDay(entries: CalendarEntry[], day: Date): CalendarEntry[] {
  const value = isoDay(day);
  return entries
    .filter(
      (entry) =>
        value >= isoDay(entry.startsAt) && value <= isoDay(entry.endsAt),
    )
    .sort(
      (a, b) => KIND_PRIORITY.indexOf(a.kind) - KIND_PRIORITY.indexOf(b.kind),
    );
}

function academicYearStart(value: string): number {
  const parsed = Number(value.slice(0, 4));
  return Number.isInteger(parsed) ? parsed : new Date().getFullYear();
}

function shiftAcademicYear(value: string, amount: number): string {
  const start = academicYearStart(value) + amount;
  return `${start}/${start + 1}`;
}

function calendarWeeks(start: Date, end: Date): Date[][] {
  const first = new Date(start);
  first.setDate(first.getDate() - ((first.getDay() + 6) % 7));
  const last = new Date(end);
  last.setDate(last.getDate() + ((7 - last.getDay()) % 7));
  const weeks: Date[][] = [];
  for (
    let cursor = first;
    cursor <= last;
    cursor = new Date(
      cursor.getFullYear(),
      cursor.getMonth(),
      cursor.getDate() + 7,
      12,
    )
  ) {
    weeks.push(
      Array.from(
        { length: 7 },
        (_, index) =>
          new Date(
            cursor.getFullYear(),
            cursor.getMonth(),
            cursor.getDate() + index,
            12,
          ),
      ),
    );
  }
  return weeks;
}

function colorWithAlpha(color: string, alpha: string): string {
  return /^#[0-9a-f]{6}$/i.test(color) ? `${color}${alpha}` : color;
}

function localizedMonthYear(date: Date, copy: AcademicCalendarCopy): string {
  return `${copy.monthLabel(date.getMonth())} ${date.getFullYear()}`;
}

function CalendarDay({
  day,
  range,
  entries,
  categories,
  canManage,
  onCreate,
  onEdit,
}: {
  day: Date;
  range: { start: Date; end: Date };
  entries: CalendarEntry[];
  categories: AcademicCalendarCategory[];
  canManage: boolean;
  onCreate: (date: string) => void;
  onEdit: (entry: CalendarEntry) => void;
}) {
  const outsideRange = day < range.start || day > range.end;
  const matchingEntries = entriesForDay(entries, day);
  const dayEntries = matchingEntries.some((entry) => entry.kind !== "semester")
    ? matchingEntries.filter((entry) => entry.kind !== "semester")
    : matchingEntries;
  const primary = dayEntries[0];
  const isSunday = day.getDay() === 0;
  const style = primary
    ? KIND_STYLES[primary.kind].cell
    : isSunday
      ? "border-warn/20 bg-warn/[0.07]"
      : "border-border/45 bg-surface/85";
  const categoryColor = primary
    ? categories.find((category) => category.key === primary.categoryKey)?.color
    : undefined;
  const title = dayEntries.map((entry) => entry.title).join(" · ");
  return (
    <button
      type="button"
      className={`group relative min-h-10 rounded-lg border p-1.5 text-center transition duration-150 hover:z-10 hover:-translate-y-px hover:border-primary-300/55 hover:shadow-sm ${outsideRange ? "border-transparent bg-transparent text-txt-4 opacity-35" : style}`}
      style={
        categoryColor
          ? {
              borderColor: colorWithAlpha(categoryColor, "66"),
              backgroundColor: colorWithAlpha(categoryColor, "18"),
            }
          : undefined
      }
      title={title || undefined}
      onClick={() =>
        !outsideRange &&
        (primary ? onEdit(primary) : canManage && onCreate(isoDay(day)))
      }
      disabled={outsideRange || (!canManage && !primary)}
    >
      <span className="text-xs font-semibold text-txt-1">
        {day.getDate()}.{day.getMonth() + 1}.
      </span>
      {dayEntries.length > 1 ? (
        <span className="absolute bottom-1.5 left-1/2 flex -translate-x-1/2 gap-0.5">
          {dayEntries.slice(0, 3).map((entry) => {
            const color = categories.find(
              (category) => category.key === entry.categoryKey,
            )?.color;
            return (
              <span
                key={entry.id}
                className={`size-1 rounded-full ${color ? "" : KIND_STYLES[entry.kind].dot}`}
                style={color ? { backgroundColor: color } : undefined}
              />
            );
          })}
        </span>
      ) : null}
      {canManage ? (
        <Plus
          size={10}
          className="absolute bottom-1 right-1 text-primary-300 opacity-0 transition group-hover:opacity-100"
        />
      ) : null}
    </button>
  );
}

function WorkCalendarGrid({
  title,
  range,
  entries,
  categories,
  copy,
  canManage,
  onCreate,
  onEdit,
  onlyActiveDays = false,
}: {
  title: string;
  range: { start: Date; end: Date };
  entries: CalendarEntry[];
  categories: AcademicCalendarCategory[];
  copy: AcademicCalendarCopy;
  canManage: boolean;
  onCreate: (date: string) => void;
  onEdit: (entry: CalendarEntry) => void;
  onlyActiveDays?: boolean;
}) {
  return (
    <Surface
      radius="xl"
      className="relative overflow-hidden border-border/50 bg-surface/95 shadow-sm"
    >
      <CalendarMonth
        size={72}
        className="pointer-events-none absolute -right-3 -top-4 text-primary-300 opacity-[0.05]"
      />
      <div className="relative flex items-center justify-between px-4 pb-2 pt-4">
        <div className="flex items-center gap-2">
          <span className="h-5 w-1 rounded-full bg-primary-300" />
          <h2 className="text-sm font-semibold text-txt-1">{title}</h2>
        </div>
        <span className="rounded-full border border-border/45 bg-surface-subtle/60 px-2.5 py-1 text-xs font-medium text-txt-3">
          {localizedMonthYear(range.start, copy)}
          {" – "}
          {localizedMonthYear(range.end, copy)}
        </span>
      </div>
      <div className="mx-3 grid grid-cols-7 border-b border-border/35 px-1 pb-1 pt-2">
        {copy.weekdays.map((day) => (
          <span
            key={day}
            className="py-1 text-center text-3xs font-semibold uppercase tracking-wide text-txt-4"
          >
            {day}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1 p-3 pt-2">
        {calendarWeeks(range.start, range.end).flatMap((week, weekIndex) =>
          (onlyActiveDays
            ? week.filter((day) => entriesForDay(entries, day).length > 0)
            : week
          ).map((day, dayIndex) => (
            <CalendarDay
              key={`${weekIndex}-${dayIndex}`}
              day={day}
              range={range}
              entries={entries}
              categories={categories}
              canManage={canManage}
              onCreate={onCreate}
              onEdit={onEdit}
            />
          )),
        )}
      </div>
    </Surface>
  );
}

function SummaryCards({
  copy,
  entries,
}: {
  copy: AcademicCalendarCopy;
  entries: CalendarEntry[];
}) {
  const cards: Array<[string, AcademicPeriodKind]> = [
    [copy.summary.semesters, "semester"],
    [copy.summary.teaching, "teaching"],
    [copy.summary.nonWorking, "non_working"],
    [copy.summary.makeUp, "make_up"],
    [copy.summary.exams, "exam"],
    [copy.summary.important, "important"],
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {cards.map(([label, kind]) => {
        const count = entries.filter(
          (entry) => normalizedKind(entry.kind) === kind,
        ).length;
        return (
          <Surface
            key={kind}
            radius="xl"
            className="relative overflow-hidden p-4"
          >
            <CalendarMonth
              size={54}
              className={`pointer-events-none absolute -bottom-3 -right-2 opacity-[0.06] ${KIND_STYLES[kind].icon}`}
            />
            <div className="relative flex items-center gap-2">
              <span
                className={`size-2.5 rounded-full ${KIND_STYLES[kind].dot}`}
              />
              <span className="text-xs font-medium text-txt-3">{label}</span>
            </div>
            <p className="relative mt-3 text-2xl font-semibold text-txt-1">
              {count}
            </p>
          </Surface>
        );
      })}
    </div>
  );
}

function Legend({
  copy,
  categories,
  canManage,
  onEdit,
}: {
  copy: AcademicCalendarCopy;
  categories: AcademicCalendarCategory[];
  canManage: boolean;
  onEdit: () => void;
}) {
  const items =
    categories.length > 0
      ? categories
      : DISPLAY_KINDS.map((kind, index) => ({
          key: kind,
          label: copy.kindLabel(kind),
          color: "",
          sortOrder: index,
          isCustom: false,
          createdAt: null,
          updatedAt: null,
        }));
  return (
    <Surface radius="xl" className="relative overflow-hidden p-4">
      <Palette
        size={72}
        className="pointer-events-none absolute -bottom-4 right-5 text-primary-300 opacity-[0.05]"
      />
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Palette size={16} className="text-primary-300" />
            <h2 className="text-sm font-semibold text-txt-1">
              {copy.legendTitle}
            </h2>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
            {items.map((category) => (
              <span
                key={category.key}
                className="flex items-center gap-2 text-xs text-txt-3"
              >
                <span
                  className={`size-2.5 rounded-full ${category.color ? "" : (KIND_STYLES[category.key as AcademicPeriodKind]?.dot ?? "bg-txt-3")}`}
                  style={
                    category.color
                      ? { backgroundColor: category.color }
                      : undefined
                  }
                />
                {category.label}
              </span>
            ))}
          </div>
        </div>
        {canManage ? (
          <Button
            size="sm"
            variant="secondary"
            icon={<Edit size={14} />}
            onClick={onEdit}
          >
            {copy.editLegendLabel}
          </Button>
        ) : null}
      </div>
    </Surface>
  );
}

export function AcademicCalendarBoard({
  data,
  releases,
  copy,
  academicYear,
  facultyName,
  isLoading = false,
  canManage,
  onAcademicYearChange,
  onCreatePeriod,
  onEditLegend,
  onImportCsv,
  onExportCsv,
  onExportPdf,
  onPrintPdf,
  onCopyPreviousYear,
  onEditPeriod,
  onEditBlackout,
  onUnscheduleRelease,
}: AcademicCalendarBoardProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [activeCalendarView, setActiveCalendarView] = useState<
    "overview" | "exams"
  >("overview");
  const entries = useMemo<CalendarEntry[]>(
    () => [
      ...(data?.periods ?? []).map((period) => ({
        id: `period-${period.id}`,
        kind: normalizedKind(period.kind),
        categoryKey: period.categoryKey ?? period.kind,
        title: period.name,
        startsAt: period.startsAt,
        endsAt: period.endsAt,
        period,
      })),
      ...(data?.blackouts ?? []).map((blackout) => ({
        id: `blackout-${blackout.id}`,
        kind: "non_working" as const,
        title: blackout.name,
        startsAt: blackout.startsAt,
        endsAt: blackout.endsAt,
        blackout,
      })),
    ],
    [data],
  );
  const examEntries = useMemo(
    () => entries.filter((entry) => entry.kind === "exam"),
    [entries],
  );
  const startYear = academicYearStart(academicYear);
  const winterRange = {
    start: new Date(startYear, 8, 1, 12),
    end: new Date(startYear + 1, 2, 0, 12),
  };
  const summerRange = {
    start: new Date(startYear + 1, 2, 1, 12),
    end: new Date(startYear + 1, 6, 31, 12),
  };
  const examRange = useMemo(() => {
    const dates = examEntries.flatMap((entry) => [
      new Date(entry.startsAt),
      new Date(entry.endsAt),
    ]);
    const validDates = dates.filter((date) => !Number.isNaN(date.getTime()));

    if (validDates.length === 0) {
      return {
        start: new Date(startYear + 1, 7, 1, 12),
        end: new Date(startYear + 1, 8, 30, 12),
      };
    }

    return {
      start: new Date(Math.min(...validDates.map((date) => date.getTime()))),
      end: new Date(Math.max(...validDates.map((date) => date.getTime()))),
    };
  }, [examEntries, startYear]);
  const editEntry = (entry: CalendarEntry) =>
    entry.period
      ? onEditPeriod(entry.period)
      : entry.blackout && onEditBlackout(entry.blackout);

  return (
    <div className="space-y-4">
      <Surface radius="xl" className="relative overflow-hidden p-4">
        <CalendarMonth
          size={88}
          className="pointer-events-none absolute -bottom-5 right-8 text-primary-300 opacity-[0.05]"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary-300">
              {copy.facultyCalendarLabel}
            </p>
            <p className="mt-1 text-base font-semibold text-txt-1">
              {facultyName}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={<ChevronLeft size={14} />}
              aria-label={copy.previousYearLabel}
              onClick={() =>
                onAcademicYearChange(shiftAcademicYear(academicYear, -1))
              }
            />
            <span className="min-w-28 text-center text-sm font-semibold text-txt-1">
              {academicYear}
            </span>
            <Button
              size="sm"
              variant="secondary"
              icon={<ChevronRight size={14} />}
              aria-label={copy.nextYearLabel}
              onClick={() =>
                onAcademicYearChange(shiftAcademicYear(academicYear, 1))
              }
            />
            {canManage ? (
              <ActionMenu
                label={copy.actionsLabel}
                icon={<Gear size={14} />}
                buttonVariant="secondary"
                buttonSize="sm"
                items={[
                  {
                    key: "import",
                    label: copy.importCsvLabel,
                    icon: <FileUpload size={14} />,
                    onSelect: () => fileInput.current?.click(),
                  },
                  {
                    key: "copy",
                    label: copy.copyPreviousLabel,
                    icon: <Download size={14} />,
                    onSelect: onCopyPreviousYear,
                  },
                  {
                    key: "csv",
                    label: copy.exportCsvLabel,
                    icon: <Download size={14} />,
                    onSelect: onExportCsv,
                  },
                  {
                    key: "pdf",
                    label: copy.exportPdfLabel,
                    icon: <Download size={14} />,
                    onSelect: onExportPdf,
                  },
                  {
                    key: "print",
                    label: copy.printPdfLabel,
                    icon: <Printer size={14} />,
                    onSelect: onPrintPdf,
                  },
                ]}
              />
            ) : (
              <Button
                size="sm"
                variant="secondary"
                icon={<Download size={14} />}
                onClick={onExportPdf}
              >
                {copy.exportPdfLabel}
              </Button>
            )}
            <input
              ref={fileInput}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) onImportCsv(file);
                event.target.value = "";
              }}
            />
          </div>
        </div>
      </Surface>

      <SummaryCards copy={copy} entries={entries} />
      <Legend
        copy={copy}
        categories={data?.categories ?? []}
        canManage={canManage}
        onEdit={onEditLegend}
      />

      <SegmentedTabs
        activeId={activeCalendarView}
        onChange={(value) =>
          setActiveCalendarView(value as "overview" | "exams")
        }
        items={[
          {
            id: "overview",
            label: copy.overviewViewLabel,
            icon: <CalendarWeek size={15} />,
          },
          {
            id: "exams",
            label: copy.examViewLabel,
            icon: <Table size={15} />,
          },
        ]}
        className="w-full sm:w-fit"
        buttonClassName="min-w-36 justify-center"
      />

      {isLoading ? (
        <Surface radius="xl" className="p-8">
          <EmptyState size="compact" glyph="schedule" message={copy.subtitle} />
        </Surface>
      ) : entries.length === 0 ? (
        <Surface radius="xl" className="relative overflow-hidden p-8">
          <CalendarMonth
            size={110}
            className="pointer-events-none absolute -bottom-8 -left-6 text-primary-300 opacity-[0.05]"
          />
          <EmptyState
            glyph="schedule"
            icon={<CalendarMonth size={26} />}
            title={copy.periodsEmpty}
            message={copy.emptyDescription}
          />
        </Surface>
      ) : activeCalendarView === "overview" ? (
        <div className="grid items-start gap-4 xl:grid-cols-2">
          <WorkCalendarGrid
            title={copy.winterSemesterLabel}
            range={winterRange}
            entries={entries}
            categories={data?.categories ?? []}
            copy={copy}
            canManage={canManage}
            onCreate={onCreatePeriod}
            onEdit={editEntry}
          />
          <WorkCalendarGrid
            title={copy.summerSemesterLabel}
            range={summerRange}
            entries={entries}
            categories={data?.categories ?? []}
            copy={copy}
            canManage={canManage}
            onCreate={onCreatePeriod}
            onEdit={editEntry}
          />
        </div>
      ) : examEntries.length === 0 ? (
        <Surface radius="xl" className="relative overflow-hidden p-8">
          <CalendarMonth
            size={110}
            className="pointer-events-none absolute -bottom-8 -left-6 text-primary-300 opacity-[0.05]"
          />
          <EmptyState
            glyph="schedule"
            icon={<CalendarMonth size={26} />}
            title={copy.periodsEmpty}
            message={copy.emptyDescription}
          />
        </Surface>
      ) : (
        <div className="max-w-[calc(50%-0.5rem)] max-xl:max-w-none">
          <WorkCalendarGrid
            title={copy.summary.exams}
            range={examRange}
            entries={examEntries}
            categories={data?.categories ?? []}
            copy={copy}
            canManage={canManage}
            onCreate={onCreatePeriod}
            onEdit={editEntry}
            onlyActiveDays
          />
        </div>
      )}

      {releases.length > 0 ? (
        <Surface radius="xl" className="p-4">
          <div className="flex items-center gap-2">
            <Clock size={16} className="text-primary-300" />
            <h2 className="text-sm font-semibold text-txt-1">
              {copy.releasesTitle}
            </h2>
          </div>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {releases.map((release) => (
              <Surface
                key={release.id}
                radius="lg"
                className="flex items-center justify-between gap-3 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-txt-1">
                    {release.title}
                  </p>
                  <p className="mt-1 text-xs text-txt-3">
                    {copy.releaseTypeLabel(release.contentType)}
                  </p>
                </div>
                {canManage ? (
                  <Button
                    size="xs"
                    variant="ghost"
                    icon={<Trash size={12} />}
                    aria-label={copy.removeLabel}
                    onClick={() => onUnscheduleRelease(release)}
                  />
                ) : null}
              </Surface>
            ))}
          </div>
        </Surface>
      ) : null}
    </div>
  );
}
