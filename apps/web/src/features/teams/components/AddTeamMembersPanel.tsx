import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Team } from "@tapizlabs/sdk/teams";
import type { StudentSubject } from "../../../shared/models/StudentSubject";
import { Button, Checkbox, EmptyState, InfoBanner, SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { SearchInput } from "../../../shared/components/shared/SearchInput";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { UserInitialsAvatar } from "../../../shared/components/layout/avatar/UserInitialsAvatar";
import { matchesQuery } from "../../../utils/search";

const PAGE_SIZE = 8;

interface AddTeamMembersPanelProps {
  team: Team;
  unassigned: StudentSubject[];
  isOpen: boolean;
  isPending: boolean;
  onClose: () => void;
  onConfirm: (studentIds: number[]) => void;
}

export function AddTeamMembersPanel({ team, unassigned, isOpen, isPending, onClose, onConfirm }: AddTeamMembersPanelProps) {
  const { t } = useTranslation("subjects");
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return unassigned;
    return unassigned.filter((e) => {
      const s = e.student;
      return matchesQuery(
        q,
        `${s.lastName} ${s.firstName}`,
        `${s.firstName} ${s.lastName}`,
        `${s.smer} ${s.indexNumber}/${s.enrollmentYear}`,
        String(s.indexNumber),
        s.smer,
      );
    });
  }, [unassigned, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const toggleSelected = (studentId: number) => {
    setSelectedIds((prev) => (prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]));
  };

  const handleClose = () => {
    setQuery("");
    setSelectedIds([]);
    setPage(1);
    onClose();
  };

  const handleConfirm = () => {
    if (selectedIds.length === 0) return;
    onConfirm(selectedIds);
  };

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={handleClose}
      title={t("teams.addMembers.title")}
      subtitle={t("teams.addMembers.subtitle", { name: team.name })}
      icon={<Icon.Plus size={18} className="text-txt-3" />}
      width="md"
      closeLabel={t("teams.card.close")}
      footer={
        <div className="flex gap-2">
          <Button
            fullWidth
            icon={<Icon.Plus size={14} />}
            loading={isPending}
            disabled={selectedIds.length === 0}
            onClick={handleConfirm}
          >
            {t("teams.addMembers.confirm", { count: selectedIds.length })}
          </Button>
          <Button variant="secondary" icon={<Icon.X size={14} />} fullWidth onClick={handleClose}>
            {t("teams.randomize.cancel")}
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <InfoBanner text={t("teams.addMembers.info")} />

        <SearchInput
          value={query}
          onChange={(value) => { setQuery(value); setPage(1); }}
          placeholder={t("teams.addMembers.searchPlaceholder")}
        />

        {selectedIds.length > 0 && (
          <div className="rounded-lg border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-3 py-2">
            <span className="text-xs font-semibold text-primary-300">
              {t("teams.addMembers.selectedCount", { count: selectedIds.length })}
            </span>
          </div>
        )}

        {filtered.length === 0 ? (
          <EmptyState glyph="search" icon={<Icon.Users size={22} />} message={t("teams.addMembers.noResults")} />
        ) : (
          <>
            <div className="space-y-2">
              {paged.map((e) => {
                const s = e.student;
                const checked = selectedIds.includes(s.id);
                return (
                  <label
                    key={s.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors ${checked ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft)" : "border-border-hi bg-ink-200 hover:border-border-hi hover:bg-(--tapiz-selected-soft)"}`}
                  >
                    <Checkbox checked={checked} onChange={() => toggleSelected(s.id)} size="md" className="shrink-0" />
                    <UserInitialsAvatar firstName={s.firstName} lastName={s.lastName} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-txt-1">{s.lastName} {s.firstName}</p>
                      <p className="text-xs text-txt-4">{s.smer} {s.indexNumber}/{s.enrollmentYear}</p>
                    </div>
                  </label>
                );
              })}
            </div>
            {totalPages > 1 && (
              <Pagination page={page} totalPages={totalPages} totalItems={filtered.length} pageSize={PAGE_SIZE} onChange={setPage} />
            )}
          </>
        )}
      </div>
    </SidePanel>
  );
}
