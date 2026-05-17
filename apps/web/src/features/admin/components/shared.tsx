import { ReactNode } from "react";
import { Search, Info } from "../../../shared/components/icons";

const PLAN_LABEL: Record<string, string> = { starter: "Starter", pro: "Pro", institution: "Institucija" };

export function PlanBadge({ plan }: { plan: string }) {
  const cls =
    plan === "institution" ? "bg-primary-300/20 text-primary-300"
    : plan === "pro" ? "bg-signal-400/20 text-signal-400"
    : "bg-ink-400/60 text-txt-4";
  return (
    <span className={`inline-block font-semibold font-mono text-[9px] tracking-widest uppercase px-2 py-0.5 ${cls}`}>
      {PLAN_LABEL[plan] ?? plan}
    </span>
  );
}

export function StatusBadge({ active }: { active: boolean }) {
  return active
    ? <span className="font-mono text-[9px] tracking-widest uppercase text-signal-400">Aktivan</span>
    : <span className="font-mono text-[9px] tracking-widest uppercase text-warn">Neaktivan</span>;
}

export const iS = "w-full px-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300";
export const labelCls = "block font-mono text-[9px] tracking-[.12em] uppercase text-txt-4 mb-1.5";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      {children}
    </div>
  );
}

export const PLAN_OPTS = ["starter", "pro", "institution"];
export { PLAN_LABEL };

interface SearchBarProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  width?: number;
}

export function SearchBar({ value, onChange, placeholder = "Pretraga...", width = 320 }: SearchBarProps) {
  return (
    <div className="relative" style={{ width }}>
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-txt-4 pointer-events-none">
        <Search size={14} />
      </span>
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full pl-9 pr-3 py-2 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300"
      />
    </div>
  );
}

interface InfoBannerProps {
  text: string;
}

export function InfoBanner({ text }: InfoBannerProps) {
  return (
    <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-primary-50 border border-primary-100 text-xs text-primary-700">
      <Info size={14} className="shrink-0 mt-0.5" />
      <p>{text}</p>
    </div>
  );
}

interface UniversityFilterProps {
  universities: { id: number; name: string; shortName: string }[];
  faculties: { id: number; name: string; shortName: string }[];
  departments?: { id: number; name: string; shortName: string | null }[];
  universityId: number | null;
  facultyId: number | null;
  departmentId?: number | null;
  onUniversity: (id: number | null) => void;
  onFaculty: (id: number | null) => void;
  onDepartment?: (id: number | null) => void;
}

export function FilterBar({
  universities, faculties, departments,
  universityId, facultyId, departmentId,
  onUniversity, onFaculty, onDepartment,
}: UniversityFilterProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-3 bg-ink-200 border border-border">
      <label className={labelCls + " mb-0"}>Filteri:</label>
      <select
        value={universityId ?? ""}
        onChange={(e) => { onUniversity(e.target.value ? Number(e.target.value) : null); onFaculty(null); onDepartment?.(null); }}
        className="px-3 py-1.5 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300"
        style={{ minWidth: 180 }}
      >
        <option value="">Svi univerziteti</option>
        {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
      </select>
      <select
        value={facultyId ?? ""}
        onChange={(e) => { onFaculty(e.target.value ? Number(e.target.value) : null); onDepartment?.(null); }}
        disabled={!universityId}
        className="px-3 py-1.5 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300 disabled:opacity-40"
        style={{ minWidth: 180 }}
      >
        <option value="">Svi fakulteti</option>
        {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} — {f.name}</option>)}
      </select>
      {departments && (
        <select
          value={departmentId ?? ""}
          onChange={(e) => onDepartment?.(e.target.value ? Number(e.target.value) : null)}
          disabled={!facultyId}
          className="px-3 py-1.5 text-sm bg-ink-300 border border-border text-txt-1 outline-none focus:border-primary-300 disabled:opacity-40"
          style={{ minWidth: 180 }}
        >
          <option value="">Svi smerovi</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.shortName ?? d.name}</option>)}
        </select>
      )}
    </div>
  );
}
