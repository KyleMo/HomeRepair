import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 text-[15px] font-semibold transition-colors";

const variants = {
  primary: "bg-primary text-primary-foreground hover:bg-teal-800",
  secondary: "bg-teal-50 text-teal-800 hover:bg-teal-200",
  ghost: "border border-teal-200 text-teal-800 hover:bg-teal-50",
} as const;

type CtaLinkProps = ComponentProps<"a"> & { variant?: keyof typeof variants };

/** A link styled as a button, for email and outside links. */
export function CtaLink({ variant = "primary", className, ...props }: CtaLinkProps) {
  return <a className={cn(base, variants[variant], className)} {...props} />;
}
