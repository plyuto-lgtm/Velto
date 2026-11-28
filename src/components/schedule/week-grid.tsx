"use client";

import { Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { ShiftChip } from "@/components/schedule/shift-chip";
import { ShiftSheet } from "@/components/schedule/shift-sheet";
import { WEEKDAY_SHORT } from "@/components/workers/weekdays";
import { errorMessage } from "@/lib/error-messages";
import { todayIn, weekdayOf, weekDates } from "@/lib/time";
import { cn } from "@/lib/utils";
import { moveShiftAction } from "@/server/actions/schedule";
import type { ScheduleView } from "@/server/schedule-view";
import { warnedShiftIds } from "@/lib/schedule-warnings";
import type { Shift } from "@/server/types";

type Mode = "site" | "worker";

type Row = {
  /** siteId or workerId; null = "Sem trabalhador" row. */
  id: string | null;
  name: string;
  secondary: string;
  hours: number | null;
  limit: number | null;
  unit: string;
};

type SheetState =
  | { kind: "closed" }
  | { kind: "edit"; shift: Shift }
  | { kind: "add"; defaults: { date: string; siteId?: string; workerId?: string | null } };

const hoursFmt = new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 1 });
const fmtH = (n: number) => hoursFmt.format(n);
const COLS = "grid-cols-[11rem_repeat(7,minmax(7rem,1fr))_7.5rem]";

