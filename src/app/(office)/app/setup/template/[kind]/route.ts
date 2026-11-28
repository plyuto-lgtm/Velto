import { type ImportKind, templateCsv } from "@/lib/import/templates";
import { requireOwner } from "@/server/session";

const KINDS: ImportKind[] = ["sites", "workers", "schedule"];
// i18n: file names
const NAMES: Record<ImportKind, string> = { sites: "locais", workers: "trabalhadores", schedule: "horario" };

/** Downloads the CSV template (header row + one example row) for an import step. */
export async function GET(_req: Request, { params }: { params: Promise<{ kind: string }> }) {
  await requireOwner();
  const { kind } = await params;
  if (!KINDS.includes(kind as ImportKind)) return new Response("Not found", { status: 404 });
  return new Response(templateCsv(kind as ImportKind), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="velto-modelo-${NAMES[kind as ImportKind]}.csv"`,
    },
  });
}
