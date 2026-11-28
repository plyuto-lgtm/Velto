"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Archive, MoreHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { archiveSiteAction } from "@/server/actions/sites";

export function ArchiveSiteButton({ siteId }: { siteId: string }) {
  const t = useTranslations("sites.archive");
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function archive() {
    startTransition(async () => {
      const res = await archiveSiteAction(siteId);
      if (res.ok) router.push("/app/sites");
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="icon" aria-label={t("moreActions")} disabled={pending}>
          <MoreHorizontal aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={archive} variant="destructive">
          <Archive aria-hidden />
          {t("action")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
