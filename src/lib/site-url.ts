/** Worker check-in URL printed in the site QR poster. */
export function siteCheckInUrl(qrToken: string, origin?: string): string {
  const base = (origin ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");
  return `${base}/w/s/${encodeURIComponent(qrToken)}`;
}

/** Absolute URL for a path in the app, for links sent in messages. */
export function appUrl(path: string, origin?: string): string {
  const base = (origin || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}
