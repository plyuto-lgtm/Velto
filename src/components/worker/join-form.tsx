"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/error-messages";
import { joinAction } from "@/server/actions/worker-app";
import { initialActionState } from "@/server/actions/result";
import type { WorkerLanguage } from "@/server/types";

const languages: { value: WorkerLanguage; label: string }[] = [
  { value: "pt-PT", label: "🇵🇹 Português" },
  { value: "en", label: "🇬🇧 English" },
];

// i18n
const bullets = [
  "Registamos a hora de entrada e saída, o local e as fotos das tarefas.",
  "Localização: só um ponto à entrada, e apenas se a empresa ativar.",
  "Nunca somos localizados de forma contínua.",
  "O seu telefone só é visível para a empresa.",
  "Os registos de horas são guardados 5 anos, por lei. Pode pedir uma cópia.",
];

export function JoinForm({
  token,
  firstName,
  defaultLanguage,
  noticeVersion,
}: {
  token: string;
  firstName: string;
  defaultLanguage: WorkerLanguage;
  noticeVersion: string;
}) {
  const [state, action, pending] = useActionState(joinAction, initialActionState);
  const error = errorMessage(state.error);

  return (
    <form action={action} className="flex min-h-dvh flex-col gap-5 p-4">
      <input type="hidden" name="token" value={token} />
      <h1 className="text-2xl font-semibold">Olá, {firstName}</h1> {/* i18n */}
      <fieldset className="grid grid-cols-2 gap-3">
        <legend className="sr-only">Idioma</legend> {/* i18n */}
        {languages.map((l) => (
          <label key={l.value} className="relative">
            <input
              type="radio"
              name="language"
              value={l.value}
              defaultChecked={l.value === defaultLanguage}
              className="peer sr-only"
            />
            <span className="border-border peer-checked:border-primary peer-checked:bg-accent peer-focus-visible:ring-ring/50 flex h-14 items-center justify-center rounded-lg border-2 text-base font-medium peer-focus-visible:ring-[3px]">
              {l.label}
            </span>
          </label>
        ))}
      </fieldset>
      <section className="border-border rounded-lg border p-4" aria-labelledby="notice-title">
        <h2 id="notice-title" className="text-base font-semibold">
          Privacidade {/* i18n */}
        </h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm">
          {bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
        <p className="text-muted-foreground mt-3 text-xs">Versão {noticeVersion}</p> {/* i18n */}
      </section>
      <label className="flex min-h-14 items-center gap-3 text-base font-medium">
        <input type="checkbox" name="accept" required className="accent-primary size-7 shrink-0" />
        Li e aceito {/* i18n */}
      </label>
      {error ? (
        <p role="alert" className="text-destructive text-sm font-medium">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="touch" className="mt-auto w-full" disabled={pending}>
        Começar {/* i18n */}
      </Button>
    </form>
  );
}
