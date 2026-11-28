import { TriangleAlert } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/app-shell/page-header";

export default function IssuesPage() {
  return (
    <>
      <PageHeader title="Ocorrências" /* i18n */ />
      <EmptyState
        icon={TriangleAlert}
        title="Sem ocorrências" // i18n
        description="Problemas reportados pelos trabalhadores, com foto." // i18n
      />
    </>
  );
}
