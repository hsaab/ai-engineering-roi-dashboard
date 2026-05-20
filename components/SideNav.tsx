"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  /** Short description shown under the label. */
  description?: string;
  /** Optional leading icon — used to highlight the AI Analyst entry. */
  icon?: ReactNode;
  /** Optional small tag rendered to the right of the label. */
  tag?: string;
}

const NAV: NavItem[] = [
  {
    label: "AI Analyst",
    href: "/",
    description: "Ask questions about your AI ROI data",
    icon: <Sparkles className="h-3.5 w-3.5" />,
    tag: "Chat",
  },
  { label: "Executive Overview", href: "/overview", description: "AI ROI headline + spend vs quality" },
  { label: "Team Trends", href: "/teams", description: "Spend, merge rate, quality by team" },
  { label: "Developer ROI", href: "/developers", description: "Per-developer cost-effectiveness" },
  { label: "PR Quality Signals", href: "/prs", description: "Bugbot, CI, security, deploys" },
  { label: "Raw Data & Calculations", href: "/raw-data", description: "Auditable rows + formulas" },
  { label: "Data Sources", href: "/data-sources", description: "Metric lineage + integration plan" },
  { label: "Recommended Actions", href: "/actions", description: "Expand / Coach / Control / Investigate" },
];

/**
 * SideNav — primary navigation. Highlighted active state matches the
 * current pathname. Rendered as a client component because it needs
 * `usePathname` to determine the active link.
 */
export function SideNav() {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1 px-3 py-4">
      <div className="px-2 pb-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Prototype
        </p>
        <p className="text-sm font-semibold text-foreground">AI Engineering ROI Dashboard</p>
      </div>
      {NAV.map((item) => {
        const isActive =
          item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "group flex flex-col rounded-md px-3 py-2 text-sm transition-colors",
              isActive
                ? "bg-slate-100 text-foreground"
                : "text-foreground/70 hover:bg-slate-50 hover:text-foreground",
            )}
          >
            <span className="flex items-center gap-2">
              {item.icon ? (
                <span
                  className={cn(
                    "inline-flex h-5 w-5 items-center justify-center rounded-md",
                    isActive
                      ? "bg-slate-900 text-white"
                      : "bg-slate-200 text-slate-700 group-hover:bg-slate-900 group-hover:text-white",
                  )}
                  aria-hidden
                >
                  {item.icon}
                </span>
              ) : null}
              <span className="font-medium">{item.label}</span>
              {item.tag ? (
                <span className="ml-auto rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                  {item.tag}
                </span>
              ) : null}
            </span>
            {item.description ? (
              <span
                className={cn(
                  "text-xs text-muted-foreground group-hover:text-foreground/70",
                  item.icon ? "pl-7" : "",
                )}
              >
                {item.description}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
