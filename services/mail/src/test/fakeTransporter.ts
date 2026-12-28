/**
 * Test-only SMTP stand-in.
 *
 * The routes reach SMTP through `getTransporter()` in `src/core/mailer.ts`, so that single module is
 * what the route tests replace (via `node:test`'s `mock.module`). Nothing here opens a socket: the
 * suite must never touch a real relay.
 *
 * Not imported by any production code path — `src/test/` exists only for the suite.
 */

export interface SentMessage {
  from?: string;
  to?: string;
  subject?: string;
  html?: string;
  text?: string;
}

export interface FakeTransporter {
  /** Every message the route handed over, in send order. */
  readonly sent: SentMessage[];
  /** Addresses the fake was asked to send to, including the ones it rejected. */
  readonly attempted: string[];
  sendMail(options: SentMessage): Promise<{ messageId: string }>;
}

export interface FakeTransporterOptions {
  /**
   * Recipient addresses that must fail. Lets a test assert that one bad address does not abort the
   * rest of the batch.
   */
  failFor?: string[];
  /** Error thrown for a failing recipient. Defaults to a generic SMTP-shaped rejection. */
  error?: unknown;
}

export function createFakeTransporter(options: FakeTransporterOptions = {}): FakeTransporter {
  const failFor = new Set(options.failFor ?? []);
  const sent: SentMessage[] = [];
  const attempted: string[] = [];

  return {
    sent,
    attempted,
    async sendMail(message) {
      attempted.push(message.to ?? "");
      if (message.to && failFor.has(message.to)) {
        throw options.error ?? Object.assign(new Error("Mailbox unavailable"), { code: "EENVELOPE" });
      }
      sent.push(message);
      return { messageId: `fake-${attempted.length}@test` };
    },
  };
}

/**
 * A stable transporter that forwards every send to whichever fake is current.
 *
 * `mock.module` is applied once per file, but each test wants a fresh recorder. This indirection
 * lets the mock stay fixed while `getCurrent` swaps the fake underneath it between tests.
 */
export function delegatingTransporter(getCurrent: () => FakeTransporter): FakeTransporter {
  return {
    get sent() {
      return getCurrent().sent;
    },
    get attempted() {
      return getCurrent().attempted;
    },
    sendMail(message: SentMessage) {
      return getCurrent().sendMail(message);
    },
  };
}

/**
 * Builds the `namedExports` replacement for `src/core/mailer.ts`. Both exports must be provided:
 * `mock.module` replaces the whole module, so any export left out would be undefined at the call
 * site rather than falling through to the real implementation.
 */
export function mailerMock(transporter: FakeTransporter) {
  return {
    namedExports: {
      getTransporter: () => transporter,
      getSmtpFrom: () => "no-reply@test.invalid",
    },
  };
}

/** Convenience for building a JSON POST the way Hono's `request()` helper expects it. */
export function jsonPost(body: unknown): RequestInit {
  return {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  };
}
