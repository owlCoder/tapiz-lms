import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNamespace } from "../../i18n/useNamespace";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { Button, ConfirmDialog, InfoBanner, Plus, SegmentedTabs } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useToast } from "../../shared/hooks/useToast";
import {
  AvailabilityPanel,
  ChangeRequestApprovalsPanel,
  DeleteTimetableEntryDialog,
  DeleteTimetableVersionDialog,
  GenerateVersionForm,
  GenerateFacultyScheduleForm,
  StudentGroupsPanel,
  TimetableConflictsBanner,
  TimetableEntriesTable,
  TimetableEntryForm,
  TimetableVersionsList,
  TimetableWeekGrid,
  conflictedEntryIds,
  findTimetableConflicts,
  useDeleteTimetableEntry,
  useDeleteTimetableVersion,
  usePublishTimetableVersion,
  useTimetableEntries,
  useTimetableVersions,
} from "../../features/timetable";
import { facultyManagerService, type FMAssistantRow, type FMDepartmentSubject, type StudyProgram } from "../../features/facultyManager";
import { timetableService } from "@tapizlabs/sdk/timetable";
import { resourceBookingService } from "@tapizlabs/sdk/resource-booking";
import type { TimetableEntryDto, TimetableVersionDto } from "@tapizlabs/sdk/timetable";

type Tab = "entries" | "approvals" | "groups" | "availability";
/** How the selected version's entries are rendered: spatial week view, or the editable row list. */
type EntriesView = "grid" | "table";

