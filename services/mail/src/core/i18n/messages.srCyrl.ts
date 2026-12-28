import type { PluralForms } from "./format";
import type { EmailMessages } from "./messages.sr";

/**
 * Serbian (Cyrillic) message catalogue.
 *
 * Same language and register as `messages.sr.ts`, written in Cyrillic script. It is spelled out in
 * full rather than produced by a Latin→Cyrillic transliterator at runtime, because the digraphs
 * (`lj` `nj` `dž`) are ambiguous: a mechanical mapping turns `nadželo`-shaped words and every Latin
 * proper noun inside the copy into nonsense. The interpolated values are user data and stay as sent.
 */
export const messagesSrCyrl: EmailMessages = {
  common: {
    greetingFormal: "Поштовани,",
    greetingUser: "Поштовани кориснице,",
    greetingNamed: (name: string) => `Поштовани/а ${name},`,
    greetingCasual: (name: string) => `Здраво ${name},`,
    unknown: "Није познато",
    linkFallback: "Уколико дугме не ради, копирајте следећи линк у прегледач:",
    days: { one: "дан", few: "дана", other: "дана" } as PluralForms,
    at: "у",
    labelSeparator: ": ",
  },

  footer: {
    notice: "Ова аутоматска порука односи се на Ваш налог или активност.",
    copyright: (year: number) => `© ${year} Данијел Јовановић (Stative Software Solutions). Сва права задржана.`,
  },

  twoFactor: {
    subject: (appName: string, code: string) => `${appName} — 2FA код: ${code}`,
    documentTitle: (appName: string) => `Двофакторски код аутентификације · ${appName}`,
    headerTitle: "Двофакторска аутентификација",
    badge: "Сигурносни приступни код",
    instruction: "У наставку се налази Ваш једнократни код за пријављивање.",
    codeLabel: "Верификациони код",
    expiryNote: (minutes: number, accentStyle: string) =>
      `Овај код истиче за <strong style="${accentStyle}">${minutes} минута</strong>`,
    warning: (appName: string) =>
      `Немојте никоме откривати овај код. ${appName} Вас никада неће питати за Ваш једнократни код.`,
    ignoreNote: "Уколико нисте покушали да се пријавите, можете безбедно занемарити ову поруку.",
    textCode: (appName: string, code: string) => `Ваш 2FA код за ${appName} је: ${code}`,
    textExpiry: (minutes: number) => `Овај код важи наредних ${minutes} минута.`,
    textIgnore: "Ако нисте покушали да се пријавите, игноришите овај имејл.",
  },

  passwordReset: {
    subject: (appName: string) => `${appName} — Ресетовање лозинке`,
    documentTitle: (appName: string) => `Ресетовање лозинке · ${appName}`,
    headerTitle: "Ресетовање лозинке",
    badge: "Захтев за промену лозинке",
    instruction:
      "Примили смо захтев за ресетовање лозинке на Вашем налогу. Кликните на дугме испод да бисте креирали нову лозинку.",
    button: "Ресетовање лозинке",
    expiryNote: (minutes: number, accentStyle: string) =>
      `Линк истиче за <strong style="${accentStyle}">${minutes} минута</strong>`,
    warning:
      "Уколико нисте затражили ресетовање лозинке, можете безбедно занемарити ову поруку. Ваша лозинка неће бити промењена.",
    textLead: (appName: string) => `Захтевано је ресетовање лозинке за налог на ${appName}.`,
    textInstruction: "Кликните на следећи линк како бисте поставили нову лозинку:",
    textIgnore: "Ако нисте Ви захтевали ресетовање лозинке, игноришите овај имејл.",
    textExpiry: (minutes: number) => `Линк важи наредних ${minutes} минута.`,
  },

  newSignIn: {
    subject: (appName: string) => `${appName} — Нова пријава на Ваш налог`,
    documentTitle: (appName: string) => `Нова пријава на налог · ${appName}`,
    headerTitle: "Безбедност налога",
    badge: "Нова пријава на налог",
    instruction:
      "Забележили смо пријаву на Ваш налог са уређаја који раније нисмо видели. Ако сте то били Ви, ову поруку можете слободно занемарити.",
    rowTime: "Време",
    rowRole: "Улога",
    rowDevice: "Уређај",
    rowLocation: "Локација",
    rowMethod: "Начин пријаве",
    warning:
      "Ако се не препознајете у овој пријави, одмах промените лозинку и укључите двофакторску потврду у подешавањима налога.",
  },

  studentCredentials: {
    subject: (appName: string) => `${appName} · Поставите лозинку за свој налог`,
    documentTitle: (appName: string) => `Ваш налог · ${appName}`,
    headerTitle: "Добродошли",
    badge: "Још један корак до приступа",
    openedByFaculty: (facultyName: string) => `Ваш налог је отворио ${facultyName}.`,
    openedByInstitution: "Ваш налог је отворила Ваша установа.",
    instructionTail: "Преостало је још само да изаберете своју лозинку и налог је спреман за коришћење.",
    usernameLabel: "Корисничко име",
    button: "Поставите лозинку",
    warning: (days: number, loginUrl: string, linkStyle: string) =>
      `Линк важи ${days} дана и може се искористити само једном. Немојте га прослеђивати другима. Ако истекне, нови можете затражити на <a href="${loginUrl}" style="${linkStyle}">страници за пријаву</a>.`,
    textOpenedByFaculty: (appName: string, facultyName: string) =>
      `Ваш налог на платформи ${appName} отворио је ${facultyName}.`,
    textOpenedByInstitution: (appName: string) =>
      `Ваш налог на платформи ${appName} отворила је Ваша установа.`,
    textUsername: (email: string) => `Корисничко име: ${email}`,
    textLinkIntro: "Преостало је још само да изаберете своју лозинку. Отворите следећи линк:",
    textWarning: (days: number) =>
      `Линк важи ${days} дана и може се искористити само једном. Немојте га прослеђивати другима.`,
    textExpiredHint: (loginUrl: string) =>
      `Ако истекне, нови можете затражити на страници за пријаву: ${loginUrl}`,
  },

  license: {
    subject: (appName: string, planLabel: string) => `${appName} — Лиценцни кључ за ${planLabel} план`,
    documentTitle: (appName: string) => `Лиценцни кључ · ${appName}`,
    headerTitle: "Лиценца",
    badgeTrial: "Пробна лиценца",
    badgeKey: "Лиценцни кључ",
    instruction: (appName: string) =>
      `У наставку се налази лиценцни кључ за активацију плана у апликацији ${appName}.`,
    keyLabel: "Лиценцни кључ",
    planLabel: "План",
    validityLabel: "Трајање",
    noExpiry: "Без дефинисаног истека",
    validityTrial: (date: string, accentStyle: string) =>
      `Пробна лиценца важи до <strong style="${accentStyle}">${date}</strong>.`,
    validityUntil: (date: string, accentStyle: string) =>
      `Лиценца важи до <strong style="${accentStyle}">${date}</strong>.`,
    validityNone: "Лиценца нема дефинисан датум истека.",
    cta: "Унеси кључ у апликацији",
    warning:
      "Чувајте овај кључ безбедно. Кључ се везује за институцију приликом активације и може бити опозван од стране администратора.",
    textLead: (appName: string) => `У наставку се налази Ваш лиценцни кључ за ${appName}.`,
    textPlan: (planLabel: string) => `План: ${planLabel}`,
    textExpiry: (date: string) => `Истек: ${date}`,
    textTypeTrial: "Тип: пробна лиценца",
    textTypeLicense: "Тип: лиценца",
    textActivate: "Пријавите се у апликацију и унесите кључ на страници Лиценца.",
    textIgnore: "Ако нисте очекивали ову поруку, можете је безбедно занемарити.",
  },

  licenseExpiry: {
    subject: (appName: string) => `${appName} — Ваша лиценца ускоро истиче`,
    documentTitle: (appName: string) => `Лиценца ускоро истиче · ${appName}`,
    headerTitle: "Лиценца",
    badge: "Лиценца ускоро истиче",
    instruction: (appName: string, daysPhrase: string, date: string, accentStyle: string) =>
      `Ваша лиценца за ${appName} истиче за <strong>${daysPhrase}</strong>, на датум <strong style="${accentStyle}">${date}</strong>.`,
    planLabel: "План",
    keyLabel: "Лиценцни кључ",
    warning:
      "Контактирајте администратора институције на време како бисте избегли прекид приступа након истека лиценце.",
    textLead: (appName: string, daysPhrase: string) => `Ваша лиценца за ${appName} истиче за ${daysPhrase}.`,
    textPlan: (planLabel: string) => `План: ${planLabel}`,
    textExpiry: (date: string) => `Истек: ${date}`,
    textWarning: "Контактирајте администратора институције на време како бисте избегли прекид приступа.",
    textIgnore: "Ако нисте очекивали ову поруку, можете је безбедно занемарити.",
  },

  invoice: {
    docLabelInvoice: "Фактура",
    docLabelCreditNote: "Књижно одобрење",
    subject: (appName: string, docLabel: string, number: string) => `${appName} — ${docLabel} ${number}`,
    documentTitle: (docLabel: string, number: string, appName: string) =>
      `${docLabel} ${number} · ${appName}`,
    badge: (number: string) => `Документ ${number}`,
    instruction: (docLabel: string, number: string, buyerName: string) =>
      `У прилогу Вам достављамо документ <strong>${docLabel.toLowerCase()} ${number}</strong> за <strong>${buyerName}</strong>.`,
    amountDue: "За уплату",
    amountCredited: "Износ одобрења",
    dueDateLabel: "Рок плаћања",
    officialNote:
      "Документ у PDF прилогу је званични рачуноводствени документ. Ако нисте очекивали ову поруку, можете је безбедно занемарити.",
    textAttached: (docLabel: string, number: string) =>
      `У прилогу се налази ${docLabel.toLowerCase()} ${number}.`,
    textAmount: (label: string, amount: string) => `${label}: ${amount}`,
    textDueDate: (date: string) => `Рок плаћања: ${date}`,
    textOfficialNote: "Документ у PDF прилогу је званични рачуноводствени документ.",
    // Filenames stay ASCII Latin in every locale: a Cyrillic attachment name is mangled by some
    // clients and unusable on the accountant's filesystem.
    fileNameInvoice: "faktura",
    fileNameCreditNote: "knjizno-odobrenje",
  },

  invoiceReminder: {
    subject: (appName: string, number: string) => `${appName} — Неплаћена фактура ${number}`,
    documentTitle: (number: string, appName: string) => `Неплаћена фактура ${number} · ${appName}`,
    headerTitle: "Фактура",
    invoiceLabel: "Фактура",
    amountLabel: "Износ",
    dueDateLabel: "Рок плаћања",
    noDate: "-",
    stage1: {
      badge: "Подсетник за плаћање",
      lead: (daysPhrase: string) =>
        `Подсећамо Вас да фактура још увек није евидентирана као плаћена. Рок плаћања је истекао пре ${daysPhrase}.`,
      warning:
        "Уколико сте уплату већ извршили, занемарите ову поруку — евидентирање може потрајати који дан.",
    },
    stage2: {
      badge: "Друга опомена",
      lead: (daysPhrase: string) =>
        `Фактура је и даље неплаћена, ${daysPhrase} након истека рока плаћања.`,
      warning: "Молимо Вас да извршите уплату или нас обавестите уколико постоји проблем са фактуром.",
    },
    stage3: {
      badge: "Последња опомена",
      lead: (daysPhrase: string) =>
        `Ово је последња опомена за неплаћену фактуру, ${daysPhrase} након истека рока плаћања.`,
      warning:
        "Уколико уплата не буде евидентирана, приступ услугама везаним за ову фактуру може бити обустављен. Контактирајте нас ако желите да договоримо динамику плаћања.",
    },
    textInvoice: (number: string) => `Фактура: ${number}`,
    textAmount: (amount: string) => `Износ: ${amount}`,
    textDueDate: (date: string) => `Рок плаћања: ${date}`,
  },

  storageQuota: {
    subjectExceeded: (appName: string) => `${appName} — Квота складишта је прекорачена`,
    subjectWarning: (appName: string) => `${appName} — Квота складишта се приближава лимиту`,
    headerTitle: "Складиште",
    badgeExceeded: "Квота складишта прекорачена",
    badgeWarning: "Квота складишта се приближава лимиту",
    instruction: (scopeLabel: string, pct: number, accentStyle: string) =>
      `Искоришћеност складишта за <strong>${scopeLabel}</strong> је достигла <strong style="${accentStyle}">${pct}%</strong> дозвољене квоте.`,
    warningExceeded:
      "Ново отпремање фајлова може бити одбијен док се не ослободи простор или повећа квота. Контактирајте администратора система.",
    warningApproaching:
      "Размотрите брисање непотребних фајлова или контактирајте администратора система ради повећања квоте.",
    textInstruction: (scopeLabel: string, pct: number) =>
      `Искоришћеност складишта за ${scopeLabel} је достигла ${pct}% дозвољене квоте.`,
    textWarningExceeded:
      "Ново отпремање фајлова може бити одбијен док се не ослободи простор или повећа квота.",
    textWarningApproaching:
      "Размотрите брисање непотребних фајлова или контактирајте администратора система ради повећања квоте.",
  },

  alert: {
    subject: (appName: string, trigger: string, projectName: string) =>
      `[${appName}] ${trigger} · ${projectName}`,
    documentTitle: (trigger: string, projectName: string, appName: string) =>
      `${trigger} · ${projectName} · ${appName}`,
    badge: "Tapiz Sentinel",
    instruction: (appName: string, projectName: string) =>
      `${appName} је детектовао догађај који захтева пажњу у пројекту <strong>${projectName}</strong>.`,
    timesSeen: (count: number) => `Виђено ${count}×`,
    button: "Отвори у Sentinel-у",
    textProject: (projectName: string) => `Пројекат: ${projectName}`,
    textOpen: (url: string) => `Отвори: ${url}`,
  },

  sessionSummary: {
    subject: (appName: string, sessionNumber: number, subjectName: string) =>
      `${appName} — Извештај термина ${sessionNumber}: ${subjectName}`,
    documentTitle: (appName: string) => `Извештај термина · ${appName}`,
    headerTitle: "Извештај присуства",
    badge: "Термин завршен",
    subjectLabel: "Предмет",
    sessionLine: (sessionNumber: number, sessionType: string) => `Термин ${sessionNumber} · ${sessionType}`,
    statPresent: "Присутних",
    statAbsent: "Одсутних",
    statEnrolled: "Уписаних",
    attendanceRate: "Стопа присуства",
    textHeading: (sessionNumber: number, subjectName: string, sessionType: string) =>
      `Извештај термина ${sessionNumber} — ${subjectName} (${sessionType})`,
    textPresent: (count: number) => `Присутних: ${count}`,
    textAbsent: (count: number) => `Одсутних: ${count}`,
    textEnrolled: (count: number) => `Уписаних: ${count}`,
    textRate: (pct: number) => `Стопа присуства: ${pct}%`,
  },

  staffDigest: {
    subjectDaily: (appName: string) => `${appName} — Дневни преглед наставе`,
    subjectWeekly: (appName: string) => `${appName} — Недељни извештај присуства`,
    daily: {
      badge: "Јучерашњи преглед",
      heading: "Дневни преглед",
      intro: "Шта се променило на Вашим предметима јуче.",
      sessions: { one: "термин јуче", few: "термина јуче", other: "термина јуче" } as PluralForms,
    },
    weekly: {
      badge: "Резиме протекле недеље",
      heading: "Недељни извештај",
      intro: "Преглед присуства по предметима које водите у протеклој недељи.",
      sessions: {
        one: "термин ове недеље",
        few: "термина ове недеље",
        other: "термина ове недеље",
      } as PluralForms,
    },
    atRisk: { one: "студент под ризиком", few: "студента под ризиком", other: "студената под ризиком" } as PluralForms,
    sessionsPlain: { one: "термин", few: "термина", other: "термина" } as PluralForms,
    atRiskPlain: { one: "под ризиком", few: "под ризиком", other: "под ризиком" } as PluralForms,
    preferencesNote: (url: string, linkStyle: string) =>
      `Ритам ових порука можете променити или их искључити у <a href="${url}" style="${linkStyle}">подешавањима налога</a>.`,
  },

  studentDigest: {
    subjectDaily: (appName: string) => `${appName} — Ваше обавезе данас`,
    subjectWeekly: (appName: string) => `${appName} — Ваша недеља на факултету`,
    daily: { badge: "Данашњи преглед", heading: "Дневни преглед" },
    weekly: { badge: "Преглед недеље", heading: "Недељни преглед" },
    intro: "Кратак преглед Ваших обавеза и резултата.",
    deadlinesHeading: "Рокови који се ближе",
    gradesHeading: "Нови резултати",
    noDeadlines: "Немате рокова који се ближе.",
    noGrades: "Нема нових резултата.",
    preferencesNote: (url: string, linkStyle: string) =>
      `Ритам ових порука можете променити или их искључити у <a href="${url}" style="${linkStyle}">подешавањима налога</a>.`,
  },

  weeklyDigest: {
    subject: (appName: string) => `${appName} — Недељни извештај присуства`,
    documentTitle: (appName: string) => `Недељни извештај · ${appName}`,
    headerTitle: "Недељни извештај",
    badge: "Резиме протекле недеље",
    heading: "Недељни извештај присуства",
    intro: "Преглед присуства по предметима које водите у протеклој недељи.",
    sessions: { one: "термин ове недеље", few: "термина ове недеље", other: "термина ове недеље" } as PluralForms,
    sessionsPlain: { one: "термин", few: "термина", other: "термина" } as PluralForms,
    atRisk: { one: "студент под ризиком", few: "студента под ризиком", other: "студената под ризиком" } as PluralForms,
    atRiskPlain: { one: "под ризиком", few: "под ризиком", other: "под ризиком" } as PluralForms,
  },

  resourceBooking: {
    headerTitle: "Резервација ресурса",
    approved: {
      badge: "Захтев за резервацију одобрен",
      subject: "Захтев за резервацију је одобрен",
      lead: "Ваш захтев за резервацију ресурса је одобрен и сада је потврђен.",
    },
    rejected: {
      badge: "Захтев за резервацију одбијен",
      subject: "Захтев за резервацију је одбијен",
      lead: "Ваш захтев за резервацију ресурса је одбијен.",
    },
    cancelled: {
      badge: "Резервација отказана",
      subject: "Резервација ресурса је отказана",
      lead: "Резервација ресурса је отказана.",
    },
    subject: (appName: string, kindSubject: string) => `${appName} — ${kindSubject}`,
    documentTitle: (badge: string, appName: string) => `${badge} · ${appName}`,
  },

  timetableChange: {
    headerTitle: "Распоред наставе",
    approved: {
      badge: "Захтев за измену распореда одобрен",
      subject: "Захтев за измену распореда је одобрен",
      lead: "Ваш захтев за измену распореда је одобрен и примењен на распоред.",
    },
    rejected: {
      badge: "Захтев за измену распореда одбијен",
      subject: "Захтев за измену распореда је одбијен",
      lead: "Ваш захтев за измену распореда је одбијен.",
    },
    subject: (appName: string, kindSubject: string) => `${appName} — ${kindSubject}`,
    documentTitle: (badge: string, appName: string) => `${badge} · ${appName}`,
    changeType: {
      swap_instructor: "замена извођача",
      change_room: "промена просторије",
      change_time: "промена термина",
      cancel_entry: "отказивање термина",
      other: "измена",
    } as Record<string, string>,
  },
};
