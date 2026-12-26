import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { EMAIL_LOCALES, messagesFor, resolveEmailLocale, type EmailLocale } from "./index.js";
import { formatMinorAmount, pluralize } from "./format.js";
import { twoFactorTemplate, twoFactorText } from "../templates/twoFactorTemplate.js";
import { passwordResetTemplate } from "../templates/passwordResetTemplate.js";
import { invoiceReminderTemplate, invoiceReminderText } from "../templates/invoiceReminderTemplate.js";
import { staffDigestTemplate, staffDigestText } from "../templates/staffDigestTemplate.js";
import { studentDigestTemplate } from "../templates/studentDigestTemplate.js";

/**
 * Locale coverage for the three template families that carry the most locale-sensitive content:
 * security (2FA / password reset), billing (invoice reminder — money, dates, day counts) and
 * digests (plurals, deadline stamps).
 *
 * The assertions are deliberately about *behaviour under a locale* rather than exact sentences: a
 * test that pins the French wording would have to be rewritten every time the copy is polished, and
 * would not catch the failure that actually matters — a template that ignores the locale it is
 * given and renders Serbian anyway.
 */

const LOCALES = EMAIL_LOCALES;

/** Every locale renders and produces a non-trivial document. */
function assertRenders(html: string, locale: EmailLocale, label: string): void {
  assert.ok(html.length > 500, `${label} (${locale}): suspiciously short output`);
  assert.match(html, /^<!DOCTYPE html>/, `${label} (${locale}): not a full document`);
  assert.ok(html.includes("</html>"), `${label} (${locale}): unterminated document`);
  assert.ok(
    !html.includes("undefined"),
    `${label} (${locale}): a missing catalogue key leaked "undefined" into the output`,
  );
}

describe("resolveEmailLocale — validation and fallback", () => {
  test("accepts every supported locale unchanged", () => {
    for (const locale of LOCALES) {
      assert.equal(resolveEmailLocale(locale), locale);
    }
  });

  test("falls back to sr for an unsupported or malformed value", () => {
    // `de` and `sr-Latn` look plausible and are the shape of a caller bug; the rest are hostile or
    // simply absent. None may throw, and none may produce anything but the default.
    const rejected = [
      "de",
      "sr-Latn",
      "EN",
      "",
      "   ",
      null,
      undefined,
      42,
      {},
      [],
      ["en"],
      { locale: "en" },
      true,
    ];
    for (const value of rejected) {
      assert.equal(
        resolveEmailLocale(value),
        "sr",
        `expected fallback to sr for ${JSON.stringify(value)}`,
      );
    }
  });

  test("every locale has a catalogue", () => {
    for (const locale of LOCALES) {
      assert.ok(messagesFor(locale), `no catalogue for ${locale}`);
      assert.equal(typeof messagesFor(locale).footer.notice, "string");
    }
  });
});

