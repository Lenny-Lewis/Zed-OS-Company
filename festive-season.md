# Festive Season Theme: "Lights On"

> **Status: built (7 Dec 2026).** See "What was built" at the end for how the code differs from this plan.

A temporary, self-switching festive layer for the Zed site, live **1 December → 2 January** (Nairobi time).
It turns on and off by date with no deploy, stays on-brand (black, white, `--brand` orange), and can't
hurt performance or accessibility.

---

## 1. What the research says

How the better sites handle it, from holiday design roundups and implementation guides (sources at the end):

| Pattern | Who / where | Takeaway for us |
|---|---|---|
| **Keep the brand, add an accent** | PayPal kept its layout and only added festive copy. Warby Parker kept to its plain design. | Don't redesign. Add a layer on top of the existing system. |
| **Shift the colour, don't replace it** | HubSpot and Squarespace examples change a background or accent while keeping primary colours. | Warm the orange we already have and add one festive accent (gold). |
| **Festive copy does the most work** | A seasonal CTA such as "Find the perfect gift" instead of "Shop now" | Rewrite a few headlines and CTAs. Copy costs nothing to load. |
| **Promo / announcement bar** | Shopify calls it the "unintrusive" way to share seasonal news. | Use one slim bar for holiday hours and the greeting. |
| **Light motion only** | Guides recommend "lightweight features to keep your site fast" and "a subtle snowfall effect". | One canvas effect at most. Pause it when the tab is hidden and skip it for reduced motion. |
| **Respect reduced motion** | web.dev, the OpenReplay snow guide, WP Snow Fall: hide the effect when `prefers-reduced-motion: reduce` | Required. We already have `usePrefersReducedMotion`. |
| **Date-driven, not hand-switched** | DEV posts on date-based Next.js themes and scheduled feature flags | One config of dates switches everything on and off automatically. |
| **Hidden extras (easter eggs)** | Google's "let it snow" search and Picnic's festive touches in its apps | One hidden extra rewards curious visitors without getting in anyone's way. |

### What we're deliberately *not* copying

- **No snow.** Kisumu is on the equator, so December there is warm. Snow is borrowed Northern-hemisphere
  imagery, and it would feel generic on a Kenyan brand. Our motif is **lights**: string lights, warm glow
  and twinkling stars. They suit an evening Christmas in Kenya, our dark UI and our orange brand colour.
- **No Santa, reindeer, clip-art or red-and-green.** Shopify's advice is that a conservative brand
  needs a "more subtle, organic" holiday design. We're a B2B tech partner, so the theme should be
  classy rather than playful.
- **No discount banners.** We don't sell retail. The festive message for us is **year-end thanks + plan 2027 with us**.

---

## 2. The concept: "Lights On"

The site's own visual language, the **orbit mark** and dark canvas, gets dressed for the season:

- The **Zed orbit mark** gains a small warm-gold point of light travelling its orbit, like a star.
- A thin **string of lights** hangs along the bottom edge of the navbar, made of tiny dots that twinkle slowly.
- **Hero sections** get a faint, slow-drifting field of warm bokeh/stars behind the content (one canvas).
- **Orange accents warm slightly toward gold** wherever they glow (CTAs, selection, focus rings).
- A slim **announcement bar** carries the greeting and holiday hours.

The overall effect should be "someone switched the fairy lights on in the office" rather than
"the website changed".

---

## 3. Calendar & phases (Africa/Nairobi)

| Phase | Dates | What changes |
|---|---|---|
| `festive` | 1 Dec → 11 Dec | Lights, colour warm-up, announcement bar: *"Season's greetings from Zed."* |
| `jamhuri` | 12 Dec | Bar swaps to *"Happy Jamhuri Day, Kenya."* Same visuals: no flag graphics, just the words. |
| `festive` | 13 Dec → 23 Dec | Bar: holiday hours / *"Planning 2027? Let's talk before the break."* |
| `christmas` | 24 Dec → 26 Dec | Bar: *"Merry Christmas from all of us at Zed."* Lights at full intensity. |
| `newyear` | 27 Dec → 2 Jan | Bar: *"Here's to 2027."* Lights soften; on 31 Dec–1 Jan the hero stars get a single slow "burst". |
| off | 3 Jan → | Everything removes itself. |

