import { createElement } from "react";
import type { TFunction } from "i18next";
import type { NavEntry } from "../types/NavItem";
import { Icons, Mail, HardDrive, Wrench, Server, Key, ClipboardCheck, CalendarMonth, SectionIcons, Presentation, Eye, Grid, FileUpload, GraduationCap } from "@tapizlabs/ui";
import { adminRoutes, assistantHomeRoute, assistantRoutes, facultyManagerRoutes } from "../app/routing/routeCatalog";

/** How many things wait behind a menu row. */
interface NavCounts {
  grading?: number;
}

function getStudentNav(t: TFunction): NavEntry[] {
  return [
    { kind: "item", item: { label: t("nav.overview"), to: "/dashboard", icon: Icons.home, iconOnly: true, mobileSlot: 1 } },
    { kind: "item", item: { label: t("nav.myPoints"), to: "/dashboard/grades", icon: Icons.grades, mobileSlot: 2, mobileLabel: t("nav.myPointsShort") } },
    { kind: "item", item: { label: t("nav.qrCode"), to: "/dashboard/scan", icon: Icons.qrCode, mobileSlot: 3, mobileFeatured: true } },
    { kind: "item", item: { label: t("nav.transcript"), to: "/dashboard/transcript", icon: Icons.fileText } },
    { kind: "item", item: { label: t("nav.mail"), to: "/dashboard/mail", icon: createElement(Mail, { size: 16 }) } },
    { kind: "item", item: { label: t("nav.schedule"), to: "/dashboard/agenda", icon: Icons.calendar, mobileSlot: 4 } },
    { kind: "item", item: { label: t("nav.learning"), to: "/dashboard/flashcards", icon: Icons.layers } },
  ];
}

