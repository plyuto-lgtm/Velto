import { CalendarDays } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/app-shell/page-header";

export default function SchedulePage() {
  return (
    <>
      <PageHeader title="Horário" /* i18n */ />
      <EmptyState
        icon={CalendarDays}
        title="Ainda não há turnos" // i18n
        description="Adicione locais e trabalhadores para planear a semana." // i18n
      />
    </>
  );
}
