import { Settings } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/app-shell/page-header";

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Definições" /* i18n */ />
      <EmptyState
        icon={Settings}
        title="Definições da empresa" // i18n
        description="Empresa, fuso horário, horas de silêncio, limite de atraso e formato de exportação." // i18n
      />
    </>
  );
}
