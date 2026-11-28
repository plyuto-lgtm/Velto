"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { CoverPanel } from "@/components/schedule/cover-panel";
import { absenceReasons } from "@/components/cover/labels";
import { describedBy, FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useErrorMessage } from "@/lib/error-messages";
import { weekdayOf } from "@/lib/time";
import { markAbsentAction } from "@/server/actions/cover";
import { cancelShiftAction, createShiftAction, endRuleAction, updateShiftAction } from "@/server/actions/schedule";
import { initialActionState, type ActionState } from "@/server/actions/result";
import type { SiteRow } from "@/server/repo/sites";
import type { AbsenceReason, Shift, Weekday, Worker } from "@/server/types";

const WEEKDAYS: Weekday[] = [1, 2, 3, 4, 5, 6, 7];

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sites: SiteRow[];
  workers: Worker[];
  shift?: Shift;
  defaults?: { date: string; siteId?: string; workerId?: string | null };
};

export function ShiftSheet({ open, onOpenChange, sites, workers, shift, defaults }: Props) {
  const t = useTranslations("schedule.sheet");
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md" closeLabel={t("close")}>
        <SheetHeader>
          <SheetTitle>{shift ? t("editTitle") : t("newTitle")}</SheetTitle>
          <SheetDescription>{shift ? t("editDescription") : t("newDescription")}</SheetDescription>
        </SheetHeader>
        {open ? (
          <ShiftForm
            sites={sites}
            workers={workers}
            shift={shift}
            defaults={defaults}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

type FormProps = Pick<Props, "sites" | "workers" | "shift" | "defaults"> & { onDone: () => void };

function ShiftForm({ sites, workers, shift, defaults, onDone }: FormProps) {
  const t = useTranslations("schedule.sheet");
  const tw = useTranslations("schedule.weekday");
  const tCover = useTranslations("cover");
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const action = shift ? updateShiftAction.bind(null, shift.id) : createShiftAction;
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, initialActionState);
  const handled = useRef<ActionState | null>(null);

  const [date, setDate] = useState(shift?.date ?? defaults?.date ?? "");
  const [start, setStart] = useState(shift?.start ?? "08:00");
  const [end, setEnd] = useState(shift?.end ?? "12:00");
  const [repeat, setRepeat] = useState(false);
  // Weekday pills follow the chosen date until the owner touches them.
  const [pickedDays, setPickedDays] = useState<Weekday[] | null>(null);
  const days: Weekday[] = pickedDays ?? (date ? [weekdayOf(date)] : []);

  const [askReason, setAskReason] = useState(false);
  const [confirm, setConfirm] = useState<"cancel" | "rule" | null>(null);
  const [actionError, setActionError] = useState<string | undefined>();
  const [busy, startTransition] = useTransition();

  useEffect(() => {
    if (!state.ok || handled.current === state) return;
    handled.current = state;
    toast.success(shift ? t("saved") : t("created"));
    onDone();
  }, [state, shift, onDone, t]);

  function run(kind: "cancel" | "rule") {
    if (!shift) return;
    if (confirm !== kind) {
      setConfirm(kind);
      return;
    }
    setActionError(undefined);
    startTransition(async () => {
      const res =
        kind === "cancel"
          ? await cancelShiftAction(shift.id)
          : shift.ruleId
            ? await endRuleAction(shift.ruleId, shift.date)
            : ({ ok: false, error: "rule_not_found" } as ActionState);
      if (!res.ok) {
        setConfirm(null);
        setActionError(res.error);
        return;
      }
      toast.success(kind === "cancel" ? t("cancelled") : t("ruleEnded"));
      router.refresh();
      onDone();
    });
  }

  function markAbsent(reason: AbsenceReason) {
    if (!shift) return;
    setActionError(undefined);
    startTransition(async () => {
      const res = await markAbsentAction(shift.id, reason);
      setAskReason(false);
      if (!res.ok) {
        setActionError(res.error);
        return;
      }
      toast.success(t("absenceRecorded"));
      router.refresh();
    });
  }

  function toggleDay(d: Weekday, checked: boolean) {
    const next = checked ? [...days, d] : days.filter((x) => x !== d);
    setPickedDays(WEEKDAYS.filter((x) => next.includes(x)));
  }

  const fe = state.fieldErrors ?? {};
  const err = (k: string) => errorMessage(fe[k]);
  const generalError = errorMessage(actionError ?? state.error);
  const endsNextDay = !!start && !!end && end <= start;
  const endHint = endsNextDay ? t("endsNextDay") : undefined;
  const untilHint = t("untilHint");
  const weekdaysError = err("weekdays");
  const busyAny = pending || busy;

  const needsCover =
    !!shift && shift.workerId === null && shift.cancelledAt === null && Date.parse(shift.endsAt) > Date.now();

  return (
    <div className="flex flex-1 flex-col overflow-y-auto">
      <form action={formAction} className="flex flex-col gap-4 px-4 pb-4" noValidate>
        {generalError ? (
          <p role="alert" className="text-destructive text-sm">
            {generalError}
          </p>
        ) : null}
        {shift?.ruleId ? <p className="text-muted-foreground text-sm">{t("repeatedNote")}</p> : null}
        <FormField id="shift-site" label={t("site")} error={err("siteId")}>
          <NativeSelect
            id="shift-site"
            name="siteId"
            defaultValue={shift?.siteId ?? defaults?.siteId ?? sites[0]?.id ?? ""}
            aria-invalid={!!err("siteId")}
            aria-describedby={describedBy("shift-site", { error: err("siteId") })}
          >
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="shift-worker" label={t("worker")} error={err("workerId")}>
          <NativeSelect
            id="shift-worker"
            name="workerId"
            defaultValue={(shift ? shift.workerId : defaults?.workerId) ?? ""}
            aria-invalid={!!err("workerId")}
            aria-describedby={describedBy("shift-worker", { error: err("workerId") })}
          >
            <option value="">{t("noWorker")}</option>
            {workers.map((w) => (
              <option key={w.id} value={w.id}>
                {t("workerOption", { name: w.name, hours: w.contractHoursWeek })}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="shift-date" label={t("date")} error={err("date")}>
          <Input
            id="shift-date"
            name="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            aria-invalid={!!err("date")}
            aria-describedby={describedBy("shift-date", { error: err("date") })}
          />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField id="shift-start" label={t("start")} error={err("start")}>
            <Input
              id="shift-start"
              name="start"
              type="time"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              required
              className="tabular-nums"
              aria-invalid={!!err("start")}
              aria-describedby={describedBy("shift-start", { error: err("start") })}
            />
          </FormField>
          <FormField id="shift-end" label={t("end")} hint={endHint} error={err("end")}>
            <Input
              id="shift-end"
              name="end"
              type="time"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              required
              className="tabular-nums"
              aria-invalid={!!err("end")}
              aria-describedby={describedBy("shift-end", { hint: endHint, error: err("end") })}
            />
          </FormField>
        </div>
        <FormField id="shift-note" label={t("note")} error={err("note")}>
          <Textarea
            id="shift-note"
            name="note"
            rows={3}
            defaultValue={shift?.note ?? ""}
            aria-invalid={!!err("note")}
            aria-describedby={describedBy("shift-note", { error: err("note") })}
          />
        </FormField>

        {!shift ? (
          <div className="grid gap-3">
            <label htmlFor="shift-repeat" className="flex cursor-pointer items-center gap-2 text-sm font-medium">
              <input
                id="shift-repeat"
                type="checkbox"
                name="repeat"
                checked={repeat}
                onChange={(e) => setRepeat(e.target.checked)}
                className="accent-primary focus-visible:ring-ring/50 size-4 rounded focus-visible:ring-[3px]"
              />
              {t("repeat")}
            </label>
            {repeat ? (
              <>
                <fieldset
                  className="grid gap-1.5"
                  aria-invalid={!!weekdaysError}
                  aria-describedby={describedBy("shift-days", { error: weekdaysError })}
                >
                  <legend className="mb-1.5 text-sm leading-none font-medium">{t("weekdays")}</legend>
                  <div className="flex flex-wrap gap-1.5">
                    {WEEKDAYS.map((d) => (
                      <div key={d}>
                        <input
                          id={`shift-day-${d}`}
                          type="checkbox"
                          name="weekdays"
                          value={d}
                          checked={days.includes(d)}
                          onChange={(e) => toggleDay(d, e.target.checked)}
                          className="peer sr-only"
                        />
                        <label
                          htmlFor={`shift-day-${d}`}
                          title={tw(`name.${d}`)}
                          className="border-input text-muted-foreground hover:bg-accent peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-ring/50 inline-flex h-9 min-w-11 cursor-pointer items-center justify-center rounded-md border px-2 text-sm font-medium select-none peer-focus-visible:ring-[3px]"
                        >
                          {tw(`short.${d}`)}
                        </label>
                      </div>
                    ))}
                  </div>
                  {weekdaysError ? (
                    <p id="shift-days-error" role="alert" className="text-destructive text-sm">
                      {weekdaysError}
                    </p>
                  ) : null}
                </fieldset>
                <FormField id="shift-until" label={t("until")} hint={untilHint} error={err("until")}>
                  <Input
                    id="shift-until"
                    name="until"
                    type="date"
                    aria-invalid={!!err("until")}
                    aria-describedby={describedBy("shift-until", { hint: untilHint, error: err("until") })}
                  />
                </FormField>
              </>
            ) : null}
          </div>
        ) : null}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
          <div className="flex flex-col items-start gap-1">
            {shift ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  disabled={busyAny}
                  onClick={() => run("cancel")}
                >
                  {confirm === "cancel" ? t("confirmCancel") : t("cancelShift")}
                </Button>
                {shift.workerId && shift.cancelledAt === null && Date.parse(shift.endsAt) > Date.now() ? (
                  askReason ? (
                    <div role="group" aria-label={t("absenceReason")} className="flex flex-wrap gap-1">
                      {absenceReasons.map((r) => (
                        <Button
                          key={r}
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyAny}
                          onClick={() => markAbsent(r)}
                        >
                          {tCover(`absenceReason.${r}`)}
                        </Button>
                      ))}
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      disabled={busyAny}
                      onClick={() => setAskReason(true)}
                    >
                      {t("markAbsent")}
                    </Button>
                  )
                ) : null}
                {shift.ruleId ? (
                  <Button
                    type="button"
                    variant="link"
                    className="h-auto px-2 py-1"
                    disabled={busyAny}
                    onClick={() => run("rule")}
                  >
                    {confirm === "rule" ? t("confirmEndRule") : t("endRule")}
                  </Button>
                ) : null}
              </>
            ) : null}
          </div>
          <div className="ml-auto flex gap-2">
            <Button type="button" variant="outline" onClick={onDone}>
              {t("closeButton")}
            </Button>
            <Button type="submit" disabled={busyAny}>
              {pending ? t("saving") : t("save")}
            </Button>
          </div>
        </div>
      </form>
      {needsCover && shift ? (
        <section className="border-border mx-4 mb-4 grid gap-2 border-t pt-4" aria-labelledby="cover-title">
          <h3 id="cover-title" className="text-sm font-medium">
            {t("coverTitle")}
          </h3>
          <CoverPanel shiftId={shift.id} />
        </section>
      ) : null}
    </div>
  );
}
