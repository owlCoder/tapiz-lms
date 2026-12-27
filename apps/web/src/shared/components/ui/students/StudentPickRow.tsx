import { Avatar } from "@tapizlabs/ui";
import type { Student } from "../../../models/Student";
import { fullName, indexLabel } from "../../../../utils/studentNames";
import { CheckMark } from "../CheckMark";

interface StudentPickRowProps {
  student: Student;
  picked: boolean;
  onPick: () => void;
}

/** A student who can be chosen; the whole row is the checkbox. */
export function StudentPickRow({ student, picked, onPick }: StudentPickRowProps) {
  const name = fullName(student);
  return (
    <li className="border-t border-border first:border-t-0">
      <button type="button" role="checkbox" aria-checked={picked} onClick={onPick} className={`flex w-full cursor-pointer items-center gap-3 px-3 py-2 text-left ${picked ? "bg-ink-300" : "hover:bg-(--tapiz-bg-soft)"}`}>
        <CheckMark checked={picked} />
        <Avatar name={name} size="sm" />
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-txt-1">{name}</span>
        <span className="shrink-0 font-mono text-xs text-txt-2">{indexLabel(student)}</span>
      </button>
    </li>
  );
}
