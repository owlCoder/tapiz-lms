/**
 * Local email gallery — renders every template in every locale with mock data, into a browsable
 * folder of HTML files plus an index.
 *
 * Exists because the failure modes localization introduces are visual, not logical: German-length
 * German-style compounds in Hungarian overflowing a 480px heading, French copy wrapping a button
 * label onto two lines, Cyrillic sitting differently against the same line-height. A test can prove
 * the right string was chosen; only a rendered page shows whether it fits.
 *
 * Output is gitignored (`.gallery/`) and never shipped: `tsconfig.json` excludes `src/tools`, so
 * this file is not part of the deployed `dist/`.
 *
 * Usage: `npm run gallery` then open `.gallery/index.html`.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { EMAIL_LOCALES, type EmailLocale } from "../core/i18n";
import {
  alertTemplate,
  invoiceReminderTemplate,
  invoiceTemplate,
  licenseExpiryReminderTemplate,
  licenseKeyTemplate,
  newSignInTemplate,
  passwordResetTemplate,
  resourceBookingNoticeTemplate,
  sessionSummaryTemplate,
  staffDigestTemplate,
  storageQuotaAlertTemplate,
  studentCredentialsTemplate,
  studentDigestTemplate,
  timetableChangeNoticeTemplate,
  twoFactorTemplate,
  weeklyDigestTemplate,
} from "../core/emailTemplates";

const OUT_DIR = join(process.cwd(), ".gallery");
const APP = "Tapiz LMS";

/*
 * Mock data, chosen to stress the layout rather than to look tidy:
 *  - long subject and institution names, because those are what overflow a heading;
 *  - counts of 1, 2, 5 and 22, which land in different plural categories in Serbian;
 *  - a long tokenised URL, the shape that used to get truncated.
 */
const LINK =
  "https://lms.tapiz.site/auth/set-password?token=eyJhbGciOiJIUzI1NiJ9.abcdefghijklmnopqrstuvwxyz0123456789&uid=91827364-5abc";
const LOGIN_URL = "https://lms.tapiz.site/login";
const PREFS_URL = "https://lms.tapiz.site/settings/notifications";
const FACULTY = "Fakultet tehničkih nauka, Univerzitet u Novom Sadu";

const DIGEST_SUBJECTS = [
  { subjectName: "Analiza 1", totalSessions: 1, avgAttendancePct: 92, studentsAtRiskCount: 0 },
  { subjectName: "Diskretna matematika i teorija grafova", totalSessions: 5, avgAttendancePct: 64, studentsAtRiskCount: 22 },
  { subjectName: "Objektno orijentisano programiranje", totalSessions: 2, avgAttendancePct: 38, studentsAtRiskCount: 1 },
];

const DEADLINES = [
  { subjectName: "Analiza 1", title: "Kolokvijum 2", closesAt: "2026-08-01T21:59:00.000Z" },
  { subjectName: "Objektno orijentisano programiranje", title: "Projektni zadatak — druga faza", closesAt: "2026-08-04T10:00:00.000Z" },
];

const GRADES = [
  { subjectName: "Analiza 1", columnName: "Kolokvijum 1", points: 18, maxPoints: 20 },
  { subjectName: "Diskretna matematika i teorija grafova", columnName: "Domaći 3", points: 9, maxPoints: null },
];

interface GalleryEntry {
  /** Stable file-name stem. */
  id: string;
  /** Shown in the index; English, since the gallery is a developer tool. */
  label: string;
  render: (locale: EmailLocale) => string;
}

