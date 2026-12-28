# FirstFix — brand and build guide

Last updated: December 2026.

---

## What FirstFix is

An online booking widget built specifically for **home appliance repair businesses**. A homeowner with a broken appliance books through a guided diagnostic flow; the shop receives a fully qualified appointment with the appliance type, brand, symptoms, and a photo of the model tag.

It is deliberately **not** field service management software — no invoicing, dispatch, CRM, or payroll. It is the conversion-optimized front door that plugs into whatever the shop already uses.

**Two audiences. Do not confuse them:**

- **The customer (B2B):** appliance repair shop owners, 1–10 technicians. Non-technical, busy, skeptical of software, frequently reading email on a phone between jobs. The FirstFix brand is for them.
- **The end user:** a stressed homeowner on a phone next to a leaking washer. The booking widget is white-labeled with each shop's own logo and colors; the only FirstFix branding they see is the small "Powered by FirstFix" badge under the footer buttons.

Domain: `usefirstfix.com`. The name is one word, two capitals: **FirstFix**. Never "First Fix", "Firstfix", or "FIRSTFIX".

---

## The apps

A pnpm + Turbo monorepo. Each app has its own look; this guide's brand rules apply in full to the website only.

| App             | What it is                                                   | Port | Styling                                                          | Font    |
| --------------- | ------------------------------------------------------------ | ---- | ---------------------------------------------------------------- | ------- |
| `apps/website`  | Marketing site at `usefirstfix.com`                          | 3002 | Tailwind v4                                                      | Inter   |
| `apps/console`  | The shop's admin console (bookings, settings). Behind login. | 3000 | MUI, theme in `components/providers/MaterialUiThemeProvider.tsx` | Manrope |
| `apps/portal`   | The embedded customer booking flow. Themed per shop.         | 3001 | Per-shop brand settings                                          | Poppins |
| `packages/data` | Prisma schema, migrations, seed                              |      |                                                                  |         |

- **Website:** follows everything below.
- **Console:** uses the same teal ramp, but keeps its own font (Manrope) and MUI theme values. Don't migrate it to Inter or to the website's greys. Its theme is the source of truth for console colors.
- **Portal:** does **not** use FirstFix branding, with one exception: the "Powered by FirstFix" badge (`apps/portal/components/layout/PoweredBy.tsx`), which uses the raster mark, the Inter wordmark and fixed brand colors on its own white chip. Everything else (colors, logo) comes from the shop's settings (`DEFAULT_COMPANY_BRANDING` when unset).
- **Transactional email sent by FirstFix itself** follows the website rules.

---

## Color

A teal ramp plus neutrals. Use the ramp — don't invent intermediate shades.

| Token         | Hex       | Use                                                                              |
| ------------- | --------- | -------------------------------------------------------------------------------- |
| `teal-50`     | `#E1F5EE` | Pale fills, selected states, info panels                                         |
| `teal-200`    | `#9CCFBE` | Borders, dividers, disabled accents                                              |
| `teal-400`    | `#4BA88C` | **Graphics only** — the logo on dark, icon strokes. Fails text contrast on white |
| `teal-600`    | `#0F6E56` | Primary buttons, links, brand text, the logo on light                            |
| `teal-800`    | `#085041` | Text on `teal-50`, hover state for primary                                       |
| `ink`         | `#12201C` | Body text, headings, dark surfaces                                               |
| `muted-ink`   | `#5A6663` | Secondary text, labels, captions                                                 |
| `muted-light` | `#8CA39B` | Placeholder text, tertiary detail                                                |
| `surface`     | `#F2F4F3` | Off-white page sections                                                          |
| `white`       | `#FFFFFF` | Cards, primary background                                                        |

**Contrast rules — enforce these, they are not suggestions:**

