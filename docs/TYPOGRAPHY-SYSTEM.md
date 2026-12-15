# Clinic Genie — Typography System

The single source of truth for type on the marketing site. Tokens live in
`app/globals.css` (`:root`) and are exposed as Tailwind utilities in
`tailwind.config.ts` (`theme.extend.fontSize`). Use the utilities; do not hardcode
`px`/`rem` font sizes in components or CSS modules.

## 1. Scale

A **major third (1.25)** scale rounded to the **4px grid**, matching the reference
scale (12 / 14 / 16 / 20 / 24 / 32 / 40 / 48–64). Headings are **fluid**: they grow
linearly between a **375px** and a **1280px** viewport and stop growing beyond 1280px,
so headings are never oversized on 1920px or 2560px screens. Text sizes from body copy down are fixed.

| Role | Utility | Token | 320–375px | 768px | 1024px | ≥1280px | Line height | Letter spacing | Weight |
|---|---|---|---:|---:|---:|---:|---|---|---|
| Display / hero (large) | `text-5xl` | `--text-display` | 40 | ≈47 | ≈51 | 56 | 1.1 | per heading (`tracking-tight`) | 700 |
| H1 / page hero | `text-h1`, `text-4xl` | `--text-h1` | 36 | ≈41 | ≈45 | 48 | 1.15 | −0.02em | 700 |
| H2 / section heading | `text-h2`, `text-3xl` | `--text-h2` | 28 | ≈33 | ≈37 | 40 | 1.2 | −0.02em | 700 |
| H3 | `text-h3`, `text-2xl` | `--text-h3` | 24 | ≈27.5 | ≈30 | 32 | 1.25 | −0.01em | 600 |
| H4 | `text-h4`, `text-xl` | `--text-h4` | 20 | ≈23.5 | ≈26 | 28 | 1.3 | −0.01em | 600 |
| H5 | `text-h5` | `--text-h5` | 20 | ≈22 | ≈23 | 24 | 1.35 | 0 | 600 |
| Subtitle | `text-subtitle` | `--text-subtitle` | 20 | ≈22 | ≈23 | 24 | 1.4 | 0 | — |
| Subheading / card title | `text-h6`, `text-lg` | `--text-h6` | 20 | 20 | 20 | 20 | 1.4 | 0 | 500 (sans) |
| Lead paragraph | `text-lead` | `--text-lead` | 16 | ≈17.7 | ≈19 | 20 | 1.6 | 0 | 400 |
| Body (reading paragraphs) | `text-body` | `--text-body` | 16 | 16 | 16 | 16 | 1.625 | 0 | 400 |
| Body (UI text) | `text-base` | `--text-body` | 16 | 16 | 16 | 16 | 1.5 | 0 | 400 |
| Long-form reading | `text-body leading-reading`, `.prose-reading` | — | 16 | 16 | 16 | 16 | **1.75** | 0 | 400 |
| Body small / secondary | `text-sm` | `--text-sm` | 14 | 14 | 14 | 14 | 1.5 | 0 | 400–600 |
| Caption / tag / meta | `text-xs`, `text-caption` | `--text-xs`, `--text-caption` | 12 | 12 | 12 | 12 | 1.5 | 0 (or 0.05em uppercase) | 400–600 |
| Eyebrow (uppercase) | `text-kicker` | `--text-kicker` | 12 | 12 | 12 | 12 | 1.5 | **0.18em** | 600 |
| Navigation label (desktop) | `text-nav` | `--text-nav` | — | — | 14 | 16 | 1.5 | 0.01em | 600 |
| Button / CTA | `.btn-cta`, `.btn-shell` | `--text-button` | 16 | 16 | 16 | 16 | 1.25 | 0.01em | 600 |
| Button / CTA (compact) | `.btn-cta-sm`, `.btn-shell-sm` | `--text-button-sm` | 14 | 14 | 14 | 14 | 1.25 | 0.01em | 600 |
| Form input | `text-base` | `--text-body` | 16 | 16 | 16 | 16 | 1.5 | 0 | 400 |

Fluid formula: `clamp(min, intercept + slope·vw, max)`, where the slope is
`(max − min) / (1280 − 375)`. Because the intercept is in `rem`, every heading still
scales with the visitor's browser font-size setting (`html { font-size: 100% }`).

**Core sizes in regular use:** 12, 14, 16, 20, plus the heading steps 24, 28, 32, 40 and 48.
Above 1280px, the audit found 11 distinct rendered sizes; before this change it found 19.

