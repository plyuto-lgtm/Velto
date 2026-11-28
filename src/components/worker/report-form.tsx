"use client";

import { useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Camera, CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { downscaleToJpeg } from "@/lib/downscale-image";
import { useErrorMessage } from "@/lib/error-messages";
import { reportIssueAction } from "@/server/actions/worker-app";

type Props = { sites: { id: string; name: string }[]; siteId: string | null; shiftId: string | null };

export function ReportForm({ sites, siteId, shiftId }: Props) {
  const t = useTranslations("worker.report");
  const errorMessage = useErrorMessage();
  const [pending, startTransition] = useTransition();
  const [site, setSite] = useState(siteId ?? sites[0]?.id ?? "");
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function onPhoto(file: File | undefined) {
    if (preview) URL.revokeObjectURL(preview);
    setPhoto(file ?? null);
    setPreview(file ? URL.createObjectURL(file) : null);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const fd = new FormData();
        fd.set("siteId", site);
        if (shiftId) fd.set("shiftId", shiftId);
        fd.set("text", text);
        if (photo) fd.set("photo", await downscaleToJpeg(photo), "photo.jpg");
        const res = await reportIssueAction({ ok: false }, fd);
        if (res.ok) setDone(true);
        else setError(errorMessage(res.error ?? Object.values(res.fieldErrors ?? {})[0]) ?? null);
      } catch {
        setError(errorMessage("unknown") ?? null);
      }
    });
  }

  if (done) {
    return (
      <main className="mx-auto flex min-h-[calc(100dvh-6rem)] max-w-md flex-col items-center justify-center gap-6 p-4 text-center">
        <CheckCircle2 aria-hidden className="text-primary size-20" />
        <p className="text-xl font-semibold">{t("sent")}</p>
        <Button asChild size="touch" className="w-full">
          <Link href="/w">{t("back")}</Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-6rem)] max-w-md flex-col p-4">
      <form onSubmit={submit} className="flex flex-1 flex-col gap-4">
        {!siteId && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="site" className="text-sm font-medium">
              {t("site")}
            </label>
            <NativeSelect
              id="site"
              value={site}
              onChange={(e) => setSite(e.target.value)}
              className="h-14 text-base"
              required
            >
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </NativeSelect>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="text" className="text-lg font-semibold">
            {t("whatHappened")}
          </label>
          <Textarea
            id="text"
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            required
            maxLength={1000}
          />
        </div>

        <label className="border-input focus-within:ring-ring/50 hover:bg-accent flex min-h-14 cursor-pointer items-center justify-center gap-3 rounded-md border border-dashed p-3 focus-within:ring-[3px]">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(e) => onPhoto(e.target.files?.[0])}
          />
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt={t("photoChosen")} className="size-20 rounded-md object-cover" />
          ) : (
            <>
              <Camera aria-hidden className="size-8" />
              <span className="sr-only">{t("addPhoto")}</span>
            </>
          )}
        </label>

        {error && (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        )}

        <Button
          type="submit"
          size="touch"
          className="mt-auto w-full"
          disabled={pending || !site || text.trim().length < 2}
        >
          {t("send")}
        </Button>
      </form>
    </main>
  );
}
