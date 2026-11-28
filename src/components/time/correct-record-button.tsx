"use client";

import { Button } from "@/components/ui/button";

import { CorrectRecordSheet, type CorrectRecordSheetProps } from "./correct-record-sheet";

export function CorrectRecordButton(props: CorrectRecordSheetProps) {
  return (
    <CorrectRecordSheet
      {...props}
      trigger={
        <Button variant="ghost" size="sm">
          Corrigir {/* i18n */}
        </Button>
      }
    />
  );
}
