export const SMERS = ["PR", "RN", "SI", "IT", "AR", "MR"];

/** Transliterates Serbian Cyrillic/Latin special chars to ASCII. */
function transliterateSrb(str: string): string {
  return str
    // Прво: Ћирилица → Латиница (са дијакритицима)
    .replace(/[аА]/g, "a").replace(/[бБ]/g, "b").replace(/[вВ]/g, "v")
    .replace(/[гГ]/g, "g").replace(/[дД]/g, "d").replace(/[еЕ]/g, "e")
    .replace(/[жЖ]/g, "ž").replace(/[зЗ]/g, "z").replace(/[иИ]/g, "i")
    .replace(/[јЈ]/g, "j").replace(/[кК]/g, "k").replace(/[лЛ]/g, "l")
    .replace(/[љЉ]/g, "lj")  // ← Љ → lj
    .replace(/[мМ]/g, "m").replace(/[нН]/g, "n")
    .replace(/[њЊ]/g, "nj")  // ← Њ → nj
    .replace(/[оО]/g, "o").replace(/[пП]/g, "p").replace(/[рР]/g, "r")
    .replace(/[сС]/g, "s").replace(/[тТ]/g, "t").replace(/[уУ]/g, "u")
    .replace(/[фФ]/g, "f").replace(/[хХ]/g, "h").replace(/[цЦ]/g, "c")
    .replace(/[чЧ]/g, "č").replace(/[ћЋ]/g, "ć")  // ← Ћ → ć
    .replace(/[шШ]/g, "š")
    .replace(/[џЏ]/g, "dž")  // ← Џ → dž
    .replace(/[ђЂ]/g, "đ")   // ← Ђ → đ
    
    // Затим: Латинични дијакритици → ASCII
    .replace(/đ/g, "dj")
    .replace(/Đ/g, "dj")
    .replace(/dž/g, "dz")
    .replace(/Dž/g, "dz")
    .replace(/DŽ/g, "dz")
    .replace(/lj/g, "lj")     // Љ остаје lj (нема ASCII замену)
    .replace(/nj/g, "nj")     // Њ остаје nj (нема ASCII замену)
    .replace(/[čćĆČ]/g, "c")
    .replace(/[šŠ]/g, "s")
    .replace(/[žŽ]/g, "z")
    
    // На крају: уклони све што није a-z или 0-9
    .replace(/[^a-z0-9]/gi, "");
}

/**
 * Generates institutional email using a generic academic domain.
 * Format: prezime.smerBrojUpisa.godinaUpisa@uns.ac.rs
 * Example: PR 55/2020, Danijel Jovanovic → jovanovic.pr55.2020@uns.ac.rs
 * The @uns.ac.rs suffix is a default; user can override with any valid email.
 */
export function generateEmail(
  lastName: string,
  smer: string,
  indexNumber: string | number,
  enrollmentYear: string | number,
): string {
  if (!lastName.trim() || !smer || !indexNumber || !enrollmentYear) return "";
  const last = transliterateSrb(lastName.trim()).toLowerCase();
  const smerLower = smer.toLowerCase();
  const idx = String(indexNumber);
  const year = String(enrollmentYear);
  return `${last}.${smerLower}${idx}.${year}@uns.ac.rs`;
}
const CURRENT_YEAR = new Date().getFullYear();
export const YEARS = Array.from({ length: CURRENT_YEAR - 2012 + 1 }, (_, i) => CURRENT_YEAR - i);

export const STEPS = [
  { label: "Studije",      desc: "Smer i indeks"        },
  { label: "Institucija",  desc: "Univerzitet i fakultet" },
  { label: "Lični podaci", desc: "Ime i kontakt"          },
  { label: "Lozinka",      desc: "Pristup nalogu"         },
];

export interface RegisterForm {
  smer: string;
  indexNumber: string;
  enrollmentYear: string;
  grupa: string;
  universityId: string;
  facultyId: string;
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
  grupa:           "",
  universityId:    "",
  facultyId:       "",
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
  // step 1 (institution) is optional — no validation required
  if (step === 2) {
    if (!form.lastName.trim() || !form.firstName.trim()) return "Ime i prezime su obavezni";
    if (!form.email.includes("@") || !form.email.includes(".")) return "Email adresa nije ispravna";
  }
  if (step === 3) {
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
