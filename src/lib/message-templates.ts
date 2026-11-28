import type { WorkerLanguage } from "@/server/types";

// Message bodies stand in for the WhatsApp templates Meta approves. Keep them short:
// one message per event, no access notes, no other workers' data.

export type ShiftLine = { date: string; start: string; end: string; siteName: string; cancelled?: boolean };

const WEEKDAYS: Record<WorkerLanguage, string[]> = {
  "pt-PT": ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"],
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
};

function dayLabel(date: string, lang: WorkerLanguage): string {
  const d = new Date(`${date}T12:00:00Z`);
  const wd = WEEKDAYS[lang][(d.getUTCDay() + 6) % 7];
  return `${wd} ${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
}

export function shiftLine(l: ShiftLine, lang: WorkerLanguage): string {
  const day = dayLabel(l.date, lang);
  if (l.cancelled) return lang === "en" ? `${day}: cancelled (${l.siteName})` : `${day}: cancelado (${l.siteName})`;
  return `${day} ${l.start}–${l.end} ${l.siteName}`;
}

type Params =
  | { kind: "invite"; firstName: string; url: string }
  | { kind: "schedule_published"; lines: ShiftLine[]; url: string }
  | { kind: "schedule_changed"; lines: ShiftLine[]; url: string }
  | { kind: "shift_reminder"; line: ShiftLine; url: string }
  | { kind: "replacement_offer"; line: ShiftLine; url: string }
  | { kind: "replacement_taken"; line: ShiftLine };

export type TemplateParams = Params;

export function renderMessage(p: Params, lang: WorkerLanguage): string {
  const en = lang === "en";
  const list = (lines: ShiftLine[]) => lines.map((l) => `• ${shiftLine(l, lang)}`).join("\n");
  switch (p.kind) {
    case "invite":
      return en
        ? `Hi ${p.firstName}, your schedule and check-in are now in Velto. Open the link to start: ${p.url}`
        : `Olá ${p.firstName}, o seu horário e registo de entrada estão agora no Velto. Abra o link para começar: ${p.url}`;
    case "schedule_published":
      return en
        ? `Your schedule is ready:\n${list(p.lines)}\nSee it: ${p.url}`
        : `O seu horário está pronto:\n${list(p.lines)}\nVer: ${p.url}`;
    case "schedule_changed":
      return en
        ? `Your schedule changed:\n${list(p.lines)}\nSee it: ${p.url}`
        : `O seu horário mudou:\n${list(p.lines)}\nVer: ${p.url}`;
    case "shift_reminder":
      return en
        ? `Tomorrow: ${shiftLine(p.line, lang)}. Details: ${p.url}`
        : `Amanhã: ${shiftLine(p.line, lang)}. Detalhes: ${p.url}`;
    case "replacement_offer":
      return en
        ? `Can you take this shift? ${shiftLine(p.line, lang)}. Answer here: ${p.url}`
        : `Pode fazer este turno? ${shiftLine(p.line, lang)}. Responda aqui: ${p.url}`;
    case "replacement_taken":
      return en
        ? `Thanks, this shift is already covered: ${shiftLine(p.line, lang)}.`
        : `Obrigado, este turno já está coberto: ${shiftLine(p.line, lang)}.`;
  }
}
