import { LinkIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { JoinForm } from "@/components/worker/join-form";
import { NOTICE_VERSION, peekInvite } from "@/server/repo/worker-app";

export default async function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const t = await getTranslations("worker.join");
  const invite = await peekInvite(token);

  if (!invite) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6 text-center">
        <span className="bg-muted text-muted-foreground flex size-24 items-center justify-center rounded-full">
          <LinkIcon className="size-12" aria-hidden="true" />
        </span>
        <h1 className="text-xl font-semibold">{t("invalid")}</h1>
      </main>
    );
  }

  return (
    <JoinForm
      token={token}
      firstName={invite.firstName}
      defaultLanguage={invite.language}
      noticeVersion={NOTICE_VERSION}
    />
  );
}
