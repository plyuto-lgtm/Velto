// Pure logic for the command menu: matching, ranking, grouping, keyboard index.

export type CommandGroup = "actions" | "pages" | "sites" | "workers";

export const GROUP_ORDER: CommandGroup[] = ["actions", "pages", "sites", "workers"];

export type CommandItem = {
  id: string;
  group: CommandGroup;
  label: string;
  /** Muted second line (site address). Never a phone number. */
  secondary?: string;
  href: string;
  /** File download: navigate with window.location instead of the router. */
  download?: boolean;
  /** Key the view maps to an icon. */
  iconKey: string;
};

export type CommandSection = { group: CommandGroup; items: CommandItem[] };

/** Lowercase, strip diacritics ("Armazém" -> "armazem"). */
export function normalize(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

function words(text: string): string[] {
  return text.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

/**
 * Lower is better, null = no match. Every query token must match.
 * Per token: 0 = prefix of a word in the label, 1 = substring of the label, 2 = match in secondary text.
 */
export function matchScore(query: string, label: string, secondary?: string): number | null {
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return 0;
  const l = normalize(label);
  const lw = words(l);
  const s = secondary ? normalize(secondary) : "";
  let total = 0;
  for (const token of tokens) {
    if (lw.some((w) => w.startsWith(token))) total += 0;
    else if (l.includes(token)) total += 1;
    else if (s.includes(token)) total += 2;
    else return null;
  }
  return total;
}

export const EMPTY_QUERY_LIMITS: Partial<Record<CommandGroup, number>> = { sites: 5, workers: 5 };

export function buildSections(items: CommandItem[], query: string): CommandSection[] {
  const empty = normalize(query) === "";
  return GROUP_ORDER.map((group) => {
    const inGroup = items.filter((i) => i.group === group);
    if (empty) return { group, items: inGroup.slice(0, EMPTY_QUERY_LIMITS[group] ?? inGroup.length) };
    const ranked = inGroup
      .map((item, index) => ({ item, index, score: matchScore(query, item.label, item.secondary) }))
      .filter((r): r is { item: CommandItem; index: number; score: number } => r.score !== null)
      .sort((a, b) => a.score - b.score || a.index - b.index);
    return { group, items: ranked.map((r) => r.item) };
  }).filter((s) => s.items.length > 0);
}

/** Items in display order: the index space used by keyboard navigation. */
export function flatten(sections: CommandSection[]): CommandItem[] {
  return sections.flatMap((s) => s.items);
}

/** Move the active index by delta, wrapping at both ends. -1 when the list is empty. */
export function moveIndex(current: number, delta: number, length: number): number {
  if (length <= 0) return -1;
  return (((current + delta) % length) + length) % length;
}

/** "YYYY-MM" from a "YYYY-MM-DD" local date. */
export function monthOf(date: string): string {
  return date.slice(0, 7);
}

/** True when a "/" or shortcut keypress should be ignored because the user is typing. */
export function isEditableTarget(el: { tagName?: string; isContentEditable?: boolean } | null): boolean {
  if (!el) return false;
  const tag = (el.tagName ?? "").toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable === true;
}
