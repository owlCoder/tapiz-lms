import { createElement } from "react";
import type { TFunction } from "i18next";
import type { NavEntry } from "../types/NavItem";
import { Icons, Mail, HardDrive, Wrench, Server, Key, ClipboardCheck, CreditCard, CalendarMonth, SectionIcons, Presentation } from "@tapizlabs/ui";
import { LicenseIcon } from "../features/license/components/LicenseIcon";
import { assistantHomeRoute, assistantRoutes } from "../app/routing/routeCatalog";

export function getStudentNav(t: TFunction): NavEntry[] {
  return [
    { kind: "item", item: { label: t("nav.overview"), to: "/dashboard", icon: Icons.home } },
    {
      kind: "group",
      group: {
        key: "nastava", label: t("nav.teaching"), icon: SectionIcons.nastavaS,
        items: [
          { label: t("nav.calendar"),  to: "/dashboard/calendar", icon: Icons.calendarAlt },
          { label: t("nav.myWeek"), to: "/dashboard/agenda", icon: Icons.calendar },
          { label: t("nav.myPoints"), to: "/dashboard/grades",   icon: Icons.grades },
          { label: t("nav.transcript"), to: "/dashboard/transcript", icon: Icons.fileText },
          { label: t("nav.flashcards"), to: "/dashboard/flashcards", icon: Icons.layers },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "evidencija", label: t("nav.attendance"), icon: SectionIcons.evidencijaS,
        items: [
          { label: t("nav.scanQr"), to: "/dashboard/scan", icon: Icons.scan },
          { label: t("nav.myQr"),   to: "/dashboard/my-qr", icon: Icons.qrCode },
        ],
      },
    },
    { kind: "item", item: { label: t("nav.mail"), to: "/dashboard/mail", icon: createElement(Mail, { size: 16 }), requiredFeature: "mail" } },
  ];
}

export function getSuperAdminNav(t: TFunction): NavEntry[] {
  return [
    { kind: "item", item: { label: t("nav.home"), to: "/super-admin", icon: Icons.home } },
    { kind: "item", item: { label: t("nav.institutions"), to: "/super-admin/institutions", icon: Icons.university } },
    {
      kind: "group",
      group: {
        key: "korisnici", label: t("nav.users"), icon: SectionIcons.studenti,
        items: [
          { label: t("nav.assistants"), to: "/super-admin/assistants", icon: Icons.users },
          { label: t("nav.students"),   to: "/super-admin/students",   icon: Icons.userCheck },
          { label: t("nav.managers"),   to: "/super-admin/managers",   icon: Icons.fm },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "pretplata", label: t("nav.licenses"), icon: LicenseIcon({ size: 13 }),
        items: [
          { label: t("nav.licenses"), to: "/super-admin/licenses", icon: LicenseIcon({ size: 16 }) },
          { label: t("nav.plans"),    to: "/super-admin/plans",    icon: Icons.grid },
          { label: t("nav.billing"),  to: "/super-admin/billing",  icon: Icons.receipt },
          { label: t("nav.billingUsage"), to: "/super-admin/billing/usage", icon: createElement(HardDrive, { size: 16 }) },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "storage", label: t("nav.storage"), icon: createElement(HardDrive, { size: 13 }),
        items: [
          { label: t("nav.storageQuotas"),    to: "/super-admin/storage/quotas",     icon: createElement(HardDrive, { size: 16 }) },
          { label: t("nav.storageFileTypes"), to: "/super-admin/storage/file-types", icon: Icons.fileText },
          { label: t("nav.storageStatistics"), to: "/super-admin/storage/statistics", icon: Icons.barChart },
          { label: t("nav.storageAudit"),     to: "/super-admin/storage/audit",      icon: Icons.history },
          { label: t("nav.storageProvider"),  to: "/super-admin/storage/provider",   icon: createElement(Server, { size: 16 }) },
        ],
      },
    },
    { kind: "item", item: { label: t("nav.apiKeys"), to: "/super-admin/api-keys", icon: createElement(Key, { size: 16 }), requiredFeature: "api_keys" } },
    { kind: "item", item: { label: t("nav.apiLifecycle"), to: "/super-admin/api-lifecycle", icon: createElement(Wrench, { size: 16 }) } },
    { kind: "item", item: { label: t("nav.dataQuality"), to: "/super-admin/data-quality", icon: createElement(ClipboardCheck, { size: 16 }) } },
    { kind: "item", item: { label: t("nav.news"),  to: "/super-admin/news",  icon: Icons.fileText } },
    { kind: "item", item: { label: t("nav.audit"), to: "/super-admin/audit", icon: Icons.history } },
  ];
}

export function getFacultyManagerNav(t: TFunction): NavEntry[] {
  return [
    { kind: "item", item: { label: t("nav.home"), to: "/faculty-manager", icon: Icons.home } },
    {
      kind: "group",
      group: {
        key: "korisnici", label: t("nav.users"), icon: SectionIcons.studenti,
        items: [
          { label: t("nav.assistants"), to: "/faculty-manager/assistants", icon: Icons.users },
          { label: t("nav.students"),   to: "/faculty-manager/students",   icon: Icons.userCheck },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "struktura", label: t("nav.academicStructure"), icon: SectionIcons.nastava,
        items: [
          { label: t("nav.departments"),   to: "/faculty-manager/departments",     icon: Icons.grid },
          { label: t("nav.studyPrograms"), to: "/faculty-manager/study-programs",  icon: Icons.book },
          { label: t("nav.timetable"),     to: "/faculty-manager/timetable",       icon: createElement(CalendarMonth, { size: 16 }) },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "resursi", label: t("nav.roomsAndEquipment"), icon: createElement(Server, { size: 13 }),
        items: [
          { label: t("nav.resourceBooking"),  to: "/faculty-manager/resource-booking",  icon: createElement(CalendarMonth, { size: 16 }) },
          { label: t("nav.resources"),        to: "/faculty-manager/resources",         icon: createElement(Server, { size: 16 }) },
        ],
      },
    },
    {
      kind: "group",
      group: {
        key: "finansije", label: t("nav.financeAndLicense"), icon: createElement(CreditCard, { size: 13 }),
        items: [
          { label: t("nav.costDashboard"), to: "/faculty-manager/cost-dashboard", icon: createElement(CreditCard, { size: 16 }) },
          { label: t("nav.departmentUsage"),  to: "/faculty-manager/department-usage",  icon: createElement(HardDrive, { size: 16 }) },
          { label: t("nav.license", { defaultValue: "Licenca" }), to: "/faculty-manager/license", icon: LicenseIcon({ size: 16 }) },
        ],
      },
    },
    { kind: "item", item: { label: t("nav.apiKeys"), to: "/faculty-manager/api-keys", icon: createElement(Key, { size: 16 }), requiredFeature: "api_keys" } },
    { kind: "item", item: { label: t("nav.apiLifecycle"), to: "/faculty-manager/api-lifecycle", icon: createElement(Wrench, { size: 16 }) } },
    { kind: "item", item: { label: t("nav.dataQuality"), to: "/faculty-manager/data-quality", icon: createElement(ClipboardCheck, { size: 16 }) } },
    { kind: "item", item: { label: t("nav.audit"),   to: "/faculty-manager/audit",    icon: Icons.history } },
  ];
}

export function getAssistantNav(t: TFunction): NavEntry[] {
  return [
    { kind: "item", item: { label: t("nav.home"),  to: assistantHomeRoute, icon: Icons.home } },
    { kind: "item", item: { label: t("nav.todos"), to: assistantRoutes.tasks, icon: Icons.todos } },

    {
      kind: "group",
      group: {
        key: "studenti", label: t("nav.students"), icon: SectionIcons.studenti,
        items: [
          { label: t("nav.students"),  to: assistantRoutes.students, icon: Icons.users },
          { label: t("nav.activity"),  to: assistantRoutes.studentActivity, icon: Icons.activity, requiredFeature: "analytics" },
        ],
      },
    },

    {
      kind: "group",
      group: {
        key: "predmet", label: t("nav.subject"), icon: SectionIcons.nastava,
        items: [
          { label: t("nav.subjects"),  to: assistantRoutes.courses, icon: Icons.book },
          { label: t("nav.materials"), to: assistantRoutes.materials, icon: Icons.layers, requiredFeature: "materials" },
          { label: t("nav.knowledge"), to: assistantRoutes.assessments, icon: Icons.checkSquare, requiredFeature: "quizzes" },
          { label: t("nav.gradingQueue"), to: assistantRoutes.assessmentGrading, icon: createElement(ClipboardCheck, { size: 16 }), requiredFeature: "quizzes" },
          { label: t("nav.syllabus"),  to: assistantRoutes.syllabus, icon: Icons.book },
        ],
      },
    },

    {
      kind: "group",
      group: {
        key: "terminiProstor", label: t("nav.scheduleAndSpace"), icon: SectionIcons.nastavaS,
        items: [
          { label: t("nav.sessions"),    to: assistantRoutes.sessions, icon: Icons.calendar },
          { label: t("nav.myTimetable"), to: assistantRoutes.timetable, icon: createElement(CalendarMonth, { size: 16 }) },
          { label: t("nav.resourceBooking"), to: assistantRoutes.resourceBookings, icon: createElement(Server, { size: 16 }) },
          { label: t("nav.officeHours"), to: assistantRoutes.officeHours, icon: Icons.officeHours },
          { label: t("nav.exams"),       to: assistantRoutes.exams, icon: Icons.calendarAlt },
          { label: t("nav.teams"),       to: assistantRoutes.teams, icon: Icons.users },
          { label: t("nav.posts"),       to: assistantRoutes.announcements, icon: Icons.postClipboard, requiredFeature: "posts" },
        ],
      },
    },

    {
      kind: "group",
      group: {
        key: "evidencija", label: t("nav.attendance"), icon: SectionIcons.evidencija,
        items: [
          { label: t("nav.attendances"), to: assistantRoutes.attendance, icon: Icons.checkSquare },
          { label: t("nav.absences"),    to: assistantRoutes.absenceReports, icon: Icons.userMinus, requiredFeature: "absence_reports" },
          { label: t("nav.calendar"),    to: assistantRoutes.attendanceCalendar, icon: Icons.calendarAlt },
          { label: t("nav.compare"),     to: assistantRoutes.attendanceComparison, icon: Icons.intersect, requiredFeature: "analytics" },
          { label: t("nav.qrCode"),       to: assistantRoutes.attendanceQrCode, icon: Icons.qrCode },
          { label: t("nav.scanStudents"), to: assistantRoutes.attendanceScanner, icon: Icons.scan },
        ],
      },
    },

    {
      kind: "group",
      group: {
        key: "oceneAnalitika", label: t("nav.gradesAnalytics"), icon: Icons.barChart,
        items: [
          { label: t("nav.scoresheets"), to: assistantRoutes.scoresheets, icon: Icons.table },
          { label: t("nav.analytics"),   to: assistantRoutes.analytics, icon: Icons.barChart, requiredFeature: "analytics" },
          { label: t("nav.reports"),    to: assistantRoutes.analyticsReports, icon: Icons.report, requiredFeature: "analytics" },
          { label: t("nav.comparison"), to: assistantRoutes.analyticsComparison, icon: Icons.compare, requiredFeature: "analytics" },
        ],
      },
    },

    {
      kind: "group",
      group: {
        key: "alati", label: t("nav.tools"), icon: createElement(Wrench, { size: 13 }),
        items: [
          { label: t("nav.documents"), to: assistantRoutes.docs, icon: Icons.fileText, requiredFeature: "documents" },
          { label: t("nav.slides"), to: assistantRoutes.decks, icon: createElement(Presentation, { size: 16 }), requiredFeature: "decks" },
          { label: t("nav.forms"), to: assistantRoutes.forms, icon: Icons.formIcon, requiredFeature: "forms" },
          { label: t("nav.mail"), to: assistantRoutes.mail, icon: createElement(Mail, { size: 16 }), requiredFeature: "mail" },
        ],
      },
    },
  ];
}