2026 dates: Jamhuri Day is Sat 12 Dec, Christmas Fri 25 Dec, Boxing Day Sat 26 Dec, New Year Fri 1 Jan 2027.

> **TODO (owner):** confirm office closure dates and response times for the holiday-hours line.
> Don't publish placeholder hours.

---

## 4. Visual tokens

Everything hangs off one attribute on `<html>`: `data-season="festive"` (plus `data-festive-phase="…"`).

```css
/* globals.css: only active in season */
:root[data-season="festive"] {
  --festive-gold: #f6c36a;          /* warm light: the one new colour */
  --festive-glow: rgba(253, 85, 29, 0.35);  /* --brand at low alpha, for halos */
  --brand-warm: color-mix(in oklab, var(--brand) 82%, var(--festive-gold));
}
:root[data-season="festive"] ::selection { background: var(--brand-warm); }
```

Rules:
- **One new hue only** (gold). Orange stays the hero; gold is the "light" colour.
- Gold on black must pass contrast for any *text* (`#f6c36a` on `#09090b` ≈ 11:1, fine). Use gold for light
  and small text only, never as a large fill behind text.
- No new fonts. If we want a festive word-mark moment, use the existing **Newsreader italic**.

---

## 5. Touch points (by surface)

| Surface | File(s) | Change | Priority |
|---|---|---|---|
| Announcement bar | new `src/components/festive/FestiveBar.jsx`, mounted in `SiteChrome.js` | Phase-based message + dismiss (×), remembered in `localStorage` for the session | P0 |
| Global tokens | `src/app/globals.css` | `[data-season]` block above | P0 |
| Navbar lights | `src/components/Navbar.js` / `ui/navbar.tsx` | 1px row of CSS-only dots under the bar, staggered `opacity` twinkle (no JS) | P0 |
| Orbit mark | `src/components/ui/zed-orbit-mark.tsx`, `Logo.js` | Gold dot orbiting (CSS `offset-path` or rotate); static dot for reduced motion | P1 |
| Hero lights | new `festive/FestiveLights.jsx` (canvas), placed in `PageHero.js` and home hero | ≤ 40 slow warm bokeh particles, behind content, `pointer-events:none` | P1 |
| Preloader | `src/components/Preloader.tsx` | Swap tagline for a festive one during season | P2 |
| CTAs / copy | `src/data/home.js`, `HomeContact.jsx`, `contact/` | See copy deck. Swap via a `seasonal(copy)` helper so defaults come back by themselves | P1 |
| Footer | `src/components/Footer.js` | One line: *"Thank you for building with us in 2026."* | P2 |
| WhatsApp button | `WhatsAppButton.js` | Soft gold halo pulse (once, on load). No hats. | P2 |
| Page transition | `transition/PageTransition.*` | Optional: overlay tints warm and a few lights twinkle during the wipe | P3 |
| Easter egg | anywhere | Clicking the orbit mark 5× starts a 3-second light burst | P3 |

---

## 6. Copy deck

Tone: warm, short, grown-up. Thank clients first, then point to 2027.

- Bar (festive): **Season's greetings from Zed. Thank you for a great 2026.**
- Bar (pre-break): **Planning for 2027? Let's talk before the break →** (links to `/contact`)
- Bar (holiday hours): **We're on a short break from [DATE] to [DATE]. WhatsApp stays on for urgent support.** *(owner to fill)*
- Bar (Jamhuri): **Happy Jamhuri Day, Kenya.**
- Bar (Christmas): **Merry Christmas from all of us at Zed.**
- Bar (New Year): **Here's to 2027. Let's build it together.**
- Home CTA swap: "Let's talk" → **"Plan 2027 with us"**
- Contact page intro: **"Closing the year with a project in mind? Tell us now and we'll start strong in January."**
- Footer: **Thank you for building with us in 2026.**

---

## 7. Implementation

### Why the date check runs in the browser

Our pages are prerendered, so a `new Date()` in a Server Component would be frozen at **build time** and the
theme would never turn off without a redeploy. A `useEffect` check would flash the normal theme first.
The Next 16 guide (`node_modules/next/dist/docs/01-app/02-guides/preventing-flash-before-hydration.md`)
recommends an **inline script that runs before first paint**, and `layout.js` already has one (`zedos-preinit`).
We extend that script.

