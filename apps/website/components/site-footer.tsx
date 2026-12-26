import Link from "next/link";

import { LogoMark } from "@/components/logo";
import { DEMO_URL } from "@/lib/site";

const footerLink = "rounded-sm text-sm text-teal-200 transition-colors hover:text-white";

export function SiteFooter() {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <div className="flex items-center gap-2.5">
              <LogoMark size={28} variant="on-dark" />
              <span className="text-lg tracking-[-0.025em]">
                <span className="font-medium text-teal-200">First</span>
                <span className="font-bold text-white">Fix</span>
              </span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-teal-200">
              Online booking built for appliance repair. Not a replacement for the software you
              already run your shop on.
            </p>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-12 gap-y-3 sm:flex sm:gap-10">
            <div className="flex flex-col gap-3">
              <Link href="/#how-it-works" className={footerLink}>
                How it works
              </Link>
              <a href={DEMO_URL} target="_blank" rel="noopener noreferrer" className={footerLink}>
                Live demo
              </a>
            </div>
          </nav>
        </div>

        <p className="mt-12 border-t border-white/15 pt-6 text-sm text-teal-200">
          © {new Date().getFullYear()} FirstFix. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
