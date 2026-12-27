import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ExamTerm } from "@tapizlabs/sdk/exams";
import { ActionMenu, Button, Clock, Download, Edit, Ellipsis, EmptyState, Grid, StatusBadge, Trash, Users } from "@tapizlabs/ui";
import { env } from "../../../lib/env";
import { fetchAndDownloadExport } from "../../../lib/exportApi";
import { DetailPane } from "../../../shared/components/ui/DetailPane";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useToast } from "../../../shared/hooks/useToast";
import { formatDateTime, localDatetimeToIso } from "../../../utils/date";
import { useAssignExamSlot, useExamRegistrations, useGenerateSeatingChart, useSeatingChart } from "../hooks/useExams";
import { ExamRegistrationRow } from "./ExamRegistrationRow";
import { DateTimeField } from "../../../shared/components/ui/date/DateTimeField";

const PAGE_SIZE = 10;

interface ExamTermDetailProps {
  term: ExamTerm;
  subjectName: string;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

/** One exam term: who signed up, with their time slots and seats. */
export function ExamTermDetail({ term, subjectName, onBack, onEdit, onDelete }: ExamTermDetailProps) {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const [page, setPage] = useState(1);
  const [isExporting, setIsExporting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkSlot, setBulkSlot] = useState("");
  const { data: registrations = [], isLoading } = useExamRegistrations(term.id);
  const { mutate: assignSlot, isPending: assigningSlot } = useAssignExamSlot(term.id);
  const { data: seating = [] } = useSeatingChart(term.id);
  const { mutate: generateSeating, isPending: generatingSeating } = useGenerateSeatingChart(term.id);
  const seatByStudentId = new Map(seating.map((s) => [s.studentId, s.seatNumber]));

  // Students with the same slot stand together; those without one come first.
  const sorted = [...registrations].sort((a, b) => {
    if (a.assignedSlotAt === b.assignedSlotAt) return 0;
    if (!a.assignedSlotAt) return -1;
    if (!b.assignedSlotAt) return 1;
    return a.assignedSlotAt.localeCompare(b.assignedSlotAt);
  });
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const paged = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const groups = paged.reduce<{ slot: string | null; rows: typeof paged }[]>((list, row) => {
    const last = list[list.length - 1];
    if (last && last.slot === (row.assignedSlotAt ?? null)) last.rows.push(row);
    else list.push({ slot: row.assignedSlotAt ?? null, rows: [row] });
    return list;
  }, []);

  const toggle = (id: number) => setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const handleBulkAssign = () => {
    const iso = localDatetimeToIso(bulkSlot);
    selectedIds.forEach((registrationId) => assignSlot({ registrationId, assignedSlotAt: iso }));
    setSelectedIds([]);
    setBulkSlot("");
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await fetchAndDownloadExport(
        `${env.excelApiUrl}/api/excel/exam-registrations`,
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

  const deadline = term.registrationDeadline ?? term.examAt;
  const registrationOpen = new Date(term.examAt) >= new Date() && new Date(deadline) > new Date();

  return (
    <DetailPane
      title={term.name}
      back={{ label: t("exams.backToList"), onBack }}
      meta={(
        <>
          <StatusBadge variant={registrationOpen ? "success" : "inactive"} label={registrationOpen ? t("exams.card.open") : t("exams.card.closed")} />
          <span>{formatDateTime(term.examAt)}</span>
          {term.location && <span>{term.location}</span>}
          <span>{t("exams.card.deadline")}: {formatDateTime(deadline)}</span>
          <span>{t("exams.card.registered", { count: term.registeredCount })}{term.maxSeats != null && ` / ${term.maxSeats}`}</span>
        </>
      )}
      actions={(
        <>
          <Button variant="secondary" size="sm" icon={<Grid size={15} />} loading={generatingSeating} disabled={registrations.length === 0} onClick={handleGenerateSeating}>
            {generatingSeating ? t("exams.card.generatingSeating") : t("exams.card.generateSeating")}
          </Button>
          <Button variant="secondary" size="sm" icon={<Download size={15} />} loading={isExporting} disabled={registrations.length === 0} onClick={() => void handleExport()}>
            {isExporting ? t("exams.card.exporting") : t("exams.card.exportExcel")}
          </Button>
          <ActionMenu
            label={t("exams.card.actions")}
            icon={<Ellipsis size={16} />}
            buttonVariant="ghost"
            buttonIconOnly
            items={[
              { key: "edit", label: t("exams.card.edit"), icon: <Edit size={15} />, onSelect: onEdit },
              { key: "delete", label: t("exams.card.delete"), icon: <Trash size={15} />, danger: true, onSelect: onDelete },
            ]}
          />
        </>
      )}
      footer={totalPages > 1 ? <Pagination page={page} totalPages={totalPages} totalItems={sorted.length} pageSize={PAGE_SIZE} onChange={setPage} /> : undefined}
    >
      {term.notes && <p className="text-sm whitespace-pre-line text-txt-2">{term.notes}</p>}
      {isLoading ? (
        <PageLoadingState />
      ) : registrations.length === 0 ? (
        <EmptyState size="compact" surface={false} icon={<Users />} title={t("exams.card.noRegistrations")} description={t("exams.card.noRegistrationsHint")} />
      ) : (
        <>
          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-3 py-2">
              <span className="text-sm font-semibold text-txt-1">{t("exams.card.selectedCount", { count: selectedIds.length })}</span>
              <DateTimeField
                aria-label={t("exams.card.slotLabel")}
                className="min-w-0 flex-1"
                value={bulkSlot}
                onChange={setBulkSlot}
              />
              <Button size="sm" icon={<Clock size={15} />} disabled={!bulkSlot} loading={assigningSlot} onClick={handleBulkAssign}>
                {t("exams.card.bulkAssign")}
              </Button>
            </div>
          )}

          {groups.map((group) => (
            <section key={`${group.slot}-${group.rows[0].id}`}>
              <h3 className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-txt-3">
                <Clock size={13} />
                {group.slot ? formatDateTime(group.slot) : t("exams.card.slotUnassigned")}
              </h3>
              <ul className="overflow-hidden rounded-xl border border-border">
                {group.rows.map((r) => (
                  <ExamRegistrationRow
                    key={r.id}
                    registration={r}
                    seat={seatByStudentId.get(r.studentId) ?? null}
                    selected={selectedIds.includes(r.id)}
                    onToggle={() => toggle(r.id)}
                    onSlotChange={(assignedSlotAt) => assignSlot({ registrationId: r.id, assignedSlotAt })}
                  />
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </DetailPane>
  );
}