const ENTRIES: GalleryEntry[] = [
  { id: "2fa", label: "Two-factor code", render: (l) => twoFactorTemplate("482913", APP, l) },
  { id: "password-reset", label: "Password reset", render: (l) => passwordResetTemplate(LINK, APP, null, l) },
  {
    id: "new-sign-in",
    label: "New sign-in notice",
    render: (l) =>
      newSignInTemplate(
        {
          // Caller-localized in production; the gallery passes one fixed value so the row shows
          // exactly what a template does with data it must not translate.
          roleLabel: "Student",
          signedInAt: "2026-07-30T09:14:00.000Z",
          device: "Chrome 141 · Windows 11",
          location: "Novi Sad, Srbija",
          method: "Passkey",
        },
        APP,
        l,
      ),
  },
  {
    id: "student-credentials",
    label: "Student welcome / set password",
    render: (l) =>
      studentCredentialsTemplate(
        { firstName: "Ana", email: "ana.anic@student.example.ac.rs", setPasswordLink: LINK },
        LOGIN_URL,
        FACULTY,
        APP,
        null,
        l,
      ),
  },
  {
    id: "student-credentials-no-faculty",
    label: "Student welcome (no faculty named)",
    render: (l) =>
      studentCredentialsTemplate(
        { firstName: "Ana", email: "ana.anic@student.example.ac.rs", setPasswordLink: LINK },
        LOGIN_URL,
        null,
        APP,
        null,
        l,
      ),
  },
  { id: "license", label: "License key", render: (l) => licenseKeyTemplate("TPZ-4K7M-9QX2-BW3H-RT8N-VZ5C", "institution", "2027-01-31T00:00:00.000Z", false, APP, l) },
  { id: "license-trial", label: "License key (trial)", render: (l) => licenseKeyTemplate("TPZ-4K7M-9QX2-BW3H-RT8N-VZ5C", "pro", "2026-08-29T00:00:00.000Z", true, APP, l) },
  { id: "license-perpetual", label: "License key (no expiry)", render: (l) => licenseKeyTemplate("TPZ-4K7M-9QX2-BW3H-RT8N-VZ5C", "starter", null, false, APP, l) },
  { id: "license-expiry-1", label: "License expiry (1 day)", render: (l) => licenseExpiryReminderTemplate("TPZ-4K7M-9QX2-BW3H-RT8N-VZ5C", "institution", "2026-07-31T00:00:00.000Z", 1, APP, l) },
  { id: "license-expiry-21", label: "License expiry (21 days)", render: (l) => licenseExpiryReminderTemplate("TPZ-4K7M-9QX2-BW3H-RT8N-VZ5C", "pro", "2026-08-20T00:00:00.000Z", 21, APP, l) },
  {
    id: "invoice",
    label: "Invoice",
    render: (l) =>
      invoiceTemplate({
        number: "2026-0042",
        buyerName: "Univerzitet u Novom Sadu",
        totalMinor: 1_250_050,
        currency: "RSD",
        dueDate: "2026-08-15T00:00:00.000Z",
        appName: APP,
        locale: l,
      }),
  },
  {
    id: "credit-note",
    label: "Credit note",
    render: (l) =>
      invoiceTemplate({
        number: "2026-0043",
        buyerName: "Univerzitet u Novom Sadu",
        totalMinor: -45_000,
        currency: "EUR",
        isCreditNote: true,
        appName: APP,
        locale: l,
      }),
  },
  ...[1, 2, 3].map((stage) => ({
    id: `invoice-reminder-${stage}`,
    label: `Invoice reminder (stage ${stage})`,
    render: (l: EmailLocale) =>
      invoiceReminderTemplate(
        {
          number: "2026-0042",
          buyerName: "Univerzitet u Novom Sadu",
          totalMinor: 1_250_050,
          currency: "RSD",
          dueDate: "2026-07-15T00:00:00.000Z",
          daysOverdue: stage === 1 ? 1 : stage === 2 ? 5 : 22,
          stage,
        },
        APP,
        l,
      ),
  })),
  { id: "storage-warning", label: "Storage quota (warning)", render: (l) => storageQuotaAlertTemplate(FACULTY, 87.4, "warning", APP, l) },
  { id: "storage-exceeded", label: "Storage quota (exceeded)", render: (l) => storageQuotaAlertTemplate(FACULTY, 103, "exceeded", APP, l) },
  {
    id: "alert",
    label: "Sentinel alert",
    render: (l) =>
      alertTemplate({
        appName: "Tapiz Sentinel",
        trigger: "New issue",
        projectName: "tapiz-lms-api",
        issueTitle: "TypeError: Cannot read properties of undefined (reading 'facultyId')",
        issueUrl: "https://sentinel.tapiz.site/issues/8f21c",
        timesSeen: 47,
        locale: l,
      }),
  },
  { id: "session-summary", label: "Session summary", render: (l) => sessionSummaryTemplate("Diskretna matematika i teorija grafova", 7, "Vežbe", 41, 13, 54, APP, l) },
  { id: "weekly-digest", label: "Weekly digest (legacy route)", render: (l) => weeklyDigestTemplate(DIGEST_SUBJECTS, APP, l) },
  { id: "staff-digest-daily", label: "Staff digest (daily)", render: (l) => staffDigestTemplate("daily", DIGEST_SUBJECTS, APP, PREFS_URL, l) },
  { id: "staff-digest-weekly", label: "Staff digest (weekly)", render: (l) => staffDigestTemplate("weekly", DIGEST_SUBJECTS, APP, PREFS_URL, l) },
  { id: "student-digest-daily", label: "Student digest (daily)", render: (l) => studentDigestTemplate("daily", "Ana", DEADLINES, GRADES, APP, PREFS_URL, l) },
  { id: "student-digest-weekly", label: "Student digest (weekly)", render: (l) => studentDigestTemplate("weekly", "Ana", DEADLINES, GRADES, APP, PREFS_URL, l) },
  { id: "student-digest-deadlines-only", label: "Student digest (deadlines only)", render: (l) => studentDigestTemplate("daily", "Ana", DEADLINES, [], APP, PREFS_URL, l) },
  { id: "booking-approved", label: "Resource booking approved", render: (l) => resourceBookingNoticeTemplate("approved", "Amfiteatar A1 (Blok 3)", "2026-08-05T08:00:00.000Z", "2026-08-05T10:30:00.000Z", APP, l) },
  { id: "booking-rejected", label: "Resource booking declined", render: (l) => resourceBookingNoticeTemplate("rejected", "Amfiteatar A1 (Blok 3)", "2026-08-05T08:00:00.000Z", "2026-08-05T10:30:00.000Z", APP, l) },
  { id: "booking-cancelled", label: "Resource booking cancelled", render: (l) => resourceBookingNoticeTemplate("cancelled", "Amfiteatar A1 (Blok 3)", "2026-08-05T08:00:00.000Z", "2026-08-05T10:30:00.000Z", APP, l) },
  { id: "timetable-approved", label: "Timetable change approved", render: (l) => timetableChangeNoticeTemplate("approved", "Objektno orijentisano programiranje", "change_room", "Prebačeno u učionicu 214 zbog radova.", APP, l) },
  { id: "timetable-rejected", label: "Timetable change declined", render: (l) => timetableChangeNoticeTemplate("rejected", "Objektno orijentisano programiranje", "swap_instructor", undefined, APP, l) },
];

