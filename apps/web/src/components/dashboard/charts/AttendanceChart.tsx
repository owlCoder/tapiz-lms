import { useState, useEffect, useMemo } from "react";
import { EmptyState } from "../../../components/shared/EmptyState";
import type { SubjectReport } from "../../../models/reports/SubjectReport";
import { Info } from "../../icons";

export function AttendanceChart({ reports }: { reports: SubjectReport[] }) {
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
      className="lg:col-span-2"
      style={{
        background: "var(--color-ink-200)",
        border: "1px solid var(--color-border)",
        display: "flex",
        flexDirection: "column",
        animation: "var(--animate-fade-in-up)",
        animationDelay: "80ms",
      }}
    >
      {/* Header */}
      <div style={{
        borderBottom: "1px solid var(--color-border)",
        padding: "14px 18px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        flexWrap: "wrap",
      }}>
        <div>
          <div className="kicker" style={{ color: "var(--color-primary-300)" }}>03 · PRISUSTVO PO TERMINIMA</div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 16, fontWeight: 600, letterSpacing: 0, marginTop: 4, color: "var(--color-txt-1)" }}>
            Sedmični grafik prisustva
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <select
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value === "all" ? "all" : Number(e.target.value))}
            style={{ padding: "4px 8px", fontSize: 11, fontFamily: "var(--font-mono)" }}
          >
            <option value="all">Svi predmeti</option>
            {reports.map((r) => <option key={r.subjectId} value={r.subjectId}>{r.subjectName}</option>)}
          </select>
          {availableTypes.length > 1 && (
            <div style={{ display: "flex", gap: 4 }}>
              <button
                onClick={() => setSelectedType("all")}
                style={{
                  padding: "4px 10px",
                  fontFamily: "var(--font-mono)",
                  fontSize: 10,
                  letterSpacing: "0.1em",
                  background: selectedType === "all" ? "var(--color-primary-300)" : "transparent",
                  color: selectedType === "all" ? "#000" : "var(--color-txt-3)",
                  border: "1px solid",
                  borderColor: selectedType === "all" ? "var(--color-primary-300)" : "var(--color-border-hi)",
                }}
              >SVE</button>
              {availableTypes.map((t) => (
                <button
                  key={t}
                  onClick={() => setSelectedType(t)}
                  style={{
                    padding: "4px 10px",
                    fontFamily: "var(--font-mono)",
                    fontSize: 10,
                    letterSpacing: "0.1em",
                    background: selectedType === t ? "var(--color-primary-300)" : "transparent",
                    color: selectedType === t ? "#000" : "var(--color-txt-3)",
                    border: "1px solid",
                    borderColor: selectedType === t ? "var(--color-primary-300)" : "var(--color-border-hi)",
                  }}
                >{t.toUpperCase()}</button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Chart body */}
      <div style={{ padding: "18px 18px 14px", flex: 1, display: "flex", flexDirection: "column" }}>
        {filtered.length === 0 ? (
          <EmptyState icon={<Info size={24} className="text-primary-700" />} message="Nema podataka za ovaj period." />
        ) : (
          <>
            {/* Bars */}
            <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: "clamp(120px, 18vw, 168px)", flex: 1 }}>
              {filtered.map((s, i) => {
                const isHighest = s.pct === Math.max(...filtered.map(x => x.pct));
                const barH = Math.max(4, Math.round((s.pct / maxPct) * 104));
                return (
                  <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1, gap: 3 }}>
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: isHighest ? "var(--color-signal-400)" : "var(--color-txt-3)" }}>
                      {Math.round(s.pct)}%
                    </span>
                    <div
                      className="tz-bar"
                      style={{
                        width: "100%",
                        height: barH,
                        background: isHighest ? "var(--color-signal-400)" : "var(--color-primary-400)",
                        animationDelay: `${i * 60}ms`,
                      }}
                      title={`Termin ${s.sessionNumber}: ${Math.round(s.pct)}% (${s.count} prisutnih)`}
                    />
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--color-txt-4)" }}>T{s.sessionNumber}</span>
                  </div>
                );
              })}
            </div>

            {/* Stat strip */}
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              borderTop: "1px solid var(--color-border)",
              marginTop: 12,
            }}>
              {[
                ["TERMINA", String(filtered.length)],
                ["PROSEK", `${avgPct}%`],
                ["MAKSIMUM", `${Math.round(Math.max(...filtered.map(s => s.pct)))}%`],
              ].map(([k, v], i) => (
                <div key={i} style={{
                  padding: "10px 12px",
                  borderLeft: i > 0 ? "1px solid var(--color-border)" : "none",
                }}>
                  <div className="kicker" style={{ color: "var(--color-txt-4)" }}>{k}</div>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 18, fontWeight: 600, color: "var(--color-txt-1)", marginTop: 3 }}>{v}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
