import { LinkIcon, MapPin } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";

import { OfferAnswer, OfferResultView, type OfferResult } from "@/components/worker/offer-answer";
import { peekOffer } from "@/server/repo/cover";

export default async function OfferPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const t = await getTranslations("worker.offer");
  const format = await getFormatter();
  const found = await peekOffer(token);

  if (!found) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6 text-center">
        <span className="bg-muted text-muted-foreground flex size-24 items-center justify-center rounded-full">
          <LinkIcon className="size-12" aria-hidden="true" />
        </span>
        <h1 className="text-xl font-semibold">{t("invalid")}</h1>
      </main>
    );
  }

  const { offer, shift, site } = found;
  const status = offer.status as string;
  const answered: OfferResult | null =
    status === "accepted" || status === "declined" || status === "too_late" ? status : null;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 p-4">
      <section className="flex flex-col gap-2">
        <p className="text-muted-foreground text-base font-medium first-letter:uppercase">
          {format.dateTime(new Date(`${shift.date}T00:00:00Z`), {
            weekday: "long",
            day: "numeric",
            month: "short",
            timeZone: "UTC",
          })}
        </p>
        <p className="text-5xl font-semibold tabular-nums">
          {shift.start}–{shift.end}
        </p>
        {site ? (
          <>
            <h1 className="text-2xl font-semibold">{site.name}</h1>
            <p className="text-muted-foreground flex items-start gap-2 text-base">
              <MapPin className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
              {site.address}
            </p>
          </>
        ) : null}
      </section>
      {answered ? <OfferResultView status={answered} /> : <OfferAnswer token={token} />}
    </main>
  );
}
