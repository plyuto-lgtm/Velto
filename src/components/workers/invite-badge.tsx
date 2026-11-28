import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import type { InviteStatus } from "@/server/types";

const config = {
  not_sent: { key: "notSent", variant: "outline" },
  sent: { key: "sent", variant: "warning" },
  joined: { key: "joined", variant: "success" },
} as const satisfies Record<InviteStatus, { key: string; variant: "outline" | "warning" | "success" }>;

export function InviteBadge({ status }: { status: InviteStatus }) {
  const t = useTranslations("workers.invite");
  const { key, variant } = config[status];
  return <Badge variant={variant}>{t(key)}</Badge>;
}
