import type { TiptapDoc } from "../models/DocumentContent";
import { ADDITIONAL_DOCUMENT_TEMPLATES } from "./additionalDocumentTemplates";

export type DocumentTemplateCategory =
  | "featured"
  | "teaching"
  | "assessment"
  | "administration"
  | "research"
  | "student";

/**
 * A starter document: a content skeleton, not a visual theme.
 *
 * Unlike deck templates (which carry a palette and fonts), a document template only prefills the
 * body - headings, prompts and tables the author then fills in. Page setup and header/footer stay
 * on their existing defaults, so a template never silently changes how a document prints.
 */
export interface DocumentTemplate {
  id: string;
  /** Inline copy for catalogues added after the original localized set. */
  name?: string;
  description?: string;
  /** i18n key suffix, resolved as `templates.<id>.name` / `.description` in the documents namespace. */
  category: DocumentTemplateCategory;
  /** Glyph name from the curated icon set, chosen per template in the gallery. */
  icon: DocumentTemplateIcon;
  featured?: boolean;
  /** Builds the starter body. Called once on create; the result is saved as the document content. */
  build: () => TiptapDoc;
}

/** Names must exist in the `@tapizlabs/ui` icon barrel; the gallery maps each to its glyph. */
export type DocumentTemplateIcon =
  | "FileText"
  | "BookOpen"
  | "ClipboardCheck"
  | "Calendar"
  | "Users"
  | "Trophy"
  | "FlaskConical"
  | "BarChart"
  | "CheckSquare"
  | "Mail"
  | "Presentation"
  | "Search";

export const DOCUMENT_TEMPLATE_CATEGORIES: DocumentTemplateCategory[] = [
  "featured",
  "teaching",
  "assessment",
  "administration",
  "research",
  "student",
];

/* ---------- Tiptap node builders ---------- */

const heading = (level: number, text: string) => ({
  type: "heading",
  attrs: { level, textAlign: null },
  content: [{ type: "text", text }],
});

const paragraph = (text?: string) => ({
  type: "paragraph",
  attrs: { textAlign: null },
  ...(text ? { content: [{ type: "text", text }] } : {}),
});

const bulletList = (items: string[]) => ({
  type: "bulletList",
  content: items.map((item) => ({
    type: "listItem",
    content: [paragraph(item)],
  })),
});

const orderedList = (items: string[]) => ({
  type: "orderedList",
  attrs: { start: 1 },
  content: items.map((item) => ({
    type: "listItem",
    content: [paragraph(item)],
  })),
});

const cell = (text: string, header = false) => ({
  type: header ? "tableHeader" : "tableCell",
  attrs: { colspan: 1, rowspan: 1, colwidth: null },
  content: [paragraph(text)],
});

/** Table with a header row plus `bodyRows` blank rows, ready to fill in. */
const table = (headers: string[], bodyRows: number) => ({
  type: "table",
  content: [
    { type: "tableRow", content: headers.map((text) => cell(text, true)) },
    ...Array.from({ length: bodyRows }, () => ({
      type: "tableRow",
      content: headers.map(() => cell("")),
    })),
  ],
});

const doc = (content: unknown[]): TiptapDoc => ({ type: "doc", content });

/*
 * Field labels inside starter content are intentionally generic ("Datum", "Predmet"). They are part
 * of the document the author is writing, not UI chrome, so they are authored here in the product's
 * primary language rather than resolved through i18n at build time - a template's body is content,
 * and translating it per viewer would rewrite documents already saved in another language.
 */

const T = {
  date: "Датум:",
  subject: "Предмет:",
  author: "Аутор:",
  academicYear: "Школска година:",
  notes: "Напомене:",
};

const fieldBlock = (fields: string[]) => bulletList(fields);

/* ---------- Catalogue ---------- */

