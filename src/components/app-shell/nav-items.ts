import {
  AlertTriangle,
  CalendarCheck,
  CalendarDays,
  Clock,
  MapPin,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  /** Key in the "nav.items" messages. */
  key: "today" | "schedule" | "sites" | "workers" | "time" | "issues" | "settings";
  icon: LucideIcon;
};

export const navItems: NavItem[] = [
  { href: "/app", key: "today", icon: CalendarCheck },
  { href: "/app/schedule", key: "schedule", icon: CalendarDays },
  { href: "/app/sites", key: "sites", icon: MapPin },
  { href: "/app/workers", key: "workers", icon: Users },
  { href: "/app/time", key: "time", icon: Clock },
  { href: "/app/issues", key: "issues", icon: AlertTriangle },
  { href: "/app/settings", key: "settings", icon: Settings },
];

export function isActive(pathname: string, href: string): boolean {
  if (href === "/app") return pathname === "/app";
  return pathname === href || pathname.startsWith(`${href}/`);
}
