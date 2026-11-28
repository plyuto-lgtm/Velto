"use client";

import { Loader2, LogOut } from "lucide-react";
import { useRef, useState } from "react";

import { cn } from "@/lib/utils";

type Props = {
  label: string;
  /** Accessible name of the thumb button. */
  thumbLabel: string;
  pending?: boolean;
  onConfirm: () => void;
  className?: string;
};

const THRESHOLD = 0.85;
const THUMB = 64; // size-16

/** Slide to confirm. The thumb is a real button: Enter or Space confirms without dragging. */
export function SlideToConfirm({ label, thumbLabel, pending = false, onConfirm, className }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ startX: number; max: number } | null>(null);
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const disabled = pending || confirmed;

  function maxTravel() {
    const w = trackRef.current?.clientWidth ?? 0;
    return Math.max(1, w - THUMB - 8);
  }

  function confirm() {
    if (disabled) return;
    setConfirmed(true);
    setOffset(maxTravel());
    navigator.vibrate?.(10);
    onConfirm();
  }

  // Parent may report failure by flipping pending back; reset the thumb then.
  const wasPending = useRef(false);
  if (pending) wasPending.current = true;
  else if (wasPending.current) {
    wasPending.current = false;
    if (confirmed) {
      setConfirmed(false);
      setOffset(0);
    }
  }

  function onPointerDown(e: React.PointerEvent<HTMLButtonElement>) {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startX: e.clientX - offset, max: maxTravel() };
    setDragging(true);
  }
  function onPointerMove(e: React.PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d) return;
    setOffset(Math.min(d.max, Math.max(0, e.clientX - d.startX)));
  }
  function end(e: React.PointerEvent<HTMLButtonElement>, cancelled: boolean) {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (!cancelled && offset / d.max >= THRESHOLD) confirm();
    else setOffset(0);
  }

  const fill = offset + THUMB + 4;
  const motion = dragging ? "" : "transition-[transform,width] duration-200 motion-reduce:transition-none";

  return (
    <div
      ref={trackRef}
      className={cn("bg-muted relative flex h-20 w-full items-center overflow-hidden rounded-full p-1", className)}
    >
      <div
        aria-hidden="true"
        className={cn("bg-primary/15 absolute inset-y-0 left-0 rounded-full", motion)}
        style={{ width: fill }}
      />
      <span
        aria-hidden="true"
        className="text-muted-foreground pointer-events-none absolute inset-0 flex items-center justify-center pl-16 text-xl font-medium select-none"
      >
        {label}
      </span>
      <button
        type="button"
        aria-label={thumbLabel}
        aria-busy={pending}
        disabled={pending}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => end(e, false)}
        onPointerCancel={(e) => end(e, true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            confirm();
          }
        }}
        className={cn(
          "bg-primary text-primary-foreground focus-visible:ring-ring/50 relative z-10 flex size-16 shrink-0 cursor-grab touch-none items-center justify-center rounded-full outline-none select-none focus-visible:ring-[3px] active:cursor-grabbing disabled:opacity-100",
          motion,
        )}
        style={{ transform: `translateX(${offset}px)` }}
      >
        {pending ? (
          <Loader2 className="size-8 animate-spin" aria-hidden="true" />
        ) : (
          <LogOut className="size-8" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
