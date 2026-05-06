// Modal for manually adding a new student account (assistant-only).
// Email is auto-generated from prezime + smer + broj + godina, but can be overridden.
import { useState } from "react";
import { Button } from "../ui/forms/Button";
import { UserPlus, X, Check, Info, ChevronDown, Eye, EyeOff } from "../icons";
import { SMERS, YEARS, generateEmail } from "../../utils/register";

interface AddStudentForm {
  smer: string;
  indexNumber: string;
  enrollmentYear: string;
  grupa: string;
  lastName: string;
  firstName: string;
  email: string;
  password: string;
}

interface Props {
  saving: boolean;
  onSave: (data: {
    smer: string;
    indexNumber: number;
    enrollmentYear: number;
    lastName: string;
    firstName: string;
    email: string;
    password: string;
    grupa?: number | null;
  }) => void;
  onCancel: () => void;
}

const defaultForm: AddStudentForm = {
  smer: "PR",
  indexNumber: "",
  enrollmentYear: String(new Date().getFullYear()),
  grupa: "",
  lastName: "",
  firstName: "",
  email: "",
  password: "123456",
};

export function AddStudentModal({ saving, onSave, onCancel }: Props) {
  const [form, setForm] = useState<AddStudentForm>(defaultForm);
  const [emailManuallyEdited, setEmailManuallyEdited] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPw, setShowPw] = useState(false);

  const setField = (field: keyof AddStudentForm, value: string) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      // Auto-regenerate email unless user manually edited it
      if (
        !emailManuallyEdited &&
        ["lastName", "smer", "indexNumber", "enrollmentYear"].includes(field)
      ) {
        const auto = generateEmail(
          field === "lastName" ? value : next.lastName,
          field === "smer" ? value : next.smer,
          field === "indexNumber" ? value : next.indexNumber,
          field === "enrollmentYear" ? value : next.enrollmentYear,
        );
        return { ...next, email: auto };
      }
      return next;
    });
  };

  const setEmailField = (value: string) => {
    setEmailManuallyEdited(true);
    setForm((prev) => ({ ...prev, email: value }));
  };

  const resetEmailToAuto = () => {
    setEmailManuallyEdited(false);
    const auto = generateEmail(
      form.lastName,
      form.smer,
      form.indexNumber,
      form.enrollmentYear,
    );
    setForm((prev) => ({ ...prev, email: auto }));
  };

  const validate = (): string | null => {
    if (!form.lastName.trim()) return "Prezime je obavezno.";
    if (!form.firstName.trim()) return "Ime je obavezno.";
    if (!form.smer.trim()) return "Smer je obavezan.";
    const idx = parseInt(form.indexNumber);
    if (isNaN(idx) || idx < 1 || idx > 300)
      return "Broj indeksa mora biti između 1 i 300.";
    const year = parseInt(form.enrollmentYear);
    if (isNaN(year) || year < 2012 || year > new Date().getFullYear())
      return `Godina upisa mora biti između 2012 i ${new Date().getFullYear()}.`;
    if (form.grupa.trim()) {
      const g = parseInt(form.grupa);
      if (isNaN(g) || g < 1 || g > 100) return "Broj grupe mora biti između 1 i 100.";
    }
    if (!form.email.endsWith("@uns.ac.rs"))
      return "Email mora završavati sa @uns.ac.rs.";
    if (form.password.length < 6)
      return "Lozinka mora imati najmanje 6 karaktera.";
    return null;
  };

  const handleSubmit = () => {
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    onSave({
      smer: form.smer,
      indexNumber: parseInt(form.indexNumber),
      enrollmentYear: parseInt(form.enrollmentYear),
      lastName: form.lastName.trim(),
      firstName: form.firstName.trim(),
      email: form.email.trim().toLowerCase(),
      password: form.password,
      grupa: form.grupa.trim() ? parseInt(form.grupa) : null,
    });
  };

  const autoEmail = generateEmail(
    form.lastName,
    form.smer,
    form.indexNumber,
    form.enrollmentYear,
  );

  return (
    <div className="card border-2 border-primary-200">
      {/* Header with icon, title, and subtitle */}
      <div className="flex items-center gap-3 mb-5">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
          <UserPlus size={18} className="text-primary-600" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-gray-900">
            Dodavanje studenta
          </h3>
          <p className="text-xs text-primary-600 mt-0.5">
            Ručno kreiranje studentskog naloga
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="space-y-3">
        {/* First row: Smer+Index (split), Godina upisa, Grupa+Lozinka */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Column 1: Smer and Broj indeksa side by side */}
          <div className="grid grid-cols-2 gap-2 md:col-span-2">
            <div>
              <label className="label">Smer</label>
              <div className="relative">
                <select
                  className="input-field w-full pr-8 appearance-none"
                  value={form.smer}
                  onChange={(e) => setField("smer", e.target.value)}
                >
                  {SMERS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                  <ChevronDown size={14} />
                </span>
              </div>
            </div>
            <div>
              <label className="label">Broj indeksa</label>
              <input
                className="input-field w-full"
                type="number"
                min={1}
                max={300}
                placeholder="npr. 55"
                value={form.indexNumber}
                onChange={(e) => setField("indexNumber", e.target.value)}
              />
            </div>
          </div>

          {/* Column 3: Godina upisa */}
          <div>
            <label className="label">Godina upisa</label>
            <div className="relative">
              <select
                className="input-field w-full pr-8 appearance-none"
                value={form.enrollmentYear}
                onChange={(e) => setField("enrollmentYear", e.target.value)}
              >
                {YEARS.map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                <ChevronDown size={14} />
              </span>
            </div>
          </div>

          {/* Column 4: Broj grupe */}
          <div>
            <label className="label">Grupa <span className="text-gray-400 font-normal text-[10px]">(opciono)</span></label>
            <input
              className="input-field w-full"
              type="number"
              min={1}
              max={100}
              placeholder="1–100"
              value={form.grupa}
              onChange={(e) => setField("grupa", e.target.value)}
            />
          </div>
        </div>

        {/* Second row: Lozinka */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Filler columns */}
          <div className="hidden md:block md:col-span-2" />
          {/* Column 3: Lozinka */}
          <div>
            <label className="label">Lozinka</label>
            <div className="relative">
              <input
                className="input-field w-full pr-10"
                type={showPw ? "text" : "password"}
                placeholder="Minimalno 6 karaktera"
                value={form.password}
                onChange={(e) => setField("password", e.target.value)}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                tabIndex={-1}
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
        </div>

        {/* Second row: Prezime, Ime, Email */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="label">Prezime</label>
            <input
              className="input-field w-full"
              placeholder="Jovanović"
              value={form.lastName}
              onChange={(e) => setField("lastName", e.target.value)}
            />
          </div>
          <div>
            <label className="label">Ime</label>
            <input
              className="input-field w-full"
              placeholder="Danijel"
              value={form.firstName}
              onChange={(e) => setField("firstName", e.target.value)}
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="label">Email adresa</label>
              {emailManuallyEdited && autoEmail && (
                <button
                  type="button"
                  onClick={resetEmailToAuto}
                  className="text-[10px] text-primary-600 hover:text-primary-700 hover:underline transition-colors"
                >
                  ↩ Vrati na automatski
                </button>
              )}
            </div>
            <input
              className="input-field w-full font-mono text-sm"
              type="email"
              placeholder="prezime.pr55.2020@uns.ac.rs"
              value={form.email}
              onChange={(e) => setEmailField(e.target.value)}
            />
            <p className="mt-1 text-[10px] text-gray-400 flex items-center gap-1">
              <Info size={10} />
              {emailManuallyEdited
                ? "Email je ručno izmenjen"
                : form.email
                  ? "Email je automatski generisan — možete ga izmeniti"
                  : "Popunite prezime, smer i broj indeksa za automatski email"}
            </p>
          </div>
        </div>
      </div>

      <div className="flex gap-2 mt-5 justify-start">
        <Button
          variant="primary"
          onClick={handleSubmit}
          loading={saving}
          icon={<Check size={16} />}
          className="w-1/2 sm:w-auto"
        >
          {saving ? "Kreiranje..." : "Potvrdi"}
        </Button>
        <Button
          variant="secondary"
          onClick={onCancel}
          disabled={saving}
          icon={<X size={16} />}
          className="w-1/2 sm:w-auto"
        >
          Odustani
        </Button>
      </div>
    </div>
  );
}
