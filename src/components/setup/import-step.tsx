"use client";

import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { CheckCircle2, Download, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useErrorMessage } from "@/lib/error-messages";
import { isLocale } from "@/i18n/config";
import { TEMPLATES, type ImportKind } from "@/lib/import/templates";
import { applyImportAction, previewImportAction } from "@/server/actions/import";
import type { Preview } from "@/server/import/import";

import { nextStep, stepForKind } from "./steps";

const MAX_BYTES = 1_000_000;

export function ImportStep({ kind }: { kind: ImportKind }) {
  const t = useTranslations("setup.import");
  const tc = useTranslations("common");
  const errorMessage = useErrorMessage();
  const locale = useLocale();
  const router = useRouter();
  const inputId = useId();
  const columns = TEMPLATES[kind].map((c) => ({
    key: c.key,
    required: c.required,
    header: c.header[isLocale(locale) && locale === "en" ? "en" : "pt-PT"],
  }));
  const headerOf = (key: string | undefined) => columns.find((c) => c.key === key)?.header ?? key ?? "";
  const [text, setText] = useState<string | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<number | null>(null);
  const [busy, start] = useTransition();

  const next = nextStep(stepForKind(kind));

  async function onFile(file: File | undefined) {
    setPreview(null);
    setText(null);
    setError(null);
    setCreated(null);
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setError(t("tooBig"));
      return;
    }
    const content = await file.text();
    start(async () => {
      const res = await previewImportAction(kind, content);
      if (!res.ok || !res.preview) {
        setError(errorMessage(res.error) ?? t("invalidFile"));
        return;
      }
      setText(content);
      setPreview(res.preview);
    });
  }

  function apply() {
    if (!text) return;
    start(async () => {
      const res = await applyImportAction(kind, text);
      if (!res.ok) {
        setError(errorMessage(res.error) ?? tc("genericError"));
        return;
      }
      const n = res.created ?? 0;
      toast.success(t("imported", { count: n }));
      setCreated(n);
      setPreview(null);
      setText(null);
      router.refresh();
    });
  }

  const errorRows = preview ? preview.rows.filter((r) => r.errors.length > 0).length : 0;

  return (
    <div className="space-y-6">
      <section aria-labelledby={`${inputId}-t1`} className="space-y-2">
        <h3 id={`${inputId}-t1`} className="text-sm font-medium">
          {t("step1")}
        </h3>
        <Button asChild variant="outline" size="sm">
          <a href={`/app/setup/template/${kind}`} download>
            <Download aria-hidden="true" />
            {t("templateButton")}
          </a>
        </Button>
        <ul className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {columns.map((c) => (
            <li key={c.key}>
              <span className="text-foreground font-medium">{c.header}</span>
              {c.required ? ` ${t("required")}` : ""}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-1">
        <h3 className="text-sm font-medium">{t("step2")}</h3>
        {kind === "schedule" ? (
          <p className="text-muted-foreground text-xs">{t("scheduleHint")}</p>
        ) : (
          <p className="text-muted-foreground text-xs">
            {t.rich("addOneByOne", {
              link: (chunks) => (
                <Link href={kind === "sites" ? "/app/sites" : "/app/workers"} className="text-primary underline">
                  {chunks}
                </Link>
              ),
            })}
          </p>
        )}
      </section>

      <section className="space-y-2">
        <label htmlFor={inputId} className="block text-sm font-medium">
          {t("step3")}
        </label>
        <input
          id={inputId}
          type="file"
          accept=".csv,text/csv"
          disabled={busy}
          onChange={(e) => void onFile(e.target.files?.[0])}
          className="border-input bg-background file:bg-secondary file:text-secondary-foreground focus-visible:ring-ring/50 block w-full max-w-md rounded-md border text-sm outline-none file:mr-3 file:border-0 file:px-3 file:py-2 file:text-sm file:font-medium focus-visible:ring-[3px]"
        />
      </section>

      <div aria-live="polite" className="space-y-4">
        {error ? (
          <p
            role="alert"
            className="border-destructive/40 bg-destructive/5 text-destructive rounded-md border p-3 text-sm"
          >
            {error}
          </p>
        ) : null}

        {created !== null ? (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="text-primary size-4" aria-hidden="true" />
              {t("imported", { count: created })}
            </span>
            {next ? (
              <Button asChild size="sm">
                <Link href={`/app/setup?step=${next}`}>{t("next")}</Link>
              </Button>
            ) : null}
          </div>
        ) : null}

        {preview ? (
          <div className="space-y-3">
            {preview.missingHeaders.length > 0 ? (
              <p
                role="alert"
                className="border-destructive/40 bg-destructive/5 text-destructive rounded-md border p-3 text-sm"
              >
                {t("missingColumns", { columns: preview.missingHeaders.map(headerOf).join(", ") })}
              </p>
            ) : null}
            {preview.tooMany ? (
              <p className="border-border bg-muted flex items-center gap-2 rounded-md border p-3 text-sm">
                <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
                {t("tooMany")}
              </p>
            ) : null}
            <p className="text-sm">
              <span className="font-medium">{t("ready", { count: preview.valid })}</span>
              <span className="text-muted-foreground"> · </span>
              <span className={errorRows > 0 ? "text-destructive font-medium" : "text-muted-foreground"}>
                {t("withErrors", { count: errorRows })}
              </span>
            </p>
            <div className="border-border max-h-96 overflow-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">#</TableHead>
                    {columns.map((c) => (
                      <TableHead key={c.key}>{c.header}</TableHead>
                    ))}
                    <TableHead>{t("errorsHeader")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preview.rows.map((r) => (
                    <TableRow key={r.line} className={r.errors.length > 0 ? "bg-destructive/5" : undefined}>
                      <TableCell className="text-muted-foreground tabular-nums">{r.line}</TableCell>
                      {columns.map((c) => (
                        <TableCell key={c.key}>{r.cells[c.key] ?? ""}</TableCell>
                      ))}
                      <TableCell className="text-destructive">
                        {r.errors.map((e) => t(`errors.${e.code}`, { column: headerOf(e.column) })).join("; ")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <Button onClick={apply} disabled={busy || preview.valid === 0}>
              {t("importButton", { count: preview.valid })}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
