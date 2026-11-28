import type { ReactNode } from "react";

import { Sidebar } from "@/components/app-shell/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

// Owner pages are per-company and per-session: never prerender them.
export const dynamic = "force-dynamic";

export default function OfficeLayout({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider>
      <div className="flex min-h-screen">
        <Sidebar />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
      <Toaster />
    </TooltipProvider>
  );
}
