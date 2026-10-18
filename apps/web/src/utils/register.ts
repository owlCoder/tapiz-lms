const ACADEMIC_EMAIL_REGEX = /@(.*\.)?(ac\.rs|edu\.rs)$/i;

/** Transliterates Serbian Cyrillic/Latin special chars to ASCII. */
function transliterateSrb(str: string): string {
  return str
    // First: Cyrillic -> Latin.
    .replace(/[аА]/g, "a").replace(/[бБ]/g, "b").replace(/[вВ]/g, "v")
    .replace(/[гГ]/g, "g").replace(/[дД]/g, "d").replace(/[еЕ]/g, "e")
    .replace(/[жЖ]/g, "z").replace(/[зЗ]/g, "z").replace(/[иИ]/g, "i")
    .replace(/[јЈ]/g, "j").replace(/[кК]/g, "k").replace(/[лЛ]/g, "l")
    .replace(/[љЉ]/g, "lj").replace(/[мМ]/g, "m").replace(/[нН]/g, "n")
    .replace(/[њЊ]/g, "nj").replace(/[оО]/g, "o").replace(/[пП]/g, "p")
    .replace(/[рР]/g, "r").replace(/[сС]/g, "s").replace(/[тТ]/g, "t")
    .replace(/[уУ]/g, "u").replace(/[фФ]/g, "f").replace(/[хХ]/g, "h")
    .replace(/[цЦ]/g, "c").replace(/[чЧ]/g, "c").replace(/[ћЋ]/g, "c")
    .replace(/[шШ]/g, "s").replace(/[џЏ]/g, "dz").replace(/[ђЂ]/g, "dj")
    // Then: Latin diacritics -> ASCII.
    .replace(/[čćČĆ]/g, "c")
    .replace(/[šŠ]/g, "s")
    .replace(/[žŽ]/g, "z")
    .replace(/[đĐ]/g, "dj")
    .replace(/dž/gi, "dz")
    // Finally: keep only a-z and digits.
    .replace(/[^a-z0-9]/gi, "");
}

/**
 * Generates institutional email using a generic academic domain.
 * Format: prezime.smerBrojUpisa.godinaUpisa@uns.ac.rs
 * Example: PR 55/2020, Danijel Jovanovic -> jovanovic.pr55.2020@uns.ac.rs
 * The suffix is only a default; user can override with any valid academic email.
 */
export function generateEmail(
  lastName: string,
  studyProgramShortName: string,
  indexNumber: string | number,
  enrollmentYear: string | number,
): string {
  if (!lastName.trim() || !studyProgramShortName || !indexNumber || !enrollmentYear) return "";
  const last = transliterateSrb(lastName.trim()).toLowerCase();
  const smerLower = studyProgramShortName.toLowerCase();
  const idx = String(indexNumber);
  const year = String(enrollmentYear);
  return `${last}.${smerLower}${idx}.${year}@uns.ac.rs`;
}
const CURRENT_YEAR = new Date().getFullYear();
export const YEARS = Array.from({ length: CURRENT_YEAR - 2012 + 1 }, (_, i) => CURRENT_YEAR - i);

export const STEPS = [
  { label: "Institucija",  desc: "Univerzitet, fakultet i smer" },
  { label: "Studije",      desc: "Indeks i godina upisa"        },
  { label: "Lični podaci", desc: "Ime i kontakt"                },
  { label: "Lozinka",      desc: "Pristup nalogu"               },
];

export interface RegisterForm {
  universityId:    string;
  facultyId:       string;
  studyProgramId:  string;
  studyProgramShortName: string;
  indexNumber:     string;
  enrollmentYear:  string;
  grupa:           string;
  lastName:        string;
  firstName:       string;
  email:           string;
  password:        string;
  confirmPassword: string;
}

export const defaultForm: RegisterForm = {
  universityId:    "",
  facultyId:       "",
  studyProgramId:  "",
  studyProgramShortName: "",
  indexNumber:     "",
  enrollmentYear:  String(CURRENT_YEAR),
  grupa:           "",
  lastName:        "",
  firstName:       "",
  email:           "",
  password:        "",
  confirmPassword: "",
};

/** Returns an `auth` namespace i18n key for the first invalid field of the step, or null. */
export function validateStep(step: number, form: RegisterForm): string | null {
  if (step === 0) {
    if (!form.universityId) return "register.validation.university";
    if (!form.facultyId) return "register.validation.faculty";
    if (!form.studyProgramId) return "register.validation.studyProgram";
  }
  if (step === 1) {
    const idx = parseInt(form.indexNumber);
    if (isNaN(idx) || idx < 1 || idx > 300) return "register.validation.indexNumber";
  }
  if (step === 2) {
    if (!form.lastName.trim() || !form.firstName.trim()) return "register.validation.name";
    if (!form.email.includes("@") || !form.email.includes(".")) return "register.validation.email";
    if (!ACADEMIC_EMAIL_REGEX.test(form.email.trim())) return "register.validation.academicEmail";
  }
  if (step === 3) {
    if (form.password.length < 8) return "register.validation.passwordLength";
    if (form.password !== form.confirmPassword) return "register.validation.passwordMatch";
  }
  return null;
}

export function passwordStrength(pw: string): { level: number; label: string; color: string } {
  const len = pw.length;
  if (len >= 12) return { level: 4, label: "Odlicna",    color: "bg-good" };
  if (len >= 10) return { level: 3, label: "Dobra",      color: "bg-primary-500" };
  if (len >= 8)  return { level: 2, label: "Prihvatljiva", color: "bg-signal-400" };
  return          { level: 1, label: "Suvise kratka", color: "bg-warn" };
}

