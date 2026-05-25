export const SMERS = ["PR", "RN", "SI", "IT", "AR", "MR"];

const ACADEMIC_EMAIL_REGEX = /@(.*\.)?(ac\.rs|edu\.rs)$/i;

/** Transliterates Serbian Cyrillic/Latin special chars to ASCII. */
function transliterateSrb(str: string): string {
  return str
    // First: Cyrillic -> Latin.
    .replace(/[\u0430\u0410]/g, "a").replace(/[\u0431\u0411]/g, "b").replace(/[\u0432\u0412]/g, "v")
    .replace(/[\u0433\u0413]/g, "g").replace(/[\u0434\u0414]/g, "d").replace(/[\u0435\u0415]/g, "e")
    .replace(/[\u0436\u0416]/g, "z").replace(/[\u0437\u0417]/g, "z").replace(/[\u0438\u0418]/g, "i")
    .replace(/[\u0458\u0408]/g, "j").replace(/[\u043a\u041a]/g, "k").replace(/[\u043b\u041b]/g, "l")
    .replace(/[\u0459\u0409]/g, "lj")
    .replace(/[\u043c\u041c]/g, "m").replace(/[\u043d\u041d]/g, "n")
    .replace(/[\u045a\u040a]/g, "nj")
    .replace(/[\u043e\u041e]/g, "o").replace(/[\u043f\u041f]/g, "p").replace(/[\u0440\u0420]/g, "r")
    .replace(/[\u0441\u0421]/g, "s").replace(/[\u0442\u0422]/g, "t").replace(/[\u0443\u0423]/g, "u")
    .replace(/[\u0444\u0424]/g, "f").replace(/[\u0445\u0425]/g, "h").replace(/[\u0446\u0426]/g, "c")
    .replace(/[\u0447\u0427]/g, "c").replace(/[\u045b\u040b]/g, "c")
    .replace(/[\u0448\u0428]/g, "s")
    .replace(/[\u045f\u040f]/g, "dz")
    .replace(/[\u0452\u0402]/g, "dj")
    // Then: Latin diacritics -> ASCII.
    .replace(/[\u010d\u0107\u0106\u010c]/g, "c")
    .replace(/[\u0161\u0160]/g, "s")
    .replace(/[\u017e\u017d]/g, "z")
    .replace(/[\u0111\u0110]/g, "dj")
    .replace(/d[\u017e\u017d]/g, "dz")
    .replace(/D[\u017e\u017d]/g, "dz")
    // Finally: keep only a-z and digits.
    .replace(/[^a-z0-9]/gi, "");
}

/**
 * Generates institutional email using a generic academic domain.
 * Format: prezime.smerBrojUpisa.godinaUpisa@ftn.ac.rs
 * Example: PR 55/2020, Danijel Jovanovic -> jovanovic.pr55.2020@ftn.ac.rs
 * The suffix is only a default; user can override with any valid academic email.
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
  return `${last}.${smerLower}${idx}.${year}@ftn.ac.rs`;
}
const CURRENT_YEAR = new Date().getFullYear();
export const YEARS = Array.from({ length: CURRENT_YEAR - 2012 + 1 }, (_, i) => CURRENT_YEAR - i);

export const STEPS = [
  { label: "Studije",      desc: "Smer i indeks"        },
  { label: "Institucija",  desc: "Univerzitet i fakultet" },
  { label: "Li\u010dni podaci", desc: "Ime i kontakt"          },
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
    if (isNaN(idx) || idx < 1 || idx > 300) return "Broj indeksa mora biti izmedju 1 i 300";
  }
  // step 1 (institution) is optional - no validation required
  if (step === 2) {
    if (!form.lastName.trim() || !form.firstName.trim()) return "Ime i prezime su obavezni";
    if (!form.email.includes("@") || !form.email.includes(".")) return "Email adresa nije ispravna";
    if (!ACADEMIC_EMAIL_REGEX.test(form.email.trim())) return "Email mora zavrsavati na ac.rs ili edu.rs";
  }
  if (step === 3) {
    if (form.password.length < 8) return "Lozinka mora imati najmanje 8 karaktera";
    if (form.password !== form.confirmPassword) return "Lozinke se ne poklapaju";
  }
  return null;
}

export function passwordStrength(pw: string): { level: number; label: string; color: string } {
  const len = pw.length;
  if (len >= 12) return { level: 4, label: "Odlicna",    color: "bg-emerald-500" };
  if (len >= 10) return { level: 3, label: "Dobra",      color: "bg-primary-500" };
  if (len >= 8)  return { level: 2, label: "Prihvatljiva", color: "bg-amber-400" };
  return          { level: 1, label: "Suvise kratka", color: "bg-red-400" };
}

