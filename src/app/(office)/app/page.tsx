import { CalendarCheck } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/app-shell/page-header";

// Owner home: today's shifts by status. Data arrives in M6.
export default function TodayPage() {
  return (
    <>
      <PageHeader title="Hoje" /* i18n */ />
      <EmptyState
        icon={CalendarCheck}
        title="Sem turnos hoje" // i18n
        description="Os turnos de hoje aparecem aqui, com atrasos e faltas no topo." // i18n
      />
    </>
  );
}