## 2. Font families and weights

| Family | Tailwind | Used for | Weights loaded |
|---|---|---|---|
| Outfit | `font-display` | Headings, card titles, pull quotes, display numerals | 400, 600, 700 |
| Instrument Sans | `font-sans` (default) | Body, UI, navigation, buttons, forms, eyebrows | 400, 500, 600, 700 |
| JetBrains Mono | `font-mono` | Numeric labels in eyebrows (step numbers) | 500 |

- Weights: Regular 400 · Medium 500 · Semibold 600 · Bold 700.
- **Outfit has no 500 or 800 file loaded.** Use `font-normal`, `font-semibold` or
  `font-bold` with `font-display`. Do not use `font-medium` or `font-extrabold`, because the browser falls back
  to the nearest loaded weight. Existing usages were changed to the weight that was
  actually rendering, so nothing looks different.
- Font loading is unchanged: `next/font/google` in `app/layout.tsx`.

## 3. Line height and letter spacing

- Headings tighten as they grow: 1.1 (display) → 1.15 (H1) → 1.2 (H2) → 1.25 (H3) →
  1.3 (H4) → 1.35–1.4 (H5, H6, subtitle).
- UI text 1.5 · reading paragraphs 1.625 (matches the dominant `leading-relaxed`) ·
  long-form (articles, legal) 1.75 (`leading-reading` / `.prose-reading`).
- Letter spacing: −0.02em on H1/H2; −0.01em on H3/H4; 0 on body text; 0.18em on uppercase
  eyebrows (an approved brand value from `docs/BUILD_SPEC.md`). Other uppercase labels use
  `tracking-wide` / `tracking-wider` (0.025–0.05em).

## 4. Responsive rules

- Body text never drops below 16px. Secondary text 14px, captions 12px. **No text under
  12px** (the audit found 0 elements below 12px at every tested width).
- Heading semantics (`h1`–`h4`) are independent of visual size. Choose the utility by
  role, not by tag.
- Measure: section descriptions are capped at `min(75%, 70ch)`, about 65 characters per line, and
  long-form reading uses `.prose-reading` (`--prose`, 45rem). That gives a median of 69 characters per line
  on the Terms page at 1440px.
- Below 640px, primary descriptions (`.desc-p1`) take 75% of the content width
  (an approved mobile rule).
- `h1`–`h4` use `overflow-wrap: break-word`. Headings use `text-balance` and
  paragraphs use `text-pretty` to avoid orphans.
- Spacing around text follows the 8px system (4px minimum step).

## 5. Usage guidelines

| Need | Use |
|---|---|
| Page hero heading | `font-display text-h1` (add `uppercase tracking-tight` only where the design already does) |
| Section heading | `SectionHeading` / `font-display text-h2` |
| Sub-section heading | `font-display text-h3` or `text-h4` |
| Card / item title | `font-display text-h6 font-semibold` (20px) |
| Eyebrow | `SectionEyebrow` / `text-kicker uppercase` |
| Hero / intro paragraph | `text-lead` |
| Section description | `landingParagraphWidth` + `text-body leading-relaxed` |
| Secondary text, meta, form helper | `text-sm` |
| Caption, tag, badge | `text-xs` / `text-caption` |
| Nav link | `text-nav` |
| Buttons | `.btn-cta` / `.btn-shell` size variants. Never set a font size on a button directly |
| Article body | `NotionArticleBody` (`prose prose-lg`) or `text-body leading-reading` |
| Inputs | `text-base` (16px, which also stops iOS zooming in on focus) |

## 6. Approved exceptions

These are intentional display effects and are kept outside the scale:

- `app/not-found.tsx`: the "404" numeral, `clamp(3rem, 10vw, 6rem)`.
- `components/portfolio/WorksGalleryLayout.module.css` `.heroTitle`: "Real clinics", the
  two-word editorial hero, `clamp(2.75rem, 6.5vw, 4.75rem)`.
- `components/home/OrbWishDecrypt.tsx`: the decrypt-animation wish text (own clamps per breakpoint).
- `components/home/landing/LandingLayout.tsx`: stat suffixes (`K+`, `+`) at `0.55em` of the numeral.
- `components/ui/SectionEyebrow.tsx`: the mono step number at `0.65em` of the eyebrow.
- `components/home/Hero.tsx`: the hero subline on large screens is `calc(var(--text-h1) / 2)` (24px at ≥1280px),
  derived from the H1 token.
