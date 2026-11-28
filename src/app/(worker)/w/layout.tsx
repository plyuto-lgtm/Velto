import { TabBar } from "@/components/worker/tab-bar";

export const dynamic = "force-dynamic";

// Phone column: worker surface is phone only.
export default function WorkerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background mx-auto min-h-dvh max-w-md">
      {children}
      <TabBar />
    </div>
  );
}
