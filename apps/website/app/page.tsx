import type { Metadata } from "next";
import {
  ArrowUpRight,
  CalendarCheck,
  Check,
  ClipboardList,
  PhoneOff,
  X,
} from "lucide-react";

import { BookingPreview } from "@/components/booking-preview";
import { CtaLink } from "@/components/cta";
import { BOOK_DEMO_HREF, DEMO_URL, pageMeta } from "@/lib/site";

const TITLE = "FirstFix — online booking built for appliance repair";
const DESCRIPTION =
  "An online booking widget for appliance repair shops. Customers give you the appliance, brand, symptom and a model tag photo, then pick a confirmed appointment time.";

export const metadata: Metadata = pageMeta({
  title: TITLE,
  description: DESCRIPTION,
  path: "/",
});

const eyebrow =
  "text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground";

const proofPoints = [
  {
    icon: ClipboardList,
    title: "Guided diagnostic intake",
    body: "Appliance, brand, symptom, and a photo of the model tag. All of it captured before the tech rolls out, so the right parts can be on the van.",
  },
  {
    icon: CalendarCheck,
    title: "Real open times",
    body: "Not a request-a-time form. The customer picks a confirmed time from the openings you actually have.",
  },
  {
    icon: PhoneOff,
    title: "Bookings arrive complete",
    body: "No callback to ask what's actually wrong. The service call lands with everything you need to decide who goes and what they bring.",
  },
];

const steps = [
  {
    title: "What's broken",
    body: "The homeowner picks the appliance: washer, dryer, fridge, range, dishwasher.",
  },
  {
    title: "Who made it",
    body: "They choose the brand from a list, so you're not guessing from a voicemail.",
  },
  {
    title: "What it's doing",
    body: "Symptom questions change with the appliance. A dryer gets dryer questions.",
  },
  {
    title: "Model tag photo",
    body: "They snap the tag with their phone. You get the model number before anyone leaves the shop.",
  },
  {
    title: "Confirmed time",
    body: "They pick a time that works and the appointment is set.",
  },
];

const notIncluded = ["Invoicing", "Dispatch", "CRM", "Payroll"];

