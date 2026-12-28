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
    misdirected: "Ha tévedésből kapta ezt az üzenetet, törölje, és jelezze nekünk.",
    contact: "Kérdése van? Írjon nekünk:",
    visit: "vagy látogasson el ide:",
    privacy: "Adatvédelmi szabályzat",
    terms: "Felhasználási feltételek",
    copyright: (year: number) => `© ${year} Stative Software Solutions. Minden jog fenntartva.`,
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
