"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  FileDown,
  MapPin,
  Search,
  Upload,
  UserPlus,
  Users,
  CirclePlus,
  ListChecks,
  type LucideIcon,
} from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import {
  buildSections,
  flatten,
  isEditableTarget,
  moveIndex,
  type CommandGroup,
  type CommandItem,
} from "./command-items";
import { navItems } from "./nav-items";

type ActionKey = "newSite" | "newWorker" | "importCsv" | "exportMonth";

export const COMMAND_OPEN_EVENT = "velto:command-open";

export type CommandEntity = { id: string; name: string; secondary?: string };

const ACTION_ICONS: Record<string, LucideIcon> = {
  newSite: CirclePlus,
  newWorker: UserPlus,
  importCsv: Upload,
  exportMonth: FileDown,
  setup: ListChecks,
  site: MapPin,
  worker: Users,
};
for (const n of navItems) ACTION_ICONS[`nav-${n.key}`] = n.icon;

export function CommandMenu({
  sites,
  workers,
  month,
}: {
  sites: CommandEntity[];
  workers: CommandEntity[];
  /** Current month in the company time zone, "YYYY-MM". */
  month: string;
}) {
  const t = useTranslations("command");
  const tNav = useTranslations("nav");
  const router = useRouter();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const items = useMemo<CommandItem[]>(() => {
    const action = (key: ActionKey, href: string, extra?: Partial<CommandItem>): CommandItem => ({
      id: `action-${key}`,
      group: "actions",
      label: t(`actions.${key}`),
      href,
      iconKey: key,
      ...extra,
    });
    return [
      action("newSite", "/app/sites?new=1"),
      action("newWorker", "/app/workers?new=1"),
      action("importCsv", "/app/setup?step=locais"),
      action("exportMonth", `/app/time/export?month=${month}`, { download: true }),
      ...navItems.map<CommandItem>((n) => ({
        id: `page-${n.key}`,
        group: "pages",
        label: tNav(`items.${n.key}`),
        href: n.href,
        iconKey: `nav-${n.key}`,
      })),
      { id: "page-setup", group: "pages", label: t("pages.setup"), href: "/app/setup", iconKey: "setup" },
      ...sites.map<CommandItem>((s) => ({
        id: `site-${s.id}`,
        group: "sites",
        label: s.name,
        secondary: s.secondary,
        href: `/app/sites/${s.id}`,
        iconKey: "site",
      })),
      ...workers.map<CommandItem>((w) => ({
        id: `worker-${w.id}`,
        group: "workers",
        label: w.name,
        href: `/app/workers/${w.id}`,
        iconKey: "worker",
      })),
    ];
  }, [t, tNav, sites, workers, month]);

  const sections = useMemo(() => buildSections(items, query), [items, query]);
  const flat = useMemo(() => flatten(sections), [sections]);
  const activeIndex = flat.length === 0 ? -1 : Math.min(active, flat.length - 1);
  const activeId = activeIndex >= 0 ? `${listId}-${flat[activeIndex].id}` : undefined;

  const show = useCallback(() => {
    setQuery("");
    setActive(0);
    setOpen(true);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) setOpen(false);
        else show();
        return;
      }
      if (
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !open &&
        !isEditableTarget(e.target as HTMLElement)
      ) {
        e.preventDefault();
        show();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener(COMMAND_OPEN_EVENT, show);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(COMMAND_OPEN_EVENT, show);
    };
  }, [open, show]);

  useEffect(() => {
    if (!open || !activeId) return;
    document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [open, activeId]);

  function run(item: CommandItem) {
    setOpen(false);
    if (item.download) window.location.assign(item.href);
    else router.push(item.href);
  }

  function onInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setActive(moveIndex(activeIndex, e.key === "ArrowDown" ? 1 : -1, flat.length));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      run(flat[activeIndex]);
    }
  }

  const kbd =
    "bg-muted text-muted-foreground inline-flex h-5 min-w-5 items-center justify-center rounded px-1 font-sans text-[11px]";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-[560px] overflow-hidden" aria-describedby={undefined}>
        <DialogTitle className="sr-only">{t("title")}</DialogTitle>
        <DialogDescription className="sr-only">{t("placeholder")}</DialogDescription>
        <div className="border-border flex items-center gap-2 border-b px-3">
          <Search className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
          <input
            role="combobox"
            aria-label={t("search")}
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder={t("placeholder")}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onInputKeyDown}
            className="placeholder:text-muted-foreground h-11 min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
        </div>
        <div
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={t("title")}
          className="max-h-[min(380px,60vh)] overflow-y-auto p-1.5"
        >
          {flat.length === 0 ? (
            <p className="text-muted-foreground px-3 py-6 text-center text-[13px]">{t("empty")}</p>
          ) : (
            sections.map((section) => {
              const headingId = `${listId}-group-${section.group}`;
              return (
                <div key={section.group} role="group" aria-labelledby={headingId}>
                  <div id={headingId} className="text-muted-foreground px-2.5 pt-2 pb-1 text-xs font-medium">
                    {t(`groups.${section.group satisfies CommandGroup}`)}
                  </div>
                  {section.items.map((item) => {
                    const Icon = ACTION_ICONS[item.iconKey] ?? Search;
                    const index = flat.indexOf(item);
                    const isActive = index === activeIndex;
                    return (
                      <div
                        key={item.id}
                        id={`${listId}-${item.id}`}
                        role="option"
                        aria-selected={isActive}
                        onMouseMove={() => setActive(index)}
                        onClick={() => run(item)}
                        className={cn(
                          "flex h-8 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-[13px]",
                          isActive && "bg-accent",
                        )}
                      >
                        <Icon className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                        {item.secondary ? (
                          <span className="text-muted-foreground min-w-0 truncate text-xs">{item.secondary}</span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>
        <div
          className="border-border text-muted-foreground flex items-center gap-4 border-t px-3 py-2 text-xs"
          aria-hidden="true"
        >
          <span className="flex items-center gap-1.5">
            <kbd className={kbd}>↑↓</kbd>
            {t("hints.navigate")}
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className={kbd}>↵</kbd>
            {t("hints.open")}
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className={kbd}>esc</kbd>
            {t("hints.close")}
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
