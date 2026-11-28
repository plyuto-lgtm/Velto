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
  label: string;
  icon: LucideIcon;
};

// i18n: labels are PT-PT placeholders until next-intl is wired
export const navItems: NavItem[] = [
  { href: "/app", label: "Hoje", icon: CalendarCheck }, // i18n
  { href: "/app/schedule", label: "Horário", icon: CalendarDays }, // i18n
  { href: "/app/sites", label: "Locais", icon: MapPin }, // i18n
  { href: "/app/workers", label: "Trabalhadores", icon: Users }, // i18n
  { href: "/app/time", label: "Horas e fecho do mês", icon: Clock }, // i18n
  { href: "/app/issues", label: "Ocorrências", icon: AlertTriangle }, // i18n
  { href: "/app/settings", label: "Definições", icon: Settings }, // i18n
];

export function isActive(pathname: string, href: string): boolean {
  if (href === "/app") return pathname === "/app";
  return pathname === href || pathname.startsWith(`${href}/`);
}
