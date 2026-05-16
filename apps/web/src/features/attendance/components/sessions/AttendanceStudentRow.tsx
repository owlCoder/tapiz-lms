// Single student row inside the attendance modal list.
import { CheckCircle, X } from "../../../../shared/components/icons";

interface PresentRowProps {
  id: number;
  firstName: string;
  lastName: string;
  smer: string;
  indexNumber: number;
  enrollmentYear: number;
  recordedAt: string;
}

export function PresentStudentRow({ firstName, lastName, smer, indexNumber, enrollmentYear, recordedAt }: PresentRowProps) {
  return (
    <>
      <div className="flex items-center gap-3 px-3 py-2.5">
        <CheckCircle size={14} className="text-emerald-500 shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">{lastName} {firstName}</p>
          <p className="text-xs text-gray-400 font-mono">{smer} {indexNumber}/{enrollmentYear}</p>
        </div>
        <span className="text-xs text-gray-400 shrink-0">
          {new Date(recordedAt).toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" })}
        </span>
      </div>
      <hr className="border-t border-primary-200/30" />
    </>
  );
}

interface AbsentRowProps {
  firstName: string;
  lastName: string;
  smer: string;
  indexNumber: number;
  enrollmentYear: number;
}

export function AbsentStudentRow({ firstName, lastName, smer, indexNumber, enrollmentYear }: AbsentRowProps) {
  return (
    <>
      <div className="flex items-center gap-3 px-3 py-2.5">
        <X size={14} className="text-red-400 shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">{lastName} {firstName}</p>
          <p className="text-xs text-gray-400 font-mono">{smer} {indexNumber}/{enrollmentYear}</p>
        </div>
      </div>
      <hr className="border-t border-primary-200/30" />
    </>
  );
}
