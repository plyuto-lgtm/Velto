import { MapPin } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/app-shell/page-header";

export default function SitesPage() {
  return (
    <>
      <PageHeader title="Locais" /* i18n */ />
      <EmptyState
        icon={MapPin}
        title="Ainda não há locais" // i18n
        description="Cada local tem cliente, morada, horas de contrato e um código QR." // i18n
      />
    </>
  );
}
