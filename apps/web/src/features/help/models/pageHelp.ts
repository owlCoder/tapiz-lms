import type { HelpStep } from "./resolveSteps";

/** The steps of each page as `topic` or `topic:mark`. A topic is a message under `help:pages.<page>`. */
const PAGES: Record<string, string> = {
  overview: "page days:days agenda:agenda now:now queue:queue subjects:subjects",
  studentHome: "page days:days agenda:agenda now:now waiting:waiting subjects:subjects news:news",
  studentSubject: "page sections:sections",
  students: "page search:search tabs:tabs add:actions table:table",
  activity: "page find:search list detail",
  courses: "page new:actions subjects:subjects subject:subject",
  attendance: "page export:actions table:table",
  analytics: "page export:actions chart:chart",
  scoresheets: "page ribbon:actions table:table save",
  qr: "page create:actions code:code arrived:arrived",
  forms: "page new:actions list:list detail:detail",
  courseHealth: "page read",
  posts: "page new:actions list:list detail:detail",
  materials: "page new:actions list:list detail:detail",
  docs: "page new:actions insert:insert properties:properties",
  decks: "page new:actions insert:insert properties:properties present:present",
  officeHours: "page new:actions list:list detail:detail",
  exams: "page new:actions",
  examPapers: "page",
  quizzes: "page",
  practical: "page",
  examDraw: "page",
  flashcardSets: "page",
  teams: "page new:actions list:list team:team",
  syllabus: "page new:actions",
  coursePreview: "page who map",
  courseDesign: "page tabs:tabs rules",
  assessments: "page new:actions list:list detail:detail",
  grading: "page how",
  mail: "page add folders:folders",
  tasks: "page add",
  settings: "page profile:profile security:security display:display",
  calendar: "page list:list filters:filters export:actions",
  library: "page new:actions list:list detail:detail",
  grades: "page table:table",
  transcript: "page export:actions",
  scan: "page camera code:actions",
  agenda: "page month:month list:list export:actions",
  flashcards: "page new:actions list:list",
  fmOverview: "page numbers:numbers health:health risk:risk",
  fmAssistants: "page add:actions search:search table:table",
  fmStudents: "page search:search activate table:table",
  departments: "page list:list summary:summary chairs:chairs subjects:subjects add:actions",
  programs: "page search:search table:table add:actions",
  fmCalendar: "page list:list filters:filters edit:actions",
  audit: "page filters table:table",
  apiKeys: "page add:actions table:table",
  dataQuality: "page fix",
  integrations: "page read",
  adminOverview: "page numbers:numbers system:system",
  institutions: "page add:actions tree",
  adminAssistants: "page search:search table:table",
  adminStudents: "page search:search table:table",
  managers: "page add:actions table:table",
  quotas: "page search:search quotas:quotas types:types history:actions",
  provider: "page usage:usage faculties:faculties scopes:scopes trend:trend",
};

/** Addresses every role has, or only the teaching staff. */
const STAFF: Record<string, string> = {
  "/overview": "overview", "/students": "students", "/students/activity": "activity", "/courses": "courses", 
  "/attendance": "attendance", "/analytics": "analytics",
  "/scoresheets": "scoresheets",
  "/attendance/qr-code": "qr", "/forms": "forms",
  "/analytics/course-health": "courseHealth", "/announcements": "posts", "/materials": "materials",
  "/docs": "docs", "/decks": "decks", "/office-hours": "officeHours", "/exams": "exams", "/exams/papers": "examPapers", "/teams": "teams", "/syllabus": "syllabus",
  "/course-preview": "coursePreview", "/course-design": "courseDesign", "/assessments": "assessments", "/assessments/grading": "grading",
  "/assessments/quizzes": "quizzes", "/assessments/practical": "practical", "/assessments/draw": "examDraw", "/assessments/flashcards": "flashcardSets",
  "/mail": "mail", "/tasks": "tasks", "/settings": "settings", "/academic-calendar": "calendar", "/content-library": "library",
};

const STUDENT: Record<string, string> = {
  "/dashboard": "studentHome", "/dashboard/grades": "grades", "/dashboard/transcript": "transcript", "/dashboard/scan": "scan",
  "/dashboard/mail": "mail", "/dashboard/agenda": "agenda",
  "/dashboard/flashcards": "flashcards", "/dashboard/settings": "settings",
  "/content-library": "library",
};

const FACULTY: Record<string, string> = {
  "/overview": "fmOverview", "/settings": "settings", "/assistants": "fmAssistants", "/students": "fmStudents",
  "/departments": "departments", "/study-programs": "programs", "/academic-calendar": "fmCalendar",
  "/audit": "audit", "/api-keys": "apiKeys", "/data-quality": "dataQuality", "/integrations/catalog": "integrations",
};

const ADMIN: Record<string, string> = {
  "/overview": "adminOverview", "/settings": "settings", "/institutions": "institutions", "/assistants": "adminAssistants",
  "/students": "adminStudents", "/managers": "managers", "/departments": "departments", "/study-programs": "programs",
  "/academic-calendar": "fmCalendar", "/audit": "audit", "/api-keys": "apiKeys",
  "/data-quality": "dataQuality", "/integrations/catalog": "integrations", "/storage/quotas": "quotas",
  "/storage/provider": "provider",
};

const ROUTES: Record<string, Record<string, string>> = { assistant: STAFF, student: STUDENT, faculty_manager: FACULTY, super_admin: ADMIN };

/** The dashboard address also shows one subject, when it names one. */
function pageOf(role: string, pathname: string, search: string): string | undefined {
  const page = ROUTES[role]?.[pathname.replace(/(.)\/$/, "$1")];
  if (page !== "studentHome") return page;
  const query = new URLSearchParams(search);
  return query.has("subjectId") || query.has("tab") ? "studentSubject" : page;
}

export function pageHelp(role: string | undefined, pathname: string, search: string): HelpStep[] {
  const page = role ? pageOf(role, pathname, search) : undefined;
  if (!page) return [];
  return PAGES[page].split(" ").map((step) => {
    const [topic, anchor] = step.split(":");
    return { topic: `${page}.${topic}`, anchor };
  });
}
