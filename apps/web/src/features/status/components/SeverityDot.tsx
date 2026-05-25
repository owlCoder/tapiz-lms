import { SEV_COLOR } from "../constants";
import type { IncidentSeverity } from "../types";

interface SeverityDotProps {
  severity: IncidentSeverity;
}

export function SeverityDot({ severity }: SeverityDotProps) {
  return <span className="w-2 h-2 rounded-full shrink-0 mt-0.75" style={{ background: SEV_COLOR[severity] }} />;
}
