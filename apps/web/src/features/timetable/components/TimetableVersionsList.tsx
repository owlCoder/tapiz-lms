import { useTranslation } from "react-i18next";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import type { TimetableVersionDto } from "@tapizlabs/sdk/timetable";
import { Badge, Button, EmptyState, StatusBadge, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface TimetableVersionsListProps {
  versions: TimetableVersionDto[];
  isLoading: boolean;
  selectedVersionId: number | null;
  onSelect: (versionId: number) => void;
  onPublish: (version: TimetableVersionDto) => void;
  onDelete: (version: TimetableVersionDto) => void;
  onExportPdf: (version: TimetableVersionDto) => void;
  onExportRoomOccupancy: (version: TimetableVersionDto) => void;
  studyProgramName?: (studyProgramId: number) => string;
}

const STATUS_VARIANT: Record<TimetableVersionDto["status"], "success" | "pending" | "default"> = {
  published: "success",
  draft: "pending",
  archived: "default",
};

export function TimetableVersionsList({ versions, isLoading, selectedVersionId, onSelect, onPublish, onDelete, onExportPdf, onExportRoomOccupancy, studyProgramName }: TimetableVersionsListProps) {
  const { t } = useTranslation("timetable");

  if (isLoading) {
    return <PageLoadingState />;
  }

  if (versions.length === 0) {
    return (
      <Surface padding="none" className="overflow-hidden">
        <EmptyState glyph="timetable" icon={<Icon.CalendarMonth size={22} />} message={t("versions.empty")} />
      </Surface>
    );
  }

  return (
    <div className="space-y-2">
      {versions.map((version) => (
        <div key={version.id} onClick={() => onSelect(version.id)} className="cursor-pointer">
          <Surface
            padding="sm"
            className={`flex flex-wrap items-center justify-between gap-3 ${selectedVersionId === version.id ? "ring-1 ring-primary-300" : ""}`}
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-txt-1">{version.label || `#${version.id}`}</span>
                <StatusBadge label={t(`status.${version.status}`)} variant={STATUS_VARIANT[version.status]} />
                <Badge variant="info">
                  {studyProgramName?.(version.studyProgramId) ?? `#${version.studyProgramId}`}
                </Badge>
                <Badge variant="muted">{t("versions.semesterYear", { semester: version.semester, year: version.academicYear })}</Badge>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2" onClick={(e) => e.stopPropagation()}>
              <Button type="button" variant="secondary" size="xs" icon={<Icon.Download size={13} />} onClick={() => onExportPdf(version)}>
                {t("versions.exportPdf")}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="xs"
                icon={<Icon.Presentation size={13} />}
                onClick={() => onExportRoomOccupancy(version)}
              >
                {t("versions.exportRoomOccupancy")}
              </Button>
              {version.status === "draft" && (
                <Button type="button" variant="primary" size="xs" icon={<Icon.Check size={13} />} onClick={() => onPublish(version)}>
                  {t("versions.publish")}
                </Button>
              )}
              <Button
                type="button"
                variant="outline-danger"
                size="xs"
                iconOnly
                title={t("table.delete")}
                icon={<Icon.Trash size={13} />}
                onClick={() => onDelete(version)}
              />
            </div>
          </Surface>
        </div>
      ))}
    </div>
  );
}
