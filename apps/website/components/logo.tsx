import { cn } from "@/lib/utils";

// The mark from app/icon.svg, inlined so the header and footer draw it with
// no extra request. Keep the path in step with that file.
const MARK_PATH =
  "M 999.74469 355.826477 C 1015.49646 405.06134 1024 457.537659 1024 512 C 1024 794.769775 794.769775 1024 512 1024 C 330.335663 1024 170.769104 929.388245 79.886627 786.751038 L 999.74469 355.826477 Z M 944.574341 237.973816 C 853.771118 94.932373 693.971863 0 512 0 C 229.230209 0 0 229.230225 0 512 C 0 566.764038 8.597987 619.519897 24.51771 668.991333 L 944.574341 237.973816 Z";

type LogoMarkProps = {
  /** Rendered size in px. */
  size?: number;
  variant?: "default" | "on-dark";
  className?: string;
};

export function LogoMark({
  size = 32,
  variant = "default",
  className,
}: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 1024 1024"
      width={size}
      height={size}
      aria-hidden="true"
      className={cn(
        "shrink-0",
        variant === "on-dark" ? "text-teal-400" : "text-teal-600",
        className,
      )}
    >
      <path fill="currentColor" fillRule="evenodd" d={MARK_PATH} />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("tracking-[-0.025em]", className)}>
      <span className="font-medium text-muted-foreground">First</span>
      <span className="font-bold text-ink">Fix</span>
    </span>
  );
}
