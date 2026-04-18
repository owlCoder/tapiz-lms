// Form constants, validation, and password-strength logic for registration.
export const SMERS = ["PR", "RN", "SI", "IT", "AR", "MR"];
export const CURRENT_YEAR = new Date().getFullYear();
export const YEARS = Array.from({ length: CURRENT_YEAR - 2012 + 1 }, (_, i) => CURRENT_YEAR - i);

export const STEPS = [
  { label: "Studije",     desc: "Smer i indeks"   },
  { label: "Lični podaci", desc: "Ime i kontakt"   },
  { label: "Lozinka",     desc: "Pristup nalogu"  },
];

export interface RegisterForm {
  smer: string;
  indexNumber: string;
  enrollmentYear: string;
  lastName: string;
  firstName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export const defaultForm: RegisterForm = {
  smer:            "PR",
  indexNumber:     "",
  enrollmentYear:  String(CURRENT_YEAR),
  lastName:        "",
  firstName:       "",
  email:           "",
  password:        "",
  confirmPassword: "",
};

export function validateStep(step: number, form: RegisterForm): string | null {
  if (step === 0) {
    const idx = parseInt(form.indexNumber);
    if (isNaN(idx) || idx < 1 || idx > 300) return "Broj indeksa mora biti između 1 i 300";
  }
  if (step === 1) {
    if (!form.lastName.trim() || !form.firstName.trim()) return "Ime i prezime su obavezni";
    if (!form.email.endsWith("@uns.ac.rs")) return "Email mora završavati sa @uns.ac.rs";
  }
  if (step === 2) {
    if (form.password.length < 6) return "Lozinka mora imati najmanje 6 karaktera";
    if (form.password !== form.confirmPassword) return "Lozinke se ne poklapaju";
  }
  return null;
}

export function passwordStrength(pw: string): { level: number; label: string; color: string } {
  const len = pw.length;
  if (len >= 12) return { level: 4, label: "Odlična",    color: "bg-emerald-500" };
  if (len >= 9)  return { level: 3, label: "Dobra",      color: "bg-primary-500" };
  if (len >= 6)  return { level: 2, label: "Prihvatljiva", color: "bg-amber-400" };
  return          { level: 1, label: "Suviše kratka", color: "bg-red-400" };
}