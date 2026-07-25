import { useState } from "react";
import { useTranslation } from "react-i18next";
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
  StudentGroupsPanel,
  TimetableEntriesTable,
  TimetableEntryForm,
  TimetableVersionsList,
  useDeleteTimetableEntry,
  useDeleteTimetableVersion,
  usePublishTimetableVersion,
  useTimetableEntries,
  useTimetableVersions,
} from "../../features/timetable";
import { timetableService } from "@tapizlabs/sdk/timetable";
import type { TimetableEntryDto, TimetableVersionDto } from "@tapizlabs/sdk/timetable";

type Tab = "entries" | "approvals" | "groups" | "availability";

export default function FMTimetablePage() {
  const { t } = useTranslation("timetable");
  const { showToast } = useToast();

  const [tab, setTab] = useState<Tab>("entries");
  const [selectedVersionId, setSelectedVersionId] = useState<number | null>(null);

  const [showGenerate, setShowGenerate] = useState(false);
  const [showCreateEntry, setShowCreateEntry] = useState(false);
  const [editEntryTarget, setEditEntryTarget] = useState<TimetableEntryDto | null>(null);
  const [deleteEntryTarget, setDeleteEntryTarget] = useState<TimetableEntryDto | null>(null);
  const [deleteVersionTarget, setDeleteVersionTarget] = useState<TimetableVersionDto | null>(null);
  const [publishTarget, setPublishTarget] = useState<TimetableVersionDto | null>(null);

  const { data: versions = [], isLoading: loadingVersions } = useTimetableVersions();
  const { data: entries = [], isLoading: loadingEntries } = useTimetableEntries(selectedVersionId ?? 0);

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

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("page.title")}
        subtitle={t("page.subtitle")}
        icon={<Icon.CalendarMonth size={20} />}
        action={
          <Button variant="primary" icon={<Plus size={14} />} onClick={() => setShowGenerate(true)}>
            {t("generate.title")}
          </Button>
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
      />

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
              <div className="flex justify-end">
                <Button variant="secondary" size="sm" icon={<Plus size={13} />} onClick={() => setShowCreateEntry(true)}>
                  {t("entryForm.createTitle")}
                </Button>
              </div>
              <TimetableEntriesTable
                entries={entries}
                isLoading={loadingEntries}
                onEdit={setEditEntryTarget}
                onDelete={setDeleteEntryTarget}
              />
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
