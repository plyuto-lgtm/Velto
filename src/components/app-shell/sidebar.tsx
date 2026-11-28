"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

import { isActive, navItems } from "./nav-items";

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="text-sidebar-foreground hidden h-screen w-56 shrink-0 flex-col md:flex print:hidden">
      <div className="px-4 pt-4 pb-3">
        <span className="text-[15px] font-semibold tracking-tight">Velto</span>
      </div>
      <nav aria-label="Principal" className="flex-1 overflow-y-auto px-2">
        {/* i18n */}
        <ul className="flex flex-col gap-0.5">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "text-foreground focus-visible:ring-ring flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] outline-none focus-visible:ring-2",
                    active ? "bg-accent font-medium" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="px-4 py-3">
        <p className="truncate text-[13px] font-medium">Empresa demo {/* i18n */}</p>
        <p className="text-muted-foreground truncate text-xs">Conta do proprietário {/* i18n */}</p>
      </div>
    </aside>
  );
}
