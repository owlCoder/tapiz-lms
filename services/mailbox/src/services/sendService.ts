// eslint-disable-next-line @typescript-eslint/no-var-requires -- nodemailer's own internal MIME builder,
// used the same way nodemailer uses it for its own transports; no stable public export exists for it.
const MailComposer = require("nodemailer/lib/mail-composer") as new (mail: Record<string, unknown>) => {
  compile(): { build(callback: (err: Error | null, message: Buffer) => void): void };
};
import type { Account } from "../db/schema";
import { markReauthNeeded } from "./accountsService";
import {
  openSmtpTransport,
  openImapConnection,
  closeImapConnection,
  findSpecialFolder,
  classifyImapError,
  MailboxError,
} from "../core/imapConnection";
import type { SendMessageInput } from "../models/sendSchemas";

export interface SendResult {
  success: true;
  messageId: string;
}

function buildMime(account: Account, input: SendMessageInput): Promise<Buffer> {
  const composer = new MailComposer({
    from: account.email,
    to: input.to,
    cc: input.cc,
    bcc: input.bcc,
    subject: input.subject,
    html: input.html,
    text: input.text,
    inReplyTo: input.inReplyTo,
    references: input.references,
    attachments: input.attachments?.map((a) => ({
      filename: a.filename,
      contentType: a.contentType,
      content: Buffer.from(a.contentBase64, "base64"),
    })),
  });

  return new Promise((resolve, reject) => {
    composer.compile().build((err, message) => {
      if (err) reject(err);
      else resolve(message);
    });
  });
}

/**
 * Appends a copy of the just-sent message into the account's Sent folder —
 * plain SMTP delivery never does this itself, same reasoning as Tapiz Mail's
 * `ImapClient.appendToSentFolder`. Best-effort: the message has already been
 * sent successfully at this point, so a failure here is logged away rather
 * than surfaced as a send failure — the user's email went out either way.
 */
async function appendToSentFolder(account: Account, mime: Buffer): Promise<void> {
  let client;
  try {
    client = await openImapConnection(account);
  } catch {
    return;
  }

  try {
    const sentPath = await findSpecialFolder(client, "\\Sent", ["sent", "sent items", "sent mail"]);
    if (!sentPath) return;
    await client.append(sentPath, mime, ["\\Seen"]);
  } catch {
    // Best-effort — see doc comment above.
  } finally {
    await closeImapConnection(client);
  }
}

/**
 * Sends a message via nodemailer using its normal structured-fields path
 * (unchanged from before — nodemailer resolves the SMTP envelope from these
 * fields itself), then separately builds the same message as MIME to append
 * a copy into the account's Sent folder. Building MIME twice (once implicitly
 * inside sendMail, once explicitly here) is deliberate: it keeps the
 * already-working send path untouched and isolates the new Sent-folder
 * behavior so a bug in it can never affect whether the email goes out.
 */
export async function sendMessage(
  account: Account,
  input: SendMessageInput,
): Promise<SendResult> {
  const transporter = await openSmtpTransport(account);

  try {
    const mailOptions = {
      from: account.email,
      to: input.to,
      cc: input.cc,
      bcc: input.bcc,
      subject: input.subject,
      html: input.html,
      text: input.text,
      inReplyTo: input.inReplyTo,
      references: input.references,
      attachments: input.attachments?.map((a) => ({
        filename: a.filename,
        contentType: a.contentType,
        content: Buffer.from(a.contentBase64, "base64"),
      })),
    };

    const info = await transporter.sendMail(mailOptions);

    try {
      const mime = await buildMime(account, input);
      await appendToSentFolder(account, mime);
    } catch {
      // Best-effort — the email already went out successfully above, so a
      // failure while building/appending the Sent-folder copy must never
      // surface as a send failure.
    }

    return { success: true, messageId: info.messageId };
  } catch (err) {
    const reason = classifyImapError(err);
    if (reason === "AUTH_FAILED") {
      await markReauthNeeded(account.id);
    }
    throw new MailboxError(reason);
  } finally {
    transporter.close();
  }
}
