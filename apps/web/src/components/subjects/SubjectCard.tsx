import { memo } from "react";
import type { Subject } from "../../models/subjects/Subject";
import { CheckCircle, Edit, EyeOff } from "../icons";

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
      className={`card cursor-pointer transition-all hover:border-primary-300 hover:shadow-md 
        ${isSelected ? "border-2 border-primary-500" : ""} 
        ${!subject.isActive ? "opacity-70 bg-gray-50" : ""} 
        ${isDragging ? "shadow-xl ring-2 ring-primary-400 opacity-80" : ""}
        p-3 sm:p-4
      `}
    >
      {/* On desktop (sm+): original horizontal layout with no wrap */}
      {/* On mobile: allow wrap with smaller gaps, and the buttons row can shift below if needed */}
      <div className="flex flex-wrap items-start sm:flex-nowrap sm:items-center gap-x-3 gap-y-2 sm:gap-x-4">
        {/* Drag handle + core info group */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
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
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:flex-nowrap sm:gap-x-2">
            <span className="font-mono text-xs bg-primary-100 text-primary-700 px-2 py-0.5 rounded font-semibold shrink-0">
              {subject.code}
            </span>
            <span className="font-medium text-gray-900 truncate max-w-40 sm:max-w-none">
              {subject.name}
            </span>
            {subject.academicYear && (
              <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full shrink-0">
                {subject.academicYear}
              </span>
            )}
            {!subject.isActive && (
              <span className="text-xs bg-gray-200 text-gray-500 px-2 py-0.5 rounded-full shrink-0">
                neaktivan
              </span>
            )}
          </div>
        </div>

        {/* Badge + action buttons - on mobile this may wrap to next line */}
        <div className="flex items-center gap-2 shrink-0 ml-auto sm:ml-0" onClick={(e) => e.stopPropagation()}>
          <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full whitespace-nowrap" title="Maksimalni broj izostanaka">
            ≤{subject.absenceThreshold} izost.
          </span>
          <div className="flex items-center gap-1">
            {onToggleSelfEnrollment && (
              <button
                onClick={() => onToggleSelfEnrollment(!subject.allowSelfEnrollment)}
                title={subject.allowSelfEnrollment ? "Onemogući samostalni upis" : "Dozvoli samostalni upis"}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition-colors ${
                  subject.allowSelfEnrollment
                    ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    : "bg-gray-100 text-gray-400 hover:bg-gray-200 hover:text-gray-600"
                }`}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
                  <line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>
                </svg>
                <span className="hidden sm:inline">{subject.allowSelfEnrollment ? "Upis ON" : "Upis OFF"}</span>
              </button>
            )}
            {onEdit && (
              <button
                onClick={onEdit}
                className="p-1.5 rounded-lg hover:bg-primary-50 text-gray-400 hover:text-primary-700 transition-colors"
                title="Izmena"
              >
                <Edit size={16} />
              </button>
            )}
            {onDeactivate && (
              <button
                onClick={onDeactivate}
                className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors"
                title="Arhiviranje predmeta"
              >
                <EyeOff size={16} />
              </button>
            )}
            {onActivate && (
              <button
                onClick={onActivate}
                className="p-1.5 rounded-lg hover:bg-green-50 text-gray-400 hover:text-primary-600 transition-colors text-xs font-medium px-2"
                title="Aktivacija predmeta"
              >
                <CheckCircle size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});