describe("security templates — all locales", () => {
  const CODE = "123456";
  const LINK = "https://lms.tapiz.site/auth/reset?token=abc123";

  test("2FA renders in every locale, in that locale's own words", () => {
    const bodies = new Map<EmailLocale, string>();

    for (const locale of LOCALES) {
      const html = twoFactorTemplate(CODE, "Tapiz LMS", locale);
      assertRenders(html, locale, "twoFactorTemplate");

      // The code and the app name are data — identical in every locale.
      assert.ok(html.includes(CODE), `${locale}: the code itself must appear`);
      assert.ok(html.includes("Tapiz LMS"), `${locale}: appName must appear`);

      const t = messagesFor(locale);
      assert.ok(html.includes(t.twoFactor.badge), `${locale}: badge not rendered`);
      assert.ok(html.includes(t.footer.notice), `${locale}: footer not localized`);

      bodies.set(locale, html);
    }

    // Four distinct languages, so four distinct documents. `sr` and `sr-Cyrl` differ by script.
    assert.equal(new Set(bodies.values()).size, LOCALES.length, "locales must not render identically");
  });

  test("2FA plaintext is localized too, not just the HTML", () => {
    for (const locale of LOCALES) {
      const text = twoFactorText(CODE, "Tapiz LMS", locale);
      assert.ok(text.includes(CODE));
      assert.ok(!text.includes("<"), `${locale}: plaintext must not carry markup`);
      assert.ok(text.includes(messagesFor(locale).twoFactor.textIgnore));
    }
  });

  test("a non-Serbian 2FA mail carries no Serbian copy", () => {
    // The specific failure this guards: a template that takes a locale but leaves some strings
    // hardcoded. `Poštovani` and `kod ističe` were literals in the pre-i18n version.
    for (const locale of ["en", "hu", "fr"] as const) {
      const html = twoFactorTemplate(CODE, "Tapiz", locale);
      assert.doesNotMatch(html, /Poštovani/, `${locale}: leftover Serbian greeting`);
      assert.doesNotMatch(html, /ističe za/, `${locale}: leftover Serbian expiry note`);
      assert.doesNotMatch(html, /Sva prava zadržana/, `${locale}: leftover Serbian footer`);
    }
  });

  test("password reset renders and keeps the link intact in every locale", () => {
    for (const locale of LOCALES) {
      const html = passwordResetTemplate(LINK, "Tapiz", null, locale);
      assertRenders(html, locale, "passwordResetTemplate");

      const hrefs = [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/gi)].map((m) => m[1]);
      assert.ok(hrefs.includes(LINK), `${locale}: the reset URL must survive as an anchor href`);
      // Button plus copy-paste fallback, in every locale.
      assert.equal(hrefs.filter((h) => h === LINK).length, 2, `${locale}: expected button + fallback`);
      assert.ok(html.includes(messagesFor(locale).common.linkFallback), `${locale}: fallback copy`);
    }
  });

  test("an invalid locale renders the Serbian mail rather than failing", () => {
    // The route resolves first, so this is what a bad `locale` on the wire actually produces.
    const viaBadValue = twoFactorTemplate(CODE, "Tapiz", resolveEmailLocale("klingon"));
    assert.equal(viaBadValue, twoFactorTemplate(CODE, "Tapiz", "sr"));
  });
});

describe("billing templates — all locales", () => {
  const data = {
    number: "2026-0042",
    buyerName: "Univerzitet u Novom Sadu",
    totalMinor: 125_050,
    currency: "RSD",
    dueDate: "2026-07-15T00:00:00.000Z",
    daysOverdue: 5,
    stage: 1,
  };

  test("invoice reminder renders in every locale at every stage", () => {
    for (const locale of LOCALES) {
      for (const stage of [1, 2, 3]) {
        const html = invoiceReminderTemplate({ ...data, stage }, "Tapiz", locale);
        assertRenders(html, locale, `invoiceReminderTemplate stage ${stage}`);

        const t = messagesFor(locale);
        const expected =
          stage === 1 ? t.invoiceReminder.stage1 : stage === 2 ? t.invoiceReminder.stage2 : t.invoiceReminder.stage3;
        assert.ok(html.includes(expected.badge), `${locale} stage ${stage}: wrong badge`);
        assert.ok(html.includes(expected.warning), `${locale} stage ${stage}: wrong warning`);
      }
    }
  });

  test("buyer name and invoice number are never translated", () => {
    for (const locale of LOCALES) {
      const html = invoiceReminderTemplate(data, "Tapiz", locale);
      assert.ok(html.includes(data.buyerName), `${locale}: buyer name must pass through verbatim`);
      assert.ok(html.includes(data.number), `${locale}: invoice number must pass through verbatim`);
    }
  });

  test("amounts follow each locale's number conventions", () => {
    // 1250.50 — the grouping and decimal separators differ, the currency code does not.
    const sr = formatMinorAmount(125_050, "RSD", "sr");
    const en = formatMinorAmount(125_050, "RSD", "en");
    const fr = formatMinorAmount(125_050, "RSD", "fr");

    for (const [locale, formatted] of [["sr", sr], ["en", en], ["fr", fr]] as const) {
      assert.ok(formatted.endsWith(" RSD"), `${locale}: currency code must be kept`);
    }
    assert.ok(sr.includes(","), "Serbian uses a comma as the decimal separator");
    assert.ok(en.includes("."), "English uses a dot as the decimal separator");
    assert.notEqual(sr, en, "sr and en must not format the same amount identically");
  });

  test("due dates are rendered per locale, never as the raw ISO string", () => {
    for (const locale of LOCALES) {
      const html = invoiceReminderTemplate(data, "Tapiz", locale);
      assert.ok(
        !html.includes("2026-07-15T00:00:00.000Z"),
        `${locale}: the raw ISO timestamp leaked into the mail`,
      );
      assert.ok(html.includes("2026"), `${locale}: the year should still be visible`);
    }
  });

  test("a missing due date degrades to a placeholder, not to 'Invalid Date'", () => {
    for (const locale of LOCALES) {
      for (const dueDate of [null, undefined, "not-a-date"]) {
        const html = invoiceReminderTemplate({ ...data, dueDate }, "Tapiz", locale);
        assert.doesNotMatch(html, /Invalid Date/, `${locale}: unparsed date leaked`);
        assert.doesNotMatch(html, /NaN/, `${locale}: NaN leaked`);
      }
    }
  });

  test("plaintext reminder is localized and markup-free", () => {
    for (const locale of LOCALES) {
      const text = invoiceReminderText(data, "Tapiz", locale);
      assert.ok(!text.includes("<"), `${locale}: plaintext must not carry markup`);
      assert.ok(text.includes(data.number));
    }
  });
});

