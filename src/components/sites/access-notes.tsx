"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

export function AccessNotes({ notes }: { notes: string | null }) {
  const t = useTranslations("sites.accessNotes");
  const [shown, setShown] = useState(false);

  if (!notes) return <span className="text-muted-foreground text-sm">{t("none")}</span>;

  return (
    <div className="flex items-start justify-between gap-2">
      {shown ? (
        <p id="access-notes" className="text-sm whitespace-pre-wrap">
          {notes}
        </p>
      ) : (
        <span id="access-notes" className="text-sm tracking-widest">
          ••••••
        </span>
      )}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-expanded={shown}
        aria-controls="access-notes"
        onClick={() => setShown((v) => !v)}
      >
        {shown ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
        {shown ? t("hide") : t("show")}
      </Button>
    </div>
  );
}
