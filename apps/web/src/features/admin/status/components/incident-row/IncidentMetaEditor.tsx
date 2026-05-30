import { useTranslation } from "react-i18next";
import { adminInputClass as inputClass } from "../../../components/adminFormStyles";
import type { Severity, Status } from "../../types";
import type { IncidentMetaEditorProps } from "./types";

export function IncidentMetaEditor({ severity, status, onChange }: IncidentMetaEditorProps) {
  const { t } = useTranslation("admin");

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div>
        <div className="font-mono text-[9px] tracking-widest uppercase mb-1.5 text-txt-4">
          {t("status.severity")}
        </div>
        <select className={inputClass} value={severity} onChange={(e) => onChange({ severity: e.target.value as Severity })}>
          <option value="minor">Minor</option>
          <option value="major">Major</option>
          <option value="critical">Critical</option>
        </select>
      </div>
      <div>
        <div className="font-mono text-[9px] tracking-widest uppercase mb-1.5 text-txt-4">
          {t("status.statusLabel")}
        </div>
        <select className={inputClass} value={status} onChange={(e) => onChange({ status: e.target.value as Status })}>
          <option value="investigating">Investigating</option>
          <option value="identified">Identified</option>
          <option value="monitoring">Monitoring</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>
    </div>
  );
}