export default function FMTimetablePage() {
  // `useNamespace`, not a bare `useTranslation`: namespaces are lazy-loaded, and without this the
  // whole page rendered raw keys ("page.title", "generate.title") even though every locale had the
  // translations. The child components translate against the same namespace this loads.
  const { t } = useNamespace("timetable");
  const { showToast } = useToast();

  const [tab, setTab] = useState<Tab>("entries");
  const [entriesView, setEntriesView] = useState<EntriesView>("grid");
  const [selectedVersionId, setSelectedVersionId] = useState<number | null>(null);

  const [showGenerate, setShowGenerate] = useState(false);
  const [showFacultyGenerate, setShowFacultyGenerate] = useState(false);
  const [showCreateEntry, setShowCreateEntry] = useState(false);
  const [editEntryTarget, setEditEntryTarget] = useState<TimetableEntryDto | null>(null);
  const [deleteEntryTarget, setDeleteEntryTarget] = useState<TimetableEntryDto | null>(null);
  const [deleteVersionTarget, setDeleteVersionTarget] = useState<TimetableVersionDto | null>(null);
  const [publishTarget, setPublishTarget] = useState<TimetableVersionDto | null>(null);

  const { data: versions = [], isLoading: loadingVersions } = useTimetableVersions();
  const { data: entries = [], isLoading: loadingEntries } = useTimetableEntries(selectedVersionId ?? 0);

  // Lookup lists for turning ids into names. Shared by the week grid and the conflicts banner; the
  // entries table runs the same queries, and React Query dedupes them by key.
  const { data: subjects = [] } = useQuery<FMDepartmentSubject[]>({
    queryKey: ["facultyManager", "departmentSubjects"],
    queryFn: () => facultyManagerService.getDepartmentSubjects().then((r) => r.data),
  });
  const { data: assistants = [] } = useQuery<FMAssistantRow[]>({
    queryKey: ["facultyManager", "assistants"],
    queryFn: () => facultyManagerService.getAssistants().then((r) => r.data),
  });
  const { data: studyPrograms = [] } = useQuery<StudyProgram[]>({
    queryKey: ["facultyManager", "studyPrograms"],
    queryFn: () => facultyManagerService.getStudyPrograms().then((r) => r.data),
  });
  const { data: rooms = [] } = useQuery({
    queryKey: ["resource-booking", "rooms"],
    queryFn: () => resourceBookingService.listRooms().then((r) => r.data),
  });

  const subjectName = (id: number) => subjects.find((s) => s.id === id)?.name ?? `#${id}`;
  const roomName = (id: number | null) =>
    id != null ? (rooms.find((r) => r.id === id)?.name ?? `#${id}`) : t("table.noRoom");
  const instructorName = (id: number) => {
    const assistant = assistants.find((a) => a.id === id);
    return assistant ? `${assistant.firstName} ${assistant.lastName}` : `#${id}`;
  };

  // Recomputed on every entry edit — hand edits after generation can reintroduce clashes the solver
  // had ruled out, and nothing on the server re-checks a whole version.
  const conflicts = useMemo(() => findTimetableConflicts(entries), [entries]);
  const conflictedIds = useMemo(() => conflictedEntryIds(conflicts), [conflicts]);

  const { mutate: deleteEntry, isPending: deletingEntry } = useDeleteTimetableEntry();
  const { mutate: deleteVersion, isPending: deletingVersion } = useDeleteTimetableVersion();
  const { mutate: publishVersion, isPending: publishing } = usePublishTimetableVersion();

  const handleDeleteEntryConfirm = () => {
    if (!deleteEntryTarget) return;
    deleteEntry(deleteEntryTarget.id, {
      onSuccess: () => { showToast(t("delete.confirm"), true); setDeleteEntryTarget(null); },
      onError: () => { showToast(t("entryForm.updateError"), false); setDeleteEntryTarget(null); },
    });
  };

  const handleDeleteVersionConfirm = () => {
    if (!deleteVersionTarget) return;
    deleteVersion(deleteVersionTarget.id, {
      onSuccess: () => {
        showToast(t("delete.confirm"), true);
        if (selectedVersionId === deleteVersionTarget.id) setSelectedVersionId(null);
        setDeleteVersionTarget(null);
      },
      onError: () => { showToast(t("versions.deleteError"), false); setDeleteVersionTarget(null); },
    });
  };

  const handlePublishConfirm = () => {
    if (!publishTarget) return;
    publishVersion(publishTarget.id, {
      onSuccess: () => { showToast(t("versions.publishSuccess"), true); setPublishTarget(null); },
      onError: () => { showToast(t("versions.publishError"), false); setPublishTarget(null); },
    });
  };

  const handleExportPdf = async (version: TimetableVersionDto) => {
    try {
      await timetableService.downloadVersionPdf(version.id, version.label);
    } catch {
      showToast(t("versions.exportError"), false);
    }
  };

  const handleExportRoomOccupancy = async (version: TimetableVersionDto) => {
    try {
      await timetableService.downloadRoomOccupancyPdf(version.id, version.label);
    } catch {
      showToast(t("versions.exportError"), false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("page.title")}
        subtitle={t("page.subtitle")}
        icon={<Icon.CalendarMonth size={20} />}
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={<Icon.Faculty size={14} />} onClick={() => setShowFacultyGenerate(true)}>
              {t("facultyGenerate.action")}
            </Button>
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => setShowGenerate(true)}>
              {t("generate.title")}
            </Button>
          </div>
        }
        aside={<InfoBanner text={t("page.info")} />}
      />

      <TimetableVersionsList
        versions={versions}
        isLoading={loadingVersions}
        selectedVersionId={selectedVersionId}
        onSelect={setSelectedVersionId}
        onPublish={setPublishTarget}
        onDelete={setDeleteVersionTarget}
        onExportPdf={handleExportPdf}
        onExportRoomOccupancy={handleExportRoomOccupancy}
        studyProgramName={(id) => studyPrograms.find((program) => program.id === id)?.name ?? `#${id}`}
      />

      {/* Held back until the versions land: the tabs below all operate on a
          selected version, so showing them beside the loader offers controls
          that cannot do anything yet. */}
      {!loadingVersions && (
      <div className="space-y-5">
        <SegmentedTabs
          items={[
            { id: "entries", label: t("page.tabEntries"), icon: <Icon.Table size={14} /> },
            { id: "approvals", label: t("approval.title"), icon: <Icon.ClipboardCheck size={14} /> },
            { id: "groups", label: t("groups.tabLabel"), icon: <Icon.Users size={14} /> },
            { id: "availability", label: t("availability.tabLabel"), icon: <Icon.Clock size={14} /> },
          ]}
          activeId={tab}
          onChange={(id) => setTab(id as Tab)}
        />

        {tab === "entries" && (
          selectedVersionId == null ? (
            <InfoBanner text={t("page.selectVersionFirst")} />
          ) : (
            <div className="space-y-5">
              <TimetableConflictsBanner
                conflicts={conflicts}
                roomName={roomName}
                instructorName={instructorName}
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <SegmentedTabs
                  items={[
                    { id: "grid", label: t("page.viewGrid"), icon: <Icon.CalendarMonth size={14} /> },
                    { id: "table", label: t("page.viewTable"), icon: <Icon.Table size={14} /> },
                  ]}
                  activeId={entriesView}
                  onChange={(id) => setEntriesView(id as EntriesView)}
                />
                <Button variant="secondary" size="sm" icon={<Plus size={13} />} onClick={() => setShowCreateEntry(true)}>
                  {t("entryForm.createTitle")}
                </Button>
              </div>

              {entriesView === "grid" ? (
                <TimetableWeekGrid
                  entries={entries}
                  isLoading={loadingEntries}
                  subjectName={subjectName}
                  roomName={roomName}
                  conflictedIds={conflictedIds}
                  // Clicking a block opens the same editor the table's row action uses, so the grid
                  // is a working surface rather than a read-only picture.
                  onSelectEntry={(entry) => { if (!entry.isLocked) setEditEntryTarget(entry); }}
                />
              ) : (
                <TimetableEntriesTable
                  entries={entries}
                  isLoading={loadingEntries}
                  onEdit={setEditEntryTarget}
                  onDelete={setDeleteEntryTarget}
                />
              )}
            </div>
          )
        )}

        {tab === "approvals" && <ChangeRequestApprovalsPanel />}
        {tab === "groups" && <StudentGroupsPanel />}
        {tab === "availability" && <AvailabilityPanel />}

        {selectedVersionId != null && (
          <>
            <TimetableEntryForm
              versionId={selectedVersionId}
              entry={null}
              isOpen={showCreateEntry}
              onDone={(ok) => { setShowCreateEntry(false); if (ok) showToast(t("form.save"), true); }}
            />
            <TimetableEntryForm
              versionId={selectedVersionId}
              entry={editEntryTarget}
              isOpen={editEntryTarget != null}
              onDone={(ok) => { setEditEntryTarget(null); if (ok) showToast(t("form.save"), true); }}
            />
          </>
        )}
      </div>
      )}

      <GenerateVersionForm
        isOpen={showGenerate}
        onDone={(ok, unappliedLockCount = 0) => {
          setShowGenerate(false);
          if (!ok) return;
          // Dropped pins are a warning, not a success: the schedule generated, but some slots the
          // FM had fixed are now free and may have moved.
          if (unappliedLockCount > 0) {
            showToast(t("generate.successWithDroppedLocks", { count: unappliedLockCount }), false);
          } else {
            showToast(t("generate.success"), true);
          }
        }}
      />

      <GenerateFacultyScheduleForm
        isOpen={showFacultyGenerate}
        onDone={(ok, versionCount = 0, unscheduledCount = 0) => {
          setShowFacultyGenerate(false);
          if (!ok) return;
          showToast(
            unscheduledCount > 0
              ? t("facultyGenerate.successPartial", { versionCount, unscheduledCount })
              : t("facultyGenerate.success", { count: versionCount }),
            unscheduledCount === 0,
          );
        }}
      />

      <DeleteTimetableEntryDialog
        target={deleteEntryTarget}
        loading={deletingEntry}
        onConfirm={handleDeleteEntryConfirm}
        onCancel={() => setDeleteEntryTarget(null)}
      />
      <DeleteTimetableVersionDialog
        target={deleteVersionTarget}
        loading={deletingVersion}
        onConfirm={handleDeleteVersionConfirm}
        onCancel={() => setDeleteVersionTarget(null)}
      />

      {publishTarget && (
        <ConfirmDialog
          title={t("versions.publishTitle")}
          description={t("versions.publishDescription")}
          confirmLabel={t("versions.publish")}
          icon={<Icon.Check size={16} />}
          loading={publishing}
          onConfirm={handlePublishConfirm}
          onCancel={() => setPublishTarget(null)}
        />
      )}
    </div>
  );
}
