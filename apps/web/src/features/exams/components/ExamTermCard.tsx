import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ExamTerm } from "@tapizlabs/sdk/exams";
import { examExcelService } from "@tapizlabs/sdk/exams";
import { ActionMenu, Button, Checkbox, EmptyState, SidePanel, Skeleton } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { LIST_ROW_CLASSNAME } from "../../../shared/components/ui/listRowStyles";
import { useToast } from "../../../shared/hooks/useToast";
import { useApiError } from "../../../shared/hooks/useApiError";
import { formatDateTime, isoToLocalDatetimeInput, localDatetimeToIso } from "../../../utils/date";
import { useAssignExamSlot, useExamRegistrations, useGenerateSeatingChart, useSeatingChart } from "../hooks/useExams";

const PAGE_SIZE = 5;

interface ExamTermCardProps {
  term: ExamTerm;
  subjectName: string;
  onEdit: () => void;
  onDelete: () => void;
}

export function ExamTermCard({ term, subjectName, onEdit, onDelete }: ExamTermCardProps) {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const [showPanel, setShowPanel] = useState(false);
  const [page, setPage] = useState(1);
  const [isExporting, setIsExporting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkSlot, setBulkSlot] = useState("");
  const { data: registrations = [], isLoading } = useExamRegistrations(showPanel ? term.id : null);
  const { mutate: assignSlot, isPending: assigningSlot } = useAssignExamSlot(term.id);
  const { data: seating = [] } = useSeatingChart(showPanel ? term.id : null);
  const { mutate: generateSeating, isPending: generatingSeating } = useGenerateSeatingChart(term.id);
  const seatByStudentId = new Map(seating.map((s) => [s.studentId, s.seatNumber]));
  // The terms list carries a registeredCount snapshot from whenever it was last fetched, which
  // goes stale the moment a student (a different session) registers/unregisters. The panel's own
  // query is always fresh once loaded, so prefer it for the card badge whenever it's available.
  const displayedCount = showPanel && !isLoading ? registrations.length : term.registeredCount;

  const isPast = new Date(term.examAt) < new Date();
  const deadline = term.registrationDeadline ?? term.examAt;
  const registrationOpen = !isPast && new Date(deadline) > new Date();

  // Grouped by assigned slot so the panel reads like the legacy oral-exam schedule (studenti sa
  // istim terminom prikazani zajedno, umesto ravne liste); "no slot yet" group always sorts first.
  const sortedRegistrations = [...registrations].sort((a, b) => {
    if (a.assignedSlotAt === b.assignedSlotAt) return 0;
    if (!a.assignedSlotAt) return -1;
    if (!b.assignedSlotAt) return 1;
    return a.assignedSlotAt.localeCompare(b.assignedSlotAt);
  });
  const totalPages = Math.max(1, Math.ceil(sortedRegistrations.length / PAGE_SIZE));
  const pagedRegistrations = sortedRegistrations.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const groupHeaderIds = new Set(
    pagedRegistrations.filter((r, i) => i === 0 || r.assignedSlotAt !== pagedRegistrations[i - 1].assignedSlotAt).map((r) => r.id),
  );

  const toggleSelected = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkAssign = () => {
    const iso = localDatetimeToIso(bulkSlot);
    selectedIds.forEach((registrationId) => assignSlot({ registrationId, assignedSlotAt: iso }));
    setSelectedIds([]);
    setBulkSlot("");
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await examExcelService.exportExamRegistrations(
        {
          termName: term.name,
          subjectName,
          examAt: term.examAt,
          registrations: registrations.map((r) => ({
            lastName: r.lastName,
            firstName: r.firstName,
            indexNumber: r.indexNumber,
            enrollmentYear: r.enrollmentYear,
            smer: r.smer,
            registeredAt: r.registeredAt,
            assignedSlotAt: r.assignedSlotAt,
            seatNumber: seatByStudentId.get(r.studentId) ?? null,
          })),
        },
        `prijavljeni_studenti_${term.name}.xlsx`,
      );
      showToast(t("exams.card.exportSuccess"), true);
    } catch (e) {
      showToast(resolveApiError(e, t("exams.card.exportError")), false);
    } finally {
      setIsExporting(false);
    }
  };

  const handleGenerateSeating = () => {
    generateSeating(undefined, {
      onSuccess: () => showToast(t("exams.card.seatingSuccess"), true),
      onError: (e) => showToast(resolveApiError(e, t("exams.card.seatingError")), false),
    });
  };

  return (
    <div className={`${LIST_ROW_CLASSNAME} min-h-48 space-y-4`}>
      <Icon.Calendar aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-32 w-32 rotate-12 text-primary-300 opacity-[0.045]" />
      <div className="relative flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary-300/15 bg-primary-300/8 text-primary-300">
          <Icon.Calendar size={19} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold text-txt-1">{term.name}</p>
          <p className="text-xs text-txt-3">
            {formatDateTime(term.examAt)}
            {term.location ? ` · ${term.location}` : ""}
          </p>
          <p className="text-xs text-txt-4">
            {t("exams.card.deadline")}: {formatDateTime(deadline)}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${registrationOpen ? "bg-ink-400 text-primary-300" : "bg-ink-400 text-txt-4"}`}>
          {registrationOpen ? t("exams.card.open") : t("exams.card.closed")}
        </span>
      </div>

      {term.notes && <p className="relative text-sm leading-relaxed text-txt-3">{term.notes}</p>}

      <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-4">
        <Button
          variant="secondary"
          size="sm"
          icon={<Icon.Users size={13} />}
          iconRight={<Icon.ChevronRight size={13} />}
          onClick={() => { setPage(1); setShowPanel(true); }}
        >
          {t("exams.card.registered", { count: displayedCount })}
          {term.maxSeats != null && ` / ${term.maxSeats}`}
        </Button>
        <ActionMenu
          label={t("exams.card.actions")}
          icon={<Icon.Edit size={12} />}
          items={[
            { key: "edit", label: t("exams.card.edit"), icon: <Icon.Edit size={14} />, onSelect: onEdit },
            { key: "delete", label: t("exams.card.delete"), icon: <Icon.Trash size={14} />, danger: true, onSelect: onDelete },
          ]}
        />
      </div>

      <SidePanel
        isOpen={showPanel}
        onClose={() => setShowPanel(false)}
        title={t("exams.card.registeredStudentsTitle")}
        subtitle={t("exams.card.registeredStudentsSubtitle", { count: registrations.length })}
        icon={<Icon.Users size={18} className="text-primary-300" />}
        width="md"
        closeLabel={t("exams.card.close")}
        footer={
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              fullWidth
              icon={<Icon.Grid size={14} />}
              loading={generatingSeating}
              disabled={registrations.length === 0}
              onClick={handleGenerateSeating}
            >
              {generatingSeating ? t("exams.card.generatingSeating") : t("exams.card.generateSeating")}
            </Button>
            <Button
              type="button"
              variant="secondary"
              fullWidth
              icon={<Icon.Download size={14} />}
              loading={isExporting}
              disabled={registrations.length === 0}
              onClick={handleExport}
            >
              {isExporting ? t("exams.card.exporting") : t("exams.card.exportExcel")}
            </Button>
            <Button type="button" variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={() => setShowPanel(false)}>
              {t("exams.card.close")}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="rounded-lg border border-border-hi bg-ink-300 px-3 py-2.5 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-48" />
                </div>
              ))}
            </div>
          ) : registrations.length === 0 ? (
            <EmptyState icon={<Icon.Users size={22} />} message={t("exams.card.noRegistrations")} />
          ) : (
            <>
              {selectedIds.length > 0 && (
                <div className="flex items-center gap-2 rounded-lg border border-primary-300/40 bg-primary-300/6 px-3 py-2">
                  <span className="shrink-0 text-xs font-semibold text-primary-300">
                    {t("exams.card.selectedCount", { count: selectedIds.length })}
                  </span>
                  <input
                    type="datetime-local"
                    className="h-7 flex-1 border border-border-hi bg-ink-400 px-2 text-xs text-txt-1 outline-none focus:border-primary-300"
                    value={bulkSlot}
                    onChange={(e) => setBulkSlot(e.target.value)}
                  />
                  <Button
                    size="sm"
                    icon={<Icon.Clock size={13} />}
                    disabled={!bulkSlot}
                    loading={assigningSlot}
                    onClick={handleBulkAssign}
                  >
                    {t("exams.card.bulkAssign")}
                  </Button>
                </div>
              )}
              <div className="space-y-2">
                {pagedRegistrations.map((r, idx) => {
                  const showGroupHeader = groupHeaderIds.has(r.id);
                  return (
                    <div key={r.id}>
                      {showGroupHeader && (
                        <p className="mb-1 mt-3 flex items-center gap-1.5 text-xs font-semibold text-txt-3 first:mt-0">
                          <Icon.Clock size={12} className="text-primary-300" />
                          {r.assignedSlotAt ? formatDateTime(r.assignedSlotAt) : t("exams.card.slotUnassigned")}
                        </p>
                      )}
                      <div className="rounded-lg group border border-border bg-ink-200 px-3 py-2.5 transition-colors hover:border-primary-300/30 hover:bg-primary-300/8">
                        <div className="flex items-start gap-3">
                          <Checkbox
                            checked={selectedIds.includes(r.id)}
                            onChange={() => toggleSelected(r.id)}
                            size="md"
                            className="mt-1.5 shrink-0"
                          />
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border-hi bg-ink-400">
                            <span className="text-xs font-semibold text-primary-300">
                              {String((page - 1) * PAGE_SIZE + idx + 1).padStart(2, "0")}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-txt-1">{r.lastName} {r.firstName}</p>
                            <p className="mt-0.5 text-xs text-txt-4">
                              {r.smer} {r.indexNumber}/{r.enrollmentYear} · {formatDateTime(r.registeredAt)}
                              {seatByStudentId.has(r.studentId) && (
                                <> · {t("exams.card.seatLabel")} {seatByStudentId.get(r.studentId)}</>
                              )}
                            </p>
                            <label className="mt-2 flex items-center gap-2 text-xs text-txt-3">
                              <Icon.Clock size={12} className="shrink-0 text-primary-300" />
                              {t("exams.card.slotLabel")}:
                              <input
                                type="datetime-local"
                                className="h-7 flex-1 border border-border-hi bg-ink-400 px-2 text-xs text-txt-1 outline-none focus:border-primary-300"
                                value={isoToLocalDatetimeInput(r.assignedSlotAt)}
                                onChange={(e) => assignSlot({ registrationId: r.id, assignedSlotAt: localDatetimeToIso(e.target.value) })}
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {totalPages > 1 && (
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  totalItems={sortedRegistrations.length}
                  pageSize={PAGE_SIZE}
                  onChange={setPage}
                />
              )}
            </>
          )}
        </div>
      </SidePanel>
    </div>
  );
}
