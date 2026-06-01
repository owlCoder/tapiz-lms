import { useNamespace } from "../../../i18n/useNamespace";
import { Button } from "../../../shared/components/ui/forms/Button";
import { Download } from "../../../shared/components/icons";
import { generateIcsCalendar } from "../utils/ics";
import { downloadIcsFile } from "../utils/downloadIcs";
import { minimalSessionToExport } from "../utils/sessionToExport";
import type { MinimalSession } from "./types";

export interface ExportCalendarButtonProps {
  /** Sessions to export. The button is disabled when this list is empty. */
  sessions: MinimalSession[];
  /** Optional .ics filename. Defaults to "tapiz-calendar.ics". */
  filename?: string;
  /** Optional button label override; falls back to the i18n export label. */
  label?: string;
}

export function ExportCalendarButton({ sessions, filename, label }: ExportCalendarButtonProps) {
  const { t } = useNamespace("calendar");

  const handleExport = () => {
    if (sessions.length === 0) return;
    const sessionLabel = t("shared.session");
    const exportSessions = sessions.map((s) => minimalSessionToExport(s, sessionLabel));
    const ics = generateIcsCalendar(exportSessions);
    downloadIcsFile(ics, filename);
  };

  return (
    <Button
      variant="outline-primary"
      size="sm"
      icon={<Download size={14} />}
      disabled={sessions.length === 0}
      onClick={handleExport}
      title={t("export.tooltip")}
    >
      {label ?? t("export.button")}
    </Button>
  );
}
