// Domain types for the owner app. Mirrors the spec data model; Drizzle schema (M0) will replace these.

export type Id = string;

export type Client = {
  id: Id;
  companyId: Id;
  name: string;
  nif: string | null;
  contact: string | null;
};

export type Site = {
  id: Id;
  companyId: Id;
  clientId: Id;
  name: string;
  address: string;
  /** Contracted cleaning hours per month for this site. */
  contractHoursMonth: number;
  /** Key, alarm code, contact. Encrypted per field in the real DB. */
  accessNotes: string | null;
  /** Token printed in the QR poster URL. Rotating it invalidates old posters. */
  qrToken: string;
  archivedAt: string | null;
};

export type ChecklistItem = {
  id: Id;
  companyId: Id;
  siteId: Id;
  zone: string;
  task: string;
  photoRequired: boolean;
  position: number;
};

/** ISO weekday: 1 = Monday … 7 = Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type WorkerLanguage = "pt-PT" | "en";

export type InviteStatus = "not_sent" | "sent" | "joined";

export type Worker = {
  id: Id;
  companyId: Id;
  name: string;
  /** E.164. Visible to the owner only. */
  phone: string;
  language: WorkerLanguage;
  contractHoursWeek: number;
  availability: Weekday[];
  inviteStatus: InviteStatus;
  /** Where messages go. SMS is also the fallback when WhatsApp fails. */
  channel: MessageChannel;
  /** Agreed to get urgent replacement offers, also during quiet hours. */
  replacementOptIn: boolean;
  /** Secret for the worker's calendar feed URL. Rotating it breaks old subscriptions. */
  calendarToken: string;
  archivedAt: string | null;
};

/** One planned occurrence of work. Times are UTC; `date` is the local planning date (company tz). */
export type Shift = {
  id: Id;
  companyId: Id;
  siteId: Id;
  /** null = uncovered (needs a worker). */
  workerId: Id | null;
  date: string;
  /** Local "HH:MM", kept for display and editing. */
  start: string;
  end: string;
  startsAt: string;
  endsAt: string;
  note: string | null;
  /** Generated from a recurrence rule, if any. */
  ruleId: Id | null;
  cancelledAt: string | null;
  /** Last time the owner published this shift; null = never published. */
  publishedAt: string | null;
  /** Worker who was told about the published version (to warn them when it moves away). */
  publishedWorkerId: Id | null;
  updatedAt: string;
};

export type RecurrenceRule = {
  id: Id;
  companyId: Id;
  siteId: Id;
  workerId: Id | null;
  weekdays: Weekday[];
  start: string;
  end: string;
  validFrom: string;
  validTo: string | null;
};

/** Publish state of a week (Monday's local date). */
export type ScheduleWeek = {
  companyId: Id;
  weekStart: string;
  publishedAt: string;
};

/** One-time join link for a worker. Only the token hash is stored. */
export type WorkerInvite = {
  id: Id;
  companyId: Id;
  workerId: Id;
  tokenHash: string;
  expiresAt: string;
  usedAt: string | null;
};

/** A worker's trusted phone (90 days). Only the cookie token hash is stored. */
export type DeviceSession = {
  id: Id;
  companyId: Id;
  workerId: Id;
  tokenHash: string;
  createdAt: string;
  expiresAt: string;
  lastSeenAt: string;
};

export type Consent = {
  id: Id;
  companyId: Id;
  workerId: Id;
  noticeVersion: string;
  language: WorkerLanguage;
  acceptedAt: string;
};

/** Append-only. A correction is a new event with `corrects`, `reason` and `actor` (CLAUDE.md rule 2). */
export type ClockEvent = {
  id: Id;
  companyId: Id;
  workerId: Id;
  shiftId: Id | null;
  siteId: Id;
  type: "in" | "out";
  method: "qr" | "owner";
  deviceTime: string | null;
  /** When the server recorded this row. Never changes. */
  serverTime: string;
  /** The instant this event counts as. Equal to serverTime for scans; set by the owner for corrections. */
  effectiveTime: string;
  offline: boolean;
  corrects: Id | null;
  reason: string | null;
  /** "worker:<id>" or "owner:<id>". */
  actor: string;
};

export type Photo = {
  id: Id;
  companyId: Id;
  mime: "image/jpeg" | "image/png" | "image/webp";
  /** Metadata (EXIF/GPS) already stripped. */
  bytes: Uint8Array;
  createdAt: string;
};

export type TaskCompletion = {
  id: Id;
  companyId: Id;
  shiftId: Id;
  checklistItemId: Id;
  workerId: Id;
  doneAt: string;
  photoId: Id | null;
};

export type Issue = {
  id: Id;
  companyId: Id;
  siteId: Id;
  shiftId: Id | null;
  workerId: Id;
  text: string;
  photoId: Id | null;
  status: "open" | "resolved";
  createdAt: string;
  resolvedAt: string | null;
};

export type MessageChannel = "whatsapp" | "sms";

export type MessageKind =
  "invite" | "schedule_published" | "schedule_changed" | "shift_reminder" | "replacement_offer" | "replacement_taken";

export type MessageStatus = "queued" | "sent" | "failed";

/** Outbox row. One per message to one worker. The body never includes access notes. */
export type Message = {
  id: Id;
  companyId: Id;
  workerId: Id;
  kind: MessageKind;
  channel: MessageChannel;
  body: string;
  status: MessageStatus;
  createdAt: string;
  /** Not sent before this instant (quiet hours). */
  sendAfter: string;
  sentAt: string | null;
  providerId: string | null;
  error: string | null;
  /** Same key twice = one message (e.g. one reminder per worker per day). */
  dedupeKey: string | null;
};

export type CompanySettings = {
  companyId: Id;
  name: string;
  timezone: string;
  /** Local "HH:MM". No messages inside this window except urgent replacement offers to opted-in workers. */
  quietStart: string;
  quietEnd: string;
  /** Local "HH:MM" the day before a shift. */
  reminderTime: string;
  smsFallback: boolean;
  lateThresholdMin: number;
};

export type AbsenceReason = "sick" | "family" | "transport" | "other";

/** A worker can't do one shift. The shift becomes uncovered; the record stays for month end. */
export type Absence = {
  id: Id;
  companyId: Id;
  workerId: Id;
  shiftId: Id;
  reason: AbsenceReason;
  note: string | null;
  /** "worker:<id>" when reported from the phone, "owner:<id>" when entered in the office. */
  actor: string;
  createdAt: string;
};

export type OfferStatus = "pending" | "accepted" | "declined" | "too_late";

/** Replacement offer for one uncovered shift to one worker. The first yes takes the shift. */
export type ReplacementOffer = {
  id: Id;
  companyId: Id;
  shiftId: Id;
  workerId: Id;
  tokenHash: string;
  status: OfferStatus;
  createdAt: string;
  answeredAt: string | null;
};
