import { CheckCircle } from "@tapizlabs/ui";
import { dateLocale } from "../../../../utils/date";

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
          <p className="text-sm font-medium text-txt-1 truncate">{lastName} {firstName}</p>
          <p className="text-xs text-txt-3 font-mono">{smer} {indexNumber}/{enrollmentYear}</p>
        </div>
        <span className="text-xs text-txt-3 shrink-0">
          {new Date(recordedAt).toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit" })}
        </span>
      </div>
      <hr className="border-t border-primary-200/30" />
    </>
  );
}

