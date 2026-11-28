"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Clock, House } from "lucide-react";

import { cn } from "@/lib/utils";

const tabs = [
  { href: "/w", label: "Hoje", Icon: House }, // i18n
  { href: "/w/week", label: "Semana", Icon: CalendarDays }, // i18n
  { href: "/w/hours", label: "Horas", Icon: Clock }, // i18n
];

const HIDDEN = [/^\/w\/join(\/|$)/, /^\/w\/no-access(\/|$)/, /^\/w\/s(\/|$)/, /^\/w\/offer(\/|$)/];

export function TabBar() {
  const pathname = usePathname();
  if (HIDDEN.some((re) => re.test(pathname))) return null;

  return (
    <>
      {/* Keeps page content clear of the fixed bar; pages under it use min-h-[calc(100dvh-6rem)]. */}
      <div aria-hidden className="h-24" />
      <nav
        aria-label="Navegação" // i18n
        className="bg-background border-border fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md border-t"
      >
        <ul className="flex">
          {tabs.map(({ href, label, Icon }) => {
            const active = href === "/w" ? pathname === "/w" : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <li key={href} className="flex-1">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "focus-visible:ring-ring/50 flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium outline-none focus-visible:ring-[3px]",
                    active ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  <Icon className="size-6" aria-hidden="true" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
