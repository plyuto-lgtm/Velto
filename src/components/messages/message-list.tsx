import { Badge } from "@/components/ui/badge";
import type { Message } from "@/server/types";

import { messageChannelLabel, messageKindLabel, messageStatusLabel } from "./labels";

const statusVariant = { sent: "success", queued: "warning", failed: "destructive" } as const;

const dateTime = new Intl.DateTimeFormat("pt-PT", {
  timeZone: "Europe/Lisbon",
  dateStyle: "medium",
  timeStyle: "short",
});

export function MessageList({ messages, workerNames }: { messages: Message[]; workerNames?: Record<string, string> }) {
  if (messages.length === 0) {
    return <p className="text-muted-foreground text-sm">Sem mensagens {/* i18n */}</p>;
  }
  return (
    <ul className="divide-border divide-y">
      {messages.map((m) => (
        <li key={m.id} className="grid gap-1 py-3 first:pt-0 last:pb-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="font-medium">{messageKindLabel[m.kind]}</span>
            <Badge variant={statusVariant[m.status]}>{messageStatusLabel(m)}</Badge>
            <span className="text-muted-foreground">{messageChannelLabel[m.channel]}</span>
            {workerNames ? <span className="text-muted-foreground">{workerNames[m.workerId] ?? "—"}</span> : null}
            <time dateTime={m.createdAt} className="text-muted-foreground ml-auto tabular-nums">
              {dateTime.format(new Date(m.createdAt))}
            </time>
          </div>
          <details className="text-sm">
            <summary className="text-muted-foreground focus-visible:ring-ring/50 w-fit cursor-pointer rounded-sm focus-visible:ring-[3px]">
              Ver mensagem {/* i18n */}
            </summary>
            <p className="mt-1 whitespace-pre-line">{m.body}</p>
          </details>
        </li>
      ))}
    </ul>
  );
}
