"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { issuesHref, neighbours } from "./peek";

function isTyping(el: Element | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

/** J/↓ next, K/↑ previous, Esc closes the panel. Renders nothing. */
export function PeekKeys({
  ids,
  selectedId,
  status,
}: {
  ids: string[];
  selectedId: string | null;
  status: "open" | "resolved";
}) {
  const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (isTyping(document.activeElement) || document.querySelector('[role="dialog"]')) return;
      const { prev, next } = neighbours(ids, selectedId);
      let target: string | null | undefined;
      if (e.key === "j" || e.key === "ArrowDown") target = next;
      else if (e.key === "k" || e.key === "ArrowUp") target = prev;
      else if (e.key === "Escape") target = null;
      else return;
      if (target === undefined) return;
      if (target === null && e.key !== "Escape") return;
      e.preventDefault();
      router.replace(issuesHref(status, target), { scroll: false });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ids, selectedId, status, router]);
  return null;
}
