import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-semibold">Velto</h1>
      <div className="flex gap-3">
        <Button asChild>
          <Link href="/app">Owner</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/w">Worker</Link>
        </Button>
      </div>
    </main>
  );
}
