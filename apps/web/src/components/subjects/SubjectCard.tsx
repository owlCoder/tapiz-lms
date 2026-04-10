import { memo } from "react";
import type { Subject } from "../../models/subjects/Subject";
import { EditIcon, TrashIcon } from "../icons/ActionIcons";

interface Props {
  subject: Subject;
  isSelected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDeactivate: () => void;
  onMouseEnter?: () => void;
}

export const SubjectCard = memo(function SubjectCard({ subject, isSelected, onSelect, onEdit, onDeactivate, onMouseEnter }: Props) {
  return (
    <div
      onClick={onSelect}
      onMouseEnter={onMouseEnter}
      className={`card cursor-pointer transition-all hover:border-primary-300 hover:shadow-md ${
        isSelected ? "border-2 border-primary-500" : ""
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs bg-primary-100 text-primary-700 px-2 py-0.5 rounded font-semibold">
            {subject.code}
          </span>
          <span className="font-medium text-gray-900">{subject.name}</span>
        </div>
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full" title="Maksimalni % odsustva">
            ≤{subject.absenceThreshold} izost.
          </span>
          <button onClick={onEdit} className="p-1.5 rounded-lg hover:bg-primary-50 text-gray-400 hover:text-primary-700 transition-colors" title="Izmeni">
            <EditIcon />
          </button>
          <button onClick={onDeactivate} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors" title="Deaktiviraj">
            <TrashIcon />
          </button>
        </div>
      </div>
    </div>
  );
});
