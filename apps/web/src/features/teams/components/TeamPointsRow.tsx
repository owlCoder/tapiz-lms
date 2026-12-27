import { useState } from "react";
import type { TeamMember } from "@tapizlabs/sdk/teams";
import { Avatar, Check, RefreshCw } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { fullName, indexLabel } from "../../../utils/studentNames";

interface TeamPointsRowProps {
  member: TeamMember;
  /** `undefined` while the sheet has no row for this student. */
  value: string | undefined;
  maxPoints: number | null;
  /** Resolves to true when the points were saved. */
  onSave: (value: string) => Promise<boolean>;
}

/** One member's points, saved on leaving the field. */
export function TeamPointsRow({ member, value, maxPoints, onSave }: TeamPointsRowProps) {
  const { t } = useNamespace("subjects");
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const name = fullName(member);

  const save = async (input: HTMLInputElement) => {
    // Leaving a field untouched must not write a grade.
    if (input.value === input.defaultValue) return;
    setState("saving");
    setState((await onSave(input.value)) ? "saved" : "idle");
  };

  return (
    <li className="flex min-h-14 items-center gap-3 border-t border-(--tapiz-card-border) px-4 py-2">
      <Avatar name={name} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-txt-1">{name}</span>
        <span className="block font-mono text-xs text-txt-3">{indexLabel(member)}</span>
      </span>
      <span aria-hidden="true" className="grid w-4 shrink-0 place-items-center text-txt-3">
        {state === "saving" && <RefreshCw size={14} className="animate-spin" />}
        {state === "saved" && <Check size={14} className="text-good" />}
      </span>
      <input
        key={value ?? "none"}
        type="number"
        inputMode="decimal"
        defaultValue={value ?? ""}
        disabled={value === undefined}
        aria-label={`${t("teams.points.title")}: ${name}`}
        onBlur={(event) => void save(event.currentTarget)}
        onKeyDown={(event) => {
          if (event.key === "Escape") event.currentTarget.value = event.currentTarget.defaultValue;
          if (event.key === "Enter" || event.key === "Escape") event.currentTarget.blur();
        }}
        className="h-9 w-20 shrink-0 [appearance:textfield] rounded-[10px] border border-border bg-ink-200 text-center font-mono text-sm font-semibold text-txt-1 outline-none focus:border-txt-1 disabled:opacity-40 [&::-webkit-inner-spin-button]:appearance-none"
      />
      <span className="w-10 shrink-0 font-mono text-xs text-txt-3">{maxPoints != null ? `/ ${maxPoints}` : ""}</span>
    </li>
  );
}