function getSuperAdminNav(t: TFunction): NavEntry[] {
  return [
    { kind: "item", item: { label: t("nav.home"), to: adminRoutes.home, icon: Icons.home, iconOnly: true } },
    { kind: "item", item: { label: t("nav.institutions"), to: adminRoutes.institutions, icon: Icons.university } },
    {
      kind: "group",
      group: {
        key: "korisnici", label: t("nav.users"), icon: SectionIcons.studenti,
        items: [
          { label: t("nav.assistants"), mobileLabel: t("nav.staffShort"), to: adminRoutes.assistants, icon: Icons.users },
          { label: t("nav.students"),   to: adminRoutes.students,   icon: Icons.userCheck },
          { label: t("nav.managers"),   to: adminRoutes.managers,   icon: Icons.fm },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "struktura", label: t("nav.academicStructure"), icon: SectionIcons.nastava,
        items: [
          { label: t("nav.departments"),   to: adminRoutes.departments,     icon: Icons.grid },
          { label: t("nav.studyPrograms"), to: adminRoutes.studyPrograms,  icon: Icons.book },
          { label: t("nav.academicCalendar"), to: adminRoutes.academicCalendar, icon: createElement(CalendarMonth, { size: 16 }) },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "storage", label: t("nav.storage"), icon: createElement(HardDrive, { size: 13 }),
        items: [
          { label: t("nav.storageProvider"), to: adminRoutes.storageProvider, icon: Icons.barChart },
          { label: t("nav.storageQuotas"),   to: adminRoutes.storageQuotas,   icon: createElement(HardDrive, { size: 16 }) },
        ],
      },
    },
    { kind: "group", group: { key: "system", label: t("nav.systemAdministration"), icon: createElement(Wrench, { size: 13 }), items: [
      { label: t("nav.apiKeys"), to: adminRoutes.apiKeys, icon: createElement(Key, { size: 16 }) },
      { label: t("nav.dataQuality"), to: adminRoutes.dataQuality, icon: createElement(ClipboardCheck, { size: 16 }) },
      { label: t("nav.integrationCatalog"), to: adminRoutes.integrationCatalog, icon: createElement(Server, { size: 16 }) },
      { label: t("nav.audit"), to: adminRoutes.audit, icon: Icons.history },
    ] } },
  ];
}

function getFacultyManagerNav(t: TFunction): NavEntry[] {
  return [
    { kind: "item", item: { label: t("nav.home"), to: facultyManagerRoutes.home, icon: Icons.home, iconOnly: true } },
    {
      kind: "group",
      group: {
        key: "korisnici", label: t("nav.users"), icon: SectionIcons.studenti,
        items: [
          { label: t("nav.assistants"), mobileLabel: t("nav.staffShort"), to: facultyManagerRoutes.assistants, icon: Icons.users },
          { label: t("nav.students"),   to: facultyManagerRoutes.students,   icon: Icons.userCheck },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "struktura", label: t("nav.academicStructure"), icon: SectionIcons.nastava,
        items: [
          { label: t("nav.departments"),   to: facultyManagerRoutes.departments,     icon: Icons.grid },
          { label: t("nav.studyPrograms"), to: facultyManagerRoutes.studyPrograms,  icon: Icons.book },
          { label: t("nav.academicCalendar"), to: facultyManagerRoutes.academicCalendar, icon: createElement(CalendarMonth, { size: 16 }) },
        ],
      },
    },
    { kind: "group", group: { key: "system", label: t("nav.systemAdministration"), icon: createElement(Wrench, { size: 13 }), items: [
      { label: t("nav.apiKeys"), to: facultyManagerRoutes.apiKeys, icon: createElement(Key, { size: 16 }) },
      { label: t("nav.dataQuality"), to: facultyManagerRoutes.dataQuality, icon: createElement(ClipboardCheck, { size: 16 }) },
      { label: t("nav.integrationCatalog"), to: facultyManagerRoutes.integrationCatalog, icon: createElement(Server, { size: 16 }) },
      { label: t("nav.audit"), to: facultyManagerRoutes.audit, icon: Icons.history },
    ] } },
  ];
}

function getAssistantNav(t: TFunction, waiting: NavCounts): NavEntry[] {
  const calendarIcon = createElement(CalendarMonth, { size: 16 });
  return [
    { kind: "item", item: { label: t("nav.overview"), to: assistantHomeRoute, icon: Icons.home, iconOnly: true, mobileSlot: 1 } },
    {
      kind: "group",
      group: {
        key: "nastava", label: t("nav.teaching"), icon: Icons.book,
        items: [
          { label: t("nav.subjects"), to: assistantRoutes.courses, icon: Icons.book, mobileSlot: 2, section: t("nav.sectionPeople") },
          { label: t("nav.students"), to: assistantRoutes.students, icon: Icons.users, section: t("nav.sectionPeople") },
          { label: t("nav.teams"), to: assistantRoutes.teams, icon: Icons.userCheck, section: t("nav.sectionPeople") },
          { label: t("nav.syllabus"), to: assistantRoutes.syllabus, icon: Icons.fileText, section: t("nav.sectionPlanning") },
          { label: t("nav.courseDesign"), to: assistantRoutes.courseDesign, icon: Icons.grid, section: t("nav.sectionPlanning") },
          { label: t("nav.coursePreview"), to: assistantRoutes.coursePreview, icon: createElement(Eye, { size: 16 }), section: t("nav.sectionPlanning") },
          { label: t("nav.academicCalendar"), to: "/academic-calendar", icon: calendarIcon, section: t("nav.sectionPlanning") },
          { label: t("nav.todos"), to: assistantRoutes.tasks, icon: Icons.todos, section: t("nav.sectionPlanning") },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "sadrzaj", label: t("nav.content"), icon: Icons.layers,
        items: [
          { label: t("nav.materials"), to: assistantRoutes.materials, icon: Icons.layers },
          { label: t("nav.documents"), to: assistantRoutes.docs, icon: Icons.fileText },
          { label: t("nav.slides"), to: assistantRoutes.decks, icon: createElement(Presentation, { size: 16 }) },
          { label: t("nav.contentLibrary"), to: "/content-library", icon: createElement(Grid, { size: 16 }) },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "prisustvo", label: t("nav.attendance"), icon: Icons.checkSquare,
        items: [
          { label: t("nav.checkIn"), to: assistantRoutes.attendanceQrCode, icon: Icons.qrCode, mobileLabel: t("nav.qrCode"), mobileSlot: 3, mobileFeatured: true },
          { label: t("nav.attendances"), to: assistantRoutes.attendance, icon: Icons.checkSquare, mobileLabel: t("nav.attendance") },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "ocenjivanje", label: t("nav.grading"), icon: createElement(ClipboardCheck, { size: 16 }),
        items: [
          { label: t("nav.gradingQueue"), to: assistantRoutes.assessmentGrading, icon: createElement(ClipboardCheck, { size: 16 }), badge: waiting.grading, section: t("nav.sectionGrades") },
          { label: t("nav.scoresheets"), to: assistantRoutes.scoresheets, icon: Icons.table, mobileSlot: 4, mobileLabel: t("nav.myPointsShort"), section: t("nav.sectionGrades") },
          { label: t("nav.banks"), to: assistantRoutes.assessments, icon: Icons.book, section: t("nav.sectionChecks") },
          { label: t("nav.quizzes"), to: assistantRoutes.quizzes, icon: Icons.checkSquare, section: t("nav.sectionChecks") },
          { label: t("nav.practical"), to: assistantRoutes.practical, icon: createElement(FileUpload, { size: 16 }), section: t("nav.sectionChecks") },
          { label: t("nav.flashcardSets"), to: assistantRoutes.flashcardSets, icon: Icons.layers, section: t("nav.sectionChecks") },
          { label: t("nav.exams"), to: assistantRoutes.exams, icon: Icons.calendarAlt, section: t("nav.sectionExam") },
          { label: t("nav.examPapers"), to: assistantRoutes.examPapers, icon: Icons.fileText, section: t("nav.sectionExam") },
          { label: t("nav.examDraw"), to: assistantRoutes.examDraw, icon: createElement(GraduationCap, { size: 16 }), section: t("nav.sectionExam") },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "komunikacija", label: t("nav.communication"), icon: createElement(Mail, { size: 16 }),
        items: [
          { label: t("nav.mail"), to: assistantRoutes.mail, icon: createElement(Mail, { size: 16 }) },
          { label: t("nav.posts"), to: assistantRoutes.announcements, icon: Icons.postClipboard },
          { label: t("nav.forms"), to: assistantRoutes.forms, icon: Icons.formIcon },
          { label: t("nav.officeHours"), to: assistantRoutes.officeHours, icon: Icons.officeHours },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "analitika", label: t("nav.analytics"), icon: Icons.barChart,
        items: [
          { label: t("nav.attendanceAnalytics"), to: assistantRoutes.analytics, icon: Icons.barChart },
          { label: t("nav.courseHealth"), to: assistantRoutes.courseHealth, icon: Icons.activity },
          { label: t("nav.activity"), to: assistantRoutes.studentActivity, icon: Icons.activity },
        ],
      },
    },
  ];
}

/** The full navigation for a role: the sidebar, pinned pages and dashboard shortcuts all read from it. */
export function getNavForRole(role: string | undefined, t: TFunction, waiting: NavCounts = {}): NavEntry[] {
  if (role === "super_admin") return getSuperAdminNav(t);
  if (role === "faculty_manager") return getFacultyManagerNav(t);
  if (role === "assistant") return getAssistantNav(t, waiting);
  return getStudentNav(t);
}
