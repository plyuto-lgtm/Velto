import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  description?: string;
  actions?: ReactNode;
};

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className="bg-background border-border sticky top-0 z-10 flex items-center justify-between gap-4 border-b px-6 py-3 print:hidden">
      <div className="min-w-0">
        <h1 className="text-[15px] font-semibold">{title}</h1>
        {description ? <p className="text-muted-foreground text-[13px]">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </header>
  );
}
