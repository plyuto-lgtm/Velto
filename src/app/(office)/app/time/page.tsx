import { Clock } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/app-shell/page-header";

export default function TimePage() {
  return (
    <>
      <PageHeader title="Horas e fecho do mês" /* i18n */ />
      <EmptyState
        icon={Clock}
        title="Sem registos de horas" // i18n
        description="As entradas e saídas aparecem aqui. No fim do mês, reveja, aprove e exporte." // i18n
      />
    </>
  );
}
