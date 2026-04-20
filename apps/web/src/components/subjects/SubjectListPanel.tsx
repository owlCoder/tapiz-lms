// Left-column panel: active/inactive tab switcher + subject cards list.
import { Subject } from "../../models/subjects/Subject";
import { SubjectCard } from "./SubjectCard";
import { EmptyState } from "../shared/EmptyState";

type SubjectTab = "aktivni" | "neaktivni";

interface Props {
  subjects: Subject[];
  inactiveSubjects: Subject[];
  tab: SubjectTab;
  selectedSubjectId: number | null;
  onTabChange: (t: SubjectTab) => void;
  onSelect: (s: Subject) => void;
  onEdit?: (s: Subject) => void;
  onDeactivate?: (s: Subject) => void;
  onActivate?: (s: Subject) => void;
  onHover: (id: number) => void;
}

export function SubjectListPanel({
  subjects,
  inactiveSubjects,
  tab,
  selectedSubjectId,
  onTabChange,
  onSelect,
  onEdit,
  onDeactivate,
  onActivate,
  onHover,
}: Props) {
  const displayed = tab === "aktivni" ? subjects : inactiveSubjects;

  return (
    <div className="space-y-3">
      {/* Tab switcher */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        {(["aktivni", "neaktivni"] as SubjectTab[]).map((t) => (
          <button
            key={t}
            onClick={() => onTabChange(t)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${
              tab === t ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <span className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${t === "aktivni" ? "bg-green-400" : "bg-gray-400"}`} />
              {t === "aktivni" ? "Aktivni" : "Neaktivni"}
              <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${
                tab === t ? "bg-primary-100 text-primary-700" : "bg-gray-200 text-gray-500"
              }`}>
                {t === "aktivni" ? subjects.length : inactiveSubjects.length}
              </span>
            </span>
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-2">
        {displayed.length === 0 && (
          <EmptyState message={tab === "aktivni" ? "Nemate aktivnih predmeta." : "Nemate neaktivnih predmeta."} />
        )}
        {displayed.map((s) => (
          <SubjectCard
            key={s.id}
            subject={s}
            isSelected={selectedSubjectId === s.id}
            onSelect={() => onSelect(s)}
            onEdit={tab === "aktivni" && onEdit ? () => onEdit(s) : undefined}
            onDeactivate={tab === "aktivni" && onDeactivate ? () => onDeactivate(s) : undefined}
            onActivate={tab === "neaktivni" && onActivate ? () => onActivate(s) : undefined}
            onMouseEnter={() => onHover(s.id)}
          />
        ))}
      </div>
    </div>
  );
}
