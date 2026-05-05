import { memo } from "react";
import type { Subject } from "../../models/subjects/Subject";
import { CheckCircle, Edit, EyeOff } from "../icons";
import { Tooltip } from "../ui/Tooltip";

interface DragHandleProps {
  onMouseDown?: React.MouseEventHandler;
  onTouchStart?: React.TouchEventHandler;
  [key: string]: unknown;
}

interface Props {
  subject: Subject;
  isSelected: boolean;
  dragHandleProps?: DragHandleProps;
  isDragging?: boolean;
  onSelect: () => void;
  onEdit?: () => void;
  onDeactivate?: () => void;
  onActivate?: () => void;
  onToggleSelfEnrollment?: (enabled: boolean) => void;
  onMouseEnter?: () => void;
}

export const SubjectCard = memo(function SubjectCard({
  subject, isSelected, dragHandleProps, isDragging,
  onSelect, onEdit, onDeactivate, onActivate, onToggleSelfEnrollment, onMouseEnter,
}: Props) {
  return (
    <div
      onClick={onSelect}
      onMouseEnter={onMouseEnter}
      className={`card cursor-pointer transition-all hover:border-primary-300 hover:shadow-md p-3 sm:p-4
        ${isSelected ? "border-2 border-primary-500" : ""}
        ${!subject.isActive ? "opacity-70 bg-gray-50" : ""}
        ${isDragging ? "shadow-xl ring-2 ring-primary-400 opacity-80" : ""}
      `}
    >
      <div className="flex items-center gap-2">
        {/* Drag handle */}
        {dragHandleProps && (
          <div
            {...dragHandleProps}
            onClick={(e) => e.stopPropagation()}
            className="shrink-0 cursor-grab active:cursor-grabbing text-gray-300 hover:text-gray-500 transition-colors p-0.5 -ml-1 select-none"
            title="Prevuci za promenu redosleda"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="9" cy="5" r="1.5"/><circle cx="15" cy="5" r="1.5"/>
              <circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/>
              <circle cx="9" cy="19" r="1.5"/><circle cx="15" cy="19" r="1.5"/>
            </svg>
          </div>
        )}

        {/* Info: 2-row layout — code+name / year+status */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs bg-primary-100 text-primary-700 px-2 py-0.5 rounded font-semibold shrink-0">
              {subject.code}
            </span>
            <span className="font-medium text-gray-900 text-sm truncate">
              {subject.name}
            </span>
          </div>
          {(subject.academicYear || !subject.isActive) && (
            <div className="flex items-center gap-1.5 mt-0.5 pl-0.5">
              {subject.academicYear && (
                <span className="text-xs text-gray-400">{subject.academicYear}</span>
              )}
              {!subject.isActive && (
                <span className="text-xs bg-gray-200 text-gray-500 px-1.5 py-0.5 rounded-full">neaktivan</span>
              )}
            </div>
          )}
        </div>

        {/* Actions — always shrink-0, never compete with name */}
        <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
          <Tooltip text="Maksimalan dozvoljen broj izostanaka">
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full whitespace-nowrap hidden xs:inline">
              ≤{subject.absenceThreshold} izost.
            </span>
          </Tooltip>

          {onToggleSelfEnrollment && (
            <div className="relative group/selfenroll">
              <button
                onClick={() => onToggleSelfEnrollment(!subject.allowSelfEnrollment)}
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                  subject.allowSelfEnrollment
                    ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200"
                    : "bg-gray-50 text-gray-400 hover:bg-gray-100 hover:text-gray-600 border-gray-200"
                }`}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
                  <line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>
                </svg>
                <span className="hidden md:inline">Upis</span>
                <span className={`hidden md:block w-1.5 h-1.5 rounded-full shrink-0 ${subject.allowSelfEnrollment ? "bg-emerald-500" : "bg-gray-300"}`} />
              </button>
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-56 px-2.5 py-1.5 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover/selfenroll:opacity-100 transition-opacity pointer-events-none z-50 shadow-lg text-center leading-snug">
                {subject.allowSelfEnrollment
                  ? "Samostalni upis je omogućen — kliknite da onemogućite"
                  : "Kliknite da dozvolite studentima samostalni upis"}
                <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0"
                  style={{ borderLeft: "5px solid transparent", borderRight: "5px solid transparent", borderTop: "5px solid #111827" }} />
              </div>
            </div>
          )}

          {onEdit && (
            <Tooltip text="Izmeni podatke predmeta" align="right">
              <button
                onClick={onEdit}
                className="p-1.5 rounded-lg hover:bg-primary-50 text-gray-400 hover:text-primary-700 transition-colors"
              >
                <Edit size={16} />
              </button>
            </Tooltip>
          )}
          {onDeactivate && (
            <Tooltip text="Arhiviraj predmet" align="right">
              <button
                onClick={onDeactivate}
                className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors"
              >
                <EyeOff size={16} />
              </button>
            </Tooltip>
          )}
          {onActivate && (
            <Tooltip text="Aktiviraj predmet" align="right">
              <button
                onClick={onActivate}
                className="p-1.5 rounded-lg hover:bg-green-50 text-gray-400 hover:text-primary-600 transition-colors"
              >
                <CheckCircle size={14} />
              </button>
            </Tooltip>
          )}
        </div>
      </div>
    </div>
  );
});
