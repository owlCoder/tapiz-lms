import type { PluralForms } from "./format";
import type { EmailMessages } from "./messages.sr";

/**
 * English message catalogue.
 *
 * Not a literal translation of the Serbian: the register differs. Serbian transactional mail uses
 * the formal `Vi` and opens with `Poštovani,`, which becomes a stiff "Dear Sir or Madam" if carried
 * over word for word. English here is plain and direct — "Hello," — which is what the equivalent
 * mail from any other service reads like.
 */
export const messagesEn: EmailMessages = {
  common: {
    greetingFormal: "Hello,",
    greetingUser: "Hello,",
    greetingNamed: (name: string) => `Hello ${name},`,
    greetingCasual: (name: string) => `Hi ${name},`,
    unknown: "Unknown",
    linkFallback: "If the button does not work, copy this link into your browser:",
    days: { one: "day", other: "days" } as PluralForms,
    at: "at",
    labelSeparator: ": ",
  },

  footer: {
    notice: "This automated message relates to your account or activity.",
    copyright: (year: number) => `© ${year} Danijel Jovanović (Stative Software Solutions). All rights reserved.`,
  },

  twoFactor: {
    subject: (appName: string, code: string) => `${appName} — 2FA code: ${code}`,
    documentTitle: (appName: string) => `Two-factor authentication code · ${appName}`,
    headerTitle: "Two-factor authentication",
    badge: "Security access code",
    instruction: "Here is your one-time sign-in code.",
    codeLabel: "Verification code",
    expiryNote: (minutes: number, accentStyle: string) =>
      `This code expires in <strong style="${accentStyle}">${minutes} minutes</strong>`,
    warning: (appName: string) =>
      `Never share this code with anyone. ${appName} will never ask you for your one-time code.`,
    ignoreNote: "If you did not try to sign in, you can safely ignore this message.",
    textCode: (appName: string, code: string) => `Your ${appName} 2FA code is: ${code}`,
    textExpiry: (minutes: number) => `This code is valid for the next ${minutes} minutes.`,
    textIgnore: "If you did not try to sign in, ignore this email.",
  },

  passwordReset: {
    subject: (appName: string) => `${appName} — Reset your password`,
    documentTitle: (appName: string) => `Password reset · ${appName}`,
    headerTitle: "Password reset",
    badge: "Password change request",
    instruction:
      "We received a request to reset the password on your account. Click the button below to create a new password.",
    button: "Reset password",
    expiryNote: (minutes: number, accentStyle: string) =>
      `This link expires in <strong style="${accentStyle}">${minutes} minutes</strong>`,
    warning:
      "If you did not request a password reset, you can safely ignore this message. Your password will not be changed.",
    textLead: (appName: string) => `A password reset was requested for your ${appName} account.`,
    textInstruction: "Click the following link to set a new password:",
    textIgnore: "If you did not request a password reset, ignore this email.",
    textExpiry: (minutes: number) => `This link is valid for the next ${minutes} minutes.`,
  },

  newSignIn: {
    subject: (appName: string) => `${appName} — New sign-in to your account`,
    documentTitle: (appName: string) => `New account sign-in · ${appName}`,
    headerTitle: "Account security",
    badge: "New sign-in to your account",
    instruction:
      "We noticed a sign-in to your account from a device we have not seen before. If this was you, you can safely ignore this message.",
    rowTime: "Time",
    rowRole: "Role",
    rowDevice: "Device",
    rowLocation: "Location",
    rowMethod: "Sign-in method",
    warning:
      "If you do not recognise this sign-in, change your password immediately and turn on two-factor authentication in your account settings.",
  },

  studentCredentials: {
    subject: (appName: string) => `${appName} · Set the password for your account`,
    documentTitle: (appName: string) => `Your account · ${appName}`,
    headerTitle: "Welcome",
    badge: "One more step to access",
    openedByFaculty: (facultyName: string) => `Your account was created by ${facultyName}.`,
    openedByInstitution: "Your account was created by your institution.",
    instructionTail: "All that is left is to choose your password, and your account is ready to use.",
    usernameLabel: "Username",
    button: "Set your password",
    warning: (days: number, loginUrl: string, linkStyle: string) =>
      `This link is valid for ${days} days and can be used only once. Please do not forward it to anyone. If it expires, you can request a new one on the <a href="${loginUrl}" style="${linkStyle}">sign-in page</a>.`,
    textOpenedByFaculty: (appName: string, facultyName: string) =>
      `Your ${appName} account was created by ${facultyName}.`,
    textOpenedByInstitution: (appName: string) =>
      `Your ${appName} account was created by your institution.`,
    textUsername: (email: string) => `Username: ${email}`,
    textLinkIntro: "All that is left is to choose your password. Open the following link:",
    textWarning: (days: number) =>
      `This link is valid for ${days} days and can be used only once. Please do not forward it to anyone.`,
    textExpiredHint: (loginUrl: string) =>
      `If it expires, you can request a new one on the sign-in page: ${loginUrl}`,
  },

  license: {
    subject: (appName: string, planLabel: string) => `${appName} — License key for the ${planLabel} plan`,
    documentTitle: (appName: string) => `License key · ${appName}`,
    headerTitle: "License",
    badgeTrial: "Trial license",
    badgeKey: "License key",
    instruction: (appName: string) => `Here is the license key that activates your plan in ${appName}.`,
    keyLabel: "License key",
    planLabel: "Plan",
    validityLabel: "Validity",
    noExpiry: "No expiry date",
    validityTrial: (date: string, accentStyle: string) =>
      `The trial license is valid until <strong style="${accentStyle}">${date}</strong>.`,
    validityUntil: (date: string, accentStyle: string) =>
      `The license is valid until <strong style="${accentStyle}">${date}</strong>.`,
    validityNone: "This license has no expiry date.",
    cta: "Enter the key in the app",
    warning:
      "Keep this key safe. It is bound to your institution on activation and can be revoked by an administrator.",
    textLead: (appName: string) => `Here is your license key for ${appName}.`,
    textPlan: (planLabel: string) => `Plan: ${planLabel}`,
    textExpiry: (date: string) => `Expires: ${date}`,
    textTypeTrial: "Type: trial license",
    textTypeLicense: "Type: license",
    textActivate: "Sign in to the app and enter the key on the License page.",
    textIgnore: "If you were not expecting this message, you can safely ignore it.",
  },

  licenseExpiry: {
    subject: (appName: string) => `${appName} — Your license expires soon`,
    documentTitle: (appName: string) => `License expires soon · ${appName}`,
    headerTitle: "License",
    badge: "License expires soon",
    instruction: (appName: string, daysPhrase: string, date: string, accentStyle: string) =>
      `Your ${appName} license expires in <strong>${daysPhrase}</strong>, on <strong style="${accentStyle}">${date}</strong>.`,
    planLabel: "Plan",
    keyLabel: "License key",
    warning:
      "Contact your institution's administrator in time to avoid losing access when the license expires.",
    textLead: (appName: string, daysPhrase: string) => `Your ${appName} license expires in ${daysPhrase}.`,
    textPlan: (planLabel: string) => `Plan: ${planLabel}`,
    textExpiry: (date: string) => `Expires: ${date}`,
    textWarning: "Contact your institution's administrator in time to avoid losing access.",
    textIgnore: "If you were not expecting this message, you can safely ignore it.",
  },

  invoice: {
    docLabelInvoice: "Invoice",
    docLabelCreditNote: "Credit note",
    subject: (appName: string, docLabel: string, number: string) => `${appName} — ${docLabel} ${number}`,
    documentTitle: (docLabel: string, number: string, appName: string) =>
      `${docLabel} ${number} · ${appName}`,
    badge: (number: string) => `Document ${number}`,
    instruction: (docLabel: string, number: string, buyerName: string) =>
      `Attached is <strong>${docLabel.toLowerCase()} ${number}</strong> for <strong>${buyerName}</strong>.`,
    amountDue: "Amount due",
    amountCredited: "Amount credited",
    dueDateLabel: "Payment due",
    officialNote:
      "The attached PDF is the official accounting document. If you were not expecting this message, you can safely ignore it.",
    textAttached: (docLabel: string, number: string) =>
      `Attached is ${docLabel.toLowerCase()} ${number}.`,
    textAmount: (label: string, amount: string) => `${label}: ${amount}`,
    textDueDate: (date: string) => `Payment due: ${date}`,
    textOfficialNote: "The attached PDF is the official accounting document.",
    fileNameInvoice: "invoice",
    fileNameCreditNote: "credit-note",
  },

  invoiceReminder: {
    subject: (appName: string, number: string) => `${appName} — Unpaid invoice ${number}`,
    documentTitle: (number: string, appName: string) => `Unpaid invoice ${number} · ${appName}`,
    headerTitle: "Invoice",
    invoiceLabel: "Invoice",
    amountLabel: "Amount",
    dueDateLabel: "Payment due",
    noDate: "-",
    stage1: {
      badge: "Payment reminder",
      lead: (daysPhrase: string) =>
        `This is a reminder that we have not yet recorded payment for this invoice. It became due ${daysPhrase} ago.`,
      warning:
        "If you have already paid, please ignore this message — it can take a few days for a payment to be recorded.",
    },
    stage2: {
      badge: "Second reminder",
      lead: (daysPhrase: string) => `This invoice is still unpaid, ${daysPhrase} past its due date.`,
      warning: "Please make the payment, or let us know if there is a problem with the invoice.",
    },
    stage3: {
      badge: "Final reminder",
      lead: (daysPhrase: string) =>
        `This is the final reminder for this unpaid invoice, ${daysPhrase} past its due date.`,
      warning:
        "If payment is not recorded, access to the services covered by this invoice may be suspended. Contact us if you would like to arrange a payment schedule.",
    },
    textInvoice: (number: string) => `Invoice: ${number}`,
    textAmount: (amount: string) => `Amount: ${amount}`,
    textDueDate: (date: string) => `Payment due: ${date}`,
  },

  storageQuota: {
    subjectExceeded: (appName: string) => `${appName} — Storage quota exceeded`,
    subjectWarning: (appName: string) => `${appName} — Storage quota is nearing its limit`,
    headerTitle: "Storage",
    badgeExceeded: "Storage quota exceeded",
    badgeWarning: "Storage quota nearing its limit",
    instruction: (scopeLabel: string, pct: number, accentStyle: string) =>
      `Storage use for <strong>${scopeLabel}</strong> has reached <strong style="${accentStyle}">${pct}%</strong> of the allowed quota.`,
    warningExceeded:
      "New file uploads may be rejected until space is freed or the quota is raised. Please contact your system administrator.",
    warningApproaching:
      "Consider deleting files you no longer need, or contact your system administrator to raise the quota.",
    textInstruction: (scopeLabel: string, pct: number) =>
      `Storage use for ${scopeLabel} has reached ${pct}% of the allowed quota.`,
    textWarningExceeded: "New file uploads may be rejected until space is freed or the quota is raised.",
    textWarningApproaching:
      "Consider deleting files you no longer need, or contact your system administrator to raise the quota.",
  },

  alert: {
    subject: (appName: string, trigger: string, projectName: string) =>
      `[${appName}] ${trigger} · ${projectName}`,
    documentTitle: (trigger: string, projectName: string, appName: string) =>
      `${trigger} · ${projectName} · ${appName}`,
    badge: "Tapiz Sentinel",
    instruction: (appName: string, projectName: string) =>
      `${appName} detected an event that needs attention in <strong>${projectName}</strong>.`,
    timesSeen: (count: number) => `Seen ${count}×`,
    button: "Open in Sentinel",
    textProject: (projectName: string) => `Project: ${projectName}`,
    textOpen: (url: string) => `Open: ${url}`,
  },

  sessionSummary: {
    subject: (appName: string, sessionNumber: number, subjectName: string) =>
      `${appName} — Session ${sessionNumber} report: ${subjectName}`,
    documentTitle: (appName: string) => `Session report · ${appName}`,
    headerTitle: "Attendance report",
    badge: "Session finished",
    subjectLabel: "Subject",
    sessionLine: (sessionNumber: number, sessionType: string) => `Session ${sessionNumber} · ${sessionType}`,
    statPresent: "Present",
    statAbsent: "Absent",
    statEnrolled: "Enrolled",
    attendanceRate: "Attendance rate",
    textHeading: (sessionNumber: number, subjectName: string, sessionType: string) =>
      `Session ${sessionNumber} report — ${subjectName} (${sessionType})`,
    textPresent: (count: number) => `Present: ${count}`,
    textAbsent: (count: number) => `Absent: ${count}`,
    textEnrolled: (count: number) => `Enrolled: ${count}`,
    textRate: (pct: number) => `Attendance rate: ${pct}%`,
  },

  staffDigest: {
    subjectDaily: (appName: string) => `${appName} — Daily teaching overview`,
    subjectWeekly: (appName: string) => `${appName} — Weekly attendance report`,
    daily: {
      badge: "Yesterday's overview",
      heading: "Daily overview",
      intro: "What changed on your subjects yesterday.",
      sessions: { one: "session yesterday", other: "sessions yesterday" } as PluralForms,
    },
    weekly: {
      badge: "Last week in review",
      heading: "Weekly report",
      intro: "Attendance across the subjects you teach over the past week.",
      sessions: { one: "session this week", other: "sessions this week" } as PluralForms,
    },
    atRisk: { one: "student at risk", other: "students at risk" } as PluralForms,
    sessionsPlain: { one: "session", other: "sessions" } as PluralForms,
    atRiskPlain: { one: "at risk", other: "at risk" } as PluralForms,
    preferencesNote: (url: string, linkStyle: string) =>
      `You can change how often you get these messages, or turn them off, in your <a href="${url}" style="${linkStyle}">account settings</a>.`,
  },

  studentDigest: {
    subjectDaily: (appName: string) => `${appName} — What is due today`,
    subjectWeekly: (appName: string) => `${appName} — Your week at university`,
    daily: { badge: "Today's overview", heading: "Daily overview" },
    weekly: { badge: "Week in review", heading: "Weekly overview" },
    intro: "A short summary of what you owe and how you did.",
    deadlinesHeading: "Upcoming deadlines",
    gradesHeading: "New results",
    noDeadlines: "No deadlines coming up.",
    noGrades: "No new results.",
    preferencesNote: (url: string, linkStyle: string) =>
      `You can change how often you get these messages, or turn them off, in your <a href="${url}" style="${linkStyle}">account settings</a>.`,
  },

  weeklyDigest: {
    subject: (appName: string) => `${appName} — Weekly attendance report`,
    documentTitle: (appName: string) => `Weekly report · ${appName}`,
    headerTitle: "Weekly report",
    badge: "Last week in review",
    heading: "Weekly attendance report",
    intro: "Attendance across the subjects you teach over the past week.",
    sessions: { one: "session this week", other: "sessions this week" } as PluralForms,
    sessionsPlain: { one: "session", other: "sessions" } as PluralForms,
    atRisk: { one: "student at risk", other: "students at risk" } as PluralForms,
    atRiskPlain: { one: "at risk", other: "at risk" } as PluralForms,
  },

  resourceBooking: {
    headerTitle: "Resource booking",
    approved: {
      badge: "Booking request approved",
      subject: "Your booking request was approved",
      lead: "Your resource booking request has been approved and is now confirmed.",
    },
    rejected: {
      badge: "Booking request declined",
      subject: "Your booking request was declined",
      lead: "Your resource booking request has been declined.",
    },
    cancelled: {
      badge: "Booking cancelled",
      subject: "Your resource booking was cancelled",
      lead: "This resource booking has been cancelled.",
    },
    subject: (appName: string, kindSubject: string) => `${appName} — ${kindSubject}`,
    documentTitle: (badge: string, appName: string) => `${badge} · ${appName}`,
  },

  timetableChange: {
    headerTitle: "Timetable",
    approved: {
      badge: "Timetable change approved",
      subject: "Your timetable change request was approved",
      lead: "Your timetable change request has been approved and applied to the timetable.",
    },
    rejected: {
      badge: "Timetable change declined",
      subject: "Your timetable change request was declined",
      lead: "Your timetable change request has been declined.",
    },
    subject: (appName: string, kindSubject: string) => `${appName} — ${kindSubject}`,
    documentTitle: (badge: string, appName: string) => `${badge} · ${appName}`,
    changeType: {
      swap_instructor: "instructor swap",
      change_room: "room change",
      change_time: "time change",
      cancel_entry: "session cancellation",
      other: "change",
    } as Record<string, string>,
  },
};