export const DOCUMENT_TEMPLATES: DocumentTemplate[] = [
  /* --- Featured --- */
  {
    id: "blank",
    category: "featured",
    icon: "FileText",
    featured: true,
    build: () => doc([paragraph()]),
  },
  {
    id: "lecture-notes",
    category: "featured",
    icon: "BookOpen",
    featured: true,
    build: () => doc([
      heading(1, "Белешке са предавања"),
      fieldBlock([T.subject, T.date, "Тема:"]),
      heading(2, "Кључни појмови"),
      bulletList(["", "", ""]),
      heading(2, "Ток предавања"),
      paragraph(),
      heading(2, "Питања за проверу"),
      orderedList(["", "", ""]),
      heading(2, "Литература"),
      bulletList([""]),
    ]),
  },
  {
    id: "syllabus",
    category: "featured",
    icon: "ClipboardCheck",
    featured: true,
    build: () => doc([
      heading(1, "План и програм предмета"),
      fieldBlock([T.subject, T.academicYear, "Фонд часова:", "Наставник:"]),
      heading(2, "Циљеви предмета"),
      paragraph(),
      heading(2, "Исходи учења"),
      bulletList(["", "", ""]),
      heading(2, "Садржај по недељама"),
      table(["Недеља", "Тема", "Активност"], 6),
      heading(2, "Начин оцењивања"),
      table(["Компонента", "Поени"], 4),
      heading(2, "Литература"),
      bulletList(["", ""]),
    ]),
  },
  {
    id: "exam-record",
    category: "featured",
    icon: "Trophy",
    featured: true,
    build: () => doc([
      heading(1, "Записник о испиту"),
      fieldBlock([T.subject, "Испитни рок:", T.date, "Испитивач:"]),
      heading(2, "Резултати"),
      table(["Бр. индекса", "Име и презиме", "Поени", "Оцена"], 8),
      heading(2, "Напомене комисије"),
      paragraph(),
      paragraph(),
      paragraph("Потпис испитивача: ______________________"),
    ]),
  },

  /* --- Teaching --- */
  {
    id: "lesson-plan",
    category: "teaching",
    icon: "ClipboardCheck",
    build: () => doc([
      heading(1, "Припрема за час"),
      fieldBlock([T.subject, "Наставна јединица:", T.date, "Трајање:"]),
      heading(2, "Циљ часа"),
      paragraph(),
      heading(2, "Ток часа"),
      table(["Фаза", "Активност наставника", "Активност студената", "Време"], 5),
      heading(2, "Наставна средства"),
      bulletList(["", ""]),
      heading(2, "Домаћи задатак"),
      paragraph(),
    ]),
  },
  {
    id: "course-outline",
    category: "teaching",
    icon: "BookOpen",
    build: () => doc([
      heading(1, "Преглед курса"),
      fieldBlock([T.subject, T.academicYear]),
      heading(2, "Опис"),
      paragraph(),
      heading(2, "Тематске целине"),
      orderedList(["", "", "", ""]),
      heading(2, "Предуслови"),
      bulletList([""]),
    ]),
  },
  {
    id: "exercise-sheet",
    category: "teaching",
    icon: "CheckSquare",
    build: () => doc([
      heading(1, "Задаци за вежбу"),
      fieldBlock([T.subject, "Област:", T.date]),
      heading(2, "Задатак 1"),
      paragraph(),
      heading(2, "Задатак 2"),
      paragraph(),
      heading(2, "Задатак 3"),
      paragraph(),
      heading(2, "Решења"),
      paragraph(),
    ]),
  },
  {
    id: "lab-exercise",
    category: "teaching",
    icon: "FlaskConical",
    build: () => doc([
      heading(1, "Лабораторијска вежба"),
      fieldBlock([T.subject, "Број вежбе:", T.date]),
      heading(2, "Циљ вежбе"),
      paragraph(),
      heading(2, "Потребна опрема"),
      bulletList(["", ""]),
      heading(2, "Поступак"),
      orderedList(["", "", ""]),
      heading(2, "Очекивани резултати"),
      paragraph(),
    ]),
  },
  {
    id: "reading-list",
    category: "teaching",
    icon: "BookOpen",
    build: () => doc([
      heading(1, "Списак литературе"),
      fieldBlock([T.subject, T.academicYear]),
      heading(2, "Обавезна литература"),
      orderedList(["", "", ""]),
      heading(2, "Додатна литература"),
      bulletList(["", ""]),
      heading(2, "Онлајн извори"),
      bulletList([""]),
    ]),
  },
  {
    id: "glossary",
    category: "teaching",
    icon: "Search",
    build: () => doc([
      heading(1, "Речник појмова"),
      fieldBlock([T.subject]),
      table(["Појам", "Дефиниција", "Пример"], 10),
    ]),
  },
  {
    id: "case-study",
    category: "teaching",
    icon: "Search",
    build: () => doc([
      heading(1, "Студија случаја"),
      fieldBlock([T.subject, T.date]),
      heading(2, "Контекст"),
      paragraph(),
      heading(2, "Проблем"),
      paragraph(),
      heading(2, "Анализа"),
      paragraph(),
      heading(2, "Питања за дискусију"),
      orderedList(["", "", ""]),
    ]),
  },

  /* --- Assessment --- */
  {
    id: "exam-paper",
    category: "assessment",
    icon: "Trophy",
    build: () => doc([
      heading(1, "Испитни задаци"),
      fieldBlock([T.subject, "Испитни рок:", T.date, "Трајање:"]),
      paragraph("Упутство: пажљиво прочитајте сваки задатак пре решавања."),
      heading(2, "Задатак 1 (___ поена)"),
      paragraph(),
      heading(2, "Задатак 2 (___ поена)"),
      paragraph(),
      heading(2, "Задатак 3 (___ поена)"),
      paragraph(),
    ]),
  },
  {
    id: "quiz",
    category: "assessment",
    icon: "CheckSquare",
    build: () => doc([
      heading(1, "Кратка провера знања"),
      fieldBlock([T.subject, T.date, "Трајање:"]),
      orderedList(["", "", "", "", ""]),
      heading(2, "Кључ за исправљање"),
      paragraph(),
    ]),
  },
  {
    id: "grading-rubric",
    category: "assessment",
    icon: "BarChart",
    build: () => doc([
      heading(1, "Критеријуми оцењивања"),
      fieldBlock([T.subject, "Задатак:"]),
      table(["Критеријум", "Одлично", "Задовољава", "Не задовољава", "Поени"], 5),
      heading(2, "Укупно"),
      paragraph(),
    ]),
  },
  {
    id: "colloquium",
    category: "assessment",
    icon: "Trophy",
    build: () => doc([
      heading(1, "Колоквијум"),
      fieldBlock([T.subject, "Редни број:", T.date, "Трајање:"]),
      heading(2, "Градиво"),
      bulletList(["", ""]),
      heading(2, "Задаци"),
      orderedList(["", "", ""]),
      heading(2, "Бодовање"),
      table(["Задатак", "Максимално поена"], 4),
    ]),
  },
  {
    id: "seminar-assignment",
    category: "assessment",
    icon: "FileText",
    build: () => doc([
      heading(1, "Задатак за семинарски рад"),
      fieldBlock([T.subject, "Рок предаје:"]),
      heading(2, "Тема"),
      paragraph(),
      heading(2, "Обим и форма"),
      bulletList(["", ""]),
      heading(2, "Критеријуми оцењивања"),
      table(["Критеријум", "Поени"], 4),
    ]),
  },
  {
    id: "feedback-form",
    category: "assessment",
    icon: "Mail",
    build: () => doc([
      heading(1, "Повратна информација студенту"),
      fieldBlock(["Студент:", T.subject, "Рад:", T.date]),
      heading(2, "Шта је урађено добро"),
      bulletList(["", ""]),
      heading(2, "Шта треба побољшати"),
      bulletList(["", ""]),
      heading(2, "Закључна оцена"),
      paragraph(),
    ]),
  },

  /* --- Administration --- */
  {
    id: "meeting-minutes",
    category: "administration",
    icon: "Users",
    build: () => doc([
      heading(1, "Записник са састанка"),
      fieldBlock([T.date, "Место:", "Присутни:", "Записничар:"]),
      heading(2, "Дневни ред"),
      orderedList(["", "", ""]),
      heading(2, "Ток расправе"),
      paragraph(),
      heading(2, "Закључци и задужења"),
      table(["Закључак", "Задужен", "Рок"], 4),
    ]),
  },
  {
    id: "decision",
    category: "administration",
    icon: "FileText",
    build: () => doc([
      heading(1, "Одлука"),
      fieldBlock(["Број:", T.date]),
      paragraph("На основу члана ___ Статута, доноси се следећа одлука:"),
      heading(2, "Члан 1"),
      paragraph(),
      heading(2, "Члан 2"),
      paragraph(),
      paragraph("Одлука ступа на снагу даном доношења."),
      paragraph(),
      paragraph("Потпис: ______________________"),
    ]),
  },
  {
    id: "official-letter",
    category: "administration",
    icon: "Mail",
    build: () => doc([
      heading(1, "Службени допис"),
      fieldBlock(["Прима:", "Шаље:", T.date, "Предмет дописа:"]),
      paragraph("Поштовани,"),
      paragraph(),
      paragraph("С поштовањем,"),
      paragraph(),
      paragraph("______________________"),
    ]),
  },
  {
    id: "schedule",
    category: "administration",
    icon: "Calendar",
    build: () => doc([
      heading(1, "Распоред"),
      fieldBlock([T.academicYear, "Важи од:"]),
      table(["Дан", "Време", "Предмет", "Учионица"], 8),
      heading(2, "Напомене"),
      paragraph(),
    ]),
  },
  {
    id: "consultation-log",
    category: "administration",
    icon: "Calendar",
    build: () => doc([
      heading(1, "Евиденција консултација"),
      fieldBlock([T.subject, T.academicYear]),
      table(["Датум", "Студент", "Тема", "Напомена"], 10),
    ]),
  },
  {
    id: "attendance-sheet",
    category: "administration",
    icon: "CheckSquare",
    build: () => doc([
      heading(1, "Списак присутних"),
      fieldBlock([T.subject, T.date, "Тип наставе:"]),
      table(["Бр.", "Бр. индекса", "Име и презиме", "Потпис"], 12),
    ]),
  },
  {
    id: "annual-report",
    category: "administration",
    icon: "BarChart",
    build: () => doc([
      heading(1, "Годишњи извештај"),
      fieldBlock([T.academicYear, T.author, T.date]),
      heading(2, "Реализована настава"),
      paragraph(),
      heading(2, "Резултати студената"),
      table(["Предмет", "Пријављено", "Положило", "Пролазност"], 5),
      heading(2, "Планови за наредну годину"),
      bulletList(["", ""]),
    ]),
  },

  /* --- Research --- */
  {
    id: "research-paper",
    category: "research",
    icon: "FileText",
    build: () => doc([
      heading(1, "Наслов рада"),
      fieldBlock([T.author, "Институција:", T.date]),
      heading(2, "Апстракт"),
      paragraph(),
      heading(2, "Кључне речи"),
      paragraph(),
      heading(2, "Увод"),
      paragraph(),
      heading(2, "Методологија"),
      paragraph(),
      heading(2, "Резултати"),
      paragraph(),
      heading(2, "Дискусија"),
      paragraph(),
      heading(2, "Закључак"),
      paragraph(),
      heading(2, "Литература"),
      orderedList(["", ""]),
    ]),
  },
  {
    id: "literature-review",
    category: "research",
    icon: "Search",
    build: () => doc([
      heading(1, "Преглед литературе"),
      fieldBlock(["Тема:", T.author, T.date]),
      heading(2, "Предмет прегледа"),
      paragraph(),
      heading(2, "Преглед извора"),
      table(["Извор", "Година", "Кључни налаз"], 6),
      heading(2, "Синтеза"),
      paragraph(),
      heading(2, "Празнине у истраживању"),
      bulletList(["", ""]),
    ]),
  },
  {
    id: "project-proposal",
    category: "research",
    icon: "ClipboardCheck",
    build: () => doc([
      heading(1, "Предлог пројекта"),
      fieldBlock(["Назив пројекта:", "Руководилац:", "Трајање:"]),
      heading(2, "Резиме"),
      paragraph(),
      heading(2, "Циљеви"),
      orderedList(["", ""]),
      heading(2, "План активности"),
      table(["Активност", "Носилац", "Рок"], 5),
      heading(2, "Очекивани резултати"),
      bulletList(["", ""]),
      heading(2, "Буџет"),
      table(["Ставка", "Износ"], 4),
    ]),
  },
  {
    id: "lab-report",
    category: "research",
    icon: "FlaskConical",
    build: () => doc([
      heading(1, "Извештај о лабораторијској вежби"),
      fieldBlock([T.subject, "Вежба:", T.date, T.author]),
      heading(2, "Циљ"),
      paragraph(),
      heading(2, "Поступак"),
      paragraph(),
      heading(2, "Мерења"),
      table(["Мерење", "Вредност", "Јединица"], 6),
      heading(2, "Обрада резултата"),
      paragraph(),
      heading(2, "Закључак"),
      paragraph(),
    ]),
  },
  {
    id: "conference-abstract",
    category: "research",
    icon: "Presentation",
    build: () => doc([
      heading(1, "Апстракт за конференцију"),
      fieldBlock(["Конференција:", T.author, "Рок пријаве:"]),
      heading(2, "Наслов излагања"),
      paragraph(),
      heading(2, "Апстракт"),
      paragraph(),
      heading(2, "Кључне речи"),
      paragraph(),
      heading(2, "Биографија аутора"),
      paragraph(),
    ]),
  },

  /* --- Student-facing --- */
  {
    id: "seminar-paper",
    category: "student",
    icon: "FileText",
    build: () => doc([
      heading(1, "Семинарски рад"),
      fieldBlock([T.subject, "Студент:", "Број индекса:", "Ментор:", T.date]),
      heading(2, "Увод"),
      paragraph(),
      heading(2, "Разрада"),
      paragraph(),
      heading(2, "Закључак"),
      paragraph(),
      heading(2, "Литература"),
      orderedList(["", ""]),
    ]),
  },
  {
    id: "thesis-outline",
    category: "student",
    icon: "BookOpen",
    build: () => doc([
      heading(1, "Структура завршног рада"),
      fieldBlock(["Кандидат:", "Ментор:", "Тема:"]),
      heading(2, "1. Увод"),
      paragraph(),
      heading(2, "2. Теоријски оквир"),
      paragraph(),
      heading(2, "3. Методологија"),
      paragraph(),
      heading(2, "4. Резултати"),
      paragraph(),
      heading(2, "5. Закључак"),
      paragraph(),
      heading(2, "Литература"),
      orderedList([""]),
    ]),
  },
  {
    id: "internship-report",
    category: "student",
    icon: "ClipboardCheck",
    build: () => doc([
      heading(1, "Извештај о стручној пракси"),
      fieldBlock(["Студент:", "Организација:", "Период:", "Ментор:"]),
      heading(2, "Опис организације"),
      paragraph(),
      heading(2, "Радни задаци"),
      table(["Период", "Задатак", "Стечена вештина"], 5),
      heading(2, "Стечена знања"),
      bulletList(["", ""]),
      heading(2, "Закључак"),
      paragraph(),
    ]),
  },
  {
    id: "study-notes",
    category: "student",
    icon: "BookOpen",
    build: () => doc([
      heading(1, "Белешке за учење"),
      fieldBlock([T.subject, "Област:"]),
      heading(2, "Сажетак"),
      paragraph(),
      heading(2, "Кључне формуле и дефиниције"),
      bulletList(["", "", ""]),
      heading(2, "Питања за понављање"),
      orderedList(["", ""]),
      heading(2, T.notes),
      paragraph(),
    ]),
  },
  {
    id: "group-project",
    category: "student",
    icon: "Users",
    build: () => doc([
      heading(1, "Групни пројекат"),
      fieldBlock([T.subject, "Тема:", "Рок:"]),
      heading(2, "Чланови тима и задужења"),
      table(["Члан тима", "Задужење", "Рок"], 5),
      heading(2, "План рада"),
      orderedList(["", ""]),
      heading(2, "Напредак"),
      paragraph(),
    ]),
  },
  ...ADDITIONAL_DOCUMENT_TEMPLATES,
];

export const getDocumentTemplate = (id: string): DocumentTemplate | undefined =>
  DOCUMENT_TEMPLATES.find((template) => template.id === id);

/** Blocks in a template's starter body, used to describe it before it is applied. */
export const getTemplateBlockCount = (id: string): number =>
  getDocumentTemplate(id)?.build().content.length ?? 0;

/*
 * Faculty templates live in the database, built-ins live in this file, and the gallery offers both
 * in one picker. These helpers keep the two id spaces apart so a numeric database id can never
 * collide with a built-in's slug ("blank", "syllabus", ...).
 */
const FACULTY_TEMPLATE_PREFIX = "faculty:";

export const facultyTemplateOptionId = (id: number): string => `${FACULTY_TEMPLATE_PREFIX}${id}`;

export const isFacultyTemplateOptionId = (id: string): boolean =>
  id.startsWith(FACULTY_TEMPLATE_PREFIX);

/** Numeric database id for a faculty option, or null when `id` names a built-in. */
export const facultyTemplateIdFrom = (id: string): number | null => {
  if (!isFacultyTemplateOptionId(id)) return null;
  const parsed = Number(id.slice(FACULTY_TEMPLATE_PREFIX.length));
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};
