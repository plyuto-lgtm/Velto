import { getLocale, getTranslations } from "next-intl/server";

import { isLocale } from "@/i18n/config";
import { type ImportKind, templateCsv } from "@/lib/import/templates";
import { requireOwner } from "@/server/session";

const KINDS: ImportKind[] = ["sites", "workers", "schedule"];

/** Downloads the CSV template (header row + one example row) for an import step. */
export async function GET(_req: Request, { params }: { params: Promise<{ kind: string }> }) {
  await requireOwner();
  const { kind } = await params;
  if (!KINDS.includes(kind as ImportKind)) return new Response("Not found", { status: 404 });
  const locale = await getLocale();
  const t = await getTranslations("setup.templateFile");
  return new Response(templateCsv(kind as ImportKind, isLocale(locale) ? locale : "pt-PT"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${t(kind as ImportKind)}"`,
    },
  });
}
