import { memo } from "react";
import type { Subject } from "../../models/subjects/Subject";
import { Edit, EyeOff } from "../icons";

interface Props {
  subject: Subject;
  isSelected: boolean;
  onSelect: () => void;
  onEdit?: () => void;
  onDeactivate?: () => void;
  onActivate?: () => void;
  onMouseEnter?: () => void;
}

export const SubjectCard = memo(function SubjectCard({ subject, isSelected, onSelect, onEdit, onDeactivate, onActivate, onMouseEnter }: Props) {
  return (
    <div
      onClick={onSelect}
      onMouseEnter={onMouseEnter}
      className={`card cursor-pointer transition-all hover:border-primary-300 hover:shadow-md ${
        isSelected ? "border-2 border-primary-500" : ""
      } ${!subject.isActive ? "opacity-70 bg-gray-50" : ""}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs bg-primary-100 text-primary-700 px-2 py-0.5 rounded font-semibold">
            {subject.code}
          </span>
          <span className="font-medium text-gray-900">{subject.name}</span>
          {!subject.isActive && (
            <span className="text-xs bg-gray-200 text-gray-500 px-2 py-0.5 rounded-full">neaktivan</span>
          )}
        </div>
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full" title="Maksimalni % odsustva">
            ≤{subject.absenceThreshold} izost.
          </span>
          {onEdit && (
            <button onClick={onEdit} className="p-1.5 rounded-lg hover:bg-primary-50 text-gray-400 hover:text-primary-700 transition-colors" title="Izmeni">
              <Edit />
            </button>
          )}
          {onDeactivate && (
            <button onClick={onDeactivate} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors" title="Deaktiviraj">
              <EyeOff />
            </button>
          )}
          {onActivate && (
            <button
              onClick={onActivate}
              className="p-1.5 rounded-lg hover:bg-green-50 text-gray-400 hover:text-green-600 transition-colors text-xs font-medium px-2"
              title="Aktiviraj"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 11 12 14 22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>
  );
});
