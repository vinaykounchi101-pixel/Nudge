import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border border-transparent px-2.5 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        neutral:
          "border-[var(--nudge-border)] bg-[var(--nudge-surface-soft)] text-[var(--nudge-text-secondary)]",
        low: "bg-[var(--nudge-warning)] text-[var(--nudge-warning-text)]",
        medium: "bg-[var(--nudge-primary-soft)] text-[var(--nudge-info-text)]",
        high: "bg-[var(--nudge-danger)] text-[var(--nudge-danger-text)]",
        overdue: "bg-[var(--nudge-danger)] text-[var(--nudge-danger-text)]",
        lavender:
          "bg-[var(--nudge-lavender)] text-[var(--nudge-lavender-text)]",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
