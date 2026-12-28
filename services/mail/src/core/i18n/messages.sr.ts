import type { PluralForms } from "./format";

/**
 * Serbian (Latin) message catalogue — the reference locale.
 *
 * This object's shape IS the contract: `EmailMessages` is inferred from it, so every other locale
 * file is checked against it and a missing or misspelled key is a compile error rather than an
 * `undefined` that reaches a recipient's inbox. Add a key here first, then to the other four.
 *
 * Interpolation is done with functions, not `{placeholder}` strings, so the arguments are typed and
 * word order stays each translator's choice — French and Hungarian do not put the count, the subject
 * and the date where Serbian does.
 *
 * What is NOT in here: subject names, people's names, faculty names, project names and any other
 * user-generated text. Those are passed through verbatim in every locale.
 */
export const messagesSr = {
  // ── Shared across templates ───────────────────────────────────────
  common: {
    greetingFormal: "Poštovani,",
    greetingUser: "Poštovani korisniče,",
    /** Named greeting. `name` is user data — never translated, only placed. */
    greetingNamed: (name: string) => `Poštovani/a ${name},`,
    greetingCasual: (name: string) => `Zdravo ${name},`,
    unknown: "Nije poznato",
    /** Used in the copy-paste fallback under a button. */
    linkFallback: "Ukoliko dugme ne radi, kopirajte sledeći link u pregledač:",
    days: { one: "dan", few: "dana", other: "dana" } as PluralForms,
    at: "u",
    /** Separator between a field label and its value. French wants a space before the colon. */
    labelSeparator: ": ",
  },

  footer: {
    notice: "Ova automatska poruka odnosi se na Vaš nalog ili aktivnost.",
    copyright: (year: number) => `© ${year} Danijel Jovanović (Stative Software Solutions). Sva prava zadržana.`,
  },

  // ── Two-factor authentication ─────────────────────────────────────
  twoFactor: {
    subject: (appName: string, code: string) => `${appName} — 2FA kod: ${code}`,
    documentTitle: (appName: string) => `Dvofaktorski kod autentifikacije · ${appName}`,
    headerTitle: "Dvofaktorska autentifikacija",
    badge: "Sigurnosni pristupni kod",
    instruction: "U nastavku se nalazi Vaš jednokratni kod za prijavljivanje.",
    codeLabel: "Verifikacioni kod",
    expiryNote: (minutes: number, accentStyle: string) =>
      `Ovaj kod ističe za <strong style="${accentStyle}">${minutes} minuta</strong>`,
    warning: (appName: string) =>
      `Nemojte nikome otkrivati ovaj kod. ${appName} Vas nikada neće pitati za Vaš jednokratni kod.`,
    ignoreNote: "Ukoliko niste pokušali da se prijavite, možete bezbedno zanemariti ovu poruku.",
    textCode: (appName: string, code: string) => `Vaš 2FA kod za ${appName} je: ${code}`,
    textExpiry: (minutes: number) => `Ovaj kod važi narednih ${minutes} minuta.`,
    textIgnore: "Ako niste pokušali da se prijavite, ignorišite ovaj email.",
  },

  // ── Password reset ────────────────────────────────────────────────
  passwordReset: {
    subject: (appName: string) => `${appName} — Resetovanje lozinke`,
    documentTitle: (appName: string) => `Resetovanje lozinke · ${appName}`,
    headerTitle: "Resetovanje lozinke",
    badge: "Zahtev za promenu lozinke",
    instruction:
      "Primili smo zahtev za resetovanje lozinke na Vašem nalogu. Kliknite na dugme ispod da biste kreirali novu lozinku.",
    button: "Resetovanje lozinke",
    expiryNote: (minutes: number, accentStyle: string) =>
      `Link ističe za <strong style="${accentStyle}">${minutes} minuta</strong>`,
    warning:
      "Ukoliko niste zatražili resetovanje lozinke, možete bezbedno zanemariti ovu poruku. Vaša lozinka neće biti promenjena.",
    textLead: (appName: string) => `Zahtevano je resetovanje lozinke za nalog na ${appName}.`,
    textInstruction: "Kliknite na sledeći link kako biste postavili novu lozinku:",
    textIgnore: "Ako niste Vi zahtevali resetovanje lozinke, ignorišite ovaj email.",
    textExpiry: (minutes: number) => `Link važi narednih ${minutes} minuta.`,
  },

  // ── New sign-in notice ────────────────────────────────────────────
  newSignIn: {
    subject: (appName: string) => `${appName} — Nova prijava na Vaš nalog`,
    documentTitle: (appName: string) => `Nova prijava na nalog · ${appName}`,
    headerTitle: "Bezbednost naloga",
    badge: "Nova prijava na nalog",
    instruction:
      "Zabeležili smo prijavu na Vaš nalog sa uređaja koji ranije nismo videli. Ako ste to bili Vi, ovu poruku možete slobodno zanemariti.",
    rowTime: "Vreme",
    rowRole: "Uloga",
    rowDevice: "Uređaj",
    rowLocation: "Lokacija",
    rowMethod: "Način prijave",
    warning:
      "Ako se ne prepoznajete u ovoj prijavi, odmah promenite lozinku i uključite dvofaktorsku potvrdu u podešavanjima naloga.",
  },

  // ── Student credentials (roster import welcome) ───────────────────
  studentCredentials: {
    subject: (appName: string) => `${appName} · Postavite lozinku za svoj nalog`,
    documentTitle: (appName: string) => `Vaš nalog · ${appName}`,
    headerTitle: "Dobrodošli",
    badge: "Još jedan korak do pristupa",
    /** `facultyName` is an institution name — passed through, never translated. */
    openedByFaculty: (facultyName: string) => `Vaš nalog je otvorio ${facultyName}.`,
    openedByInstitution: "Vaš nalog je otvorila Vaša ustanova.",
    instructionTail: "Preostalo je još samo da izaberete svoju lozinku i nalog je spreman za korišćenje.",
    usernameLabel: "Korisničko ime",
    button: "Postavite lozinku",
    warning: (days: number, loginUrl: string, linkStyle: string) =>
      `Link važi ${days} dana i može se iskoristiti samo jednom. Nemojte ga prosleđivati drugima. Ako istekne, novi možete zatražiti na <a href="${loginUrl}" style="${linkStyle}">stranici za prijavu</a>.`,
    textOpenedByFaculty: (appName: string, facultyName: string) =>
      `Vaš nalog na platformi ${appName} otvorio je ${facultyName}.`,
    textOpenedByInstitution: (appName: string) =>
      `Vaš nalog na platformi ${appName} otvorila je Vaša ustanova.`,
    textUsername: (email: string) => `Korisničko ime: ${email}`,
    textLinkIntro: "Preostalo je još samo da izaberete svoju lozinku. Otvorite sledeći link:",
    textWarning: (days: number) =>
      `Link važi ${days} dana i može se iskoristiti samo jednom. Nemojte ga prosleđivati drugima.`,
    textExpiredHint: (loginUrl: string) =>
      `Ako istekne, novi možete zatražiti na stranici za prijavu: ${loginUrl}`,
  },

  // ── License key ───────────────────────────────────────────────────
  license: {
    subject: (appName: string, planLabel: string) => `${appName} — Licencni ključ za ${planLabel} plan`,
    documentTitle: (appName: string) => `Licencni ključ · ${appName}`,
    headerTitle: "Licenca",
    badgeTrial: "Probna licenca",
    badgeKey: "Licencni ključ",
    instruction: (appName: string) =>
      `U nastavku se nalazi licencni ključ za aktivaciju plana u aplikaciji ${appName}.`,
    keyLabel: "Licencni ključ",
    planLabel: "Plan",
    validityLabel: "Trajanje",
    noExpiry: "Bez definisanog isteka",
    validityTrial: (date: string, accentStyle: string) =>
      `Probna licenca važi do <strong style="${accentStyle}">${date}</strong>.`,
    validityUntil: (date: string, accentStyle: string) =>
      `Licenca važi do <strong style="${accentStyle}">${date}</strong>.`,
    validityNone: "Licenca nema definisan datum isteka.",
    cta: "Unesi ključ u aplikaciji",
    warning:
      "Čuvajte ovaj ključ bezbedno. Ključ se vezuje za instituciju prilikom aktivacije i može biti opozvan od strane administratora.",
    textLead: (appName: string) => `U nastavku se nalazi Vaš licencni ključ za ${appName}.`,
    textPlan: (planLabel: string) => `Plan: ${planLabel}`,
    textExpiry: (date: string) => `Istek: ${date}`,
    textTypeTrial: "Tip: probna licenca",
    textTypeLicense: "Tip: licenca",
    textActivate: "Prijavite se u aplikaciju i unesite ključ na stranici Licenca.",
    textIgnore: "Ako niste očekivali ovu poruku, možete je bezbedno zanemariti.",
  },

  // ── License expiry reminder ───────────────────────────────────────
  licenseExpiry: {
    subject: (appName: string) => `${appName} — Vaša licenca uskoro ističe`,
    documentTitle: (appName: string) => `Licenca uskoro ističe · ${appName}`,
    headerTitle: "Licenca",
    badge: "Licenca uskoro ističe",
    instruction: (appName: string, daysPhrase: string, date: string, accentStyle: string) =>
      `Vaša licenca za ${appName} ističe za <strong>${daysPhrase}</strong>, na datum <strong style="${accentStyle}">${date}</strong>.`,
    planLabel: "Plan",
    keyLabel: "Licencni ključ",
    warning:
      "Kontaktirajte administratora institucije na vreme kako biste izbegli prekid pristupa nakon isteka licence.",
    textLead: (appName: string, daysPhrase: string) => `Vaša licenca za ${appName} ističe za ${daysPhrase}.`,
    textPlan: (planLabel: string) => `Plan: ${planLabel}`,
    textExpiry: (date: string) => `Istek: ${date}`,
    textWarning: "Kontaktirajte administratora institucije na vreme kako biste izbegli prekid pristupa.",
    textIgnore: "Ako niste očekivali ovu poruku, možete je bezbedno zanemariti.",
  },

  // ── Invoice (document delivery) ───────────────────────────────────
  invoice: {
    docLabelInvoice: "Faktura",
    docLabelCreditNote: "Knjižno odobrenje",
    subject: (appName: string, docLabel: string, number: string) => `${appName} — ${docLabel} ${number}`,
    documentTitle: (docLabel: string, number: string, appName: string) =>
      `${docLabel} ${number} · ${appName}`,
    badge: (number: string) => `Dokument ${number}`,
    instruction: (docLabel: string, number: string, buyerName: string) =>
      `U prilogu Vam dostavljamo dokument <strong>${docLabel.toLowerCase()} ${number}</strong> za <strong>${buyerName}</strong>.`,
    amountDue: "Za uplatu",
    amountCredited: "Iznos odobrenja",
    dueDateLabel: "Rok plaćanja",
    officialNote:
      "Dokument u PDF prilogu je zvanični računovodstveni dokument. Ako niste očekivali ovu poruku, možete je bezbedno zanemariti.",
    textAttached: (docLabel: string, number: string) =>
      `U prilogu se nalazi ${docLabel.toLowerCase()} ${number}.`,
    textAmount: (label: string, amount: string) => `${label}: ${amount}`,
    textDueDate: (date: string) => `Rok plaćanja: ${date}`,
    textOfficialNote: "Dokument u PDF prilogu je zvanični računovodstveni dokument.",
    /** PDF attachment filename stem. ASCII-only and lowercase — this is a filename, not prose. */
    fileNameInvoice: "faktura",
    fileNameCreditNote: "knjizno-odobrenje",
  },

  // ── Invoice reminder (dunning) ────────────────────────────────────
  invoiceReminder: {
    subject: (appName: string, number: string) => `${appName} — Neplaćena faktura ${number}`,
    documentTitle: (number: string, appName: string) => `Neplaćena faktura ${number} · ${appName}`,
    headerTitle: "Faktura",
    invoiceLabel: "Faktura",
    amountLabel: "Iznos",
    dueDateLabel: "Rok plaćanja",
    noDate: "-",
    stage1: {
      badge: "Podsetnik za plaćanje",
      lead: (daysPhrase: string) =>
        `Podsećamo Vas da faktura još uvek nije evidentirana kao plaćena. Rok plaćanja je istekao pre ${daysPhrase}.`,
      warning:
        "Ukoliko ste uplatu već izvršili, zanemarite ovu poruku — evidentiranje može potrajati koji dan.",
    },
    stage2: {
      badge: "Druga opomena",
      lead: (daysPhrase: string) =>
        `Faktura je i dalje neplaćena, ${daysPhrase} nakon isteka roka plaćanja.`,
      warning: "Molimo Vas da izvršite uplatu ili nas obavestite ukoliko postoji problem sa fakturom.",
    },
    stage3: {
      badge: "Poslednja opomena",
      lead: (daysPhrase: string) =>
        `Ovo je poslednja opomena za neplaćenu fakturu, ${daysPhrase} nakon isteka roka plaćanja.`,
      warning:
        "Ukoliko uplata ne bude evidentirana, pristup uslugama vezanim za ovu fakturu može biti obustavljen. Kontaktirajte nas ako želite da dogovorimo dinamiku plaćanja.",
    },
    textInvoice: (number: string) => `Faktura: ${number}`,
    textAmount: (amount: string) => `Iznos: ${amount}`,
    textDueDate: (date: string) => `Rok plaćanja: ${date}`,
  },

  // ── Storage quota alert ───────────────────────────────────────────
  storageQuota: {
    subjectExceeded: (appName: string) => `${appName} — Kvota skladišta je prekoračena`,
    subjectWarning: (appName: string) => `${appName} — Kvota skladišta se približava limitu`,
    headerTitle: "Skladište",
    badgeExceeded: "Kvota skladišta prekoračena",
    badgeWarning: "Kvota skladišta se približava limitu",
    /** `scopeLabel` names a faculty/university — user data, passed through. */
    instruction: (scopeLabel: string, pct: number, accentStyle: string) =>
      `Iskorišćenost skladišta za <strong>${scopeLabel}</strong> je dostigla <strong style="${accentStyle}">${pct}%</strong> dozvoljene kvote.`,
    warningExceeded:
      "Novi upload fajlova može biti odbijen dok se ne oslobodi prostor ili poveća kvota. Kontaktirajte administratora sistema.",
    warningApproaching:
      "Razmotrite brisanje nepotrebnih fajlova ili kontaktirajte administratora sistema radi povećanja kvote.",
    textInstruction: (scopeLabel: string, pct: number) =>
      `Iskorišćenost skladišta za ${scopeLabel} je dostigla ${pct}% dozvoljene kvote.`,
    textWarningExceeded:
      "Novi upload fajlova može biti odbijen dok se ne oslobodi prostor ili poveća kvota.",
    textWarningApproaching:
      "Razmotrite brisanje nepotrebnih fajlova ili kontaktirajte administratora sistema radi povećanja kvote.",
  },

  // ── Sentinel alert ────────────────────────────────────────────────
  alert: {
    subject: (appName: string, trigger: string, projectName: string) =>
      `[${appName}] ${trigger} · ${projectName}`,
    documentTitle: (trigger: string, projectName: string, appName: string) =>
      `${trigger} · ${projectName} · ${appName}`,
    badge: "Tapiz Sentinel",
    /** `projectName` is user data. */
    instruction: (appName: string, projectName: string) =>
      `${appName} je detektovao događaj koji zahteva pažnju u projektu <strong>${projectName}</strong>.`,
    timesSeen: (count: number) => `Viđeno ${count}×`,
    button: "Otvori u Sentinel-u",
    textProject: (projectName: string) => `Projekat: ${projectName}`,
    textOpen: (url: string) => `Otvori: ${url}`,
  },

  // ── Session summary (attendance) ──────────────────────────────────
  sessionSummary: {
    subject: (appName: string, sessionNumber: number, subjectName: string) =>
      `${appName} — Izveštaj termina ${sessionNumber}: ${subjectName}`,
    documentTitle: (appName: string) => `Izveštaj termina · ${appName}`,
    headerTitle: "Izveštaj prisustva",
    badge: "Termin završen",
    subjectLabel: "Predmet",
    sessionLine: (sessionNumber: number, sessionType: string) => `Termin ${sessionNumber} · ${sessionType}`,
    statPresent: "Prisutnih",
    statAbsent: "Odsutnih",
    statEnrolled: "Upisanih",
    attendanceRate: "Stopa prisustva",
    textHeading: (sessionNumber: number, subjectName: string, sessionType: string) =>
      `Izveštaj termina ${sessionNumber} — ${subjectName} (${sessionType})`,
    textPresent: (count: number) => `Prisutnih: ${count}`,
    textAbsent: (count: number) => `Odsutnih: ${count}`,
    textEnrolled: (count: number) => `Upisanih: ${count}`,
    textRate: (pct: number) => `Stopa prisustva: ${pct}%`,
  },

  // ── Staff digest (daily / weekly) ─────────────────────────────────
  staffDigest: {
    subjectDaily: (appName: string) => `${appName} — Dnevni pregled nastave`,
    subjectWeekly: (appName: string) => `${appName} — Nedeljni izveštaj prisustva`,
    daily: {
      badge: "Jučerašnji pregled",
      heading: "Dnevni pregled",
      intro: "Šta se promenilo na Vašim predmetima juče.",
      /** Trailing noun for "N sessions", pluralized by the locale's own rules. */
      sessions: { one: "termin juče", few: "termina juče", other: "termina juče" } as PluralForms,
    },
    weekly: {
      badge: "Rezime protekle nedelje",
      heading: "Nedeljni izveštaj",
      intro: "Pregled prisustva po predmetima koje vodite u protekloj nedelji.",
      sessions: {
        one: "termin ove nedelje",
        few: "termina ove nedelje",
        other: "termina ove nedelje",
      } as PluralForms,
    },
    atRisk: { one: "student pod rizikom", few: "studenta pod rizikom", other: "studenata pod rizikom" } as PluralForms,
    sessionsPlain: { one: "termin", few: "termina", other: "termina" } as PluralForms,
    atRiskPlain: { one: "pod rizikom", few: "pod rizikom", other: "pod rizikom" } as PluralForms,
    preferencesNote: (url: string, linkStyle: string) =>
      `Ritam ovih poruka možete promeniti ili ih isključiti u <a href="${url}" style="${linkStyle}">podešavanjima naloga</a>.`,
  },

  // ── Student digest (daily / weekly) ───────────────────────────────
  studentDigest: {
    subjectDaily: (appName: string) => `${appName} — Vaše obaveze danas`,
    subjectWeekly: (appName: string) => `${appName} — Vaša nedelja na fakultetu`,
    daily: { badge: "Današnji pregled", heading: "Dnevni pregled" },
    weekly: { badge: "Pregled nedelje", heading: "Nedeljni pregled" },
    intro: "Kratak pregled Vaših obaveza i rezultata.",
    deadlinesHeading: "Rokovi koji se bliže",
    gradesHeading: "Novi rezultati",
    /** Shown when the recipient has deadlines but no new scores, or the reverse. */
    noDeadlines: "Nemate rokova koji se bliže.",
    noGrades: "Nema novih rezultata.",
    preferencesNote: (url: string, linkStyle: string) =>
      `Ritam ovih poruka možete promeniti ili ih isključiti u <a href="${url}" style="${linkStyle}">podešavanjima naloga</a>.`,
  },

  // ── Weekly digest (legacy single-recipient route) ─────────────────
  weeklyDigest: {
    subject: (appName: string) => `${appName} — Nedeljni izveštaj prisustva`,
    documentTitle: (appName: string) => `Nedeljni izveštaj · ${appName}`,
    headerTitle: "Nedeljni izveštaj",
    badge: "Rezime protekle nedelje",
    heading: "Nedeljni izveštaj prisustva",
    intro: "Pregled prisustva po predmetima koje vodite u protekloj nedelji.",
    sessions: { one: "termin ove nedelje", few: "termina ove nedelje", other: "termina ove nedelje" } as PluralForms,
    sessionsPlain: { one: "termin", few: "termina", other: "termina" } as PluralForms,
    atRisk: { one: "student pod rizikom", few: "studenta pod rizikom", other: "studenata pod rizikom" } as PluralForms,
    atRiskPlain: { one: "pod rizikom", few: "pod rizikom", other: "pod rizikom" } as PluralForms,
  },

  // ── Resource booking notice ───────────────────────────────────────
  resourceBooking: {
    headerTitle: "Rezervacija resursa",
    approved: {
      badge: "Zahtev za rezervaciju odobren",
      subject: "Zahtev za rezervaciju je odobren",
      lead: "Vaš zahtev za rezervaciju resursa je odobren i sada je potvrđen.",
    },
    rejected: {
      badge: "Zahtev za rezervaciju odbijen",
      subject: "Zahtev za rezervaciju je odbijen",
      lead: "Vaš zahtev za rezervaciju resursa je odbijen.",
    },
    cancelled: {
      badge: "Rezervacija otkazana",
      subject: "Rezervacija resursa je otkazana",
      lead: "Rezervacija resursa je otkazana.",
    },
    subject: (appName: string, kindSubject: string) => `${appName} — ${kindSubject}`,
    documentTitle: (badge: string, appName: string) => `${badge} · ${appName}`,
  },

  // ── Timetable change notice ───────────────────────────────────────
  timetableChange: {
    headerTitle: "Raspored nastave",
    approved: {
      badge: "Zahtev za izmenu rasporeda odobren",
      subject: "Zahtev za izmenu rasporeda je odobren",
      lead: "Vaš zahtev za izmenu rasporeda je odobren i primenjen na raspored.",
    },
    rejected: {
      badge: "Zahtev za izmenu rasporeda odbijen",
      subject: "Zahtev za izmenu rasporeda je odbijen",
      lead: "Vaš zahtev za izmenu rasporeda je odbijen.",
    },
    subject: (appName: string, kindSubject: string) => `${appName} — ${kindSubject}`,
    documentTitle: (badge: string, appName: string) => `${badge} · ${appName}`,
    /** Change-type names. An unknown type falls back to the raw value from the caller. */
    changeType: {
      swap_instructor: "zamena izvođača",
      change_room: "promena prostorije",
      change_time: "promena termina",
      cancel_entry: "otkazivanje termina",
      other: "izmena",
    } as Record<string, string>,
  },
};

/**
 * Widens the literal types `messagesSr` infers into their base types.
 *
 * Without this, `EmailMessages` would demand the *Serbian strings themselves* — `headerTitle` would
 * have type `"Licenca"`, and the English file's `"License"` would be a type error. The contract has
 * to be about shape (which keys exist, and what each one's function signature is), not about values.
 *
 * `PluralForms` and `Record<string, string>` are passed through untouched: they are already the
 * right shape, and mapping over them would turn their optional keys into required ones.
 */
type Widen<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends boolean
      ? boolean
      : T extends PluralForms
        ? PluralForms
        : T extends Record<string, string>
          ? Record<string, string>
          : T extends (...args: infer A) => infer R
            ? (...args: A) => R
            : { -readonly [K in keyof T]: Widen<T[K]> };

/**
 * The catalogue contract every locale must satisfy.
 *
 * Inferred from the Serbian file rather than declared by hand so the two can never drift: adding a
 * key here automatically makes the other four locale files fail to compile until they define it too.
 */
export type EmailMessages = Widen<typeof messagesSr>;
