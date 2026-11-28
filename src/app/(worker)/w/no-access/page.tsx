import { Smartphone } from "lucide-react";

export default function NoAccessPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6 text-center">
      <span className="bg-muted text-muted-foreground flex size-24 items-center justify-center rounded-full">
        <Smartphone className="size-12" aria-hidden="true" />
      </span>
      <h1 className="text-2xl font-semibold">Abra o link que recebeu por SMS</h1> {/* i18n */}
    </main>
  );
}