const LOCALE_LABEL: Record<EmailLocale, string> = {
  sr: "Srpski (latinica)",
  "sr-Cyrl": "Српски (ћирилица)",
  en: "English",
  hu: "Magyar",
  fr: "Français",
};

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Index page: one row per template, one cell per locale, each linking to the rendered mail. */
function indexHtml(): string {
  const rows = ENTRIES.map((entry) => {
    const cells = EMAIL_LOCALES.map(
      (locale) =>
        `<td><a href="./${entry.id}.${locale}.html" target="preview">${escapeHtml(locale)}</a></td>`,
    ).join("");
    return `<tr><th scope="row">${escapeHtml(entry.label)}</th>${cells}</tr>`;
  }).join("\n      ");

  const headers = EMAIL_LOCALES.map(
    (locale) => `<th scope="col" title="${escapeHtml(LOCALE_LABEL[locale])}">${escapeHtml(locale)}</th>`,
  ).join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Tapiz mail gallery</title>
  <style>
    body { margin:0; font-family:'Inter','Segoe UI',system-ui,sans-serif; color:#171321; background:#f5f7fa; }
    .layout { display:grid; grid-template-columns:minmax(360px,420px) 1fr; height:100vh; }
    .list { overflow:auto; padding:20px 24px; border-right:1px solid #e5e9ef; background:#fff; }
    h1 { font-size:16px; letter-spacing:-0.02em; margin:0 0 4px; }
    p.hint { font-size:12px; color:#6b7280; margin:0 0 18px; line-height:1.5; }
    table { border-collapse:collapse; width:100%; font-size:12px; }
    th[scope=col] { font-size:10px; text-transform:uppercase; letter-spacing:0.06em; color:#6b7280; padding:6px 4px; }
    th[scope=row] { text-align:left; font-weight:600; padding:7px 10px 7px 0; border-top:1px solid #edf0f4; line-height:1.35; }
    td { text-align:center; padding:7px 2px; border-top:1px solid #edf0f4; }
    a { color:#7759c2; text-decoration:none; font-weight:600; padding:3px 6px; border-radius:4px; display:inline-block; }
    a:hover { background:#f1ecfb; }
    iframe { width:100%; height:100%; border:0; background:#f5f7fa; }
  </style>
</head>
<body>
  <div class="layout">
    <div class="list">
      <h1>Tapiz mail gallery</h1>
      <p class="hint">
        Every template in every locale, rendered with mock data. Check for overflowing headings,
        wrapped button labels and clipped badges — those are what differ between languages.
      </p>
      <table>
        <thead><tr><th scope="col"></th>${headers}</tr></thead>
        <tbody>
      ${rows}
        </tbody>
      </table>
    </div>
    <iframe name="preview" src="./${ENTRIES[0].id}.sr.html" title="Preview"></iframe>
  </div>
</body>
</html>`;
}

function main(): void {
  // Rebuilt from scratch each run so a renamed or deleted template does not leave a stale page.
  rmSync(OUT_DIR, { recursive: true, force: true });
  mkdirSync(OUT_DIR, { recursive: true });

  let count = 0;
  for (const entry of ENTRIES) {
    for (const locale of EMAIL_LOCALES) {
      writeFileSync(join(OUT_DIR, `${entry.id}.${locale}.html`), entry.render(locale), "utf8");
      count++;
    }
  }
  writeFileSync(join(OUT_DIR, "index.html"), indexHtml(), "utf8");

  console.log(
    `[gallery] ${count} files (${ENTRIES.length} templates × ${EMAIL_LOCALES.length} locales) → ${OUT_DIR}`,
  );
  console.log(`[gallery] open ${join(OUT_DIR, "index.html")}`);
}

main();
