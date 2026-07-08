import { simpleParser } from "mailparser";
import sanitizeHtml from "sanitize-html";
import type { Account } from "../db/schema";
import { markReauthNeeded } from "./accountsService";
import {
  openImapConnection,
  closeImapConnection,
  classifyImapError,
  MailboxError,
} from "../core/imapConnection";

export interface MessageAttachmentMeta {
  index: number;
  filename: string;
  contentType: string;
  size: number;
}

export interface MessageBodyResult {
  html?: string;
  text?: string;
  attachments: MessageAttachmentMeta[];
}

/**
 * Sanitization allowlist: safe formatting/structure tags only. No scripts,
 * iframes, forms, or event-handler attributes — this HTML is rendered
 * directly in the LMS web UI (agent 3), so this is the only XSS boundary
 * for email content.
 */
const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "a", "b", "i", "em", "strong", "u", "s", "strike", "p", "br", "hr",
    "ul", "ol", "li", "blockquote", "pre", "code", "span", "div",
    "table", "thead", "tbody", "tfoot", "tr", "td", "th",
    "h1", "h2", "h3", "h4", "h5", "h6", "img", "font",
  ],
  allowedAttributes: {
    a: ["href", "title", "target", "rel"],
    img: ["src", "alt", "width", "height"],
    font: ["color", "size", "face"],
    td: ["colspan", "rowspan", "align", "valign"],
    th: ["colspan", "rowspan", "align", "valign"],
    "*": ["style"],
  },
  allowedSchemes: ["http", "https", "mailto", "cid", "data"],
  allowedSchemesByTag: {
    img: ["http", "https", "cid", "data"],
  },
  transformTags: {
    a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer", target: "_blank" }),
  },
  disallowedTagsMode: "discard",
};

async function fetchRawSource(
  account: Account,
  folderPath: string,
  uid: number,
): Promise<Buffer> {
  let client;
  try {
    client = await openImapConnection(account);
  } catch (err) {
    const reason = classifyImapError(err);
    if (reason === "AUTH_FAILED") {
      await markReauthNeeded(account.id);
    }
    throw new MailboxError(reason);
  }

  try {
    const lock = await client.getMailboxLock(folderPath);
    try {
      const fetched = await client.fetchOne(String(uid), { source: true }, { uid: true });
      if (!fetched || !fetched.source) {
        throw new MailboxError("NOT_FOUND", "Message not found");
      }
      return fetched.source;
    } finally {
      lock.release();
    }
  } catch (err) {
    if (err instanceof MailboxError) throw err;
    throw new MailboxError(classifyImapError(err));
  } finally {
    await closeImapConnection(client);
  }
}

/** Fetches the full message source live from IMAP, parses it, sanitizes HTML. */
export async function getMessageBody(
  account: Account,
  folderPath: string,
  uid: number,
): Promise<MessageBodyResult> {
  const source = await fetchRawSource(account, folderPath, uid);
  const parsed = await simpleParser(source);

  return {
    html: parsed.html ? sanitizeHtml(parsed.html, SANITIZE_OPTIONS) : undefined,
    text: parsed.text,
    attachments: parsed.attachments.map((att, index) => ({
      index,
      filename: att.filename ?? `attachment-${index}`,
      contentType: att.contentType,
      size: att.size,
    })),
  };
}

export interface MessageAttachmentContent {
  filename: string;
  contentType: string;
  content: Buffer;
}

/** Fetches the full message live, extracts one attachment's binary content by index. */
export async function getMessageAttachment(
  account: Account,
  folderPath: string,
  uid: number,
  index: number,
): Promise<MessageAttachmentContent> {
  const source = await fetchRawSource(account, folderPath, uid);
  const parsed = await simpleParser(source);

  const attachment = parsed.attachments[index];
  if (!attachment) {
    throw new MailboxError("NOT_FOUND", "Attachment not found");
  }

  return {
    filename: attachment.filename ?? `attachment-${index}`,
    contentType: attachment.contentType,
    content: attachment.content,
  };
}
