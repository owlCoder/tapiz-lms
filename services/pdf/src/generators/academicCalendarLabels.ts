export const ACADEMIC_CALENDAR_LOCALES = [
  "sr",
  "sr-Cyrl",
  "en",
  "fr",
  "hu",
] as const;
export type AcademicCalendarLocale = (typeof ACADEMIC_CALENDAR_LOCALES)[number];
export const DEFAULT_ACADEMIC_CALENDAR_LOCALE: AcademicCalendarLocale =
  "sr-Cyrl";

type Labels = {
  title: string;
  winter: string;
  summer: string;
  examTerms: string;
  legend: string;
  notes: string;
  generatedBy: string;
  weekdays: string[];
  empty: string;
  categories: Record<string, string>;
};

const LABELS: Record<AcademicCalendarLocale, Labels> = {
  sr: {
    title: "Radni kalendar",
    winter: "Zimski semestar",
    summer: "Letnji semestar",
    examTerms: "Ispitni rokovi",
    legend: "Legenda",
    notes: "Važni datumi i napomene",
    generatedBy: "Izvezeno iz Tapiz LMS",
    weekdays: [
      "Ponedeljak",
      "Utorak",
      "Sreda",
      "Četvrtak",
      "Petak",
      "Subota",
      "Nedelja",
    ],
    empty: "Nema unetih datuma za ovu akademsku godinu.",
    categories: {
      semester: "Semestar",
      teaching: "Nastava",
      non_working: "Neradni dani",
      make_up: "Nadoknade",
      exam: "Ispitni rok",
      important: "Važan datum",
      custom: "Ostalo",
    },
  },
  "sr-Cyrl": {
    title: "Радни календар",
    winter: "Зимски семестар",
    summer: "Летњи семестар",
    examTerms: "Испитни рокови",
    legend: "Легенда",
    notes: "Важни датуми и напомене",
    generatedBy: "Извезено из Tapiz LMS",
    weekdays: [
      "Понедељак",
      "Уторак",
      "Среда",
      "Четвртак",
      "Петак",
      "Субота",
      "Недеља",
    ],
    empty: "Нема унетих датума за ову академску годину.",
    categories: {
      semester: "Семестар",
      teaching: "Настава",
      non_working: "Нерадни дани",
      make_up: "Надокнаде",
      exam: "Испитни рок",
      important: "Важан датум",
      custom: "Остало",
    },
  },
  en: {
    title: "Work calendar",
    winter: "Winter semester",
    summer: "Summer semester",
    examTerms: "Examination periods",
    legend: "Legend",
    notes: "Important dates and notes",
    generatedBy: "Exported from Tapiz LMS",
    weekdays: [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ],
    empty: "No dates have been added for this academic year.",
    categories: {
      semester: "Semester",
      teaching: "Teaching",
      non_working: "Non-working days",
      make_up: "Make-up classes",
      exam: "Exam period",
      important: "Important date",
      custom: "Other",
    },
  },
  fr: {
    title: "Calendrier de travail",
    winter: "Semestre d'hiver",
    summer: "Semestre d'été",
    examTerms: "Périodes d'examens",
    legend: "Légende",
    notes: "Dates importantes et remarques",
    generatedBy: "Exporté depuis Tapiz LMS",
    weekdays: [
      "Lundi",
      "Mardi",
      "Mercredi",
      "Jeudi",
      "Vendredi",
      "Samedi",
      "Dimanche",
    ],
    empty: "Aucune date n'a été ajoutée pour cette année universitaire.",
    categories: {
      semester: "Semestre",
      teaching: "Cours",
      non_working: "Jours non ouvrés",
      make_up: "Rattrapages",
      exam: "Période d'examens",
      important: "Date importante",
      custom: "Autre",
    },
  },
  hu: {
    title: "Munkanaptár",
    winter: "Őszi félév",
    summer: "Tavaszi félév",
    examTerms: "Vizsgaidőszakok",
    legend: "Jelmagyarázat",
    notes: "Fontos dátumok és megjegyzések",
    generatedBy: "Exportálva a Tapiz LMS-ből",
    weekdays: [
      "Hétfő",
      "Kedd",
      "Szerda",
      "Csütörtök",
      "Péntek",
      "Szombat",
      "Vasárnap",
    ],
    empty: "Ehhez a tanévhez még nincsenek dátumok.",
    categories: {
      semester: "Félév",
      teaching: "Oktatás",
      non_working: "Munkaszüneti napok",
      make_up: "Pótlások",
      exam: "Vizsgaidőszak",
      important: "Fontos dátum",
      custom: "Egyéb",
    },
  },
};

export function academicCalendarLabels(
  locale: AcademicCalendarLocale = DEFAULT_ACADEMIC_CALENDAR_LOCALE,
): Labels {
  return LABELS[locale];
}
