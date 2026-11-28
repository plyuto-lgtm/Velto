import type {
  Absence,
  ChecklistItem,
  CompanySettings,
  Message,
  ClockEvent,
  Client,
  Consent,
  DeviceSession,
  Issue,
  Photo,
  ReplacementOffer,
  RecurrenceRule,
  ScheduleWeek,
  Shift,
  Site,
  TaskCompletion,
  Worker,
  WorkerInvite,
} from "./types";

// In-memory store used until Supabase (M0) is ready. Lost on restart.
// Fixtures are fictional: no real names, phones or addresses (CLAUDE.md rule 3).

export type Store = {
  clients: Client[];
  sites: Site[];
  checklistItems: ChecklistItem[];
  workers: Worker[];
  shifts: Shift[];
  rules: RecurrenceRule[];
  weeks: ScheduleWeek[];
  invites: WorkerInvite[];
  deviceSessions: DeviceSession[];
  consents: Consent[];
  clockEvents: ClockEvent[];
  photos: Photo[];
  taskCompletions: TaskCompletion[];
  issues: Issue[];
  messages: Message[];
  settings: CompanySettings[];
  absences: Absence[];
  offers: ReplacementOffer[];
};

const C = "company-demo";

export function seedStore(): Store {
  return {
    clients: [
      { id: "client-1", companyId: C, name: "Cliente Alfa, Lda", nif: null, contact: null },
      { id: "client-2", companyId: C, name: "Cliente Beta, SA", nif: null, contact: null },
    ],
    sites: [
      {
        id: "site-1",
        companyId: C,
        clientId: "client-1",
        name: "Escritório Alfa",
        address: "Rua Exemplo 1, Lisboa",
        contractHoursMonth: 80,
        accessNotes: "Chave na receção.",
        qrToken: "demo-token-1",
        archivedAt: null,
      },
      {
        id: "site-2",
        companyId: C,
        clientId: "client-2",
        name: "Armazém Beta",
        address: "Avenida Exemplo 2, Porto",
        contractHoursMonth: 40,
        accessNotes: null,
        qrToken: "demo-token-2",
        archivedAt: null,
      },
    ],
    checklistItems: [
      {
        id: "item-1",
        companyId: C,
        siteId: "site-1",
        zone: "WC",
        task: "Limpar e repor papel",
        photoRequired: true,
        position: 0,
      },
      {
        id: "item-2",
        companyId: C,
        siteId: "site-1",
        zone: "Open space",
        task: "Aspirar o chão",
        photoRequired: false,
        position: 1,
      },
    ],
    workers: [
      {
        id: "worker-1",
        companyId: C,
        name: "Trabalhador Um",
        phone: "+351900000001",
        language: "pt-PT",
        contractHoursWeek: 20,
        availability: [1, 2, 3, 4, 5],
        inviteStatus: "joined",
        channel: "whatsapp",
        replacementOptIn: true,
        calendarToken: "demo-cal-1",
        archivedAt: null,
      },
      {
        id: "worker-2",
        companyId: C,
        name: "Trabalhador Dois",
        phone: "+351900000002",
        language: "en",
        contractHoursWeek: 30,
        availability: [1, 3, 5, 6],
        inviteStatus: "sent",
        channel: "sms",
        replacementOptIn: false,
        calendarToken: "demo-cal-2",
        archivedAt: null,
      },
    ],
    shifts: [],
    rules: [
      {
        id: "rule-1",
        companyId: C,
        siteId: "site-1",
        workerId: "worker-1",
        weekdays: [1, 3, 5],
        start: "07:00",
        end: "10:00",
        validFrom: "2026-01-01",
        validTo: null,
      },
      {
        id: "rule-2",
        companyId: C,
        siteId: "site-2",
        workerId: "worker-2",
        weekdays: [2, 4],
        start: "18:00",
        end: "22:00",
        validFrom: "2026-01-01",
        validTo: null,
      },
    ],
    weeks: [],
    invites: [],
    deviceSessions: [],
    consents: [],
    clockEvents: [],
    photos: [],
    taskCompletions: [],
    issues: [],
    messages: [],
    absences: [],
    offers: [],
    settings: [
      {
        companyId: C,
        name: "Empresa demo",
        timezone: "Europe/Lisbon",
        quietStart: "21:00",
        quietEnd: "08:00",
        reminderTime: "18:00",
        smsFallback: true,
        lateThresholdMin: 10,
      },
    ],
  };
}

const g = globalThis as unknown as { __veltoStore?: Store };

export function store(): Store {
  g.__veltoStore ??= seedStore();
  return g.__veltoStore;
}

/** Tests only. */
export function resetStore(next: Store = seedStore()) {
  g.__veltoStore = next;
}

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}
