import { Tooltip } from "@tapizlabs/ui";
import type { SubjectActionButtonProps } from "./types";

export function SubjectActionButton({ tooltip, hoverClass, onClick, children }: SubjectActionButtonProps) {
  return (
    <Tooltip text={tooltip} align="right">
      <button
        onClick={onClick}
        className={`flex cursor-pointer bg-transparent p-1.25 text-txt-4 transition-colors ${hoverClass}`}
        type="button"
        aria-label={tooltip}
      >
        {children}
      </button>
    </Tooltip>
  );
}

