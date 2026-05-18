// Multi-step registration wizard covering study program, institution, personal info, and password.
import { useEffect, useState } from "react";
import { authService } from "../../../services/authService";
import { Book, Calendar, ChevronDown, Eye, EyeOff, Hash, Info, LockIcon, Mail, User } from "../../../shared/components/icons";
import { SMERS, YEARS, type RegisterForm, passwordStrength } from "../../../utils/register";

function FieldWrapper({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="relative">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10">{icon}</span>
      {children}
    </div>
  );
}
function SelectWrapper({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="relative">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10">{icon}</span>
      {children}
      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"><ChevronDown /></span>
    </div>
  );
}

export function Step0({ form, set }: { form: RegisterForm; set: (k: string, v: string) => void }) {
  return (
    <div className="space-y-4" style={{ animation: "fade-in-up 0.3s ease both" }}>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Smer</label>
          <SelectWrapper icon={<Book size={16} />}>
            <select className="input-field pl-10 pr-8 appearance-none" value={form.smer} onChange={e => set("smer", e.target.value)}>
              {SMERS.map(s => <option key={s}>{s}</option>)}
            </select>
          </SelectWrapper>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Broj indeksa</label>
          <FieldWrapper icon={<Hash />}>
            <input type="number" className="input-field pl-10" min={1} max={300} placeholder="npr. 42" value={form.indexNumber} onChange={e => set("indexNumber", e.target.value)} />
          </FieldWrapper>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Godina upisa</label>
          <SelectWrapper icon={<Calendar />}>
            <select className="input-field pl-10 pr-8 appearance-none" value={form.enrollmentYear} onChange={e => set("enrollmentYear", e.target.value)}>
              {YEARS.map(y => <option key={y}>{y}</option>)}
            </select>
          </SelectWrapper>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Broj grupe <span className="text-gray-400 font-normal">(opciono)</span>
          </label>
          <FieldWrapper icon={<Hash size={16} />}>
            <input
              type="number"
              className="input-field pl-10"
              min={1}
              max={100}
              placeholder="npr. 3"
              value={form.grupa}
              onChange={e => set("grupa", e.target.value)}
            />
          </FieldWrapper>
        </div>
      </div>
    </div>
  );
}

export function Step1Institution({ form, set }: { form: RegisterForm; set: (k: string, v: string) => void }) {
  const [universities, setUniversities] = useState<{ id: number; name: string; shortName: string }[]>([]);
  const [faculties, setFaculties] = useState<{ id: number; name: string; shortName: string }[]>([]);
  const [loadingFac, setLoadingFac] = useState(false);

  useEffect(() => {
    authService.getUniversities().then((r) => setUniversities(r.data)).catch(() => {});
  }, []);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setFaculties([]);
    if (!form.universityId) return;
    setLoadingFac(true);
    authService.getFacultiesByUniversity(Number(form.universityId))
      .then((r) => setFaculties(r.data))
      .catch(() => setFaculties([]))
      .finally(() => setLoadingFac(false));
  }, [form.universityId]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const inputCls = "w-full border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-800 outline-none transition focus:border-primary-400 focus:ring-2 focus:ring-primary-100 appearance-none";

  return (
    <div className="space-y-4" style={{ animation: "fade-in-up 0.3s ease both" }}>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Univerzitet</label>
        <SelectWrapper icon={<Book size={16} />}>
          <select
            className={`${inputCls} pl-10 pr-8`}
            value={form.universityId}
            onChange={(e) => { set("universityId", e.target.value); set("facultyId", ""); }}
          >
            <option value="">— Izaberite univerzitet —</option>
            {universities.map((u) => (
              <option key={u.id} value={u.id}>{u.name} ({u.shortName})</option>
            ))}
          </select>
        </SelectWrapper>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Fakultet</label>
        <SelectWrapper icon={<Book size={16} />}>
          <select
            className={`${inputCls} pl-10 pr-8`}
            value={form.facultyId}
            onChange={(e) => set("facultyId", e.target.value)}
            disabled={!form.universityId || loadingFac}
          >
            <option value="">— Izaberite fakultet —</option>
            {faculties.map((f) => (
              <option key={f.id} value={f.id}>{f.name} ({f.shortName})</option>
            ))}
          </select>
        </SelectWrapper>
        {loadingFac && <p className="mt-1 text-xs text-gray-400 font-mono">Učitavanje...</p>}
      </div>
    </div>
  );
}

