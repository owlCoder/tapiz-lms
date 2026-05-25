export const SMERS = ["PR", "RN", "SI", "IT", "AR", "MR"];

const ACADEMIC_EMAIL_REGEX = /@(.*\.)?(ac\.rs|edu\.rs)$/i;

/** Transliterates Serbian Cyrillic/Latin special chars to ASCII. */
function transliterateSrb(str: string): string {
  return str
    // ÐŸÑ€Ð²Ð¾: Ð‹Ð¸Ñ€Ð¸Ð»Ð¸Ñ†Ð° â†’ Ð›Ð°Ñ‚Ð¸Ð½Ð¸Ñ†Ð° (ÑÐ° Ð´Ð¸Ñ˜Ð°ÐºÑ€Ð¸Ñ‚Ð¸Ñ†Ð¸Ð¼Ð°)
    .replace(/[Ð°Ð]/g, "a").replace(/[Ð±Ð‘]/g, "b").replace(/[Ð²Ð’]/g, "v")
    .replace(/[Ð³Ð“]/g, "g").replace(/[Ð´Ð”]/g, "d").replace(/[ÐµÐ•]/g, "e")
    .replace(/[Ð¶Ð–]/g, "Å¾").replace(/[Ð·Ð—]/g, "z").replace(/[Ð¸Ð˜]/g, "i")
    .replace(/[Ñ˜Ðˆ]/g, "j").replace(/[ÐºÐš]/g, "k").replace(/[Ð»Ð›]/g, "l")
    .replace(/[Ñ™Ð‰]/g, "lj")  // â† Ð‰ â†’ lj
    .replace(/[Ð¼Ðœ]/g, "m").replace(/[Ð½Ð]/g, "n")
    .replace(/[ÑšÐŠ]/g, "nj")  // â† ÐŠ â†’ nj
    .replace(/[Ð¾Ðž]/g, "o").replace(/[Ð¿ÐŸ]/g, "p").replace(/[Ñ€Ð ]/g, "r")
    .replace(/[ÑÐ¡]/g, "s").replace(/[Ñ‚Ð¢]/g, "t").replace(/[ÑƒÐ£]/g, "u")
    .replace(/[Ñ„Ð¤]/g, "f").replace(/[Ñ…Ð¥]/g, "h").replace(/[Ñ†Ð¦]/g, "c")
    .replace(/[Ñ‡Ð§]/g, "Ä").replace(/[Ñ›Ð‹]/g, "Ä‡")  // â† Ð‹ â†’ Ä‡
    .replace(/[ÑˆÐ¨]/g, "Å¡")
    .replace(/[ÑŸÐ]/g, "dÅ¾")  // â† Ð â†’ dÅ¾
    .replace(/[Ñ’Ð‚]/g, "Ä‘")   // â† Ð‚ â†’ Ä‘
    
    // Ð—Ð°Ñ‚Ð¸Ð¼: Ð›Ð°Ñ‚Ð¸Ð½Ð¸Ñ‡Ð½Ð¸ Ð´Ð¸Ñ˜Ð°ÐºÑ€Ð¸Ñ‚Ð¸Ñ†Ð¸ â†’ ASCII
    .replace(/Ä‘/g, "dj")
    .replace(/Ä/g, "dj")
    .replace(/dÅ¾/g, "dz")
    .replace(/DÅ¾/g, "dz")
    .replace(/DÅ½/g, "dz")
    .replace(/lj/g, "lj")     // Ð‰ Ð¾ÑÑ‚Ð°Ñ˜Ðµ lj (Ð½ÐµÐ¼Ð° ASCII Ð·Ð°Ð¼ÐµÐ½Ñƒ)
    .replace(/nj/g, "nj")     // ÐŠ Ð¾ÑÑ‚Ð°Ñ˜Ðµ nj (Ð½ÐµÐ¼Ð° ASCII Ð·Ð°Ð¼ÐµÐ½Ñƒ)
    .replace(/[ÄÄ‡Ä†ÄŒ]/g, "c")
    .replace(/[Å¡Å ]/g, "s")
    .replace(/[Å¾Å½]/g, "z")
    
    // ÐÐ° ÐºÑ€Ð°Ñ˜Ñƒ: ÑƒÐºÐ»Ð¾Ð½Ð¸ ÑÐ²Ðµ ÑˆÑ‚Ð¾ Ð½Ð¸Ñ˜Ðµ a-z Ð¸Ð»Ð¸ 0-9
    .replace(/[^a-z0-9]/gi, "");
}

/**
 * Generates institutional email using a generic academic domain.
 * Format: prezime.smerBrojUpisa.godinaUpisa@ftn.ac.rs
 * Example: PR 55/2020, Danijel Jovanovic â†’ jovanovic.pr55.2020@ftn.ac.rs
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
  { label: "LiÄni podaci", desc: "Ime i kontakt"          },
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
    if (isNaN(idx) || idx < 1 || idx > 300) return "Broj indeksa mora biti izmeÄ‘u 1 i 300";
  }
  // step 1 (institution) is optional â€” no validation required
  if (step === 2) {
    if (!form.lastName.trim() || !form.firstName.trim()) return "Ime i prezime su obavezni";
    if (!form.email.includes("@") || !form.email.includes(".")) return "Email adresa nije ispravna";
    if (!ACADEMIC_EMAIL_REGEX.test(form.email.trim())) return "Email mora zavrÅ¡avati na ac.rs ili edu.rs";
  }
  if (step === 3) {
    if (form.password.length < 8) return "Lozinka mora imati najmanje 8 karaktera";
    if (form.password !== form.confirmPassword) return "Lozinke se ne poklapaju";
  }
  return null;
}

export function passwordStrength(pw: string): { level: number; label: string; color: string } {
  const len = pw.length;
  if (len >= 12) return { level: 4, label: "OdliÄna",    color: "bg-emerald-500" };
  if (len >= 10) return { level: 3, label: "Dobra",      color: "bg-primary-500" };
  if (len >= 8)  return { level: 2, label: "Prihvatljiva", color: "bg-amber-400" };
  return          { level: 1, label: "SuviÅ¡e kratka", color: "bg-red-400" };
}

