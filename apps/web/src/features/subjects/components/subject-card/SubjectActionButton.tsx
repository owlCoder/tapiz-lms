import { Tooltip } from "../../../../shared/components/ui/Tooltip";
import type { SubjectActionButtonProps } from "./types";

export function SubjectActionButton({ tooltip, hoverClass, onClick, children }: SubjectActionButtonProps) {
  return (
    <Tooltip text={tooltip} align="right">
      <button
        onClick={onClick}
        className={`flex cursor-pointer bg-transparent p-1.25 text-txt-4 transition-colors ${hoverClass}`}
        type="button"
      >
        {children}
      </button>
    </Tooltip>
  );
}