export function Step1({ form, set, setEmail }: { form: RegisterForm; set: (k: string, v: string) => void; setEmail?: (v: string) => void }) {
  return (
    <div className="space-y-4" style={{ animation: "fade-in-up 0.3s ease both" }}>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Prezime</label>
          <FieldWrapper icon={<User />}>
            <input type="text" className="input-field pl-10" placeholder="Prezimic" value={form.lastName} onChange={e => set("lastName", e.target.value)} autoFocus />
          </FieldWrapper>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Ime</label>
          <FieldWrapper icon={<User />}>
            <input type="text" className="input-field pl-10" placeholder="Ana" value={form.firstName} onChange={e => set("firstName", e.target.value)} />
          </FieldWrapper>
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Email adresa</label>
        <FieldWrapper icon={<Mail />}>
          <input
            type="email"
            className="input-field pl-10"
            placeholder="prezime.pr1.2026@uns.ac.rs"
            value={form.email}
            onChange={e => setEmail ? setEmail(e.target.value) : set("email", e.target.value)}
            autoComplete="email"
          />
        </FieldWrapper>
        <p className="mt-1.5 text-xs text-gray-400 flex items-center gap-1">
          <Info size={11} />
          {form.email ? "Email je automatski generisan — možete ga izmeniti" : "Koristite UNS institucionalnu adresu (@uns.ac.rs)"}
        </p>
      </div>
    </div>
  );
}

export function Step2({ form, set, showPw, setShowPw, showConfirm, setShowConfirm }: {
  form: RegisterForm; set: (k: string, v: string) => void;
  showPw: boolean; setShowPw: (v: boolean) => void;
  showConfirm: boolean; setShowConfirm: (v: boolean) => void;
}) {
  const strength = form.password.length > 0 ? passwordStrength(form.password) : null;
  return (
    <div className="space-y-4" style={{ animation: "fade-in-up 0.3s ease both" }}>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Lozinka</label>
        <div className="relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"><LockIcon /></span>
          <input type={showPw ? "text" : "password"} className="input-field pl-10 pr-10" placeholder="Minimalno 6 karaktera" value={form.password} onChange={e => set("password", e.target.value)} autoFocus autoComplete="new-password" />
          <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors" tabIndex={-1}>
            {showPw ? <EyeOff /> : <Eye />}
          </button>
        </div>
        {strength && (
          <div className="mt-2">
            <div className="flex gap-1">
              {[1,2,3,4].map(lvl => (
                <div key={lvl} className={`h-1 flex-1 rounded-full transition-all ${lvl <= strength.level ? strength.color : "bg-gray-100"}`} />
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-1">{strength.label}</p>
          </div>
        )}
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Potvrda lozinke</label>
        <div className="relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"><LockIcon /></span>
          <input type={showConfirm ? "text" : "password"}
            className={`input-field pl-10 pr-10 transition-colors ${form.confirmPassword && form.password !== form.confirmPassword ? "border-red-300" : form.confirmPassword && form.password === form.confirmPassword ? "border-emerald-400" : ""}`}
            placeholder="Ponovite lozinku" value={form.confirmPassword} onChange={e => set("confirmPassword", e.target.value)} autoComplete="new-password" />
          <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors" tabIndex={-1}>
            {showConfirm ? <EyeOff /> : <Eye />}
          </button>
        </div>
      </div>
    </div>
  );
}
