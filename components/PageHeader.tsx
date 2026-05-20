import type { ReactNode } from "react";

interface PageHeaderProps {
  /** Primary page title (rendered as <h1>). */
  title: string;
  /** Optional eyebrow text rendered above the title. */
  eyebrow?: string;
  /** Subtitle / executive context paragraph. */
  description?: ReactNode;
  /** Optional right-aligned actions (filters, buttons). */
  actions?: ReactNode;
}

/**
 * Consistent page header used on every dashboard tab. Keeps the executive
 * narrative tight and visually anchored at the top of each page.
 */
export function PageHeader({ title, eyebrow, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 border-b border-border pb-6 md:flex-row md:items-end md:justify-between">
      <div className="space-y-2 max-w-4xl">
        {eyebrow ? (
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
          {title}
        </h1>
        {description ? (
          <div className="text-sm text-muted-foreground leading-relaxed">{description}</div>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
