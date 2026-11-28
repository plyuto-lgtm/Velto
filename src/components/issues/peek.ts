export type Neighbours = { prev: string | null; next: string | null };

/** Previous and next id around the selected one. No wrap-around. */
export function neighbours(ids: readonly string[], selectedId: string | null): Neighbours {
  const i = selectedId === null ? -1 : ids.indexOf(selectedId);
  if (i === -1) return { prev: null, next: null };
  return { prev: ids[i - 1] ?? null, next: ids[i + 1] ?? null };
}

/** Which item to select once the selected one leaves the list: the one after it, else the one before. */
export function afterRemoval(ids: readonly string[], selectedId: string): string | null {
  const { prev, next } = neighbours(ids, selectedId);
  return next ?? prev;
}

export function issuesHref(status: "open" | "resolved", issueId?: string | null): string {
  const q = new URLSearchParams();
  if (status === "resolved") q.set("status", "resolved");
  if (issueId) q.set("issue", issueId);
  const s = q.toString();
  return s ? `/app/issues?${s}` : "/app/issues";
}
