// Unit tests for the ICS generator. Runs under the repo's vitest runner.
import { describe, it } from "vitest";
import assert from "node:assert/strict";
import {
  generateIcsCalendar,
  escapeIcsText,
  formatIcsDateUtc,
  foldIcsLine,
  type CalendarExportSession,
} from "./ics";

const FIXED_NOW = new Date("2026-06-02T09:00:00Z");

function lines(ics: string): string[] {
  return ics.split("\r\n");
}

describe("formatIcsDateUtc", () => {
  it("formats a date as a UTC iCalendar timestamp with trailing Z", () => {
    assert.equal(formatIcsDateUtc("2026-06-02T10:15:00Z"), "20260602T101500Z");
  });

  it("converts a non-UTC offset to UTC", () => {
    // 2026-06-02T12:00:00+02:00 === 10:00:00 UTC
    assert.equal(formatIcsDateUtc("2026-06-02T12:00:00+02:00"), "20260602T100000Z");
  });

  it("throws on an invalid date", () => {
    assert.throws(() => formatIcsDateUtc("not-a-date"));
  });
});

describe("escapeIcsText", () => {
  it("escapes backslashes, semicolons, commas and newlines", () => {
    assert.equal(
      escapeIcsText("a\\b;c,d\ne"),
      "a\\\\b\\;c\\,d\\ne",
    );
  });

  it("normalizes CRLF and CR to escaped newlines", () => {
    assert.equal(escapeIcsText("a\r\nb\rc"), "a\\nb\\nc");
  });
});

describe("foldIcsLine", () => {
  it("leaves short lines untouched", () => {
    assert.equal(foldIcsLine("SUMMARY:short"), "SUMMARY:short");
  });

  it("folds lines longer than 75 octets with a leading space on continuation", () => {
    const long = "SUMMARY:" + "x".repeat(120);
    const folded = foldIcsLine(long);
    const parts = folded.split("\r\n");
    assert.ok(parts.length > 1, "expected the line to be folded");
    // First physical line must be <= 75 octets.
    assert.ok(new TextEncoder().encode(parts[0]).length <= 75);
    // Continuation lines start with a single space and stay within the limit.
    for (const part of parts.slice(1)) {
      assert.equal(part[0], " ");
      assert.ok(new TextEncoder().encode(part).length <= 75);
    }
    // Unfolding (strip CRLF + leading space) restores the original content.
    const unfolded = parts.map((p, i) => (i === 0 ? p : p.slice(1))).join("");
    assert.equal(unfolded, long);
  });
});

describe("generateIcsCalendar", () => {
  const sample: CalendarExportSession[] = [
    {
      id: 1,
      title: "Math Lecture",
      type: "Predavanja",
      start: "2026-06-02T10:00:00Z",
      end: "2026-06-02T11:30:00Z",
      location: "Room 101",
      description: "Bring, your; laptop\nand notes",
    },
  ];

  it("produces a well-formed VCALENDAR envelope with CRLF and trailing CRLF", () => {
    const ics = generateIcsCalendar(sample, { now: FIXED_NOW });
    assert.ok(ics.endsWith("\r\n"));
    const l = lines(ics);
    assert.equal(l[0], "BEGIN:VCALENDAR");
    assert.ok(l.includes("VERSION:2.0"));
    assert.ok(l.includes("PRODID:-//Tapiz//Calendar Export//EN"));
    assert.ok(l.includes("CALSCALE:GREGORIAN"));
    // last non-empty line is END:VCALENDAR
    assert.equal(l.filter(Boolean).at(-1), "END:VCALENDAR");
  });

  it("emits one VEVENT per session with UTC DTSTART/DTEND and stable UID", () => {
    const ics = generateIcsCalendar(sample, { now: FIXED_NOW });
    const l = lines(ics);
    assert.equal(l.filter((x) => x === "BEGIN:VEVENT").length, 1);
    assert.ok(l.includes("UID:1@tapiz"));
    assert.ok(l.includes("DTSTAMP:20260602T090000Z"));
    assert.ok(l.includes("DTSTART:20260602T100000Z"));
    assert.ok(l.includes("DTEND:20260602T113000Z"));
    assert.ok(l.includes("SUMMARY:Math Lecture"));
    assert.ok(l.includes("LOCATION:Room 101"));
  });

  it("escapes special characters and appends type to the description", () => {
    const ics = generateIcsCalendar(sample, { now: FIXED_NOW });
    assert.ok(
      ics.includes("DESCRIPTION:Bring\\, your\\; laptop\\nand notes\\nPredavanja"),
      "description should be escaped and include the session type",
    );
  });

  it("defaults the end to start + 60 minutes when no end is given", () => {
    const ics = generateIcsCalendar(
      [{ id: 7, title: "Lab", start: "2026-06-02T08:00:00Z" }],
      { now: FIXED_NOW },
    );
    const l = lines(ics);
    assert.ok(l.includes("DTSTART:20260602T080000Z"));
    assert.ok(l.includes("DTEND:20260602T090000Z"));
  });

  it("respects a custom defaultDurationMinutes and uidDomain", () => {
    const ics = generateIcsCalendar(
      [{ id: 9, title: "X", start: "2026-06-02T08:00:00Z" }],
      { now: FIXED_NOW, defaultDurationMinutes: 30, uidDomain: "example.com" },
    );
    const l = lines(ics);
    assert.ok(l.includes("DTEND:20260602T083000Z"));
    assert.ok(l.includes("UID:9@example.com"));
  });

  it("handles multiple events", () => {
    const ics = generateIcsCalendar(
      [
        { id: 1, title: "A", start: "2026-06-02T08:00:00Z" },
        { id: 2, title: "B", start: "2026-06-03T08:00:00Z" },
        { id: 3, title: "C", start: "2026-06-04T08:00:00Z" },
      ],
      { now: FIXED_NOW },
    );
    const l = lines(ics);
    assert.equal(l.filter((x) => x === "BEGIN:VEVENT").length, 3);
    assert.equal(l.filter((x) => x === "END:VEVENT").length, 3);
  });

  it("produces a valid empty calendar (no events)", () => {
    const ics = generateIcsCalendar([], { now: FIXED_NOW });
    const l = lines(ics);
    assert.equal(l.filter((x) => x === "BEGIN:VEVENT").length, 0);
    assert.equal(l[0], "BEGIN:VCALENDAR");
    assert.equal(l.filter(Boolean).at(-1), "END:VCALENDAR");
  });

  it("omits optional LOCATION/DESCRIPTION when absent", () => {
    const ics = generateIcsCalendar(
      [{ id: 5, title: "Plain", start: "2026-06-02T08:00:00Z" }],
      { now: FIXED_NOW },
    );
    assert.ok(!ics.includes("LOCATION:"));
    assert.ok(!ics.includes("DESCRIPTION:"));
  });
});
