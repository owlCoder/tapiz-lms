import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { studentCredentialsTemplate, studentCredentialsText } from "./studentCredentialsTemplate.js";

/**
 * Deliberately long and query-heavy, like a real one-time token link — this is the shape that used
 * to get truncated or line-wrapped into uselessness.
 */
const LINK =
  "https://tapizlms.stative.nl/auth/set-password?token=eyJhbGciOiJIUzI1NiJ9.abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJKLMNOP&uid=91827364-5abc-4def-8901-234567890abc";

const LOGIN_URL = "https://tapizlms.stative.nl/login";

const credentials = {
  firstName: "Ana",
  email: "ana.anic@student.example.ac.rs",
  setPasswordLink: LINK,
};

/** Every anchor href in the rendered document. */
function anchorHrefs(html: string): string[] {
  return [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/gi)].map((m) => m[1]);
}

describe("studentCredentialsTemplate (HTML)", () => {
  const html = studentCredentialsTemplate(credentials, LOGIN_URL, "Fakultet tehničkih nauka", "Tapiz");

  test("renders the set-password link as an anchor href, intact", () => {
    const hrefs = anchorHrefs(html);
    assert.ok(
      hrefs.includes(LINK),
      "the full set-password URL must appear as an anchor href, not truncated or escaped away",
    );
  });

  test("renders the link as a button and repeats it as a copy-paste fallback", () => {
    // The button carries the label; the fallback block repeats the raw URL for clients that strip
    // styled anchors. Both point at the same place.
    assert.ok(html.includes("Postavite lozinku"), "expected the button label");
    assert.ok(
      html.includes("kopirajte sledeći link"),
      "expected the copy-paste fallback block",
    );

    const linkHrefCount = anchorHrefs(html).filter((href) => href === LINK).length;
    assert.equal(linkHrefCount, 2, "expected the link in both the button and the fallback");
  });

  test("includes the student's username and greeting", () => {
    assert.ok(html.includes(credentials.email));
    assert.ok(html.includes("Poštovani/a Ana,"));
  });

  test("links back to the login page for the expiry path", () => {
    assert.ok(anchorHrefs(html).includes(LOGIN_URL));
  });

  test("names the faculty when one is given, and the generic institution when not", () => {
    assert.ok(html.includes("Fakultet tehničkih nauka"));

    const withoutFaculty = studentCredentialsTemplate(credentials, LOGIN_URL, null, "Tapiz");
    assert.ok(withoutFaculty.includes("Vaša ustanova"));
    assert.ok(!withoutFaculty.includes("Fakultet tehničkih nauka"));
  });

  /**
   * Regression guard. The link used to arrive under the legacy `temporaryPassword` key and was
   * rendered with a "privremena lozinka" label, so students were told a URL was their password.
   * The wording must never come back, in either rendering.
   */
  test("never presents the link as a temporary password", () => {
    const text = studentCredentialsText(credentials, LOGIN_URL, "Fakultet tehničkih nauka", "Tapiz");

    for (const [label, rendered] of [["HTML", html], ["text", text]] as const) {
      assert.doesNotMatch(
        rendered,
        /privremen\w*\s+lozink\w*/i,
        `${label} output must not label the set-password link as a temporary password`,
      );
      assert.doesNotMatch(
        rendered,
        /temporary\s+password/i,
        `${label} output must not label the set-password link as a temporary password`,
      );
    }
  });
});

describe("studentCredentialsText (plaintext)", () => {
  const text = studentCredentialsText(credentials, LOGIN_URL, "Fakultet tehničkih nauka", "Tapiz");

  test("puts the set-password link on a line of its own", () => {
    const lines = text.split("\n");
    assert.ok(
      lines.includes(LINK),
      "the URL must occupy its own line so mail clients autolink it without swallowing punctuation",
    );
  });

  test("introduces the link before printing it", () => {
    const lines = text.split("\n");
    const linkIndex = lines.indexOf(LINK);
    assert.ok(linkIndex > 0);
    assert.ok(
      lines[linkIndex - 1].includes("Otvorite sledeći link:"),
      "the bare URL must be preceded by the sentence that explains it",
    );
  });

  test("includes the username and the login URL", () => {
    assert.ok(text.includes(`Korisničko ime: ${credentials.email}`));
    assert.ok(text.includes(LOGIN_URL));
  });
});
