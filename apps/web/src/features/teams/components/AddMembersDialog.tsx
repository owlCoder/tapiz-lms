import { useState } from "react";
import { BaseModal, Button, CheckSquare, EmptyState, Search, UserPlus, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { SearchInput } from "../../../shared/components/shared/SearchInput";
import { PickedStudents } from "../../../shared/components/ui/students/PickedStudents";
import { StudentPickRow } from "../../../shared/components/ui/students/StudentPickRow";
import type { Student } from "../../../shared/models/Student";
import { matchesQuery } from "../../../utils/search";
import { fullName, indexLabel } from "../../../utils/studentNames";

const PAGE_SIZE = 8;

interface AddMembersDialogProps {
  teamName: string;
  /** Students of the subject who are in no team. */
  students: Student[];
  adding: boolean;
  /** Resolves to true when the students joined the team. */
  onAdd: (studentIds: number[]) => Promise<boolean>;
  onClose: () => void;
}

export function AddMembersDialog({ teamName, students, adding, onAdd, onClose }: AddMembersDialogProps) {
  const { t } = useNamespace("subjects");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const wanted = query.trim();
  const found = wanted
    ? students.filter((s) => matchesQuery(wanted, fullName(s), `${s.firstName} ${s.lastName}`, indexLabel(s), String(s.indexNumber)))
    : students;
  const totalPages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const shown = found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pageTaken = shown.length > 0 && shown.every((student) => picked.has(student.id));

  const pick = (ids: number[], on: boolean) => setPicked((current) => {
    const next = new Set(current);
    for (const id of ids) {
      if (on) next.add(id);
      else next.delete(id);
    }
    return next;
  });
  const search = (value: string) => {
    setQuery(value);
    setPage(1);
  };
  const add = async () => {
    if (await onAdd([...picked])) onClose();
  };

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      size="2xl"
      closeOnBackdrop={picked.size === 0}
      icon={<UserPlus size={18} />}
      title={t("teams.addMembers.title")}
      subtitle={teamName}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} onClick={onClose}>{t("teams.cancel")}</Button>
          <Button variant="primary" icon={<UserPlus size={15} />} loading={adding} disabled={picked.size === 0} onClick={() => void add()}>
            {picked.size > 0 ? t("teams.addMembers.confirmCount", { value: picked.size }) : t("teams.addMembers.confirm")}
          </Button>
        </>
      )}
    >
      <div className="grid min-h-96 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="min-w-0">
          <SearchInput value={query} onChange={search} placeholder={t("teams.addMembers.searchPlaceholder")} />
          {found.length === 0 ? (
            <EmptyState
              surface={false}
              size="compact"
              icon={<Search />}
              title={t("teams.addMembers.noResults")}
              description={t("teams.addMembers.noResultsHint")}
              action={<Button size="sm" variant="secondary" icon={<X size={15} />} onClick={() => search("")}>{t("enrollment.clearFilter")}</Button>}
            />
          ) : (
            <>
              <div className="mb-1.5 mt-3 flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-txt-3">{t("teams.addMembers.available", { value: found.length })}</p>
                <Button size="sm" variant="ghost" icon={pageTaken ? <X size={15} /> : <CheckSquare size={15} />} onClick={() => pick(shown.map((s) => s.id), !pageTaken)}>
                  {t(pageTaken ? "enrollment.clearPicked" : "enrollment.pickAll")}
                </Button>
              </div>
              <ul className="overflow-hidden rounded-xl border border-border">
                {shown.map((student) => (
                  <StudentPickRow key={student.id} student={student} picked={picked.has(student.id)} onPick={() => pick([student.id], !picked.has(student.id))} />
                ))}
              </ul>
              {totalPages > 1 && <div className="mt-3"><Pagination page={page} totalPages={totalPages} onChange={setPage} /></div>}
            </>
          )}
        </div>
        <PickedStudents students={students.filter((student) => picked.has(student.id))} onRemove={(id) => pick([id], false)} />
      </div>
    </BaseModal>
  );
}
