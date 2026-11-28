import type { ReactNode } from "react";

import { CommandMenu } from "@/components/app-shell/command-menu";
import { Sidebar } from "@/components/app-shell/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DEFAULT_TZ, todayIn } from "@/lib/time";
import { listSites } from "@/server/repo/sites";
import { listWorkers } from "@/server/repo/workers";
import { requireOwner } from "@/server/session";

// Owner pages are per-company and per-session: never prerender them.
export const dynamic = "force-dynamic";

export default async function OfficeLayout({ children }: { children: ReactNode }) {
  const { companyId } = await requireOwner();
  const [sites, workers] = await Promise.all([listSites(companyId), listWorkers(companyId)]);
  return (
    <TooltipProvider>
      <div className="bg-sidebar flex h-screen print:block print:h-auto print:bg-transparent">
        <Sidebar />
        <main className="bg-background border-border min-w-0 flex-1 overflow-y-auto md:my-2 md:mr-2 md:rounded-xl md:border print:m-0 print:overflow-visible print:border-0">
          {children}
        </main>
      </div>
      <CommandMenu
        sites={sites.map((s) => ({ id: s.id, name: s.name, secondary: s.address }))}
        workers={workers.map((w) => ({ id: w.id, name: w.name }))}
        month={todayIn(DEFAULT_TZ).slice(0, 7)}
      />
      <Toaster />
    </TooltipProvider>
  );
}