- `components/home/landing/SpecialistClinicsOrb.module.css` `.specialistArrow`: an arrow glyph (1rem, line-height 1).
- Article bodies use `@tailwindcss/typography` `prose-lg` (18px / ≈1.78). This is the editorial reading
  size for Genie Tips.

## 7. Files modified

**Tokens and config**
- `app/globals.css`: fluid token scale; `--text-caption`, `--text-button`, `--text-button-sm`
  and `--text-nav` tokens; removed the stepped `<640px` / `<1024px` heading and lead overrides; CTA
  sizes from tokens; `.prose-reading` long-form line height; Notion summary token.
- `tailwind.config.ts`: `fontSize` line heights and letter spacing; `caption` and `nav` utilities;
  `lineHeight.reading`.
- `lib/cn.ts`: registered `caption` and `nav` as font sizes in tailwind-merge. Without this,
  `cn()` treats them as colours and strips them.

**Components: one-off sizes → tokens**
- Card titles → `text-h6`: `WishStack`, `InsightPreviewCard`, `AlliesCards`, `ExpertsCards`,
  `FaqAccordion`, `CaseStudyMetrics`, `PillarMechanicsSection`, `app/contact`, `app/thank-you`.
- Nav links → `text-nav`: `Nav`, `ServicesNavDropdown`. The nav CTA no longer wraps (`Nav`).
- Inputs → `text-base` / `text-sm`: `ContactForm`, `MakeAWish`.
- 10px tags and badges → `text-caption`: `WishStack`, `ProcessSteps`.
- CSS modules: `FeatureInfoCard`, `HeroOrb`, `WishStack`, `PortfolioWorksCarousel`, `GenieTipsHero`.
- Description measure capped at `min(75%, 70ch)`: `LandingLayout` (`landingParagraphWidth`),
  `SectionHeading`, `PageFinaleCTA`, `AboutOverlapHero`, `app/page`, `app/services`,
  `app/clinic-specialties`.
- Long-form line height: `PostArticleBody` (`leading-reading`).
- No-op classes removed and weights aligned with the loaded fonts, with no visual change: `CaseStudyHero`,
  `ServiceHero` (`lg:text-display` had no token), `AlliesCards`, `AboutValuesCards`,
  `ExpertsCards`, `DiagnosisFramework` (`font-regular` → `font-normal`), `Hero`, `OrbWishDecrypt`,
  `Footer` (Outfit `font-medium`/`font-extrabold` → the weight actually rendered).

## 8. Testing

Tested on 15 Dec 2026 against the local dev server using Playwright (Chrome) with real site content. That covered 13 routes
(home, about, services, a core-pillar page, clinic specialties and one specialty page, portfolio and one case
study, genie tips, contact, thank-you, terms-privacy and 404) at 320, 375, 390, 430, 768, 1024, 1280,
1440, 1920 and 2560px: **130 combinations**. Full-page screenshots were taken before and after.

| Check | Before | After |
|---|---|---|
| Horizontal overflow | 0 / 130 | 0 / 130 |
| Text elements under 12px | ~1,800 (eyebrows 11.1px, card categories 11px, tags 10px) | **0** |
| Distinct rendered font sizes at 375px | 17 | 9 |
| Distinct rendered font sizes at 1440px+ | 19 | 11 |
| Characters per line, Terms body at 1440px | — | median 69 |
| Section descriptions at 1440px | 87–121 characters per line | capped at 70ch (≈65 characters) |
| `tsc --noEmit` | pass | pass |
| `next lint` | 4 warnings (existing hook dependencies) | same 4, 0 errors |

Visual comparison: desktop heading sizes stay within about 1px of the previous design. On mobile, the section H2
is 28px (was 30px), CTAs and inputs are 16px (were 15px), and eyebrows are 12px (were 11.1px). Card titles are
now a consistent 20px (were 18, 19.2, 20 or 23px). The desktop nav was checked at 1024, 1100 and 1280px.

**Known limitations / not done**
- `next build` was not run, because it would overwrite the `.next` folder used by the running dev server.
- The stacked hero wish input stays at 14px, as before. iOS Safari zooms in on focus for inputs under 16px.
  Enlarging it needs a layout decision for the orb's narrow stacked form.
- Genie Tips article pages had no published articles locally, so they were not screenshotted. Their
  `prose-lg` styling is unchanged.
- A Next.js dev overlay ("1 error") shows on every page both before and after. It is unrelated to typography.
