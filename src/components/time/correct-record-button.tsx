"use client";

import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

import { CorrectRecordSheet, type CorrectRecordSheetProps } from "./correct-record-sheet";

export function CorrectRecordButton(props: CorrectRecordSheetProps) {
  const t = useTranslations("time.correct");
  return (
    <CorrectRecordSheet
      {...props}
      trigger={
        <Button variant="ghost" size="sm">
          {t("button")}
        </Button>
      }
    />
  );
}
