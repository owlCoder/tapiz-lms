import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TeamMember } from "@tapizlabs/sdk/teams";
import * as Icon from "@tapizlabs/ui";
import { UserInitialsAvatar } from "../../../shared/components/layout/avatar/UserInitialsAvatar";

interface TeamMemberChipProps {
  member: TeamMember;
  onRemove: () => void;
}

export function TeamMemberChip({ member, onRemove }: TeamMemberChipProps) {
  const { t } = useTranslation("subjects");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-lg border border-border bg-ink-200 py-1 pl-1.5 pr-3 transition-colors hover:border-primary-300/30 hover:bg-(--tapiz-selected-soft)"
      >
        <UserInitialsAvatar firstName={member.firstName} lastName={member.lastName} size="sm" />
        <span className="flex min-w-0 flex-col items-start leading-tight">
          <span className="max-w-28 truncate text-xs font-semibold text-txt-1">
            {member.smer} {member.indexNumber}/{member.enrollmentYear}
          </span>
          <span className="max-w-28 truncate text-2xs font-normal text-txt-4">
            {member.firstName} {member.lastName}
          </span>
        </span>
      </button>

      {open && (
        <div className="absolute left-0 top-full z-20 mt-1.5 w-52 overflow-hidden rounded-lg border border-border bg-ink-200 shadow-lg">
          <div className="border-b border-border px-3 py-2.5">
            <p className="text-sm font-semibold text-txt-1">{member.smer} {member.indexNumber}/{member.enrollmentYear}</p>
            <p className="text-xs text-txt-4">{member.lastName} {member.firstName}</p>
          </div>
          <button
            type="button"
            className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-xs font-medium text-warn transition-colors hover:bg-ink-300"
            onClick={() => { setOpen(false); onRemove(); }}
          >
            <Icon.X size={13} />
            {t("teams.card.removeMember")}
          </button>
        </div>
      )}
    </div>
  );
}