### Single source of truth: `src/lib/season.js`

```js
// All dates are Africa/Nairobi calendar days, inclusive.
export const FESTIVE = {
  start: '2026-12-01',
  end: '2027-01-02',
  phases: [
    { id: 'jamhuri',   from: '12-12', to: '12-12' },
    { id: 'christmas', from: '12-24', to: '12-26' },
    { id: 'newyear',   from: '12-27', to: '01-02' },
  ], // anything else inside the window = 'festive'
}
```

Next year, changing `start` and `end` is the only edit needed.

### Pre-paint script (added to `zedos-preinit` in `layout.js`)

Pseudocode, kept tiny and wrapped in `try`:
1. Read the override: `?season=on|off` in the URL (stored in `sessionStorage`) → for QA/preview.
2. Today in Nairobi: `new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Nairobi'}).format(new Date())` → `YYYY-MM-DD`.
3. If inside the window → `documentElement.setAttribute('data-season','festive')` and `data-festive-phase`.
4. If `localStorage['zedos:lights']==='off'` → also set `data-lights="off"` (user turned motion off).

`<html>` already has `suppressHydrationWarning`, so the attributes set before hydration are safe.
Serialize `FESTIVE` into the script with `JSON.stringify` so the dates live in one place.

### Client side

- `useSeason()` hook: reads `document.documentElement.dataset` through `useSyncExternalStore`
  (same pattern as `use-prefers-reduced-motion.js`, server snapshot = `null`).
- `FestiveLights` and `FestiveBar` load with `next/dynamic` **only when the season is active**, so they add
  zero JS to the bundle outside the season.
- All CSS is scoped under `:root[data-season="festive"]`, so it does nothing outside the window.

### Motion rules (non-negotiable)

- `prefers-reduced-motion: reduce` → no canvas, no twinkle. Lights show as **static** glowing dots.
- `[data-intro-active]` → don't start the canvas until the preloader finishes (match existing intro gating).
- Canvas: `requestAnimationFrame`, **pause on `visibilitychange`** and when the hero is off-screen
  (`IntersectionObserver`), DPR capped at 2, ≤ 40 particles desktop / ≤ 16 mobile, `aria-hidden="true"`.
- Give users a **"Lights off" toggle** (small bulb icon in the festive bar) that persists the choice to `localStorage`.
- No sound, ever.

---

## 8. Acceptance checklist

- [ ] Theme appears on 1 Dec and disappears on 3 Jan (Nairobi) **without a deploy**. Test with `?season=on/off`
      and by faking the date in DevTools.
- [ ] No flash of the non-festive theme on load, and no hydration warnings in the console.
- [ ] Lighthouse performance on `/` and `/services` within **±2 points** of the current baseline; CLS unchanged
      (reserve the bar's height, or overlay it, so content doesn't jump).
- [ ] Reduced motion: nothing moves anywhere.
- [ ] Bar is dismissible, keyboard-reachable, and announced as a `region` with a label.
- [ ] Text contrast ≥ 4.5:1 everywhere gold is used for text.
- [ ] Mobile: bar fits on one line at 360px (shorter copy variant if needed); canvas particle count reduced.
- [ ] Holiday hours text confirmed by the owner before launch.
- [ ] Out of season, the JS bundle diff is ~0 KB (dynamic imports never load).

---

## 9. Rollout (today is 7 Dec 2026)

1. **8 Dec:** `season.js`, pre-paint script, tokens, FestiveBar (P0). Ship.
2. **9–10 Dec:** navbar lights, orbit-mark star, copy swaps (P1). Ship before **Jamhuri Day (12 Dec)**.
3. **11–18 Dec:** hero canvas lights, preloader/footer/WhatsApp touches (P1–P2).
4. **Optional:** page-transition tint and easter egg (P3) if time allows.
5. **3 Jan:** confirm it switched itself off. Leave the code in place for 2027 and update only the dates.

---

## Sources

