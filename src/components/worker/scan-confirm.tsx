"use client";

import { CheckCircle2, LogIn } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { SlideToConfirm } from "@/components/worker/slide-to-confirm";
import { useErrorMessage } from "@/lib/error-messages";
import { DEFAULT_TZ } from "@/lib/time";
import { scanAction } from "@/server/actions/worker-app";

type Props = { token: string; siteName: string; mode: "in" | "out" };

export function ScanConfirm({ token, siteName, mode }: Props) {
  const router = useRouter();
  const t = useTranslations("worker.scan");
  const errorMessage = useErrorMessage();
  const locale = useLocale();
  const clock = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(locale, {
      timeZone: DEFAULT_TZ,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    return (d: Date) => fmt.format(d);
  }, [locale]);
  const [now, setNow] = useState(() => new Date());
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [done, setDone] = useState<{ type: "in" | "out"; time: string }>();
  const busy = useRef(false);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => router.push("/w"), 3000);
    return () => clearTimeout(id);
  }, [done, router]);

  function submit() {
    if (busy.current) return;
    busy.current = true;
    setError(undefined);
    const at = new Date();
    startTransition(async () => {
      try {
        const res = await scanAction(token, at.toISOString());
        if (res.ok && res.type) setDone({ type: res.type, time: clock(at) });
        else setError(errorMessage(res.error) ?? errorMessage("unknown"));
      } catch {
        setError(errorMessage("unknown"));
      } finally {
        busy.current = false;
      }
    });
  }

  if (done) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-8 p-6 text-center">
        <CheckCircle2 className="text-success size-32" aria-hidden />
        <p role="status" className="text-3xl font-semibold">
          {done.type === "in" ? t("checkedIn", { time: done.time }) : t("checkedOut", { time: done.time })}
        </p>
        <Button size="touch" className="w-full" onClick={() => router.push("/w")}>
          {t("back")}
        </Button>
      </main>
    );
  }

  const isIn = mode === "in";
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-between gap-8 p-6">
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-3xl font-semibold">{siteName}</h1>
        <p className="text-7xl font-bold tabular-nums" aria-live="off">
          {clock(now)}
        </p>
      </div>
      <div className="flex flex-col gap-3">
        {error ? (
          <p role="alert" className="text-destructive text-center text-lg">
            {error}
          </p>
        ) : null}
        {isIn ? (
          <Button
            size="touch"
            onClick={submit}
            disabled={pending}
            aria-busy={pending}
            className="h-24 w-full rounded-2xl text-2xl [&_svg:not([class*='size-'])]:size-8"
          >
            <LogIn aria-hidden />
            {t("checkIn")}
          </Button>
        ) : (
          <SlideToConfirm label={t("slideCheckOut")} thumbLabel={t("checkOut")} pending={pending} onConfirm={submit} />
        )}
      </div>
    </main>
  );
}
