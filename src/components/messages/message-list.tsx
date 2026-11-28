import { useFormatter, useLocale, useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import type { Message } from "@/server/types";

import { lisbonTime, messageChannelKey, messageKindKey, messageStatusInfo } from "./labels";

const statusVariant = { sent: "success", queued: "warning", failed: "destructive" } as const;

export function MessageList({ messages, workerNames }: { messages: Message[]; workerNames?: Record<string, string> }) {
  const t = useTranslations("messages");
  const locale = useLocale();
  const format = useFormatter();

  if (messages.length === 0) {
    return <p className="text-muted-foreground text-sm">{t("list.empty")}</p>;
  }
  return (
    <ul className="divide-border divide-y">
      {messages.map((m) => {
        const status = messageStatusInfo(m);
        return (
          <li key={m.id} className="grid gap-1 py-3 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="font-medium">{t(`kind.${messageKindKey[m.kind]}`)}</span>
              <Badge variant={statusVariant[m.status]}>
                {t(`status.${status.key}`, { time: status.releaseAt ? lisbonTime(status.releaseAt, locale) : "" })}
              </Badge>
              <span className="text-muted-foreground">{t(`channel.${messageChannelKey[m.channel]}`)}</span>
              {workerNames ? <span className="text-muted-foreground">{workerNames[m.workerId] ?? "—"}</span> : null}
              <time dateTime={m.createdAt} className="text-muted-foreground ml-auto tabular-nums">
                {format.dateTime(new Date(m.createdAt), {
                  timeZone: "Europe/Lisbon",
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </time>
            </div>
            <details className="text-sm">
              <summary className="text-muted-foreground focus-visible:ring-ring/50 w-fit cursor-pointer rounded-sm focus-visible:ring-[3px]">
                {t("list.view")}
              </summary>
              <p className="mt-1 whitespace-pre-line">{m.body}</p>
            </details>
          </li>
        );
      })}
    </ul>
  );
}