- `#0F6E56` on white ≈ 5.8:1 — passes AA for all text. Safe for buttons with white text.
- `#5A6663` on white ≈ 5.7:1 — passes. Use for all secondary copy.
- `#4BA88C` on white ≈ 2.8:1 — **fails**. Never use for text at any size. Logo, icons, and decorative strokes only.
- `#085041` on `#E1F5EE` ≈ 7.8:1 — passes. This is the pairing for tinted callouts.
- Never put white text on `teal-400` or anything lighter.

**Button patterns:**

- Primary: `bg-teal-600 text-white`, hover `bg-teal-800`
- Secondary: `bg-teal-50 text-teal-800`, hover `bg-teal-200`
- Ghost: `border border-teal-200 text-teal-800`, hover `bg-teal-50`

**Where the tokens live (website):** Tailwind v4 has no `tailwind.config.js`. The tokens are CSS variables in `apps/website/app/globals.css` (in oklch, with the hex in a comment), exposed to Tailwind through `@theme inline`. So `bg-teal-600`, `text-ink`, `text-muted-light` and `bg-surface` work as classes. Add new tokens there, not as arbitrary values.

The website also has shadcn-style semantic tokens on top of the ramp. Note the naming: **`muted` is a background color** (it maps to `surface`); for secondary text use **`text-muted-foreground`** (which maps to `muted-ink`). Never `text-muted`.

---

## Logo

The mark is a **slotted screw head seen from above**: a solid disc with a single slot running edge to edge at a slight tilt. The slot is a true knockout — cut through the disc, not painted on top — so the background shows through it.

### Where each asset is used

| Asset                                                       | What it is                                    | Used for                                                                     |
| ----------------------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------- |
| `LogoMark` in `apps/website/components/logo.tsx`            | The mark as an inline React SVG               | Header (`teal-600`, 32px) and footer (`variant="on-dark"`, `teal-400`, 28px) |
| `apps/website/app/icon.svg`                                 | Ink disc; switches to `teal-400` in dark mode | Browser tab icon in modern browsers                                          |
| `apps/website/app/favicon.ico`                              | 16 and 32px raster                            | Browser tab icon fallback                                                    |
| `apps/website/app/apple-icon.png`                           | 180px, `teal-400` disc on ink                 | iPhone/iPad home screen                                                      |
| `apps/website/app/opengraph-image.png`, `twitter-image.png` | 1200×630 lockup on ink                        | Link previews when the site is shared                                        |

**Color by background:** `teal-600` on white and light backgrounds, `teal-400` on dark (ink) backgrounds. The favicon is ink so it reads on a light browser tab, and teal-400 on a dark one.

### Rules

- **Never recolor the mark** beyond the colors above. No gradients, no drop shadows, no outlines, no rotation.
- **The inline component, not an image.** In React, use `LogoMark`, which draws the SVG path inline so it needs no network request and its color comes from tokens. Don't load the mark from a file for in-page use.
- **One shape everywhere.** `LogoMark` holds the same path as `app/icon.svg`. If the mark changes, update both.
- **Below 28px, use the raster favicon**, not a scaled-down `LogoMark`; the slot gets too thin to read.
- Clear space around the mark: at least 15% of its diameter on all sides.

### Wordmark

Always rendered as text, never as an image. Use the `Wordmark` component in `apps/website/components/logo.tsx`:

```tsx
<span className="tracking-[-0.025em]">
  <span className="font-medium text-muted-foreground">First</span>
  <span className="font-bold text-ink">Fix</span>
</span>
```

On dark backgrounds (the footer): "First" in `text-teal-200`, "Fix" in `text-white`.

