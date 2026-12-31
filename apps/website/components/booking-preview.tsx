import { Camera, ChevronDown, Pencil } from "lucide-react";
import { Manrope } from "next/font/google";

import { cn } from "@/lib/utils";

/*
 * A static copy of the console's Bookings page (apps/console/app/(protected)/
 * bookings/BookingCard.tsx + BookingDateContainer.tsx), so the hero shows what
 * a shop actually sees. Colours, sizes and weights are the console's MUI theme
 * values (components/providers/MaterialUiThemeProvider.tsx), written out as
 * Tailwind arbitrary values. Keep the two in step if the console card changes.
 *
 * The console switches layout on viewport breakpoints; this sits in a narrow
 * column, so it uses container queries on its own width instead.
 */

// The console's typeface. Not preloaded: it isn't the LCP text (the hero h1
// is), so it shouldn't compete with Inter for the first paint.
const manrope = Manrope({
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

type Status = "Scheduled" | "InProgress";

// Mirrors STATUS_CHIP and the MuiChip variants in the console theme.
const STATUS_CHIP: Record<Status, { label: string; className: string }> = {
  Scheduled: { label: "Scheduled", className: "bg-white text-[#3C4844]" },
  InProgress: {
    label: "In progress",
    className: "bg-[#FFF3E0] text-[#9A5B1F]",
  },
};

type ExampleBooking = {
  window: string;
  id: string;
  appliance: string;
  /** Brand the customer picked; the console shows it before the appliance. */
  brand: string;
  symptoms: string;
  customer: string;
  address: string;
  /** As formatPhoneNumber renders it. 555-01xx numbers are reserved for fiction. */
  phone: string;
  status: Status;
  /** Model tag photo, when the customer took one. */
  photoUrl?: string;
};

const bookings: ExampleBooking[] = [
  {
    window: "8 AM - 10 AM",
    id: "q7m2xk4f9a",
    appliance: "Refrigerator",
    brand: "Samsung",
    symptoms: "Not cooling, Ice maker not working",
    customer: "James Carter",
    address: "88 Birch Ave, Portland, OR",
    phone: "(503) 555 0142",
    status: "InProgress",
    photoUrl: "/model-tag-sample.webp",
  },
  {
    window: "10 AM - 12 PM",
    id: "h3t8wp1c6e",
    appliance: "Washer",
    brand: "Whirlpool",
    symptoms: "Won't drain, Water left in drum",
    customer: "Maria Lopez",
    address: "1420 Oak St, Portland, OR",
    phone: "(503) 555 0178",
    status: "Scheduled",
  },
];

// The theme's `label` typography variant: 14px / 700 / 1.4, text.secondary.
const label = "text-[14px] font-bold leading-[1.4] text-[#6B7A75]";

/**
 * The console opens an MUI Dialog; here the native popover API does the same
 * with no JavaScript: the button toggles the panel, Esc or a click outside
 * closes it, and the image only downloads once it's opened.
 */
function PhotoPreview({
  id,
  url,
  applianceLabel,
}: {
  id: string;
  url: string;
  applianceLabel: string;
}) {
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        className="inline-flex cursor-pointer items-center gap-1 self-start text-[12.5px] font-bold text-[#0F6E56] hover:underline"
      >
        <Camera aria-hidden="true" className="size-[15px]" />
        Model tag photo
      </button>

      <div
        id={id}
        popover="auto"
        className="m-auto w-[min(640px,calc(100vw-2rem))] rounded-[14px] border-0 bg-white p-0 text-[#12201C] shadow-2xl backdrop:bg-black/50"
      >
        <p className="px-6 pt-5 pb-4 text-[20px] font-bold">
          {applianceLabel}: model tag
        </p>
        <div className="px-6">
          <img
            src={url}
            alt={`Sample model tag photo for ${applianceLabel}`}
            width={640}
            height={331}
            loading="lazy"
            className="block h-auto w-full rounded-[4px] bg-[#F5F7F6]"
          />
        </div>
        <div className="flex justify-end px-6 pt-4 pb-5">
          <button
            type="button"
            popoverTarget={id}
            popoverTargetAction="hide"
            className="cursor-pointer rounded-[10px] bg-[#0F6E56] px-4 py-1.5 text-[14px] font-[650] text-white hover:bg-[#085041]"
          >
            Close
          </button>
        </div>
      </div>
    </>
  );
}

function BookingCard({
  booking,
  className,
}: {
  booking: ExampleBooking;
  className?: string;
}) {
  const chip = STATUS_CHIP[booking.status];
  const applianceLabel = `${booking.brand} ${booking.appliance}`;
  const popoverId = `tag-photo-${booking.id}`;

  return (
    <li
      className={cn(
        "relative overflow-hidden rounded-[14px] border border-[#E5EAE8] bg-white",
        className,
      )}
    >
      {/* The console's edit button and, below, its select box. Drawings only:
          nothing here can be edited, so they aren't controls or announced. */}
      <Pencil
        aria-hidden="true"
        className="absolute right-4 bottom-4 size-4 text-[#6B7A75]"
      />

      <div className="flex flex-col @[24rem]:flex-row @[24rem]:items-stretch">
        {/* Arrival window block */}
        <div className="relative flex shrink-0 flex-col items-center justify-center gap-0.5 bg-[#E1F5EE] p-2 text-[#085041] @[24rem]:w-[154px] @[24rem]:pl-9">
          <span
            aria-hidden="true"
            className="absolute top-1/2 left-2.5 size-[15px] -translate-y-1/2 rounded-[2px] border-2 border-[#6B7A75]"
          />
          <span
            className={cn(
              "mb-1 inline-flex h-6 items-center rounded-full px-2 text-[13px] font-semibold",
              chip.className,
            )}
          >
            {chip.label}
          </span>
          <p className="text-center text-[15px] font-bold">{booking.window}</p>
          <p className="truncate text-[12px] font-bold leading-[1.4] opacity-75">
            {booking.id}
          </p>
        </div>

        {/*
          The console toggles these details with a chevron button; <details>
          does the same here without JavaScript. The summary is the always-
          visible part of the card.
        */}
        <details className="booking-details group min-w-0 grow">
          <summary className="flex cursor-pointer list-none items-center gap-2 p-4 [&::-webkit-details-marker]:hidden">
            <div className="flex min-w-0 grow flex-col gap-0.5">
              {/* Wraps rather than truncating (the console truncates): the brand is the point here. */}
              <p className="text-[17px] font-bold">{applianceLabel}</p>

              <p className={cn(label, "truncate text-[12.5px] font-medium")}>
                {booking.symptoms}
              </p>

              <div className="flex min-w-0 flex-col @[24rem]:flex-row @[24rem]:gap-2">
                <p className={cn(label, "shrink-0 truncate text-[#12201C]")}>
                  {booking.customer}
                </p>
                <p
                  className={cn(label, "hidden font-normal @[24rem]:block")}
                  aria-hidden="true"
                >
                  ·
                </p>
                <p className={cn(label, "truncate font-normal")}>
                  {booking.address}
                </p>
              </div>
            </div>

            {/* The whole summary is the toggle; the chevron just says so. */}
            <ChevronDown
              aria-hidden="true"
              className="size-5 shrink-0 text-[#6B7A75] transition-transform duration-200 group-open:rotate-180"
            />
            <span className="sr-only">Show booking details</span>
          </summary>

          <dl className="mx-4 mb-4 grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-1.5 border-t border-[#E5EAE8] pt-3">
            <dt className={cn(label, "text-[12.5px]")}>Phone</dt>
            <dd className="text-[13.5px] font-semibold text-[#0F6E56]">
              {booking.phone}
            </dd>
            <dt className={cn(label, "text-[12.5px]")}>Technician</dt>
            <dd className="text-[13.5px] font-bold text-[#9A5B1F]">
              Unassigned
            </dd>
            <dt className={cn(label, "text-[12.5px]")}>Payment</dt>
            <dd className="text-[13.5px] font-semibold">Credit card</dd>
            {booking.photoUrl && (
              <>
                <dt className={cn(label, "text-[12.5px]")}>Photos</dt>
                <dd>
                  <PhotoPreview
                    id={popoverId}
                    url={booking.photoUrl}
                    applianceLabel={applianceLabel}
                  />
                </dd>
              </>
            )}
          </dl>
        </details>
      </div>
    </li>
  );
}

// Phones get one booking (two is too tall there); the count follows suit.
const bookingCount = (
  <>
    <span className="sm:hidden">1 booking</span>
    <span className="hidden sm:inline">{bookings.length} bookings</span>
  </>
);

export function BookingPreview() {
  return (
    <figure>
      <figcaption className="mb-3 flex items-baseline justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          What you see
        </span>
        <span className="text-sm text-muted-foreground">
          Bookings in your console
        </span>
      </figcaption>

      <div
        className={cn(
          manrope.className,
          "@container rounded-2xl border border-[#E5EAE8] bg-[#F5F7F6] p-4 text-[14px] text-[#12201C] sm:p-6",
        )}
      >
        {/* PageLayout header */}
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-[24px] font-bold tracking-[-0.3px]">Bookings</p>
            <p className={label}>{bookingCount}</p>
          </div>
          <span className="shrink-0 rounded-full bg-[#E1F5EE] px-3 py-1 text-xs font-semibold text-[#085041]">
            Example
          </span>
        </div>

        {/* BookingDateContainer */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-4">
            <p className="truncate text-[17px] font-bold">Today, Tue Mar 10</p>
            <p className={cn(label, "whitespace-nowrap")}>{bookingCount}</p>
          </div>
          <ul className="flex flex-col gap-2">
            {bookings.map((b, i) => (
              <BookingCard
                key={b.id}
                booking={b}
                className={i > 0 ? "hidden sm:block" : undefined}
              />
            ))}
          </ul>
        </div>
      </div>
    </figure>
  );
}
