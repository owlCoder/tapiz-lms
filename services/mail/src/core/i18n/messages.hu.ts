import type { PluralForms } from "./format";
import type { EmailMessages } from "./messages.sr";

/**
 * Hungarian message catalogue.
 *
 * Two things differ structurally from the other locales and are deliberate:
 *  - Hungarian has no grammatical plural after a numeral (`3 nap`, not `3 napok`), so every
 *    `PluralForms` here carries the same singular form in both categories. That is correct, not a
 *    copy-paste slip.
 *  - Formal address uses `Ön`, and mail of this kind opens with `Tisztelt Felhasználó!` /
 *    `Kedves <Név>!` with an exclamation mark rather than a comma — a comma there reads as an
 *    unfinished sentence to a Hungarian reader.
 */
export const messagesHu: EmailMessages = {
  common: {
    greetingFormal: "Tisztelt Címzett!",
    greetingUser: "Tisztelt Felhasználó!",
    greetingNamed: (name: string) => `Kedves ${name}!`,
    greetingCasual: (name: string) => `Szia ${name}!`,
    unknown: "Ismeretlen",
    linkFallback: "Ha a gomb nem működik, másolja be az alábbi hivatkozást a böngészőbe:",
    days: { one: "nap", other: "nap" } as PluralForms,
    at: "-kor",
    labelSeparator: ": ",
  },

  footer: {
    notice: "Ez az automatikus üzenet a fiókjával vagy tevékenységével kapcsolatos.",
    copyright: (year: number) => `© ${year} Danijel Jovanović (Stative Software Solutions). Minden jog fenntartva.`,
  },

  twoFactor: {
    subject: (appName: string, code: string) => `${appName} — Kétlépcsős kód: ${code}`,
    documentTitle: (appName: string) => `Kétlépcsős azonosítási kód · ${appName}`,
    headerTitle: "Kétlépcsős azonosítás",
    badge: "Biztonsági hozzáférési kód",
    instruction: "Az alábbiakban találja az egyszer használatos bejelentkezési kódját.",
    codeLabel: "Ellenőrző kód",
    expiryNote: (minutes: number, accentStyle: string) =>
      `A kód <strong style="${accentStyle}">${minutes} perc</strong> múlva lejár`,
    warning: (appName: string) =>
      `Soha ne ossza meg ezt a kódot senkivel. A ${appName} soha nem fogja kérni az egyszer használatos kódját.`,
    ignoreNote: "Ha nem Ön próbált bejelentkezni, nyugodtan figyelmen kívül hagyhatja ezt az üzenetet.",
    textCode: (appName: string, code: string) => `Az Ön ${appName} kétlépcsős kódja: ${code}`,
    textExpiry: (minutes: number) => `A kód a következő ${minutes} percben érvényes.`,
    textIgnore: "Ha nem Ön próbált bejelentkezni, hagyja figyelmen kívül ezt az e-mailt.",
  },

  passwordReset: {
    subject: (appName: string) => `${appName} — Jelszó visszaállítása`,
    documentTitle: (appName: string) => `Jelszó visszaállítása · ${appName}`,
    headerTitle: "Jelszó visszaállítása",
    badge: "Jelszóváltoztatási kérelem",
    instruction:
      "Kérelmet kaptunk a fiókja jelszavának visszaállítására. Kattintson az alábbi gombra az új jelszó létrehozásához.",
    button: "Jelszó visszaállítása",
    expiryNote: (minutes: number, accentStyle: string) =>
      `A hivatkozás <strong style="${accentStyle}">${minutes} perc</strong> múlva lejár`,
    warning:
      "Ha nem Ön kérte a jelszó visszaállítását, nyugodtan figyelmen kívül hagyhatja ezt az üzenetet. A jelszava nem változik meg.",
    textLead: (appName: string) => `Jelszó-visszaállítást kértek az Ön ${appName} fiókjához.`,
    textInstruction: "Az új jelszó beállításához kattintson az alábbi hivatkozásra:",
    textIgnore: "Ha nem Ön kérte a jelszó visszaállítását, hagyja figyelmen kívül ezt az e-mailt.",
    textExpiry: (minutes: number) => `A hivatkozás a következő ${minutes} percben érvényes.`,
  },

  newSignIn: {
    subject: (appName: string) => `${appName} — Új bejelentkezés a fiókjába`,
    documentTitle: (appName: string) => `Új bejelentkezés · ${appName}`,
    headerTitle: "Fiókbiztonság",
    badge: "Új bejelentkezés a fiókjába",
    instruction:
      "Bejelentkezést észleltünk a fiókjába egy olyan eszközről, amelyet korábban nem láttunk. Ha ez Ön volt, nyugodtan figyelmen kívül hagyhatja ezt az üzenetet.",
    rowTime: "Időpont",
    rowRole: "Szerepkör",
    rowDevice: "Eszköz",
    rowLocation: "Helyszín",
    rowMethod: "Bejelentkezés módja",
    warning:
      "Ha nem ismeri fel ezt a bejelentkezést, azonnal változtassa meg a jelszavát, és kapcsolja be a kétlépcsős azonosítást a fiókbeállításokban.",
  },

  studentCredentials: {
    subject: (appName: string) => `${appName} · Állítsa be fiókja jelszavát`,
    documentTitle: (appName: string) => `Az Ön fiókja · ${appName}`,
    headerTitle: "Üdvözöljük",
    badge: "Már csak egy lépés a hozzáférésig",
    openedByFaculty: (facultyName: string) => `A fiókját a következő hozta létre: ${facultyName}.`,
    openedByInstitution: "A fiókját az intézménye hozta létre.",
    instructionTail: "Már csak a saját jelszavát kell kiválasztania, és a fiók használatra kész.",
    usernameLabel: "Felhasználónév",
    button: "Jelszó beállítása",
    warning: (days: number, loginUrl: string, linkStyle: string) =>
      `A hivatkozás ${days} napig érvényes, és csak egyszer használható fel. Kérjük, ne továbbítsa másnak. Ha lejár, újat a <a href="${loginUrl}" style="${linkStyle}">bejelentkezési oldalon</a> igényelhet.`,
    textOpenedByFaculty: (appName: string, facultyName: string) =>
      `Az Ön ${appName} fiókját a következő hozta létre: ${facultyName}.`,
    textOpenedByInstitution: (appName: string) =>
      `Az Ön ${appName} fiókját az intézménye hozta létre.`,
    textUsername: (email: string) => `Felhasználónév: ${email}`,
    textLinkIntro: "Már csak a saját jelszavát kell kiválasztania. Nyissa meg az alábbi hivatkozást:",
    textWarning: (days: number) =>
      `A hivatkozás ${days} napig érvényes, és csak egyszer használható fel. Kérjük, ne továbbítsa másnak.`,
    textExpiredHint: (loginUrl: string) =>
      `Ha lejár, újat a bejelentkezési oldalon igényelhet: ${loginUrl}`,
  },

  license: {
    subject: (appName: string, planLabel: string) => `${appName} — Licenckulcs a(z) ${planLabel} csomaghoz`,
    documentTitle: (appName: string) => `Licenckulcs · ${appName}`,
    headerTitle: "Licenc",
    badgeTrial: "Próbalicenc",
    badgeKey: "Licenckulcs",
    instruction: (appName: string) =>
      `Az alábbiakban találja a licenckulcsot, amellyel aktiválhatja csomagját a(z) ${appName} alkalmazásban.`,
    keyLabel: "Licenckulcs",
    planLabel: "Csomag",
    validityLabel: "Érvényesség",
    noExpiry: "Nincs megadott lejárat",
    validityTrial: (date: string, accentStyle: string) =>
      `A próbalicenc <strong style="${accentStyle}">${date}</strong> napjáig érvényes.`,
    validityUntil: (date: string, accentStyle: string) =>
      `A licenc <strong style="${accentStyle}">${date}</strong> napjáig érvényes.`,
    validityNone: "Ennek a licencnek nincs megadott lejárati dátuma.",
    cta: "Adja meg a kulcsot az alkalmazásban",
    warning:
      "Őrizze meg biztonságos helyen ezt a kulcsot. Aktiváláskor az intézményhez kötődik, és a rendszergazda visszavonhatja.",
    textLead: (appName: string) => `Az alábbiakban találja a(z) ${appName} licenckulcsát.`,
    textPlan: (planLabel: string) => `Csomag: ${planLabel}`,
    textExpiry: (date: string) => `Lejárat: ${date}`,
    textTypeTrial: "Típus: próbalicenc",
    textTypeLicense: "Típus: licenc",
    textActivate: "Jelentkezzen be az alkalmazásba, és adja meg a kulcsot a Licenc oldalon.",
    textIgnore: "Ha nem számított erre az üzenetre, nyugodtan figyelmen kívül hagyhatja.",
  },

  licenseExpiry: {
    subject: (appName: string) => `${appName} — Licence hamarosan lejár`,
    documentTitle: (appName: string) => `A licenc hamarosan lejár · ${appName}`,
    headerTitle: "Licenc",
    badge: "A licenc hamarosan lejár",
    instruction: (appName: string, daysPhrase: string, date: string, accentStyle: string) =>
      `Az Ön ${appName} licence <strong>${daysPhrase}</strong> múlva, <strong style="${accentStyle}">${date}</strong> napján lejár.`,
    planLabel: "Csomag",
    keyLabel: "Licenckulcs",
    warning:
      "Vegye fel időben a kapcsolatot az intézmény rendszergazdájával, hogy a licenc lejárta után se szakadjon meg a hozzáférés.",
    textLead: (appName: string, daysPhrase: string) =>
      `Az Ön ${appName} licence ${daysPhrase} múlva lejár.`,
    textPlan: (planLabel: string) => `Csomag: ${planLabel}`,
    textExpiry: (date: string) => `Lejárat: ${date}`,
    textWarning:
      "Vegye fel időben a kapcsolatot az intézmény rendszergazdájával, hogy ne szakadjon meg a hozzáférés.",
    textIgnore: "Ha nem számított erre az üzenetre, nyugodtan figyelmen kívül hagyhatja.",
  },

  invoice: {
    docLabelInvoice: "Számla",
    docLabelCreditNote: "Jóváírási értesítő",
    subject: (appName: string, docLabel: string, number: string) => `${appName} — ${docLabel} ${number}`,
    documentTitle: (docLabel: string, number: string, appName: string) =>
      `${docLabel} ${number} · ${appName}`,
    badge: (number: string) => `Dokumentum: ${number}`,
    instruction: (docLabel: string, number: string, buyerName: string) =>
      `Mellékelten küldjük a következő dokumentumot: <strong>${docLabel.toLowerCase()} ${number}</strong> — <strong>${buyerName}</strong> részére.`,
    amountDue: "Fizetendő",
    amountCredited: "Jóváírt összeg",
    dueDateLabel: "Fizetési határidő",
    officialNote:
      "A mellékelt PDF a hivatalos számviteli bizonylat. Ha nem számított erre az üzenetre, nyugodtan figyelmen kívül hagyhatja.",
    textAttached: (docLabel: string, number: string) =>
      `Mellékelten küldjük a következőt: ${docLabel.toLowerCase()} ${number}.`,
    textAmount: (label: string, amount: string) => `${label}: ${amount}`,
    textDueDate: (date: string) => `Fizetési határidő: ${date}`,
    textOfficialNote: "A mellékelt PDF a hivatalos számviteli bizonylat.",
    fileNameInvoice: "szamla",
    fileNameCreditNote: "jovairasi-ertesito",
  },

  invoiceReminder: {
    subject: (appName: string, number: string) => `${appName} — Kiegyenlítetlen számla: ${number}`,
    documentTitle: (number: string, appName: string) => `Kiegyenlítetlen számla ${number} · ${appName}`,
    headerTitle: "Számla",
    invoiceLabel: "Számla",
    amountLabel: "Összeg",
    dueDateLabel: "Fizetési határidő",
    noDate: "-",
    stage1: {
      badge: "Fizetési emlékeztető",
      lead: (daysPhrase: string) =>
        `Emlékeztetjük, hogy a számla kiegyenlítését még nem rögzítettük. A fizetési határidő ${daysPhrase} ezelőtt lejárt.`,
      warning:
        "Ha már teljesítette az utalást, tekintse tárgytalannak ezt az üzenetet — a jóváírás rögzítése néhány napot igénybe vehet.",
    },
    stage2: {
      badge: "Második felszólítás",
      lead: (daysPhrase: string) =>
        `A számla továbbra is kiegyenlítetlen, ${daysPhrase} a fizetési határidő lejárta után.`,
      warning: "Kérjük, teljesítse az utalást, vagy jelezze, ha probléma van a számlával.",
    },
    stage3: {
      badge: "Utolsó felszólítás",
      lead: (daysPhrase: string) =>
        `Ez az utolsó felszólítás a kiegyenlítetlen számlára, ${daysPhrase} a fizetési határidő lejárta után.`,
      warning:
        "Ha az utalás nem érkezik meg, a számlához tartozó szolgáltatásokhoz való hozzáférést felfüggeszthetjük. Keressen minket, ha fizetési ütemezésben szeretne megállapodni.",
    },
    textInvoice: (number: string) => `Számla: ${number}`,
    textAmount: (amount: string) => `Összeg: ${amount}`,
    textDueDate: (date: string) => `Fizetési határidő: ${date}`,
  },

  storageQuota: {
    subjectExceeded: (appName: string) => `${appName} — A tárhelykvóta túllépve`,
    subjectWarning: (appName: string) => `${appName} — A tárhelykvóta közelíti a korlátot`,
    headerTitle: "Tárhely",
    badgeExceeded: "A tárhelykvóta túllépve",
    badgeWarning: "A tárhelykvóta közelíti a korlátot",
    instruction: (scopeLabel: string, pct: number, accentStyle: string) =>
      `A(z) <strong>${scopeLabel}</strong> tárhelyhasználata elérte az engedélyezett kvóta <strong style="${accentStyle}">${pct}%</strong>-át.`,
    warningExceeded:
      "Az új fájlfeltöltéseket elutasíthatjuk, amíg fel nem szabadul hely, vagy meg nem emelik a kvótát. Kérjük, keresse a rendszergazdát.",
    warningApproaching:
      "Fontolja meg a már nem szükséges fájlok törlését, vagy kérje a rendszergazdától a kvóta megemelését.",
    textInstruction: (scopeLabel: string, pct: number) =>
      `A(z) ${scopeLabel} tárhelyhasználata elérte az engedélyezett kvóta ${pct}%-át.`,
    textWarningExceeded:
      "Az új fájlfeltöltéseket elutasíthatjuk, amíg fel nem szabadul hely, vagy meg nem emelik a kvótát.",
    textWarningApproaching:
      "Fontolja meg a már nem szükséges fájlok törlését, vagy kérje a rendszergazdától a kvóta megemelését.",
  },

  alert: {
    subject: (appName: string, trigger: string, projectName: string) =>
      `[${appName}] ${trigger} · ${projectName}`,
    documentTitle: (trigger: string, projectName: string, appName: string) =>
      `${trigger} · ${projectName} · ${appName}`,
    badge: "Tapiz Sentinel",
    instruction: (appName: string, projectName: string) =>
      `A(z) ${appName} figyelmet igénylő eseményt észlelt a(z) <strong>${projectName}</strong> projektben.`,
    timesSeen: (count: number) => `Észlelve: ${count}×`,
    button: "Megnyitás a Sentinelben",
    textProject: (projectName: string) => `Projekt: ${projectName}`,
    textOpen: (url: string) => `Megnyitás: ${url}`,
  },

  sessionSummary: {
    subject: (appName: string, sessionNumber: number, subjectName: string) =>
      `${appName} — ${sessionNumber}. alkalom jelentése: ${subjectName}`,
    documentTitle: (appName: string) => `Alkalom jelentése · ${appName}`,
    headerTitle: "Jelenléti jelentés",
    badge: "Az alkalom véget ért",
    subjectLabel: "Tantárgy",
    sessionLine: (sessionNumber: number, sessionType: string) =>
      `${sessionNumber}. alkalom · ${sessionType}`,
    statPresent: "Jelen",
    statAbsent: "Hiányzó",
    statEnrolled: "Beiratkozott",
    attendanceRate: "Jelenléti arány",
    textHeading: (sessionNumber: number, subjectName: string, sessionType: string) =>
      `${sessionNumber}. alkalom jelentése — ${subjectName} (${sessionType})`,
    textPresent: (count: number) => `Jelen: ${count}`,
    textAbsent: (count: number) => `Hiányzó: ${count}`,
    textEnrolled: (count: number) => `Beiratkozott: ${count}`,
    textRate: (pct: number) => `Jelenléti arány: ${pct}%`,
  },

  staffDigest: {
    subjectDaily: (appName: string) => `${appName} — Napi oktatási áttekintés`,
    subjectWeekly: (appName: string) => `${appName} — Heti jelenléti jelentés`,
    daily: {
      badge: "Tegnapi áttekintés",
      heading: "Napi áttekintés",
      intro: "Mi változott tegnap a tantárgyain.",
      sessions: { one: "alkalom tegnap", other: "alkalom tegnap" } as PluralForms,
    },
    weekly: {
      badge: "Az elmúlt hét összegzése",
      heading: "Heti jelentés",
      intro: "Jelenlét az Ön által oktatott tantárgyakon az elmúlt héten.",
      sessions: { one: "alkalom ezen a héten", other: "alkalom ezen a héten" } as PluralForms,
    },
    atRisk: { one: "veszélyeztetett hallgató", other: "veszélyeztetett hallgató" } as PluralForms,
    sessionsPlain: { one: "alkalom", other: "alkalom" } as PluralForms,
    atRiskPlain: { one: "veszélyeztetett", other: "veszélyeztetett" } as PluralForms,
    preferencesNote: (url: string, linkStyle: string) =>
      `Az üzenetek gyakoriságát módosíthatja, vagy ki is kapcsolhatja őket a <a href="${url}" style="${linkStyle}">fiókbeállításokban</a>.`,
  },

  studentDigest: {
    subjectDaily: (appName: string) => `${appName} — Mai teendői`,
    subjectWeekly: (appName: string) => `${appName} — Az Ön hete az egyetemen`,
    daily: { badge: "Mai áttekintés", heading: "Napi áttekintés" },
    weekly: { badge: "A hét áttekintése", heading: "Heti áttekintés" },
    intro: "Rövid áttekintés a teendőiről és az eredményeiről.",
    deadlinesHeading: "Közelgő határidők",
    gradesHeading: "Új eredmények",
    noDeadlines: "Nincs közelgő határidő.",
    noGrades: "Nincs új eredmény.",
    preferencesNote: (url: string, linkStyle: string) =>
      `Az üzenetek gyakoriságát módosíthatja, vagy ki is kapcsolhatja őket a <a href="${url}" style="${linkStyle}">fiókbeállításokban</a>.`,
  },

  weeklyDigest: {
    subject: (appName: string) => `${appName} — Heti jelenléti jelentés`,
    documentTitle: (appName: string) => `Heti jelentés · ${appName}`,
    headerTitle: "Heti jelentés",
    badge: "Az elmúlt hét összegzése",
    heading: "Heti jelenléti jelentés",
    intro: "Jelenlét az Ön által oktatott tantárgyakon az elmúlt héten.",
    sessions: { one: "alkalom ezen a héten", other: "alkalom ezen a héten" } as PluralForms,
    sessionsPlain: { one: "alkalom", other: "alkalom" } as PluralForms,
    atRisk: { one: "veszélyeztetett hallgató", other: "veszélyeztetett hallgató" } as PluralForms,
    atRiskPlain: { one: "veszélyeztetett", other: "veszélyeztetett" } as PluralForms,
  },

  resourceBooking: {
    headerTitle: "Erőforrás-foglalás",
    approved: {
      badge: "A foglalási kérelem jóváhagyva",
      subject: "A foglalási kérelmét jóváhagyták",
      lead: "Az erőforrás-foglalási kérelmét jóváhagyták, a foglalás megerősítve.",
    },
    rejected: {
      badge: "A foglalási kérelem elutasítva",
      subject: "A foglalási kérelmét elutasították",
      lead: "Az erőforrás-foglalási kérelmét elutasították.",
    },
    cancelled: {
      badge: "A foglalás törölve",
      subject: "Az erőforrás-foglalását törölték",
      lead: "Ezt az erőforrás-foglalást törölték.",
    },
    subject: (appName: string, kindSubject: string) => `${appName} — ${kindSubject}`,
    documentTitle: (badge: string, appName: string) => `${badge} · ${appName}`,
  },

  timetableChange: {
    headerTitle: "Órarend",
    approved: {
      badge: "Az órarendmódosítás jóváhagyva",
      subject: "Az órarendmódosítási kérelmét jóváhagyták",
      lead: "Az órarendmódosítási kérelmét jóváhagyták, és átvezettük az órarenden.",
    },
    rejected: {
      badge: "Az órarendmódosítás elutasítva",
      subject: "Az órarendmódosítási kérelmét elutasították",
      lead: "Az órarendmódosítási kérelmét elutasították.",
    },
    subject: (appName: string, kindSubject: string) => `${appName} — ${kindSubject}`,
    documentTitle: (badge: string, appName: string) => `${badge} · ${appName}`,
    changeType: {
      swap_instructor: "oktatócsere",
      change_room: "teremváltozás",
      change_time: "időpontváltozás",
      cancel_entry: "az alkalom törlése",
      other: "módosítás",
    } as Record<string, string>,
  },
};
