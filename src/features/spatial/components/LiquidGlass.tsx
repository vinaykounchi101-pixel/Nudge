"use client";

import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type GlassVariant = "clear" | "frosted" | "deep" | "tinted";

const VARIANT_CLASS: Record<GlassVariant, string> = {
  clear: "liquid-glass-clear",
  frosted: "liquid-glass-frosted",
  deep: "liquid-glass-deep",
  tinted: "liquid-glass-tinted",
};

interface GlassSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  variant?: GlassVariant;
  children: ReactNode;
}

export function GlassSurface({
  variant = "frosted",
  className,
  children,
  ...props
}: GlassSurfaceProps) {
  return (
    <div
      className={cn(
        VARIANT_CLASS[variant],
        "rounded-3xl text-white",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

interface GlassPillProps extends HTMLAttributes<HTMLDivElement> {
  variant?: GlassVariant;
  children: ReactNode;
}

export function GlassPill({
  variant = "clear",
  className,
  children,
  ...props
}: GlassPillProps) {
  return (
    <div
      className={cn(
        VARIANT_CLASS[variant],
        "rounded-full text-white",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function GlassDock({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "liquid-glass-dock flex items-center justify-around rounded-full text-white",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

interface GlassButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: GlassVariant;
  active?: boolean;
}

export function GlassButton({
  variant = "clear",
  active = false,
  className,
  type = "button",
  children,
  ...props
}: GlassButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "glass-hit-target inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-white transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 disabled:cursor-not-allowed disabled:opacity-45",
        active
          ? "liquid-glass-tinted text-white"
          : `${VARIANT_CLASS[variant]} hover:bg-white/15`,
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface GlassSegmentedProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  className?: string;
}

export function GlassSegmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: GlassSegmentedProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/30 p-1",
        className,
      )}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(opt.value)}
            className={cn(
              "glass-hit-target rounded-full px-3 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400",
              selected
                ? "bg-white/20 text-white shadow-sm"
                : "text-white/65 hover:text-white",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