Email will need PNG lockups (most clients won't render SVG or web fonts). None exist yet; create them when email is built rather than rendering the wordmark as text there.

---

## Typography

**Website:** **Inter**, weights 400, 500, 600, 700, loaded with `next/font` (self-hosted, no request to Google). No other families, with one exception: the hero's example console card uses **Manrope** because it mirrors the real console.

**Console:** **Manrope**, via `next/font` in `apps/console/app/layout.tsx`. Sizes and weights come from the MUI theme.

Website type rules:

- Headings: tight tracking (`-0.025em`), weight 600–700, `text-ink`
- Body: weight 400, `leading-relaxed`, `text-ink` or `text-muted-foreground`
- Eyebrows and labels: 12px, weight 600, `uppercase tracking-[0.12em] text-muted-foreground`
- **Sentence case everywhere.** Never Title Case; ALL CAPS only for eyebrow labels.

---

## Landing page specifics

The reader is a shop owner, not a founder or a developer. Write like you're addressing someone who fixes dryers for a living and has been burned by software before.

**Required structure:**

1. **A headline that names the niche explicitly.** "Online booking built for appliance repair." Specificity _is_ the positioning — a generic "scheduling software for service businesses" headline destroys the product's only advantage.
2. **Three concrete proof points:**
   - Guided diagnostic intake — appliance, brand, symptom, and a photo of the model tag, captured before the tech rolls out
   - Real open times, not request-a-time — the customer picks a confirmed appointment time from the shop's actual openings
   - Bookings arrive complete, so no callback to ask what's actually wrong
3. **A live demo link** to a sample shop's booking page. The product sells itself in 30 seconds of clicking; a static screenshot does not.
4. **The complement angle:** "Keep your software. Upgrade your booking experience." Most prospects already pay for Housecall Pro, Jobber, or Workiz — you are not asking them to switch anything.
5. **A contact / book-a-demo CTA.** No signup flow yet.

**Never state or imply a fixed appointment length** ("2-hour window", "arrival window", etc.). Job length varies by shop and by job. Say the customer picks a time.

**Needed before SMS launches** — A2P 10DLC registration needs both as public URLs before SMS can be enabled. They are intentionally **not live yet**; don't add them until asked:

- `/privacy` — must state explicitly that mobile information is not shared with third parties or affiliates for marketing
- `/terms`

**Do not include:**

- A pricing page. The pilot is free; pricing is not public yet.
- Customer logos, testimonials, review counts, or "trusted by N shops." **There are no customers yet.** Emit `[PLACEHOLDER: testimonial]` and let a human fill it in. Never invent social proof.
- Invented statistics. If a number would help, write `[STAT: source needed]`.
- Fake dashboard screenshots or mocked-up data presented as real. A clearly labeled example is fine: the hero's booking card (`apps/website/components/booking-preview.tsx`) is marked "Example" and stays.
- Cookie banners, chat widgets, newsletter modals.

**Voice:**

- Plain, direct, specific. Short sentences.
- Talk in their units: service calls, truck rolls, parts on the van, callbacks, no-shows.
- Banned: leverage, seamless, revolutionize, unlock, empower, "powered by AI", game-changing, effortless.
- No exclamation marks in body copy.

---

## Technical constraints

- The website is its own Next.js app (`apps/website`), separate from the console and portal. Its homepage is the root route.
- Icon and social assets use Next.js App Router file conventions in `apps/website/app/`: `favicon.ico`, `icon.svg`, `apple-icon.png`, `opengraph-image.png`, `twitter-image.png`. Keep them in `app/`, not `public/`. Don't hand-write the corresponding `<link>` and `<meta>` tags.
- The hero's example booking card copies the console's booking card (`apps/console/app/(protected)/bookings/BookingCard.tsx`). When the console card changes, update `booking-preview.tsx` to match.
- Mobile-first. Test at 375px.
- Performance budget: LCP under 2s on 4G. No hero video, no unoptimized images, no animation libraries for decoration. Don't add MUI or other runtime CSS-in-JS to the website.
- Accessibility is not optional: real `<button>` and `<a href>`, labeled inputs, `aria-label` on icon-only buttons, visible focus states, 4.5:1 text contrast minimum.
- No third-party scripts unless explicitly asked. Fonts are self-hosted through `next/font`.
- Respect `prefers-reduced-motion` on any animation.
