// Minimal dependency-free iCalendar (RFC 5545) generator for worker calendar feeds.
//
// Recurring shifts are emitted as individual events (no RRULE) on purpose: one-off
// changes (moved, cancelled, reassigned) stay exact in every calendar app, none of
// which handle RECURRENCE-ID overrides consistently.
//
// Site access notes (keys, alarm codes) must never reach a calendar: shiftToEvent
// does not accept them.

import type { Shift } from "@/server/types";

export type CalendarEvent = {
  uid: string;
  /** UTC ISO string. */
  startsAt: string;
  /** UTC ISO string. */
  endsAt: string;
  title: string;
  location?: string | null;
  description?: string | null;
  url?: string | null;
  status?: "CONFIRMED" | "CANCELLED";
  sequence?: number;
  /** UTC ISO string. */
  updatedAt: string;
};

const CRLF = "\r\n";
const encoder = new TextEncoder();

/** Escapes TEXT values: backslash, semicolon, comma and newlines. */
function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

/** UTC date-time as YYYYMMDDTHHMMSSZ. */
function utc(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

/** Folds a content line at 75 octets without splitting a UTF-8 character. */
function fold(line: string): string {
  if (encoder.encode(line).length <= 75) return line;
  const out: string[] = [];
  let current = "";
  let size = 0;
  let limit = 75;
  for (const ch of line) {
    const n = encoder.encode(ch).length;
    if (size + n > limit) {
      out.push(current);
      current = "";
      size = 0;
      limit = 74; // continuation lines start with one space
    }
    current += ch;
    size += n;
  }
  out.push(current);
  return out.join(CRLF + " ");
}

export function buildCalendar(opts: { name: string; events: CalendarEvent[]; now?: Date }): string {
  const stamp = utc(opts.now ?? new Date());
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Velto//Schedule//PT",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(opts.name)}`,
    "X-WR-TIMEZONE:Europe/Lisbon",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
  ];
  for (const e of opts.events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${escapeText(e.uid)}`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${utc(e.startsAt)}`,
      `DTEND:${utc(e.endsAt)}`,
      `SUMMARY:${escapeText(e.title)}`,
    );
    if (e.location) lines.push(`LOCATION:${escapeText(e.location)}`);
    if (e.description) lines.push(`DESCRIPTION:${escapeText(e.description)}`);
    if (e.url) lines.push(`URL:${e.url}`);
    lines.push(
      `STATUS:${e.status ?? "CONFIRMED"}`,
      `SEQUENCE:${e.sequence ?? 0}`,
      `LAST-MODIFIED:${utc(e.updatedAt)}`,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join(CRLF) + CRLF;
}

export function shiftToEvent(
  shift: Shift,
  site: { name: string; address: string },
  opts: { baseUrl: string; checklist?: string[] },
): CalendarEvent {
  const link = `${opts.baseUrl.replace(/\/+$/, "")}/w`;
  const parts: string[] = [];
  if (shift.note) parts.push(shift.note);
  if (opts.checklist && opts.checklist.length > 0) {
    parts.push(["Tarefas:", ...opts.checklist.map((t) => `- ${t}`)].join("\n"));
  }
  parts.push(link);
  return {
    uid: `${shift.id}@velto`,
    startsAt: shift.startsAt,
    endsAt: shift.endsAt,
    title: site.name,
    location: site.address,
    description: parts.join("\n\n"),
    url: link,
    status: shift.cancelledAt ? "CANCELLED" : "CONFIRMED",
    sequence: 0,
    updatedAt: shift.updatedAt,
  };
}
