"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

import { COMMAND_OPEN_EVENT } from "./command-menu";
import { LanguageSwitch } from "./language-switch";
import { isActive, navItems } from "./nav-items";

export function Sidebar() {
  const pathname = usePathname();
  const t = useTranslations("nav");
  const tc = useTranslations("command");

  return (
    <aside className="text-sidebar-foreground hidden h-screen w-56 shrink-0 flex-col md:flex print:hidden">
      <div className="px-4 pt-4 pb-3">
        <span className="text-[15px] font-semibold tracking-tight">Velto</span>
      </div>
      <div className="px-2 pb-2">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event(COMMAND_OPEN_EVENT))}
          className="border-border text-muted-foreground hover:bg-accent/60 hover:text-foreground focus-visible:ring-ring flex h-8 w-full items-center gap-2.5 rounded-lg border px-2.5 text-[13px] outline-none focus-visible:ring-2"
        >
          <Search className="size-4 shrink-0" aria-hidden="true" />
          <span className="flex-1 truncate text-left">{tc("search")}</span>
          <kbd className="bg-muted rounded px-1.5 py-0.5 font-sans text-[11px] leading-none" aria-hidden="true">
            ⌘K
          </kbd>
        </button>
      </div>
      <nav aria-label={t("main")} className="flex-1 overflow-y-auto px-2">
        <ul className="flex flex-col gap-0.5">
          {navItems.map(({ href, key, icon: Icon }) => {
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
                  <span className="truncate">{t(`items.${key}`)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium">{t("company")}</p>
            <p className="text-muted-foreground truncate text-xs">{t("account")}</p>
          </div>
          <LanguageSwitch />
        </div>
      </div>
    </aside>
  );
}
