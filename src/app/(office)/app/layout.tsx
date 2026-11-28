import type { ReactNode } from "react";

import { Sidebar } from "@/components/app-shell/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

// Owner pages are per-company and per-session: never prerender them.
export const dynamic = "force-dynamic";

export default function OfficeLayout({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider>
      <div className="bg-sidebar flex h-screen print:block print:h-auto print:bg-transparent">
        <Sidebar />
        <main className="bg-background border-border min-w-0 flex-1 overflow-y-auto md:my-2 md:mr-2 md:rounded-xl md:border print:m-0 print:overflow-visible print:border-0">
          {children}
        </main>
      </div>
      <Toaster />
    </TooltipProvider>
  );
}
