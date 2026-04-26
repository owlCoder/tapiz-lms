import { useState, useEffect, useMemo } from "react";
import { EmptyState } from "../../../components/shared/EmptyState";
import type { SubjectReport } from "../../../models/reports/SubjectReport";
import { Calendar, Info } from "../../icons";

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

  useEffect(() => {
    const timer = setTimeout(() => setSelectedType("all"), 0);
    return () => clearTimeout(timer);
  }, [selectedSubjectId]);

  return (
    <div className="card lg:col-span-2" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "80ms" }}>
      {/* Header with icon, title, and subtitle */}
                  <div className="flex items-center gap-3 mb-5">
                    <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
                      <Calendar size={18} className="text-primary-600" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-gray-900">
                        Predmeti po prisustvu
                      </h3>
                      <p className="text-xs text-primary-600 mt-0.5">
                        Sedmični izveštaj, opadajuće od predmeta sa najviše prisustva
                      </p>
                    </div>
                  </div>
      <div className="flex flex-wrap gap-2 mt-2 mb-4">
        <select
          value={selectedSubjectId}
          onChange={(e) => setSelectedSubjectId(e.target.value === "all" ? "all" : Number(e.target.value))}
          className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-primary-400"
        >
          <option value="all">Svi predmeti</option>
          {reports.map((r) => <option key={r.subjectId} value={r.subjectId}>{r.subjectName}</option>)}
        </select>
        {availableTypes.length > 1 && (
          <div className="flex gap-1 flex-wrap">
            <button onClick={() => setSelectedType("all")} className={`text-[10px] px-2 py-1 rounded-lg font-medium ${selectedType === "all" ? "bg-primary-100 text-primary-700" : "bg-gray-100 text-gray-500"}`}>Sve</button>
            {availableTypes.map((t) => (
              <button key={t} onClick={() => setSelectedType(t)} className={`text-[10px] px-2 py-1 rounded-lg font-medium ${selectedType === t ? "bg-primary-100 text-primary-700" : "bg-gray-100 text-gray-500"}`}>{t}</button>
            ))}
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState  icon={<Info size={24} className="text-primary-700" />} message="Nema podataka za ovaj period." />
      ) : (
        <>
          <div className="flex items-end gap-1.5 h-40">
            {filtered.map((s, i) => (
              <div key={i} className="flex flex-col items-center flex-1 gap-1">
                <span className="text-[10px] font-semibold text-gray-500">{Math.round(s.pct)}%</span>
                <div className="relative w-full flex items-end rounded-t-sm overflow-hidden" style={{ height: "90px" }}>
                  <div className="w-full bg-primary-400 hover:bg-primary-500 transition-colors rounded-t-sm" style={{ height: `${(s.pct / maxPct) * 90}px`, animation: "var(--animate-fade-in-up)", animationDelay: `${100 + i * 50}ms` }} title={`Termin ${s.sessionNumber}: ${Math.round(s.pct)}% (${s.count} prisutnih)`} />
                </div>
                <span className="text-[9px] text-gray-400">T{s.sessionNumber}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 pt-3 border-t border-gray-100 flex justify-between text-xs text-gray-500">
            <span>Prikazano: <strong className="text-gray-700">{filtered.length}</strong> termina</span>
            <span>Prosek: <strong className="text-gray-700">{filtered.length > 0 ? Math.round(filtered.reduce((a, s) => a + s.pct, 0) / filtered.length) : "—"}%</strong></span>
          </div>
        </>
      )}
    </div>
  );
}