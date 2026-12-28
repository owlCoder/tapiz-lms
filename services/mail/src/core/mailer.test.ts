import test from "node:test";
import assert from "node:assert/strict";

import { getSmtpFrom } from "./mailer";

test("getSmtpFrom returns the bare address however SMTP_FROM is written", () => {
  const previous = process.env.SMTP_FROM;
  try {
    for (const value of [
      "support@stative.nl",
      " support@stative.nl ",
      '"support@stative.nl"',
      "Tapiz LMS <support@stative.nl>",
      '"Tapiz LMS" <support@stative.nl>',
      '"Tapiz LMS <support@stative.nl>"',
    ]) {
      process.env.SMTP_FROM = value;
      assert.equal(getSmtpFrom(), "support@stative.nl", value);
    }
  } finally {
    if (previous === undefined) delete process.env.SMTP_FROM;
    else process.env.SMTP_FROM = previous;
  }
});
