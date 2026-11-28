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
  archivedAt: string | null;
};
