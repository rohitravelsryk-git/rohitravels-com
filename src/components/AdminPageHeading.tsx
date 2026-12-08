import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Shared admin page heading. Visual language follows the canonical Rohi design system. */
export function AdminPageHeading({
  icon: Icon,
  label,
  count,
  countLabel,
  description,
  action,
}: {
  icon: LucideIcon;
  label: string;
  count?: number | null;
  countLabel?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-subtle)] text-[var(--accent)]">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h1 className="truncate text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">{label}</h1>
            {typeof count === "number" && <span title={countLabel} className="rounded-md border border-[var(--border-default)] bg-[var(--bg-tertiary)] px-2 py-0.5 text-xs font-semibold tabular-nums text-[var(--text-secondary)]">{count}</span>}
          </div>
          {description && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--text-muted)]">{description}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}
