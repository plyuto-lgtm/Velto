// Ids for aria-describedby on a form control. Kept JSX-free so unit tests run in node.
type DescribedByInput = { hint?: string; error?: string };

export function describedBy(id: string, { hint, error }: DescribedByInput): string | undefined {
  const ids: string[] = [];
  if (hint) ids.push(`${id}-hint`);
  if (error) ids.push(`${id}-error`);
  return ids.length > 0 ? ids.join(" ") : undefined;
}
