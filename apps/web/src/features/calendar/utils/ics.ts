// RFC 5545 (iCalendar) generator. No external dependencies: all dates are
// converted to UTC and emitted with a trailing "Z". Output uses CRLF line
// endings and 75-octet line folding as required by the spec.

const CRLF = "\r\n";
const PRODID = "-//Tapiz//Calendar Export//EN";

/**
 * Typed input for a single calendar event. Decoupled from the app's session
 * models so the generator stays pure and reusable.
 */
export interface CalendarExportSession {
  /** Stable identifier; used to build a deterministic UID. */
  id: string | number;
  /** Event title (maps to SUMMARY). */
  title: string;
  /** Optional category/type appended to the description. */
  type?: string;
  /** Event start. Accepts a Date or any value parseable by `new Date()`. */
  start: string | number | Date;
  /** Event end. When omitted, defaults to `start` + `defaultDurationMinutes`. */
  end?: string | number | Date;
  /** Optional physical/virtual location (maps to LOCATION). */
  location?: string;
  /** Optional free-text description (maps to DESCRIPTION). */
  description?: string;
}

export interface IcsOptions {
  /** Stable domain used to suffix UIDs. Defaults to "tapiz". */
  uidDomain?: string;
  /** Fallback duration when an event has no end. Defaults to 60 minutes. */
  defaultDurationMinutes?: number;
  /** DTSTAMP value (mainly for deterministic tests). Defaults to "now". */
  now?: Date;
}

/** Escapes TEXT values per RFC 5545 §3.3.11 (backslash, semicolon, comma, newline). */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

/** Formats a date as a UTC iCalendar timestamp, e.g. 20260602T101500Z. */
export function formatIcsDateUtc(input: string | number | Date): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid date for ICS export: ${String(input)}`);
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

/**
 * Folds a content line so no line exceeds 75 octets (RFC 5545 §3.1).
 * Continuation lines are prefixed with a single space. Folding is performed on
 * octet boundaries to avoid splitting multi-byte UTF-8 sequences.
 */
export function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;

  const chars = Array.from(line); // split by code point, not UTF-16 unit
  const segments: string[] = [];
  let current = "";
  let currentBytes = 0;
  let limit = 75; // first line: 75 octets; continuation lines: 74 (1 for leading space)

  for (const ch of chars) {
    const chBytes = encoder.encode(ch).length;
    if (currentBytes + chBytes > limit) {
      segments.push(current);
      current = ch;
      currentBytes = chBytes;
      limit = 74;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }
  if (current.length > 0) segments.push(current);

  return segments.map((seg, i) => (i === 0 ? seg : ` ${seg}`)).join(CRLF);
}

function buildDescription(session: CalendarExportSession): string | undefined {
  const parts: string[] = [];
  if (session.description) parts.push(session.description);
  if (session.type) parts.push(session.type);
  if (parts.length === 0) return undefined;
  return parts.join("\n");
}

function buildEvent(
  session: CalendarExportSession,
  options: Required<Pick<IcsOptions, "uidDomain" | "defaultDurationMinutes">> & { dtstamp: string },
): string[] {
  const start = session.start instanceof Date ? session.start : new Date(session.start);
  if (Number.isNaN(start.getTime())) {
    throw new Error(`Invalid start date for session ${String(session.id)}`);
  }
  const end =
    session.end != null
      ? session.end instanceof Date
        ? session.end
        : new Date(session.end)
      : new Date(start.getTime() + options.defaultDurationMinutes * 60_000);

  const description = buildDescription(session);

  const lines = [
    "BEGIN:VEVENT",
    `UID:${escapeIcsText(String(session.id))}@${options.uidDomain}`,
    `DTSTAMP:${options.dtstamp}`,
    `DTSTART:${formatIcsDateUtc(start)}`,
    `DTEND:${formatIcsDateUtc(end)}`,
    `SUMMARY:${escapeIcsText(session.title)}`,
  ];
  if (session.location) lines.push(`LOCATION:${escapeIcsText(session.location)}`);
  if (description) lines.push(`DESCRIPTION:${escapeIcsText(description)}`);
  lines.push("END:VEVENT");
  return lines;
}

/**
 * Builds a complete VCALENDAR document from a list of sessions.
 * Returns a CRLF-delimited, line-folded string ready to be written to a .ics file.
 */
export function generateIcsCalendar(
  sessions: CalendarExportSession[],
  options: IcsOptions = {},
): string {
  const uidDomain = options.uidDomain ?? "tapiz";
  const defaultDurationMinutes = options.defaultDurationMinutes ?? 60;
  const dtstamp = formatIcsDateUtc(options.now ?? new Date());

  const rawLines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:${PRODID}`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];

  for (const session of sessions) {
    rawLines.push(...buildEvent(session, { uidDomain, defaultDurationMinutes, dtstamp }));
  }

  rawLines.push("END:VCALENDAR");

  // Fold each line, then join with CRLF. A trailing CRLF terminates the file.
  return rawLines.map(foldIcsLine).join(CRLF) + CRLF;
}
