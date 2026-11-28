"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { CheckCircle2, Download, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { errorMessage } from "@/lib/error-messages";
import { TEMPLATES, type ImportKind } from "@/lib/import/templates";
import { applyImportAction, previewImportAction } from "@/server/actions/import";
import type { Preview } from "@/server/import/import";

import { nextStep, stepForKind } from "./steps";

const MAX_BYTES = 1_000_000;

export function ImportStep({ kind }: { kind: ImportKind }) {
  const router = useRouter();
  const inputId = useId();
  const columns = TEMPLATES[kind];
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
      setError("Ficheiro demasiado grande (máx. 1 MB)"); // i18n
      return;
    }
    const content = await file.text();
    start(async () => {
      const res = await previewImportAction(kind, content);
      if (!res.ok || !res.preview) {
        setError(errorMessage(res.error) ?? "Ficheiro inválido"); // i18n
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
        setError(errorMessage(res.error) ?? "Algo correu mal");
        return;
      }
      const n = res.created ?? 0;
      toast.success(`${n} importados`); // i18n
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
          1. Descarregue o modelo {/* i18n */}
        </h3>
        <Button asChild variant="outline" size="sm">
          <a href={`/app/setup/template/${kind}`} download>
            <Download aria-hidden="true" />
            Modelo CSV {/* i18n */}
          </a>
        </Button>
        <ul className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {columns.map((c) => (
            <li key={c.key}>
              <span className="text-foreground font-medium">{c.header}</span>
              {c.required ? " (obrigatório)" : ""} {/* i18n */}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-1">
        <h3 className="text-sm font-medium">2. Preencha no Excel e guarde como CSV {/* i18n */}</h3>
        {kind === "schedule" ? (
          <p className="text-muted-foreground text-xs">
            Cada linha cria um turno que se repete nesses dias. Pode ajustar depois no horário. {/* i18n */}
          </p>
        ) : (
          <p className="text-muted-foreground text-xs">
            Ou{" "}
            <Link href={kind === "sites" ? "/app/sites" : "/app/workers"} className="text-primary underline">
              adicione um a um {/* i18n */}
            </Link>
            .
          </p>
        )}
      </section>

      <section className="space-y-2">
        <label htmlFor={inputId} className="block text-sm font-medium">
          3. Carregue o ficheiro {/* i18n */}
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
              {created} importados {/* i18n */}
            </span>
            {next ? (
              <Button asChild size="sm">
                <Link href={`/app/setup?step=${next}`}>Seguinte {/* i18n */}</Link>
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
                Faltam colunas: {preview.missingHeaders.join(", ")} {/* i18n */}
              </p>
            ) : null}
            {preview.tooMany ? (
              <p className="border-border bg-muted flex items-center gap-2 rounded-md border p-3 text-sm">
                <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
                Só as primeiras 500 linhas {/* i18n */}
              </p>
            ) : null}
            <p className="text-sm">
              <span className="font-medium">{preview.valid} linhas prontas</span>
              <span className="text-muted-foreground"> · </span>
              <span className={errorRows > 0 ? "text-destructive font-medium" : "text-muted-foreground"}>
                {errorRows} com erros {/* i18n */}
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
                    <TableHead>Erros {/* i18n */}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preview.rows.map((r) => (
                    <TableRow key={r.line} className={r.errors.length > 0 ? "bg-destructive/5" : undefined}>
                      <TableCell className="text-muted-foreground tabular-nums">{r.line}</TableCell>
                      {columns.map((c) => (
                        <TableCell key={c.key}>{r.cells[c.key] ?? ""}</TableCell>
                      ))}
                      <TableCell className="text-destructive">{r.errors.join("; ")}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <Button onClick={apply} disabled={busy || preview.valid === 0}>
              Importar {preview.valid} linhas {/* i18n */}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
