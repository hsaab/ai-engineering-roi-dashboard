import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Select primitive — minimal styled wrapper around the native <select>.
 *
 * The dashboard intentionally uses native selects rather than Radix Select
 * for filter UX: they keyboard-search, work on touch, and don't require
 * additional client-side popover wiring. This keeps filters server-rendered
 * by default and avoids hydration churn on large tables.
 */
export interface SelectOption {
  label: string;
  value: string;
}

interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  options: SelectOption[];
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  function Select({ className, options, ...props }, ref) {
    return (
      <select
        ref={ref}
        className={cn(
          "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
          "disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  },
);
