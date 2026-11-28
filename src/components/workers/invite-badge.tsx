import { Badge } from "@/components/ui/badge";
import type { InviteStatus } from "@/server/types";

const config: Record<InviteStatus, { label: string; variant: "outline" | "warning" | "success" }> = {
  not_sent: { label: "Convite por enviar", variant: "outline" }, // i18n
  sent: { label: "Convite enviado", variant: "warning" }, // i18n
  joined: { label: "Ativo", variant: "success" }, // i18n
};

export function InviteBadge({ status }: { status: InviteStatus }) {
  const { label, variant } = config[status];
  return <Badge variant={variant}>{label}</Badge>;
}
