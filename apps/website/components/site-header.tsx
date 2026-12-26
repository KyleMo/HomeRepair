import Link from "next/link";

import { CtaLink } from "@/components/cta";
import { LogoMark, Wordmark } from "@/components/logo";
import { BOOK_DEMO_HREF, DEMO_URL } from "@/lib/site";

const navLink =
  "rounded-sm text-sm font-medium text-muted-foreground transition-colors hover:text-ink";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-teal-200 bg-background">
      <a
        href="#main"
        className="sr-only rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground focus:not-sr-only focus:absolute focus:left-4 focus:top-3"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" aria-label="FirstFix home" className="flex items-center gap-2.5 rounded-sm">
          <LogoMark size={32} />
          <Wordmark className="text-xl" />
        </Link>

        <nav aria-label="Main" className="flex items-center gap-6">
          <Link href="/#how-it-works" className={`${navLink} hidden md:inline`}>
            How it works
          </Link>
          <Link href="/#your-software" className={`${navLink} hidden md:inline`}>
            Works with your software
          </Link>
          <a
            href={DEMO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={`${navLink} hidden sm:inline`}
          >
            Live demo
          </a>
          <CtaLink
            href={BOOK_DEMO_HREF}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-10 px-4 text-sm"
          >
            Book a demo
          </CtaLink>
        </nav>
      </div>
    </header>
  );
}
