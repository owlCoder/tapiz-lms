import { useRef } from "react";
import { ActionMenu, Button, CalendarMonth, ChevronLeft, ChevronRight, Clock, Download, FileUpload, Gear, Palette, Plus, Printer } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { shiftAcademicYear } from "../models/calendarEntries";

interface CalendarActionsProps {
  academicYear: string;
  canManage: boolean;
  onAcademicYearChange: (value: string) => void;
  onCreate: () => void;
  onDefineSemester: () => void;
  onScheduleRelease: () => void;
  onEditLegend: () => void;
  onImportCsv: (file: File) => void;
  onExportCsv: () => void;
  onExportPdf: () => void;
  onPrintPdf: () => void;
  onCopyPreviousYear: () => void;
}

/** The year on show and what can be done with its calendar. */
export function CalendarActions({ academicYear, canManage, onAcademicYearChange, onCreate, onDefineSemester, onScheduleRelease, onEditLegend, onImportCsv, onExportCsv, onExportPdf, onPrintPdf, onCopyPreviousYear }: CalendarActionsProps) {
  const { t } = useNamespace("common");
  const fileInput = useRef<HTMLInputElement>(null);
  return (
    <>
      <div className="flex items-center gap-1">
        <Button size="sm" variant="secondary" icon={<ChevronLeft size={14} />} aria-label={t("academicCalendar.template.previousYear")} onClick={() => onAcademicYearChange(shiftAcademicYear(academicYear, -1))} />
        <span className="min-w-24 text-center text-sm font-bold text-txt-1">{academicYear}</span>
        <Button size="sm" variant="secondary" icon={<ChevronRight size={14} />} aria-label={t("academicCalendar.template.targetYear")} onClick={() => onAcademicYearChange(shiftAcademicYear(academicYear, 1))} />
      </div>
      {canManage ? (
        <>
          <Button size="sm" variant="primary" icon={<Plus size={14} />} onClick={onCreate}>
            {t("academicCalendar.addEntry")}
          </Button>
          <ActionMenu
            label={t("academicCalendar.actions")}
            icon={<Gear size={14} />}
            buttonVariant="secondary"
            buttonSize="sm"
            items={[
              { key: "semester", label: t("academicCalendar.defineSemester"), icon: <CalendarMonth size={14} />, onSelect: onDefineSemester },
              { key: "release", label: t("academicCalendar.releaseAction"), icon: <Clock size={14} />, onSelect: onScheduleRelease },
              { key: "legend", label: t("academicCalendar.legendManagement.title"), icon: <Palette size={14} />, onSelect: onEditLegend },
              { key: "copy", label: t("academicCalendar.template.copyPreviousYear"), icon: <Download size={14} />, onSelect: onCopyPreviousYear },
              { key: "import", label: t("academicCalendar.import.title"), icon: <FileUpload size={14} />, onSelect: () => fileInput.current?.click() },
              { key: "csv", label: t("academicCalendar.export.csv"), icon: <Download size={14} />, onSelect: onExportCsv },
              { key: "pdf", label: t("academicCalendar.export.pdf"), icon: <Download size={14} />, onSelect: onExportPdf },
              { key: "print", label: t("academicCalendar.export.print"), icon: <Printer size={14} />, onSelect: onPrintPdf },
            ]}
          />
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
        </>
      ) : (
        <Button size="sm" variant="secondary" icon={<Download size={14} />} onClick={onExportPdf}>
          {t("academicCalendar.export.pdf")}
        </Button>
      )}
    </>
  );
}
