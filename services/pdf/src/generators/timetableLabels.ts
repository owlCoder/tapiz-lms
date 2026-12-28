/**
 * Timetable PDF wording, per locale.
 *
 * The official FTN schedules this export mirrors are published in Serbian Cyrillic, so `sr-Cyrl`
 * is the reference and the default. The other four LMS locales are declared here so the PDF is
 * translated in the same place as the rest of the product rather than hardcoded at each draw call;
 * fill them in as those locales are actually needed.
 */

export const TIMETABLE_LOCALES = ["sr-Cyrl", "sr-Latn", "en", "de", "hu"] as const;
export type TimetableLocale = (typeof TIMETABLE_LOCALES)[number];

export const DEFAULT_TIMETABLE_LOCALE: TimetableLocale = "sr-Cyrl";

export interface TimetableLabels {
  title: string;
  /** Weekday names indexed 1..7 (index 0 unused, matching `dayOfWeek`). */
  days: readonly string[];
  sessionTypes: Record<string, string>;
  columns: {
    group: string;
    time: string;
    room: string;
    sessionType: string;
    subject: string;
    instructor: string;
  };
  semester: string;
  empty: string;
  /** Rendered in the group column for a whole-cohort session (see `ALL_GROUPS_MARKER`). */
  allGroups: string;
  /** Default heading of the optional notes cover page, when the caller supplies no title. */
  notesTitle: string;
  /** Wording for the room-occupancy report. */
  occupancy: {
    title: string;
    hoursPerWeek: string;
    utilization: string;
    capacity: string;
    roomType: Record<string, string>;
    unused: string;
    summary: string;
  };
}

/**
 * `groupLabel` value meaning "the whole cohort attends". `apps/api` sends this marker instead of a
 * translated word so it stays language-neutral; must match its `ALL_GROUPS_MARKER`.
 */
export const ALL_GROUPS_MARKER = "*";

const LABELS: Record<TimetableLocale, TimetableLabels> = {
  "sr-Cyrl": {
    title: "Распоред наставе",
    days: ["", "Понедељак", "Уторак", "Среда", "Четвртак", "Петак", "Субота", "Недеља"],
    sessionTypes: {
      lecture: "Пред.",
      exercise_computer: "рач.вежбе",
      exercise_auditory: "ауд.вежбе",
      other: "остало",
    },
    columns: {
      group: "Група-е",
      time: "Од-До",
      room: "Учионица",
      sessionType: "Врста наст.",
      subject: "Назив предмета",
      instructor: "Извођач",
    },
    semester: "семестар",
    empty: "Нема термина у овој верзији распореда.",
    allGroups: "СВИ",
    occupancy: {
      title: "Заузеће учионица",
      hoursPerWeek: "ч/нед",
      utilization: "искоришћеност",
      capacity: "места",
      roomType: {
        lecture_hall: "амфитеатар",
        classroom: "учионица",
        lab: "лабораторија",
        other: "остало",
      },
      unused: "Нема заказаних термина.",
      summary: "Збирни преглед",
    },
    notesTitle: "Уводне напомене",
  },
  "sr-Latn": {
    title: "Raspored nastave",
    days: ["", "Ponedeljak", "Utorak", "Sreda", "Četvrtak", "Petak", "Subota", "Nedelja"],
    sessionTypes: {
      lecture: "Pred.",
      exercise_computer: "rač.vežbe",
      exercise_auditory: "aud.vežbe",
      other: "ostalo",
    },
    columns: {
      group: "Grupa-e",
      time: "Od-Do",
      room: "Učionica",
      sessionType: "Vrsta nast.",
      subject: "Naziv predmeta",
      instructor: "Izvođač",
    },
    semester: "semestar",
    empty: "Nema termina u ovoj verziji rasporeda.",
    allGroups: "SVI",
    occupancy: {
      title: "Zauzeće učionica",
      hoursPerWeek: "č/ned",
      utilization: "iskorišćenost",
      capacity: "mesta",
      roomType: {
        lecture_hall: "amfiteatar",
        classroom: "učionica",
        lab: "laboratorija",
        other: "ostalo",
      },
      unused: "Nema zakazanih termina.",
      summary: "Zbirni pregled",
    },
    notesTitle: "Uvodne napomene",
  },
  en: {
    title: "Class timetable",
    days: ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    sessionTypes: {
      lecture: "Lecture",
      exercise_computer: "Lab",
      exercise_auditory: "Tutorial",
      other: "Other",
    },
    columns: {
      group: "Group(s)",
      time: "From-To",
      room: "Room",
      sessionType: "Type",
      subject: "Course",
      instructor: "Instructor",
    },
    semester: "semester",
    empty: "This timetable version has no sessions.",
    allGroups: "ALL",
    occupancy: {
      title: "Room occupancy",
      hoursPerWeek: "h/week",
      utilization: "utilization",
      capacity: "seats",
      roomType: {
        lecture_hall: "lecture hall",
        classroom: "classroom",
        lab: "lab",
        other: "other",
      },
      unused: "No sessions scheduled.",
      summary: "Summary",
    },
    notesTitle: "Introductory notes",
  },
  de: {
    title: "Stundenplan",
    days: ["", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"],
    sessionTypes: {
      lecture: "Vorlesung",
      exercise_computer: "Rechnerübung",
      exercise_auditory: "Übung",
      other: "Sonstiges",
    },
    columns: {
      group: "Gruppe(n)",
      time: "Von-Bis",
      room: "Raum",
      sessionType: "Art",
      subject: "Fach",
      instructor: "Lehrende(r)",
    },
    semester: "Semester",
    empty: "Diese Stundenplanversion enthält keine Termine.",
    allGroups: "ALLE",
    occupancy: {
      title: "Raumbelegung",
      hoursPerWeek: "Std./Woche",
      utilization: "Auslastung",
      capacity: "Plätze",
      roomType: {
        lecture_hall: "Hörsaal",
        classroom: "Seminarraum",
        lab: "Labor",
        other: "Sonstiges",
      },
      unused: "Keine Termine geplant.",
      summary: "Übersicht",
    },
    notesTitle: "Einleitende Hinweise",
  },
  hu: {
    title: "Órarend",
    days: ["", "Hétfő", "Kedd", "Szerda", "Csütörtök", "Péntek", "Szombat", "Vasárnap"],
    sessionTypes: {
      lecture: "Előadás",
      exercise_computer: "Számítógépes gyakorlat",
      exercise_auditory: "Gyakorlat",
      other: "Egyéb",
    },
    columns: {
      group: "Csoport(ok)",
      time: "Tól-Ig",
      room: "Terem",
      sessionType: "Típus",
      subject: "Tantárgy",
      instructor: "Oktató",
    },
    semester: "félév",
    empty: "Ebben az órarend-változatban nincsenek órák.",
    allGroups: "MIND",
    occupancy: {
      title: "Termek kihasználtsága",
      hoursPerWeek: "óra/hét",
      utilization: "kihasználtság",
      capacity: "férőhely",
      roomType: {
        lecture_hall: "előadóterem",
        classroom: "tanterem",
        lab: "labor",
        other: "egyéb",
      },
      unused: "Nincsenek beütemezett órák.",
      summary: "Összesítés",
    },
    notesTitle: "Bevezető megjegyzések",
  },
};

export function timetableLabels(locale: TimetableLocale = DEFAULT_TIMETABLE_LOCALE): TimetableLabels {
  return LABELS[locale] ?? LABELS[DEFAULT_TIMETABLE_LOCALE];
}
