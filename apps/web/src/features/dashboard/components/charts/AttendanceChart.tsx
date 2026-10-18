import { useState, useEffect, useMemo } from "react";
import { EmptyState, Select } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { SubjectReport } from "../../../../shared/models/SubjectReport";
import { BarChart } from "@tapizlabs/ui";

export function AttendanceChart({ reports }: { reports: SubjectReport[] }) {
  const { t } = useNamespace(["dashboard", "attendance"]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | "all">("all");
  const [selectedType, setSelectedType] = useState<string | "all">("all");

  const allSessions = useMemo(() => {
    const src = selectedSubjectId === "all" ? reports : reports.filter((r) => r.subjectId === selectedSubjectId);
    return src.flatMap((r) => r.sessionAttendance).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [reports, selectedSubjectId]);

  const availableTypes = useMemo(() => {
    const types = new Set(allSessions.map((s) => s.sessionType).filter(Boolean) as string[]);
    return Array.from(types);
  }, [allSessions]);

  const filtered = useMemo(() => {
    let s = allSessions;
    if (selectedType !== "all") s = s.filter((x) => x.sessionType === selectedType);
    return s.slice(-10);
  }, [allSessions, selectedType]);

  const maxPct = Math.max(...filtered.map((s) => s.pct), 1);
  const avgPct = filtered.length > 0 ? Math.round(filtered.reduce((a, s) => a + s.pct, 0) / filtered.length) : 0;

  useEffect(() => {
    const timer = setTimeout(() => setSelectedType("all"), 0);
    return () => clearTimeout(timer);
  }, [selectedSubjectId]);

  return (
    <div
      className="flex flex-col rounded-xl border border-border/70 bg-ink-200 shadow-sm animate-fade-in-up"
      style={{ animationDelay: "80ms" }}
    >
      {/* Header */}
      <div className="border-b border-border px-4.5 py-3.5 flex flex-col gap-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="grid size-8 shrink-0 place-items-center rounded-md border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1">
              <BarChart size={16} />
            </div>
            <div className="min-w-0">
              <div className="font-display text-sm font-semibold text-txt-1">{t("attendanceChart.title")}</div>
              <div className="kicker mt-0.5 text-txt-3">{t("attendanceChart.subtitle")}</div>
            </div>
          </div>
          <Select
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value === "all" ? "all" : Number(e.target.value))}
            className="rounded-sm px-2 py-1 text-xs shrink-0 max-w-40 truncate"
          >
            <option value="all">{t("attendanceChart.allSubjects")}</option>
            {reports.map((r) => <option key={r.subjectId} value={r.subjectId}>{r.subjectName}</option>)}
          </Select>
        </div>
        {availableTypes.length > 1 && (
          <div className="flex gap-1 flex-wrap">
            <button
              onClick={() => setSelectedType("all")}
              className={`rounded-lg px-2.5 py-1 text-2xs font-semibold border transition-colors duration-200 ease-editorial ${selectedType === "all"
                ? "border-transparent bg-(--tapiz-icon-tile-bg) text-(--tapiz-icon-tile-fg)"
                : "bg-transparent border-border-hi text-txt-3 hover:bg-ink-300 hover:text-txt-1"}`}
            >{t("attendanceChart.allTypes")}</button>
            {availableTypes.map((type) => (
              <button
                key={type}
                onClick={() => setSelectedType(type)}
                className={`rounded-lg px-2.5 py-1 text-2xs font-semibold border transition-colors duration-200 ease-editorial ${selectedType === type
                  ? "border-transparent bg-(--tapiz-icon-tile-bg) text-(--tapiz-icon-tile-fg)"
                  : "bg-transparent border-border-hi text-txt-3 hover:bg-ink-300 hover:text-txt-1"}`}
              >{t(`attendance:sessionTypes.${type}`, { defaultValue: type })}</button>
            ))}
          </div>
        )}
      </div>

      {/* Chart body */}
      <div className="p-4.5 pb-3.5 flex-1 flex flex-col">
        {filtered.length === 0 ? (
          <EmptyState
            glyph="attendance"
            icon={<BarChart size={24} />}
            size="compact"
            surface={false}
            className="min-h-52"
            message={t("attendanceChart.noData")}
          />
        ) : (
          <>
            {/* Bars */}
            <div className="flex items-end gap-1 h-[clamp(120px,18vw,168px)] flex-1">
              {filtered.map((s, i) => {
                const isHighest = s.pct === Math.max(...filtered.map(x => x.pct));
                const barH = Math.max(4, Math.round((s.pct / maxPct) * 104));
                return (
                  <div key={i} className="flex flex-col items-center flex-1 gap-0.75">
                    <span className={`text-3xs ${isHighest ? "text-signal-400" : "text-txt-3"}`}>
                      {Math.round(s.pct)}%
                    </span>
                    <div
                      className="tz-bar w-full rounded-t-sm transition-all"
                      style={{
                        height: barH,
                        background: isHighest ? "var(--color-signal-400)" : "var(--color-primary-400)",
                        animationDelay: `${i * 60}ms`,
                      }}
                      title={`Termin ${s.sessionNumber}: ${Math.round(s.pct)}% (${s.count} prisutnih)`}
                    />
                    <span className="text-3xs text-txt-4">T{s.sessionNumber}</span>
                  </div>
                );
              })}
            </div>

            {/* Stat strip */}
            <div className="grid grid-cols-3 border-t border-border mt-3">
              {[
                [t("attendanceChart.sessions"), String(filtered.length)],
                [t("attendanceChart.average"), `${avgPct}%`],
                [t("attendanceChart.maximum"), `${Math.round(Math.max(...filtered.map(s => s.pct)))}%`],
              ].map(([k, v], i) => (
                <div key={i} className={`p-2.5 px-3 ${i > 0 ? "border-l border-border" : ""}`}>
                  <div className="kicker text-txt-4">{k}</div>
                  <div className="font-display text-lg font-semibold text-txt-1 mt-0.75">{v}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
