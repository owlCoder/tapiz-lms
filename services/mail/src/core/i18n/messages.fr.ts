import type { PluralForms } from "./format";
import type { EmailMessages } from "./messages.sr";

/**
 * French message catalogue.
 *
 * Uses `vous` throughout, as transactional mail of this kind does. French plural rules put 0 and 1
 * in the `one` category (`0 jour`, `1 jour`, `2 jours`), which `Intl.PluralRules` already handles —
 * the forms below just have to be correct for each category.
 */
export const messagesFr: EmailMessages = {
  common: {
    greetingFormal: "Bonjour,",
    greetingUser: "Bonjour,",
    greetingNamed: (name: string) => `Bonjour ${name},`,
    greetingCasual: (name: string) => `Bonjour ${name},`,
    unknown: "Inconnu",
    linkFallback: "Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :",
    days: { one: "jour", other: "jours" } as PluralForms,
    at: "à",
    // No-break space before the colon, as French typography requires — and no-break so the
    // colon can never wrap onto a line of its own.
    labelSeparator: " : ",
  },

  footer: {
    notice: "Ce message automatique concerne votre compte ou votre activité.",
    copyright: (year: number) => `© ${year} Danijel Jovanović (Stative Software Solutions). Tous droits réservés.`,
  },

  twoFactor: {
    subject: (appName: string, code: string) => `${appName} — Code 2FA : ${code}`,
    documentTitle: (appName: string) => `Code d'authentification à deux facteurs · ${appName}`,
    headerTitle: "Authentification à deux facteurs",
    badge: "Code d'accès de sécurité",
    instruction: "Voici votre code de connexion à usage unique.",
    codeLabel: "Code de vérification",
    expiryNote: (minutes: number, accentStyle: string) =>
      `Ce code expire dans <strong style="${accentStyle}">${minutes} minutes</strong>`,
    warning: (appName: string) =>
      `Ne communiquez ce code à personne. ${appName} ne vous demandera jamais votre code à usage unique.`,
    ignoreNote: "Si vous n'avez pas tenté de vous connecter, vous pouvez ignorer ce message.",
    textCode: (appName: string, code: string) => `Votre code 2FA ${appName} est : ${code}`,
    textExpiry: (minutes: number) => `Ce code est valable pendant ${minutes} minutes.`,
    textIgnore: "Si vous n'avez pas tenté de vous connecter, ignorez cet e-mail.",
  },

  passwordReset: {
    subject: (appName: string) => `${appName} — Réinitialisation du mot de passe`,
    documentTitle: (appName: string) => `Réinitialisation du mot de passe · ${appName}`,
    headerTitle: "Réinitialisation du mot de passe",
    badge: "Demande de changement de mot de passe",
    instruction:
      "Nous avons reçu une demande de réinitialisation du mot de passe de votre compte. Cliquez sur le bouton ci-dessous pour créer un nouveau mot de passe.",
    button: "Réinitialiser le mot de passe",
    expiryNote: (minutes: number, accentStyle: string) =>
      `Ce lien expire dans <strong style="${accentStyle}">${minutes} minutes</strong>`,
    warning:
      "Si vous n'avez pas demandé cette réinitialisation, vous pouvez ignorer ce message. Votre mot de passe restera inchangé.",
    textLead: (appName: string) =>
      `Une réinitialisation du mot de passe a été demandée pour votre compte ${appName}.`,
    textInstruction: "Cliquez sur le lien suivant pour définir un nouveau mot de passe :",
    textIgnore: "Si vous n'avez pas demandé cette réinitialisation, ignorez cet e-mail.",
    textExpiry: (minutes: number) => `Ce lien est valable pendant ${minutes} minutes.`,
  },

  newSignIn: {
    subject: (appName: string) => `${appName} — Nouvelle connexion à votre compte`,
    documentTitle: (appName: string) => `Nouvelle connexion · ${appName}`,
    headerTitle: "Sécurité du compte",
    badge: "Nouvelle connexion à votre compte",
    instruction:
      "Nous avons détecté une connexion à votre compte depuis un appareil que nous n'avions jamais vu. S'il s'agit bien de vous, vous pouvez ignorer ce message.",
    rowTime: "Date et heure",
    rowRole: "Rôle",
    rowDevice: "Appareil",
    rowLocation: "Localisation",
    rowMethod: "Méthode de connexion",
    warning:
      "Si vous ne reconnaissez pas cette connexion, changez immédiatement votre mot de passe et activez l'authentification à deux facteurs dans les paramètres de votre compte.",
  },

  studentCredentials: {
    subject: (appName: string) => `${appName} · Définissez le mot de passe de votre compte`,
    documentTitle: (appName: string) => `Votre compte · ${appName}`,
    headerTitle: "Bienvenue",
    badge: "Encore une étape avant l'accès",
    openedByFaculty: (facultyName: string) => `Votre compte a été créé par ${facultyName}.`,
    openedByInstitution: "Votre compte a été créé par votre établissement.",
    instructionTail:
      "Il ne vous reste plus qu'à choisir votre mot de passe et votre compte sera prêt à l'emploi.",
    usernameLabel: "Identifiant",
    button: "Définir le mot de passe",
    warning: (days: number, loginUrl: string, linkStyle: string) =>
      `Ce lien est valable ${days} jours et ne peut être utilisé qu'une seule fois. Ne le transmettez à personne. S'il expire, vous pouvez en demander un nouveau sur la <a href="${loginUrl}" style="${linkStyle}">page de connexion</a>.`,
    textOpenedByFaculty: (appName: string, facultyName: string) =>
      `Votre compte ${appName} a été créé par ${facultyName}.`,
    textOpenedByInstitution: (appName: string) =>
      `Votre compte ${appName} a été créé par votre établissement.`,
    textUsername: (email: string) => `Identifiant : ${email}`,
    textLinkIntro: "Il ne vous reste plus qu'à choisir votre mot de passe. Ouvrez le lien suivant :",
    textWarning: (days: number) =>
      `Ce lien est valable ${days} jours et ne peut être utilisé qu'une seule fois. Ne le transmettez à personne.`,
    textExpiredHint: (loginUrl: string) =>
      `S'il expire, vous pouvez en demander un nouveau sur la page de connexion : ${loginUrl}`,
  },

  license: {
    subject: (appName: string, planLabel: string) => `${appName} — Clé de licence pour le forfait ${planLabel}`,
    documentTitle: (appName: string) => `Clé de licence · ${appName}`,
    headerTitle: "Licence",
    badgeTrial: "Licence d'essai",
    badgeKey: "Clé de licence",
    instruction: (appName: string) =>
      `Voici la clé de licence permettant d'activer votre forfait dans ${appName}.`,
    keyLabel: "Clé de licence",
    planLabel: "Forfait",
    validityLabel: "Validité",
    noExpiry: "Sans date d'expiration",
    validityTrial: (date: string, accentStyle: string) =>
      `La licence d'essai est valable jusqu'au <strong style="${accentStyle}">${date}</strong>.`,
    validityUntil: (date: string, accentStyle: string) =>
      `La licence est valable jusqu'au <strong style="${accentStyle}">${date}</strong>.`,
    validityNone: "Cette licence n'a pas de date d'expiration.",
    cta: "Saisir la clé dans l'application",
    warning:
      "Conservez cette clé en lieu sûr. Elle est rattachée à votre établissement lors de l'activation et peut être révoquée par un administrateur.",
    textLead: (appName: string) => `Voici votre clé de licence pour ${appName}.`,
    textPlan: (planLabel: string) => `Forfait : ${planLabel}`,
    textExpiry: (date: string) => `Expiration : ${date}`,
    textTypeTrial: "Type : licence d'essai",
    textTypeLicense: "Type : licence",
    textActivate: "Connectez-vous à l'application et saisissez la clé sur la page Licence.",
    textIgnore: "Si vous n'attendiez pas ce message, vous pouvez l'ignorer.",
  },

  licenseExpiry: {
    subject: (appName: string) => `${appName} — Votre licence expire bientôt`,
    documentTitle: (appName: string) => `La licence expire bientôt · ${appName}`,
    headerTitle: "Licence",
    badge: "La licence expire bientôt",
    instruction: (appName: string, daysPhrase: string, date: string, accentStyle: string) =>
      `Votre licence ${appName} expire dans <strong>${daysPhrase}</strong>, le <strong style="${accentStyle}">${date}</strong>.`,
    planLabel: "Forfait",
    keyLabel: "Clé de licence",
    warning:
      "Contactez à temps l'administrateur de votre établissement afin d'éviter toute interruption d'accès à l'expiration de la licence.",
    textLead: (appName: string, daysPhrase: string) =>
      `Votre licence ${appName} expire dans ${daysPhrase}.`,
    textPlan: (planLabel: string) => `Forfait : ${planLabel}`,
    textExpiry: (date: string) => `Expiration : ${date}`,
    textWarning:
      "Contactez à temps l'administrateur de votre établissement afin d'éviter toute interruption d'accès.",
    textIgnore: "Si vous n'attendiez pas ce message, vous pouvez l'ignorer.",
  },

  invoice: {
    docLabelInvoice: "Facture",
    docLabelCreditNote: "Avoir",
    subject: (appName: string, docLabel: string, number: string) => `${appName} — ${docLabel} ${number}`,
    documentTitle: (docLabel: string, number: string, appName: string) =>
      `${docLabel} ${number} · ${appName}`,
    badge: (number: string) => `Document ${number}`,
    instruction: (docLabel: string, number: string, buyerName: string) =>
      `Veuillez trouver ci-joint le document <strong>${docLabel.toLowerCase()} ${number}</strong> pour <strong>${buyerName}</strong>.`,
    amountDue: "Montant à payer",
    amountCredited: "Montant de l'avoir",
    dueDateLabel: "Date d'échéance",
    officialNote:
      "Le PDF joint est le document comptable officiel. Si vous n'attendiez pas ce message, vous pouvez l'ignorer.",
    textAttached: (docLabel: string, number: string) =>
      `Vous trouverez ci-joint ${docLabel.toLowerCase()} ${number}.`,
    textAmount: (label: string, amount: string) => `${label} : ${amount}`,
    textDueDate: (date: string) => `Date d'échéance : ${date}`,
    textOfficialNote: "Le PDF joint est le document comptable officiel.",
    fileNameInvoice: "facture",
    fileNameCreditNote: "avoir",
  },

  invoiceReminder: {
    subject: (appName: string, number: string) => `${appName} — Facture impayée ${number}`,
    documentTitle: (number: string, appName: string) => `Facture impayée ${number} · ${appName}`,
    headerTitle: "Facture",
    invoiceLabel: "Facture",
    amountLabel: "Montant",
    dueDateLabel: "Date d'échéance",
    noDate: "-",
    stage1: {
      badge: "Rappel de paiement",
      lead: (daysPhrase: string) =>
        `Nous n'avons pas encore enregistré le paiement de cette facture. L'échéance est dépassée depuis ${daysPhrase}.`,
      warning:
        "Si vous avez déjà effectué le paiement, ignorez ce message — son enregistrement peut prendre quelques jours.",
    },
    stage2: {
      badge: "Deuxième rappel",
      lead: (daysPhrase: string) =>
        `Cette facture est toujours impayée, ${daysPhrase} après la date d'échéance.`,
      warning:
        "Merci d'effectuer le paiement, ou de nous signaler tout problème concernant cette facture.",
    },
    stage3: {
      badge: "Dernier rappel",
      lead: (daysPhrase: string) =>
        `Ceci est le dernier rappel concernant cette facture impayée, ${daysPhrase} après la date d'échéance.`,
      warning:
        "À défaut de paiement enregistré, l'accès aux services couverts par cette facture pourra être suspendu. Contactez-nous si vous souhaitez convenir d'un échéancier.",
    },
    textInvoice: (number: string) => `Facture : ${number}`,
    textAmount: (amount: string) => `Montant : ${amount}`,
    textDueDate: (date: string) => `Date d'échéance : ${date}`,
  },

  storageQuota: {
    subjectExceeded: (appName: string) => `${appName} — Quota de stockage dépassé`,
    subjectWarning: (appName: string) => `${appName} — Le quota de stockage approche de sa limite`,
    headerTitle: "Stockage",
    badgeExceeded: "Quota de stockage dépassé",
    badgeWarning: "Le quota de stockage approche de sa limite",
    instruction: (scopeLabel: string, pct: number, accentStyle: string) =>
      `L'utilisation du stockage pour <strong>${scopeLabel}</strong> a atteint <strong style="${accentStyle}">${pct}%</strong> du quota autorisé.`,
    warningExceeded:
      "Les nouveaux envois de fichiers pourront être refusés tant que de l'espace n'aura pas été libéré ou le quota augmenté. Contactez votre administrateur système.",
    warningApproaching:
      "Pensez à supprimer les fichiers dont vous n'avez plus besoin, ou contactez votre administrateur système pour augmenter le quota.",
    textInstruction: (scopeLabel: string, pct: number) =>
      `L'utilisation du stockage pour ${scopeLabel} a atteint ${pct}% du quota autorisé.`,
    textWarningExceeded:
      "Les nouveaux envois de fichiers pourront être refusés tant que de l'espace n'aura pas été libéré ou le quota augmenté.",
    textWarningApproaching:
      "Pensez à supprimer les fichiers dont vous n'avez plus besoin, ou contactez votre administrateur système pour augmenter le quota.",
  },

  alert: {
    subject: (appName: string, trigger: string, projectName: string) =>
      `[${appName}] ${trigger} · ${projectName}`,
    documentTitle: (trigger: string, projectName: string, appName: string) =>
      `${trigger} · ${projectName} · ${appName}`,
    badge: "Tapiz Sentinel",
    instruction: (appName: string, projectName: string) =>
      `${appName} a détecté un événement nécessitant votre attention dans le projet <strong>${projectName}</strong>.`,
    timesSeen: (count: number) => `Vu ${count}×`,
    button: "Ouvrir dans Sentinel",
    textProject: (projectName: string) => `Projet : ${projectName}`,
    textOpen: (url: string) => `Ouvrir : ${url}`,
  },

  sessionSummary: {
    subject: (appName: string, sessionNumber: number, subjectName: string) =>
      `${appName} — Rapport de la séance ${sessionNumber} : ${subjectName}`,
    documentTitle: (appName: string) => `Rapport de séance · ${appName}`,
    headerTitle: "Rapport de présence",
    badge: "Séance terminée",
    subjectLabel: "Matière",
    sessionLine: (sessionNumber: number, sessionType: string) => `Séance ${sessionNumber} · ${sessionType}`,
    statPresent: "Présents",
    statAbsent: "Absents",
    statEnrolled: "Inscrits",
    attendanceRate: "Taux de présence",
    textHeading: (sessionNumber: number, subjectName: string, sessionType: string) =>
      `Rapport de la séance ${sessionNumber} — ${subjectName} (${sessionType})`,
    textPresent: (count: number) => `Présents : ${count}`,
    textAbsent: (count: number) => `Absents : ${count}`,
    textEnrolled: (count: number) => `Inscrits : ${count}`,
    textRate: (pct: number) => `Taux de présence : ${pct}%`,
  },

  staffDigest: {
    subjectDaily: (appName: string) => `${appName} — Aperçu quotidien des cours`,
    subjectWeekly: (appName: string) => `${appName} — Rapport hebdomadaire de présence`,
    daily: {
      badge: "Aperçu d'hier",
      heading: "Aperçu quotidien",
      intro: "Ce qui a changé hier dans vos matières.",
      sessions: { one: "séance hier", other: "séances hier" } as PluralForms,
    },
    weekly: {
      badge: "Bilan de la semaine écoulée",
      heading: "Rapport hebdomadaire",
      intro: "La présence dans les matières que vous enseignez au cours de la semaine écoulée.",
      sessions: { one: "séance cette semaine", other: "séances cette semaine" } as PluralForms,
    },
    atRisk: { one: "étudiant en difficulté", other: "étudiants en difficulté" } as PluralForms,
    sessionsPlain: { one: "séance", other: "séances" } as PluralForms,
    atRiskPlain: { one: "en difficulté", other: "en difficulté" } as PluralForms,
    preferencesNote: (url: string, linkStyle: string) =>
      `Vous pouvez modifier la fréquence de ces messages, ou les désactiver, dans les <a href="${url}" style="${linkStyle}">paramètres de votre compte</a>.`,
  },

  studentDigest: {
    subjectDaily: (appName: string) => `${appName} — Vos échéances du jour`,
    subjectWeekly: (appName: string) => `${appName} — Votre semaine à l'université`,
    daily: { badge: "Aperçu du jour", heading: "Aperçu quotidien" },
    weekly: { badge: "Bilan de la semaine", heading: "Aperçu hebdomadaire" },
    intro: "Un bref récapitulatif de vos échéances et de vos résultats.",
    deadlinesHeading: "Échéances à venir",
    gradesHeading: "Nouveaux résultats",
    noDeadlines: "Aucune échéance à venir.",
    noGrades: "Aucun nouveau résultat.",
    preferencesNote: (url: string, linkStyle: string) =>
      `Vous pouvez modifier la fréquence de ces messages, ou les désactiver, dans les <a href="${url}" style="${linkStyle}">paramètres de votre compte</a>.`,
  },

  weeklyDigest: {
    subject: (appName: string) => `${appName} — Rapport hebdomadaire de présence`,
    documentTitle: (appName: string) => `Rapport hebdomadaire · ${appName}`,
    headerTitle: "Rapport hebdomadaire",
    badge: "Bilan de la semaine écoulée",
    heading: "Rapport hebdomadaire de présence",
    intro: "La présence dans les matières que vous enseignez au cours de la semaine écoulée.",
    sessions: { one: "séance cette semaine", other: "séances cette semaine" } as PluralForms,
    sessionsPlain: { one: "séance", other: "séances" } as PluralForms,
    atRisk: { one: "étudiant en difficulté", other: "étudiants en difficulté" } as PluralForms,
    atRiskPlain: { one: "en difficulté", other: "en difficulté" } as PluralForms,
  },

  resourceBooking: {
    headerTitle: "Réservation de ressource",
    approved: {
      badge: "Demande de réservation approuvée",
      subject: "Votre demande de réservation a été approuvée",
      lead: "Votre demande de réservation de ressource a été approuvée et est désormais confirmée.",
    },
    rejected: {
      badge: "Demande de réservation refusée",
      subject: "Votre demande de réservation a été refusée",
      lead: "Votre demande de réservation de ressource a été refusée.",
    },
    cancelled: {
      badge: "Réservation annulée",
      subject: "Votre réservation de ressource a été annulée",
      lead: "Cette réservation de ressource a été annulée.",
    },
    subject: (appName: string, kindSubject: string) => `${appName} — ${kindSubject}`,
    documentTitle: (badge: string, appName: string) => `${badge} · ${appName}`,
  },

  timetableChange: {
    headerTitle: "Emploi du temps",
    approved: {
      badge: "Modification de l'emploi du temps approuvée",
      subject: "Votre demande de modification de l'emploi du temps a été approuvée",
      lead: "Votre demande de modification de l'emploi du temps a été approuvée et appliquée.",
    },
    rejected: {
      badge: "Modification de l'emploi du temps refusée",
      subject: "Votre demande de modification de l'emploi du temps a été refusée",
      lead: "Votre demande de modification de l'emploi du temps a été refusée.",
    },
    subject: (appName: string, kindSubject: string) => `${appName} — ${kindSubject}`,
    documentTitle: (badge: string, appName: string) => `${badge} · ${appName}`,
    changeType: {
      swap_instructor: "changement d'intervenant",
      change_room: "changement de salle",
      change_time: "changement d'horaire",
      cancel_entry: "annulation de séance",
      other: "modification",
    } as Record<string, string>,
  },
};
