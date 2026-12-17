import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

export function Input({ className, ...props }: InputProps) {
  return (
    <input
      className={cn(
        "flex h-9 w-full rounded-[var(--nudge-radius-sm)] border border-[var(--nudge-border)] bg-[var(--nudge-surface)] px-3 py-1.5 text-sm text-[var(--nudge-text)] placeholder:text-[var(--nudge-text-muted)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--nudge-ring-offset)] disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
