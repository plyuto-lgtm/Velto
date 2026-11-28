import { Button } from "@/components/ui/button";

// Worker surface: phone only, icon-first, large touch targets, minimal text.
export default function WorkerHome() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 p-4">
      <h1 className="text-lg font-semibold">Hoje</h1>
      <Button size="touch" className="w-full">
        Cheguei
      </Button>
    </main>
  );
}
