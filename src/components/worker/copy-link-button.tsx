"use client";

import { useState } from "react";

export function CopyLinkButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="text-muted-foreground focus-visible:ring-ring/50 min-h-11 rounded-md px-3 text-sm underline outline-none focus-visible:ring-[3px]"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          // clipboard blocked: nothing to do
        }
      }}
    >
      {copied ? "Copiado" : "Copiar link"} {/* i18n */}
    </button>
  );
}
