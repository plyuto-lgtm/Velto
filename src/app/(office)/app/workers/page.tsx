import { Users } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/app-shell/page-header";

export default function WorkersPage() {
  return (
    <>
      <PageHeader title="Trabalhadores" /* i18n */ />
      <EmptyState
        icon={Users}
        title="Ainda não há trabalhadores" // i18n
        description="Adicione nome, telefone e horas de contrato. O convite segue por SMS." // i18n
      />
    </>
  );
}