export default function Index() {
  return (
    <>
      {/* Hero */}
      <section className="border-b border-teal-200 bg-background">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center lg:gap-16 lg:py-28">
          <div>
            <p className={eyebrow}>For appliance repair shops</p>
            <h1 className="mt-4 text-4xl font-bold leading-[1.08] text-ink sm:text-5xl lg:text-6xl">
              Online booking built for appliance repair
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              A homeowner with a broken appliance tells you what it is, who made
              it, and what it's doing. Then they pick a time that works. You get
              a service call that's ready to run.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <CtaLink
                href={BOOK_DEMO_HREF}
                target="_blank"
                rel="noopener noreferrer"
              >
                Book a demo
              </CtaLink>
              <CtaLink
                href={DEMO_URL}
                target="_blank"
                rel="noopener noreferrer"
                variant="ghost"
              >
                Try the live demo
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </CtaLink>
            </div>
            <p className="mt-5 text-sm text-muted-foreground">
              The pilot is free. Nothing to switch, nothing to install on the
              truck.
            </p>
          </div>

          {/* What the shop sees: a copy of the console's Bookings page. */}
          <BookingPreview />
        </div>
      </section>

      {/* Proof points */}
      <section aria-labelledby="proof-heading" className="bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
          <p className={eyebrow}>Why shops use it</p>
          <h2
            id="proof-heading"
            className="mt-3 max-w-2xl text-3xl font-bold leading-tight text-ink sm:text-4xl"
          >
            Know the job before the truck rolls
          </h2>
          <ul className="mt-12 grid gap-5 md:grid-cols-3">
            {proofPoints.map(({ icon: Icon, title, body }) => (
              <li
                key={title}
                className="rounded-xl border border-teal-200 bg-card p-6 sm:p-7"
              >
                <span className="flex size-11 items-center justify-center rounded-lg bg-teal-50">
                  <Icon aria-hidden="true" className="size-5 text-teal-600" />
                </span>
                <h3 className="mt-5 text-lg font-semibold text-ink">{title}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">
                  {body}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* How it works + live demo */}
      <section
        id="how-it-works"
        aria-labelledby="how-heading"
        className="border-y border-teal-200 bg-background"
      >
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
            <div>
              <p className={eyebrow}>How it works</p>
              <h2
                id="how-heading"
                className="mt-3 text-3xl font-bold leading-tight text-ink sm:text-4xl"
              >
                Five questions your customer answers so you don't have to ask
              </h2>
              <p className="mt-5 leading-relaxed text-muted-foreground">
                The booking page carries your shop's logo and colors. Your
                customer never sees our name. They see yours.
              </p>

              <div className="mt-8 rounded-xl bg-teal-50 p-6">
                <h3 className="text-lg font-semibold text-teal-800">
                  See it for yourself in 30 seconds
                </h3>
                <p className="mt-2 leading-relaxed text-teal-800">
                  Book a pretend repair at a sample shop. It's the same page
                  your customers would use.
                </p>
                <CtaLink
                  href={DEMO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 w-full sm:w-auto"
                >
                  Open the live demo
                  <ArrowUpRight aria-hidden="true" className="size-4" />
                </CtaLink>
              </div>
            </div>

            <ol className="divide-y divide-teal-200 border-y border-teal-200">
              {steps.map((step, i) => (
                <li
                  key={step.title}
                  className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-4 py-6"
                >
                  <span
                    aria-hidden="true"
                    className="flex size-11 items-center justify-center rounded-full bg-teal-50 text-sm font-bold text-teal-800"
                  >
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-1 leading-relaxed text-muted-foreground">
                      {step.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Complement angle */}
      <section
        id="your-software"
        aria-labelledby="software-heading"
        className="bg-surface"
      >
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-2 lg:items-center lg:gap-20">
          <div>
            <p className={eyebrow}>Works with what you have</p>
            <h2
              id="software-heading"
              className="mt-3 text-3xl font-bold leading-tight text-ink sm:text-4xl"
            >
              Keep your software. Upgrade your booking experience.
            </h2>
            <p className="mt-5 leading-relaxed text-muted-foreground">
              Already paying for Housecall Pro, Jobber, or Workiz? Keep it.
              FirstFix is the front door, not the whole building. It handles the
              part where a customer with a dead dryer turns into a booked,
              qualified service call.
            </p>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              We're not asking you to move your customers, retrain your techs,
              or learn another system.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="rounded-xl border border-teal-200 bg-card p-6">
              <h3 className="font-semibold text-ink">What FirstFix does</h3>
              <ul className="mt-4 space-y-3 text-ink">
                {[
                  "Diagnostic intake",
                  "Model tag photo",
                  "Confirmed appointment times",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check
                      aria-hidden="true"
                      className="mt-1 size-4 shrink-0 text-teal-600"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-teal-200 bg-card p-6">
              <h3 className="font-semibold text-ink">What it leaves alone</h3>
              <ul className="mt-4 space-y-3 text-muted-foreground">
                {notIncluded.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <X
                      aria-hidden="true"
                      className="mt-1 size-4 shrink-0 text-muted-light"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section aria-labelledby="cta-heading" className="bg-teal-800">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
          <div className="max-w-2xl">
            <h2
              id="cta-heading"
              className="text-3xl font-bold leading-tight text-white sm:text-4xl"
            >
              See what a complete booking looks like for your shop
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-teal-50">
              Fifteen minutes on a call. We'll walk through the booking page,
              show you what arrives on your end, and answer whatever you want to
              ask. The pilot is free.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <CtaLink
                href={BOOK_DEMO_HREF}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white text-teal-800 hover:bg-teal-50"
              >
                Book a demo
              </CtaLink>
              <CtaLink
                href={DEMO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="border border-teal-200 bg-transparent text-white hover:bg-teal-600"
              >
                Try the live demo
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </CtaLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