describe("digest templates — all locales", () => {
  const subjects = [
    { subjectName: "Analiza 1", totalSessions: 1, avgAttendancePct: 78, studentsAtRiskCount: 1 },
    { subjectName: "Diskretna matematika", totalSessions: 5, avgAttendancePct: 45, studentsAtRiskCount: 22 },
  ];

  test("staff digest renders both cadences in every locale", () => {
    for (const locale of LOCALES) {
      for (const cadence of ["daily", "weekly"] as const) {
        const html = staffDigestTemplate(cadence, subjects, "Tapiz", null, locale);
        assertRenders(html, locale, `staffDigestTemplate ${cadence}`);

        const copy = messagesFor(locale).staffDigest[cadence];
        assert.ok(html.includes(copy.badge), `${locale} ${cadence}: badge`);
        assert.ok(html.includes(copy.intro), `${locale} ${cadence}: intro`);
        // Subject names are user data.
        assert.ok(html.includes("Analiza 1"), `${locale}: subject name must pass through`);
      }
    }
  });

  test("the old 'termin(a)' plural hedge is gone from every locale", () => {
    // Regression guard. The pre-i18n digests wrote `5 termin(a)` / `22 student(a)`, a construction
    // with no equivalent outside Serbian and unfinished-looking even inside it.
    for (const locale of LOCALES) {
      for (const cadence of ["daily", "weekly"] as const) {
        const html = staffDigestTemplate(cadence, subjects, "Tapiz", null, locale);
        assert.doesNotMatch(html, /\w+\(a\)/, `${locale} ${cadence}: parenthesised plural survived`);
      }
    }
  });

  test("plural forms follow each locale's own rules", () => {
    const t = messagesFor("sr");
    // Serbian: one / few / other. 1 -> dan, 3 -> dana, 5 -> dana, 21 -> dan.
    assert.equal(pluralize(1, t.common.days, "sr"), "1 dan");
    assert.equal(pluralize(3, t.common.days, "sr"), "3 dana");
    assert.equal(pluralize(21, t.common.days, "sr"), "21 dan");

    // English: the plain two-form split.
    const en = messagesFor("en");
    assert.equal(pluralize(1, en.common.days, "en"), "1 day");
    assert.equal(pluralize(2, en.common.days, "en"), "2 days");
    assert.equal(pluralize(21, en.common.days, "en"), "21 days");

    // Hungarian marks no plural after a numeral at all.
    const hu = messagesFor("hu");
    assert.equal(pluralize(1, hu.common.days, "hu"), "1 nap");
    assert.equal(pluralize(7, hu.common.days, "hu"), "7 nap");

    // French puts 0 and 1 in the same category.
    const fr = messagesFor("fr");
    assert.equal(pluralize(1, fr.common.days, "fr"), "1 jour");
    assert.equal(pluralize(2, fr.common.days, "fr"), "2 jours");
  });

  test("student digest renders in every locale, with deadlines and grades", () => {
    const deadlines = [
      { subjectName: "Analiza 1", title: "Kolokvijum 2", closesAt: "2026-08-01T21:59:00.000Z" },
    ];
    const grades = [
      { subjectName: "Analiza 1", columnName: "Kolokvijum 1", points: 18, maxPoints: 20 },
    ];

    for (const locale of LOCALES) {
      for (const cadence of ["daily", "weekly"] as const) {
        const html = studentDigestTemplate(cadence, "Ana", deadlines, grades, "Tapiz", null, locale);
        assertRenders(html, locale, `studentDigestTemplate ${cadence}`);

        const t = messagesFor(locale);
        assert.ok(html.includes(t.studentDigest.deadlinesHeading), `${locale}: deadlines heading`);
        assert.ok(html.includes(t.studentDigest.gradesHeading), `${locale}: grades heading`);
        // Student name, subject and assessment titles are user data.
        assert.ok(html.includes("Ana"), `${locale}: first name must pass through`);
        assert.ok(html.includes("Kolokvijum 2"), `${locale}: assessment title must pass through`);
        assert.ok(html.includes("18"), `${locale}: score must pass through`);
      }
    }
  });

  test("a digest with only deadlines, or only grades, omits the empty section cleanly", () => {
    const deadlines = [
      { subjectName: "Analiza 1", title: "Kolokvijum 2", closesAt: "2026-08-01T21:59:00.000Z" },
    ];

    for (const locale of LOCALES) {
      const t = messagesFor(locale);

      const onlyDeadlines = studentDigestTemplate("daily", "Ana", deadlines, [], "Tapiz", null, locale);
      assertRenders(onlyDeadlines, locale, "studentDigest deadlines-only");
      assert.ok(onlyDeadlines.includes(t.studentDigest.deadlinesHeading));
      assert.ok(
        !onlyDeadlines.includes(t.studentDigest.gradesHeading),
        `${locale}: an empty grades section must not render its heading`,
      );

      const onlyGrades = studentDigestTemplate(
        "daily",
        "Ana",
        [],
        [{ subjectName: "Analiza 1", columnName: "K1", points: 9, maxPoints: null }],
        "Tapiz",
        null,
        locale,
      );
      assertRenders(onlyGrades, locale, "studentDigest grades-only");
      assert.ok(!onlyGrades.includes(t.studentDigest.deadlinesHeading));
      assert.ok(onlyGrades.includes(t.studentDigest.gradesHeading));
    }
  });

  test("plaintext digest is localized and markup-free", () => {
    for (const locale of LOCALES) {
      const text = staffDigestText("weekly", subjects, locale);
      assert.ok(!text.includes("<"), `${locale}: plaintext must not carry markup`);
      assert.doesNotMatch(text, /\w+\(a\)/, `${locale}: parenthesised plural survived in plaintext`);
      assert.ok(text.includes("Analiza 1"));
    }
  });
});

