# Drop Media — Brand Identity & Design System (v1.1)

> **Purpose:** Single source of truth for Drop Media's visual identity, brand voice, design tokens, logo mark, motion language, and content portfolio standards.

---

## 1. Brand Positioning & Voice (Steve Jobs Principle)

- **Core Truth:** Drop Media is a Lao creative content studio powered by **AI + human storytelling and art direction**.
- **Voice Principle ("Show the Problem Solved, Never Brag"):**
  - Never self-label ("เราจริงใจ", "เราเก่ง", "ระดับพรีเมียม").
  - Make clients **immediately see** what problem we solve for them: turning their idea, product, or knowledge into scroll-stopping Lao short-form videos and slides — tailored to *their* brand identity, delivered fast and consistently without hiring a full production crew.
  - Speak openly about using AI where it accelerates production, paired with real human Lao writing and frame-by-frame direction.
- **Lao Copy Discipline:**
  - Authentic, natural everyday Lao (zero Thai-isms like `ແຄ່`, `ຜົນລັບ`, `ດູແລ`, `ມາກວ່າ`, `ໂດນ`, `ເຈ໋ງ`).
  - Zero English middle-dots (`·` / `•`) inside Lao phrases — use natural Lao spacing, `ແລະ`, `,`, or `-`.
  - No repetitive generic headings (`ຜົນງານ`).

---

## 2. Visual Direction — Warm Studio Amber-Orange

Unified across the website, Hero Studio Reel (`16:9`), and signature client work — warm dark studio charcoal paired with **Studio Amber-Orange (`#E8A22E`)** and tactile archival paper accents:

### Color Tokens (`:root`)
| Token | Hex / Value | Role |
| :--- | :--- | :--- |
| `--bg` | `#11100E` | Warm Cinema Charcoal — main canvas |
| `--surface` | `#191714` | Warm Espresso Slate — cards, frames, containers |
| `--surface-2` | `#23201B` | Elevated / interactive hover surface |
| `--paper` | `#F4EFE6` | Warm Archival Paper — high-contrast studio contact band |
| `--ink` | `#F4EFE6` | Warm Ivory — primary display & body text on dark |
| `--ink-dark` | `#14120F` | Deep Workshop Ink — high-contrast text on amber CTA & light paper |
| `--muted` | `#ADA495` | Warm Stone — secondary descriptions |
| `--subtle` | `#746C60` | Slate Index — technical markers, timestamps, metadata |
| `--accent` | `#E8A22E` | **Studio Amber-Orange** — Drop Media's signature warm studio glow (cohesive with Hero Reel & Crypto bro lineage) |
| `--accent-hover` | `#F5B13D` | Active / hover state for amber CTA & live indicators |
| `--accent-soft` | `rgba(232, 162, 46, 0.14)` | Subtle tinted badge / focus ring background |
| `--line` | `rgba(244, 239, 230, 0.10)` | Hairline studio dividers |
| `--line-strong` | `rgba(244, 239, 230, 0.22)` | Emphasized card / interactive borders |

---

## 3. Logo System — "Pure Drop + Play Cutout" (Option B)

- **Concept:** A single unmistakable upright geometric **Drop** silhouette with an optically balanced **Play triangle** carved out of its center in negative space — reads instantly in 1 second as **Drop** + **Media**.
- **Anti-AI-Slop Rules:**
  - Strictly **flat solid vector fill** (`#E8A22E` on dark, `#14120F` on light, `#000000` in 1-color silhouette).
  - Zero gradients, zero glowing halos, zero drop shadows.
  - Passes `16×16px` favicon, `64×64px` circular avatar, and `#000` on `#FFF` silhouette tests.
- **Files:**
  - Mark only: [`assets/logo-mark.svg`](assets/logo-mark.svg)
  - Horizontal Lockup: [`assets/logo-lockup.svg`](assets/logo-lockup.svg)
  - Favicon: [`favicon.svg`](favicon.svg)

---

## 4. Typography & Rhythm

- **Primary Lao + Display:** `Noto Sans Lao` (`400`, `500`, `600`, `700`) paired with `Plus Jakarta Sans` (`500`, `600`, `700`, `800`) for wordmark, Latin headings, and numbers.
- **Studio Index / Timecode:** `JetBrains Mono` (`500`, `600`) for frame numbers (`01`, `02`, `03`), aspect tags (`9:16`, `4:5`, `16:9`), and durations (`0:33`, `1:38`).

---

## 5. Separated Playback Rules (Desktop vs. Mobile)

- **Desktop (`pointer: fine`):** Hero attempts immediate **unmuted** autoplay on load (falling back cleanly to muted autoplay + highlighted amber sound button if a fresh browser blocks first-visit audio). Auto-pauses/mutes immediately when scrolled past the hero.
- **Mobile (`pointer: coarse`):** Hero auto-plays immediately **muted** (`playsinline` + `webkit-playsinline` + `canplay` retry) with a prominent Studio Amber-Orange unmute button; below-the-fold video cards auto-preview muted as they enter the center viewport.
