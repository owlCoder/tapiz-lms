import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import type { TimetableEntryDto } from "@tapizlabs/sdk/timetable";
import { resourceBookingService } from "@tapizlabs/sdk/resource-booking";
import { facultyManagerService, type FMAssistantRow, type FMDepartmentSubject } from "../../facultyManager";
import { useLockTimetableEntry, useUnlockTimetableEntry } from "../hooks/useTimetable";
import { ActionMenu, DataTable, type Column } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { TableEmptyState } from "../../../shared/components/shared/TableEmptyState";

interface TimetableEntriesTableProps {
  entries: TimetableEntryDto[];
  isLoading: boolean;
  onEdit: (entry: TimetableEntryDto) => void;
  onDelete: (entry: TimetableEntryDto) => void;
}

export function TimetableEntriesTable({ entries, isLoading, onEdit, onDelete }: TimetableEntriesTableProps) {
  const { t } = useTranslation("timetable");
  const { mutate: lockEntry } = useLockTimetableEntry();
  const { mutate: unlockEntry } = useUnlockTimetableEntry();

  const { data: subjects = [], isLoading: subjectsLoading } = useQuery<FMDepartmentSubject[]>({
    queryKey: ["facultyManager", "departmentSubjects"],
    queryFn: () => facultyManagerService.getDepartmentSubjects().then((r) => r.data),
  });
  const { data: assistants = [], isLoading: assistantsLoading } = useQuery<FMAssistantRow[]>({
    queryKey: ["facultyManager", "assistants"],
    queryFn: () => facultyManagerService.getAssistants().then((r) => r.data),
  });
  const { data: rooms = [], isLoading: roomsLoading } = useQuery({
    queryKey: ["resource-booking", "rooms"],
    queryFn: () => resourceBookingService.listRooms().then((r) => r.data),
  });

  if (isLoading || subjectsLoading || assistantsLoading || roomsLoading) {
    return <PageLoadingState />;
  }

  const subjectName = (id: number) => subjects.find((s) => s.id === id)?.name ?? `#${id}`;
  const roomName = (id: number | null) => (id != null ? (rooms.find((r) => r.id === id)?.name ?? `#${id}`) : t("table.noRoom"));
  const instructorNames = (ids: number[]) =>
    ids.map((id) => assistants.find((a) => a.id === id)).filter(Boolean).map((a) => `${a!.firstName} ${a!.lastName}`).join(", ") || "-";

  const columns: Column<TimetableEntryDto>[] = [
    {
      id: "day",
      header: t("table.day"),
      cell: (entry) => <span className="text-xs font-semibold text-txt-2">{t(`day.${entry.dayOfWeek}`)}</span>,
    },
    {
      id: "time",
      header: t("table.time"),
      cell: (entry) => <span className="text-xs text-txt-3">{entry.startTime.slice(0, 5)}–{entry.endTime.slice(0, 5)}</span>,
    },
    {
      id: "subject",
      header: t("table.subject"),
      cell: (entry) => <span className="text-xs-plus font-semibold text-txt-1">{subjectName(entry.subjectId)}</span>,
    },
    {
      id: "sessionType",
      header: t("table.sessionType"),
      cell: (entry) => <span className="text-2xs font-semibold text-txt-4">{t(`sessionType.${entry.sessionType}`)}</span>,
    },
    {
      id: "group",
      header: t("table.group"),
      cell: (entry) => <span className="text-xs text-txt-3">{entry.groupLabel || "-"}</span>,
    },
    {
      id: "room",
      header: t("table.room"),
      cell: (entry) => <span className="text-xs text-txt-3">{roomName(entry.roomId)}</span>,
    },
    {
      id: "instructors",
      header: t("table.instructors"),
      cell: (entry) => <span className="text-xs text-txt-3">{instructorNames(entry.instructorIds)}</span>,
    },
    {
      id: "locked",
      header: "",
      cell: (entry) => entry.isLocked && (
        <span className="inline-flex items-center gap-1 rounded-full bg-primary-300/10 px-2 py-0.5 text-2xs font-semibold text-primary-300">
          <Icon.Lock size={11} />
          {t("table.locked")}
        </span>
      ),
    },
  ];

  const rowActionItems = (entry: TimetableEntryDto) => [
    { key: "edit", label: t("table.edit"), icon: <Icon.Edit size={14} />, disabled: entry.isLocked, onSelect: () => onEdit(entry) },
    entry.isLocked
      ? { key: "unlock", label: t("table.unlock"), icon: <Icon.Lock size={14} />, onSelect: () => unlockEntry(entry.id) }
      : { key: "lock", label: t("table.lock"), icon: <Icon.Lock size={14} />, onSelect: () => lockEntry(entry.id) },
    { key: "delete", label: t("table.delete"), icon: <Icon.Trash size={14} />, danger: true, disabled: entry.isLocked, onSelect: () => onDelete(entry) },
  ];

  return (
    <DataTable<TimetableEntryDto>
      data={entries}
      columns={columns}
      rowKey={(entry) => String(entry.id)}
      emptyState={<TableEmptyState surface={false} size="compact" glyph="timetable" message={t("table.empty")} />}
      rowActions={(entry) => (
        <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
          <ActionMenu
            label={t("table.actions")}
            icon={<Icon.Gear size={12} />}
            buttonVariant="secondary"
            buttonSize="xs"
            menuStyle={{ minWidth: "10rem" }}
            items={rowActionItems(entry)}
          />
        </div>
      )}
      mobileCard={(entry) => (
        <div className="border-t border-border/60 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs-plus font-semibold text-txt-1">{subjectName(entry.subjectId)}</p>
              <p className="mt-0.5 text-2xs font-semibold text-txt-4">
                {t(`day.${entry.dayOfWeek}`)} · {entry.startTime.slice(0, 5)}–{entry.endTime.slice(0, 5)} · {roomName(entry.roomId)}
              </p>
            </div>
            <div onClick={(e) => e.stopPropagation()}>
              <ActionMenu
                label={t("table.actions")}
                icon={<Icon.Gear size={12} />}
                buttonVariant="secondary"
                buttonSize="xs"
                menuStyle={{ minWidth: "10rem" }}
                items={rowActionItems(entry)}
              />
            </div>
          </div>
        </div>
      )}
    />
  );
}