describe("shared shell — all locales", () => {
  test("every mail keeps the Tapiz LMS mark and the minimal shell", () => {
    // The design must not vary by language: same logo, same single-card layout.
    for (const locale of LOCALES) {
      const html = twoFactorTemplate("123456", "Tapiz LMS", locale);
      assert.ok(html.includes('role="img" aria-label="Tapiz LMS"'), `${locale}: logo mark missing`);
      // Mail clients drop inline SVG and block remote images, so the mark is table cells.
      assert.doesNotMatch(html, /<svg|<img/, `${locale}: mark must not depend on SVG or images`);
      assert.ok(html.includes("background:#c6ff3d"), `${locale}: lime pill missing`);
      assert.doesNotMatch(html, /(?<![-\w])color:#c6ff3d/, `${locale}: lime is a fill, never a text colour`);
      assert.ok(html.includes(">Tapiz LMS</div>"), `${locale}: wordmark missing`);
    }
  });

  test("every footer names the owner and links to the website and support", () => {
    for (const locale of LOCALES) {
      const html = twoFactorTemplate("123456", "Tapiz LMS", locale);
      assert.ok(html.includes("Powered by Stative Software Solutions"), `${locale}: powered-by line`);
      assert.ok(html.includes('href="https://stative.nl"'), `${locale}: website link`);
      assert.ok(html.includes('href="mailto:support@stative.nl"'), `${locale}: support link`);
      assert.match(html, /© \d{4} (Danijel Jovanović|Данијел Јовановић) \(Stative Software Solutions\)/, locale);
      assert.doesNotMatch(html, /Tapiz Labs/, `${locale}: old brand`);
    }
  });

  test("a caller that sends no app name gets the product name", () => {
    assert.ok(twoFactorTemplate("123456").includes("Tapiz LMS"));
    assert.doesNotMatch(twoFactorTemplate("123456"), /Tapiz Labs/);
  });

  test("the footer year is the current one in every locale", () => {
    const year = String(new Date().getFullYear());
    for (const locale of LOCALES) {
      assert.ok(twoFactorTemplate("123456", "Tapiz", locale).includes(year));
    }
  });
});