- HubSpot, [12 Festive Examples of Holiday-Themed Homepage Designs](https://blog.hubspot.com/agency/holiday-homepage-designs) and [holiday homepage design examples](https://blog.hubspot.com/marketing/holiday-homepage-design-examples)
- Shopify, [5 store design elements to maximize holiday ROI](https://www.shopify.com/partners/blog/78677318-5-shopify-store-design-elements-to-maximize-holiday-roi) and [10 Christmas-themed ecommerce websites](https://www.shopify.com/partners/blog/10-beautiful-christmas-themed-ecommerce-websites-to-get-you-in-the-holiday-spirit)
- Squarespace, [Last-Minute Holiday Website Design Ideas](https://pros.squarespace.com/blog/quick-holiday-web-design)
- Bluehost, [Christmas Website Design Ideas](https://www.bluehost.com/blog/christmas-website-design/)
- IONOS, [Getting your website Christmas-ready](https://www.ionos.com/digitalguide/websites/web-design/getting-your-website-christmas-ready)
- OpenReplay, [Add a snowfall effect to your website](https://blog.openreplay.com/add-snowfall-effect-website/) (canvas, visibility pausing, reduced motion)
- web.dev, [prefers-reduced-motion](https://web.dev/articles/prefers-reduced-motion) and [Learn Accessibility: motion](https://web.dev/learn/accessibility/motion)
- Picnic Engineering, [Making our apps festive with Christmas decorations](https://jobs.picnic.app/blogs/making-our-apps-festive-with-christmas-decorations)
- IndieWeb, [holiday theme](https://indieweb.org/holiday_theme)
- DEV, [Holiday-based theme switching on a portfolio](https://dev.to/francistrdev/implemented-a-feature-where-the-theme-on-my-portfolio-changes-based-on-the-holiday-because-its-31jo) and [Seasonal UX on a Next.js site](https://dev.to/ri_ki_251ca3db361b527f552/umemura-farm-website-devlog-6-facing-the-truth-behind-seasonal-ux-268m)
- Vercel, [Flags as code in Next.js](https://vercel.com/blog/flags-as-code-in-next-js)
- The Rio Times, [Kenya holidays December 2026](https://www.riotimesonline.com/kenya-holidays-december-2026-us-visitors/)
- DHL Kenya, [Make your Kenyan e-shop shine this holiday season](https://www.dhl.com/discover/en-ke/e-commerce-advice/e-commerce-best-practice/make-your-kenyan-e-shop-shine-this-holiday-season)

---

## What was built

| Piece | Where |
|---|---|
| Dates, phases, bar copy, holiday-break setting | `src/lib/season.js`: next year, change `FESTIVE_YEAR`; set `HOLIDAY_BREAK` once closure dates are known |
| Pre-paint script | `layout.js` (`#zedos-season`) |
| `useSeason()` hook, lights toggle | `src/lib/use-season.js` |
| Message card + lights on/off + dismiss | `src/components/festive/FestiveBar.jsx`, `festive.css` |
| Hero lights (canvas) | `src/components/festive/FestiveLightsCanvas.jsx`, on the home hero (`TechLandingHero.jsx`) |
| Entry points | `src/components/festive/Festive.jsx` (`FestiveChrome`, `FestiveLights`, `useSeasonalText`) |
| Navbar string of lights, CTA "Plan 2027", gold star on the orbit mark | `curtain-navigation.tsx`, `zed-orbit-mark.tsx`, `globals.css` |
| Footer + home contact copy, WhatsApp halo | `Footer.js`, `HomeContact.jsx`, `WhatsAppButton.js` |
| Home hero 3D Christmas tree (replaces the ink sculpture in season) | `src/components/festive/FestiveTree3D.tsx`, `public/models/festive-tree/`, `seasonalArt` prop on `ink-orbit-hero.tsx`, CSS in `globals.css`. Model rebuilt by `tools/build-festive-tree.py`. **Licence to confirm:** see `public/models/festive-tree/License.txt` |

How it differs from the plan:
- **The bar is a small card pinned bottom-left, not a strip across the top.** The header is fixed and
  the heroes are full-screen, so a top strip would either push content down (CLS) or cover the header.
  The card overlays the page and doesn't move anything.
- **Not built:** preloader tagline (the intro has no tagline to swap), page-transition tint and the
  easter egg (both P3).
- **Hero lights are on the home hero only.** `PageHero.js` isn't used, and the other pages already have
  their own 3D heroes. Add `<FestiveLights />` inside any `relative` container to add lights elsewhere.

QA: `?season=on`, `?season=off`, `?season=christmas` (any phase id), `?season=auto` to clear the override.
