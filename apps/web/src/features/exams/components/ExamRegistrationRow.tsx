import { useTranslation } from "react-i18next";
import type { ExamRegistration } from "@tapizlabs/sdk/exams";
import { CheckMark } from "../../../shared/components/ui/CheckMark";
import { formatDateTime, isoToLocalDatetimeInput, localDatetimeToIso } from "../../../utils/date";
import { DateTimeField } from "../../../shared/components/ui/date/DateTimeField";

interface ExamRegistrationRowProps {
  registration: ExamRegistration;
  seat: number | string | null;
  selected: boolean;
  onToggle: () => void;
  onSlotChange: (assignedSlotAt: string | null) => void;
}

export function ExamRegistrationRow({ registration: r, seat, selected, onToggle, onSlotChange }: ExamRegistrationRowProps) {
  const { t } = useTranslation("subjects");
  const name = `${r.lastName} ${r.firstName}`;

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border px-3 py-2.5 first:border-t-0">
      <button type="button" role="checkbox" aria-checked={selected} onClick={onToggle} className="flex min-w-0 flex-1 basis-52 cursor-pointer items-center gap-3 text-left">
        <CheckMark checked={selected} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-txt-1">{name}</span>
          <span className="block text-xs text-txt-4">
            {r.smer} {r.indexNumber}/{r.enrollmentYear} · {formatDateTime(r.registeredAt)}
            {seat !== null && ` · ${t("exams.card.seatLabel")} ${seat}`}
          </span>
        </span>
      </button>
      <DateTimeField
        aria-label={`${t("exams.card.slotLabel")}: ${name}`}
        className="w-full min-w-0 sm:w-56"
        value={isoToLocalDatetimeInput(r.assignedSlotAt)}
        onChange={(value) => onSlotChange(localDatetimeToIso(value))}
      />
    </li>
  );
}