export function WeekGrid({ view, mode }: { view: ScheduleView; mode: Mode }) {
  const [sheet, setSheet] = useState<SheetState>({ kind: "closed" });
  const [dragId, setDragId] = useState<string | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const dates = weekDates(view.weekStart);
  const today = todayIn();
  const warned = warnedShiftIds(view.warnings);
  const collator = new Intl.Collator("pt-PT");

  const rows: Row[] =
    mode === "site"
      ? [...view.sites]
          .sort((a, b) => collator.compare(a.name, b.name))
          .map((s) => ({
            id: s.id,
            name: s.name,
            secondary: s.clientName,
            hours: view.siteHoursMonth[s.id] ?? 0,
            limit: s.contractHoursMonth,
            unit: "mês", // i18n
          }))
      : [
          ...[...view.workers]
            .sort((a, b) => collator.compare(a.name, b.name))
            .map((w) => ({
              id: w.id as string | null,
              name: w.name,
              secondary: `${fmtH(w.contractHoursWeek)} h/semana`, // i18n
              hours: view.workerHours[w.id] ?? 0,
              limit: w.contractHoursWeek,
              unit: "",
            })),
          { id: null, name: "Sem trabalhador", secondary: "", hours: null, limit: null, unit: "" }, // i18n
        ];

  const siteName = (id: string) => view.sites.find((s) => s.id === id)?.name ?? "";
  const workerName = (id: string | null) => (id ? (view.workers.find((w) => w.id === id)?.name ?? "") : null);

  const inCell = (row: Row, date: string) =>
    view.shifts.filter((s) => s.date === date && (mode === "site" ? s.siteId === row.id : s.workerId === row.id));

  function move(shiftId: string, row: Row, date: string) {
    const target = mode === "site" ? { date, siteId: row.id as string } : { date, workerId: row.id };
    startTransition(async () => {
      const res = await moveShiftAction(shiftId, target);
      if (!res.ok) toast.error(errorMessage(res.error ?? Object.values(res.fieldErrors ?? {})[0]) ?? "Erro"); // i18n
    });
  }

  const dayLabel = (date: string) => `${WEEKDAY_SHORT[weekdayOf(date)]} ${Number(date.slice(8))}`;

  return (
    <>
      <div className="border-border overflow-x-auto rounded-lg border">
        <div role="table" aria-label="Horário semanal" /* i18n */ className="min-w-[960px] text-sm">
          <div role="rowgroup">
            <div role="row" className={cn("bg-muted/50 border-border grid border-b", COLS)}>
              <div
                role="columnheader"
                className="bg-muted text-muted-foreground sticky left-0 z-[2] px-2 py-1.5 text-xs font-medium"
              >
                {mode === "site" ? "Local" : "Trabalhador"} {/* i18n */}
              </div>
              {dates.map((d) => (
                <div
                  key={d}
                  role="columnheader"
                  aria-current={d === today ? "date" : undefined}
                  className={cn(
                    "border-border border-l px-2 py-1.5 text-xs font-medium",
                    d === today ? "bg-primary/10 text-primary" : "text-muted-foreground",
                  )}
                >
                  {WEEKDAY_SHORT[weekdayOf(d)]} <span className="tabular-nums">{Number(d.slice(8))}</span>
                </div>
              ))}
              <div
                role="columnheader"
                className="text-muted-foreground border-border border-l px-2 py-1.5 text-right text-xs font-medium"
              >
                Horas {/* i18n */}
              </div>
            </div>
          </div>
          <div role="rowgroup">
            {rows.map((row) => {
              const over = row.hours !== null && row.limit !== null && row.hours > row.limit;
              return (
                <div
                  key={row.id ?? "none"}
                  role="row"
                  className={cn("border-border grid border-b last:border-b-0", COLS)}
                >
                  <div
                    role="rowheader"
                    className="bg-background sticky left-0 z-[1] flex flex-col justify-center px-2 py-1"
                  >
                    <span className="truncate font-medium">{row.name}</span>
                    {row.secondary ? (
                      <span className="text-muted-foreground truncate text-xs">{row.secondary}</span>
                    ) : null}
                  </div>
                  {dates.map((date) => {
                    const key = `${row.id ?? "none"}|${date}`;
                    const isOver = overKey === key;
                    return (
                      <div
                        key={date}
                        role="cell"
                        onDragOver={(e) => {
                          if (!dragId) return;
                          e.preventDefault();
                          e.dataTransfer.dropEffect = "move";
                          if (overKey !== key) setOverKey(key);
                        }}
                        onDragLeave={(e) => {
                          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOverKey(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          const id = e.dataTransfer.getData("text/plain") || dragId;
                          setOverKey(null);
                          setDragId(null);
                          if (id) move(id, row, date);
                        }}
                        className={cn(
                          "border-border group relative min-h-16 border-l",
                          date === today && "bg-primary/5",
                          isOver && "bg-primary/15 ring-primary ring-2 ring-inset",
                        )}
                      >
                        <button
                          type="button"
                          aria-label={`Adicionar turno, ${row.name}, ${dayLabel(date)}`} // i18n
                          onClick={() =>
                            setSheet({
                              kind: "add",
                              defaults:
                                mode === "site" ? { date, siteId: row.id as string } : { date, workerId: row.id },
                            })
                          }
                          className="hover:bg-accent/50 focus-visible:ring-ring/50 absolute inset-0 flex items-end justify-end p-1 outline-none focus-visible:ring-[3px] focus-visible:ring-inset"
                        >
                          <Plus
                            className="text-muted-foreground size-3.5 opacity-0 group-hover:opacity-100"
                            aria-hidden="true"
                          />
                        </button>
                        <div className="pointer-events-none relative flex flex-col gap-1 p-1">
                          {inCell(row, date).map((s) => (
                            <ShiftChip
                              key={s.id}
                              shift={s}
                              label={mode === "site" ? workerName(s.workerId) : siteName(s.siteId)}
                              warned={warned.has(s.id)}
                              dragging={dragId === s.id}
                              onClick={() => setSheet({ kind: "edit", shift: s })}
                              onDragStart={(e) => {
                                e.dataTransfer.setData("text/plain", s.id);
                                e.dataTransfer.effectAllowed = "move";
                                setDragId(s.id);
                              }}
                              onDragEnd={() => {
                                setDragId(null);
                                setOverKey(null);
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  <div
                    role="cell"
                    className={cn(
                      "border-border flex items-center justify-end border-l px-2 text-xs tabular-nums",
                      over ? "text-destructive font-medium" : "text-muted-foreground",
                    )}
                  >
                    {row.hours !== null && row.limit !== null ? (
                      <span>
                        {fmtH(row.hours)} / {fmtH(row.limit)} h{row.unit ? ` ${row.unit}` : ""}
                        {over ? <span className="sr-only"> Acima do contratado {/* i18n */}</span> : null}
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <ShiftSheet
        key={
          sheet.kind === "edit"
            ? sheet.shift.id
            : sheet.kind === "add"
              ? `add-${JSON.stringify(sheet.defaults)}`
              : "closed"
        }
        open={sheet.kind !== "closed"}
        onOpenChange={(o) => {
          if (!o) setSheet({ kind: "closed" });
        }}
        sites={view.sites}
        workers={view.workers}
        shift={sheet.kind === "edit" ? sheet.shift : undefined}
        defaults={sheet.kind === "add" ? sheet.defaults : undefined}
      />
    </>
  );
}
