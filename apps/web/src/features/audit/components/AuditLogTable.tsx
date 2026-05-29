import { useTranslation } from "react-i18next";
import type { AuditLogEntry } from "../models/auditModels";
import { AuditLogRow } from "./AuditLogRow";

interface Props {
  entries: AuditLogEntry[];
  isLoading: boolean;
}

export function AuditLogTable({ entries, isLoading }: Props) {
  const { t } = useTranslation("audit");

  return (
    <div className="border border-border overflow-x-auto">
      <table className="w-full text-sm table-collapse">
        <thead>
          <tr className="border-b border-border bg-ink-300">
            {[t("columns.time"), t("columns.action"), t("columns.actor"), t("columns.entity"), t("columns.meta")].map((h) => (
              <th key={h} className="px-3 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            Array.from({ length: 10 }).map((_, i) => (
              <tr key={i} className="border-b border-border">
                {Array.from({ length: 5 }).map((__, j) => (
                  <td key={j} className="px-3 py-2">
                    <div className="h-4 bg-ink-300 rounded animate-pulse w-24" />
                  </td>
                ))}
              </tr>
            ))
          ) : entries.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">
                {t("empty")}
              </td>
            </tr>
          ) : (
            entries.map((e) => <AuditLogRow key={e.id} entry={e} />)
          )}
        </tbody>
      </table>
    </div>
  );
}
