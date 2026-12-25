import { createElement } from "react";
import type { TFunction } from "i18next";
import type { NavEntry } from "../types/NavItem";
import { Icons, Mail, HardDrive, Wrench, Server, Key, ClipboardCheck, CreditCard, CalendarMonth, SectionIcons, Presentation, Eye, Grid } from "@tapizlabs/ui";
import { LicenseIcon } from "../features/license/components/LicenseIcon";
import { adminRoutes, assistantHomeRoute, assistantRoutes, facultyManagerRoutes } from "../app/routing/routeCatalog";

function getStudentNav(t: TFunction): NavEntry[] {
  return [
    { kind: "item", item: { label: t("nav.overview"), to: "/dashboard", icon: Icons.home, mobileSlot: 1 } },
    { kind: "item", item: { label: t("nav.myPoints"), to: "/dashboard/grades", icon: Icons.grades, mobileSlot: 2, mobileLabel: t("nav.myPointsShort") } },
    { kind: "item", item: { label: t("nav.scanQr"), to: "/dashboard/scan", icon: Icons.scan, mobileSlot: 3, mobileFeatured: true } },
    { kind: "item", item: { label: t("nav.myQr"), to: "/dashboard/my-qr", icon: Icons.qrCode, mobileSlot: 4 } },
    {
      kind: "group",
      group: {
        key: "raspored", label: t("nav.schedule"), icon: SectionIcons.nastavaS,
        items: [
          { label: t("nav.myWeek"), to: "/dashboard/agenda", icon: Icons.calendar },
          { label: t("nav.calendar"), to: "/dashboard/calendar", icon: Icons.calendarAlt },
          { label: t("nav.academicCalendar"), to: "/dashboard/academic-calendar", icon: createElement(CalendarMonth, { size: 16 }) },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "ucenje", label: t("nav.learning"), icon: SectionIcons.nastava,
        items: [
          { label: t("nav.flashcards"), to: "/dashboard/flashcards", icon: Icons.layers },
          { label: t("nav.contentLibrary"), to: "/content-library", icon: createElement(Grid, { size: 16 }) },
        ],
      },
    },
    { kind: "item", item: { label: t("nav.transcript"), to: "/dashboard/transcript", icon: Icons.fileText } },
    { kind: "item", item: { label: t("nav.mail"), to: "/dashboard/mail", icon: createElement(Mail, { size: 16 }), requiredFeature: "mail" } },
  ];
}

function getSuperAdminNav(t: TFunction): NavEntry[] {
  return [
    { kind: "item", item: { label: t("nav.home"), to: adminRoutes.home, icon: Icons.home } },
    { kind: "item", item: { label: t("nav.institutions"), to: adminRoutes.institutions, icon: Icons.university } },
    {
      kind: "group",
      group: {
        key: "korisnici", label: t("nav.users"), icon: SectionIcons.studenti,
        items: [
          { label: t("nav.assistants"), to: adminRoutes.assistants, icon: Icons.users },
          { label: t("nav.students"),   to: adminRoutes.students,   icon: Icons.userCheck },
          { label: t("nav.managers"),   to: adminRoutes.managers,   icon: Icons.fm },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "pretplata", label: t("nav.subscription"), icon: LicenseIcon({ size: 13 }),
        items: [
          { label: t("nav.licenses"), to: adminRoutes.licenses, icon: LicenseIcon({ size: 16 }) },
          { label: t("nav.plans"),    to: adminRoutes.plans,    icon: Icons.grid },
          { label: t("nav.billing"),  to: adminRoutes.billing,  icon: Icons.receipt },
          { label: t("nav.billingUsage"), to: adminRoutes.billingUsage, icon: createElement(HardDrive, { size: 16 }) },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "storage", label: t("nav.storage"), icon: createElement(HardDrive, { size: 13 }),
        items: [
          { label: t("nav.storageQuotas"),    to: adminRoutes.storageQuotas,     icon: createElement(HardDrive, { size: 16 }) },
          { label: t("nav.storageFileTypes"), to: adminRoutes.storageFileTypes, icon: Icons.fileText },
          { label: t("nav.storageStatistics"), to: adminRoutes.storageStatistics, icon: Icons.barChart },
          { label: t("nav.storageAudit"),     to: adminRoutes.storageAudit,      icon: Icons.history },
          { label: t("nav.storageProvider"),  to: adminRoutes.storageProvider,   icon: createElement(Server, { size: 16 }) },
        ],
      },
    },
    { kind: "group", group: { key: "system", label: t("nav.systemAdministration"), icon: createElement(Wrench, { size: 13 }), items: [
      { label: t("nav.apiKeys"), to: adminRoutes.apiKeys, icon: createElement(Key, { size: 16 }), requiredFeature: "api_keys" },
      { label: t("nav.dataQuality"), to: adminRoutes.dataQuality, icon: createElement(ClipboardCheck, { size: 16 }) },
      { label: t("nav.integrationCatalog"), to: adminRoutes.integrationCatalog, icon: createElement(Server, { size: 16 }) },
      { label: t("nav.audit"), to: adminRoutes.audit, icon: Icons.history },
    ] } },
    { kind: "item", item: { label: t("nav.news"),  to: adminRoutes.announcements,  icon: Icons.fileText } },
  ];
}

function getFacultyManagerNav(t: TFunction): NavEntry[] {
  return [
    { kind: "item", item: { label: t("nav.home"), to: facultyManagerRoutes.home, icon: Icons.home } },
    {
      kind: "group",
      group: {
        key: "korisnici", label: t("nav.users"), icon: SectionIcons.studenti,
        items: [
          { label: t("nav.assistants"), to: facultyManagerRoutes.assistants, icon: Icons.users },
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
    {
      kind: "group",
      group: {
        key: "finansije", label: t("nav.financeAndLicense"), icon: createElement(CreditCard, { size: 13 }),
        items: [
          { label: t("nav.costDashboard"), to: facultyManagerRoutes.costs, icon: createElement(CreditCard, { size: 16 }) },
          { label: t("nav.departmentUsage"),  to: facultyManagerRoutes.departmentUsage,  icon: createElement(HardDrive, { size: 16 }) },
          { label: t("nav.license", { defaultValue: "Licenca" }), to: facultyManagerRoutes.license, icon: LicenseIcon({ size: 16 }) },
        ],
      },
    },
    { kind: "group", group: { key: "system", label: t("nav.systemAdministration"), icon: createElement(Wrench, { size: 13 }), items: [
      { label: t("nav.apiKeys"), to: facultyManagerRoutes.apiKeys, icon: createElement(Key, { size: 16 }), requiredFeature: "api_keys" },
      { label: t("nav.dataQuality"), to: facultyManagerRoutes.dataQuality, icon: createElement(ClipboardCheck, { size: 16 }) },
      { label: t("nav.integrationCatalog"), to: facultyManagerRoutes.integrationCatalog, icon: createElement(Server, { size: 16 }) },
      { label: t("nav.audit"), to: facultyManagerRoutes.audit, icon: Icons.history },
    ] } },
  ];
}

function getAssistantNav(t: TFunction): NavEntry[] {
  return [
    { kind: "item", item: { label: t("nav.home"), to: assistantHomeRoute, icon: Icons.home, mobileSlot: 1 } },
    { kind: "item", item: { label: t("nav.todos"), to: assistantRoutes.tasks, icon: Icons.todos } },
    { kind: "item", item: { label: t("nav.mail"), to: assistantRoutes.mail, icon: createElement(Mail, { size: 16 }), requiredFeature: "mail" } },
    {
      kind: "group",
      group: {
        key: "nastava", label: t("nav.teaching"), icon: SectionIcons.studenti,
        items: [
          { label: t("nav.subjects"), to: assistantRoutes.courses, icon: Icons.book },
          { label: t("nav.students"), to: assistantRoutes.students, icon: Icons.users },
          { label: t("nav.teams"), to: assistantRoutes.teams, icon: Icons.users },
          { label: t("nav.posts"), to: assistantRoutes.announcements, icon: Icons.postClipboard, requiredFeature: "posts" },
          { label: t("nav.officeHours"), to: assistantRoutes.officeHours, icon: Icons.officeHours },
          { label: t("nav.academicCalendar"), to: "/academic-calendar", icon: createElement(CalendarMonth, { size: 16 }) },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "evidencija", label: t("nav.attendance"), icon: SectionIcons.evidencija,
        items: [
          { label: t("nav.qrCode"), to: assistantRoutes.attendanceQrCode, icon: Icons.qrCode, mobileSlot: 3, mobileFeatured: true },
          { label: t("nav.scanStudents"), to: assistantRoutes.attendanceScanner, icon: Icons.scan },
          { label: t("nav.sessions"), to: assistantRoutes.sessions, icon: Icons.calendar },
          { label: t("nav.attendances"), to: assistantRoutes.attendance, icon: Icons.checkSquare, mobileSlot: 2, mobileLabel: t("nav.attendance") },
          { label: t("nav.absences"), to: assistantRoutes.absenceReports, icon: Icons.userMinus, requiredFeature: "absence_reports" },
          { label: t("nav.attendanceCalendar"), to: assistantRoutes.attendanceCalendar, icon: Icons.calendarAlt },
          { label: t("nav.compare"), to: assistantRoutes.attendanceComparison, icon: Icons.intersect, requiredFeature: "analytics" },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "ocenjivanje", label: t("nav.grading"), icon: createElement(ClipboardCheck, { size: 13 }),
        items: [
          { label: t("nav.scoresheets"), to: assistantRoutes.scoresheets, icon: Icons.table, mobileSlot: 4, mobileLabel: t("nav.myPointsShort") },
          { label: t("nav.knowledge"), to: assistantRoutes.assessments, icon: Icons.checkSquare, requiredFeature: "quizzes" },
          { label: t("nav.gradingQueue"), to: assistantRoutes.assessmentGrading, icon: createElement(ClipboardCheck, { size: 16 }), requiredFeature: "quizzes" },
          { label: t("nav.exams"), to: assistantRoutes.exams, icon: Icons.calendarAlt },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "sadrzaj", label: t("nav.content"), icon: SectionIcons.nastava,
        items: [
          { label: t("nav.materials"), to: assistantRoutes.materials, icon: Icons.layers, requiredFeature: "materials" },
          { label: t("nav.documents"), to: assistantRoutes.docs, icon: Icons.fileText, requiredFeature: "documents" },
          { label: t("nav.slides"), to: assistantRoutes.decks, icon: createElement(Presentation, { size: 16 }), requiredFeature: "decks" },
          { label: t("nav.forms"), to: assistantRoutes.forms, icon: Icons.formIcon, requiredFeature: "forms" },
          { label: t("nav.syllabus"), to: assistantRoutes.syllabus, icon: Icons.book },
          { label: t("nav.courseDesign"), to: assistantRoutes.courseDesign, icon: createElement(Grid, { size: 16 }) },
          { label: t("nav.coursePreview"), to: assistantRoutes.coursePreview, icon: createElement(Eye, { size: 16 }) },
          { label: t("nav.contentLibrary"), to: "/content-library", icon: createElement(Grid, { size: 16 }) },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "analitika", label: t("nav.analytics"), icon: Icons.barChart,
        items: [
          { label: t("nav.attendanceAnalytics"), to: assistantRoutes.analytics, icon: Icons.barChart, requiredFeature: "analytics" },
          { label: t("nav.courseHealth"), to: assistantRoutes.courseHealth, icon: Icons.activity, requiredFeature: "analytics" },
          { label: t("nav.activity"), to: assistantRoutes.studentActivity, icon: Icons.activity, requiredFeature: "analytics" },
          { label: t("nav.reports"), to: assistantRoutes.analyticsReports, icon: Icons.report, requiredFeature: "analytics" },
          { label: t("nav.comparison"), to: assistantRoutes.analyticsComparison, icon: Icons.compare, requiredFeature: "analytics" },
        ],
      },
    },
  ];
}

/** The full navigation for a role: the sidebar, pinned pages and dashboard shortcuts all read from it. */
export function getNavForRole(role: string | undefined, t: TFunction): NavEntry[] {
  if (role === "super_admin") return getSuperAdminNav(t);
  if (role === "faculty_manager") return getFacultyManagerNav(t);
  if (role === "assistant") return getAssistantNav(t);
  return getStudentNav(t);
}
