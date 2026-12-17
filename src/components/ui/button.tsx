import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-[var(--nudge-radius-sm)] text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nudge-ring-offset)] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "bg-[var(--nudge-primary)] text-[var(--nudge-primary-fg)] hover:bg-[var(--nudge-primary-hover)] shadow-xs",
        secondary:
          "border border-[var(--nudge-border)] bg-[var(--nudge-surface)] text-[var(--nudge-text)] hover:bg-[var(--nudge-surface-soft)] shadow-2xs",
        ghost:
          "text-[var(--nudge-text-secondary)] hover:bg-[var(--nudge-surface-soft)] hover:text-[var(--nudge-text)]",
        danger:
          "bg-[var(--nudge-danger)] text-[var(--nudge-danger-text)] border border-transparent hover:opacity-90 shadow-xs",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-9 px-4",
        icon: "h-8 w-8 p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends
    ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({
  className,
  variant,
  size,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
