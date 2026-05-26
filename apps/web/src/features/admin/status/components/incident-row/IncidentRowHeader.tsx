import { ChevronDown } from "../../../../../shared/components/icons";
import { SEV_COLOR, STA_COLOR } from "../../constants";
import { localizedText } from "../../utils";
import { StatusBadge } from "../StatusBadge";
import type { IncidentRowHeaderProps } from "./types";

export function IncidentRowHeader({ incident, language, open, onToggle }: IncidentRowHeaderProps) {
  return (
    <div
      className={`flex items-center justify-between gap-3 px-4 py-3 flex-wrap cursor-pointer select-none bg-ink-300 ${
        open ? "border-b border-border" : "border-b border-transparent"
      }`}
      onClick={onToggle}
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <span className="w-2 h-2 rounded-full shrink-0" style={{ background: SEV_COLOR[incident.severity] }} />
        <div className="min-w-0">
          <span className="font-semibold text-sm block truncate text-txt-1">
            {localizedText(incident.title, incident.translations, language)}
          </span>
          <span className="font-mono text-[10px] text-txt-4">{incident.displayId}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <StatusBadge label={incident.severity} color={SEV_COLOR[incident.severity]} />
        <StatusBadge label={incident.status} color={STA_COLOR[incident.status]} />
        <ChevronDown
          size={14}
          className={`text-txt-4 transition-transform duration-300 ease-out ${open ? "rotate-180" : "rotate-0"}`}
        />
      </div>
    </div>
  );
}
