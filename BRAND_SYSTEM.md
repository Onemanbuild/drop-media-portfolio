# Drop Media — Brand Identity & Design System (v1.2)

> **Purpose:** Single source of truth for Drop Media's studio positioning, audience clarity, visual identity, logo mark, motion language, and interactive UX standards.

---

## 1. Studio Definition & Positioning (Steve Jobs Principle)

- **What Drop Media Is:** A modern **AI + Human Creative Media Studio** in Laos helping businesses, brands, creators, and artists produce scroll-stopping social media visuals, videos, lyric motion, and 2D/3D animation — built around each client's own brand identity.
- **Core Problems Solved:**
  1. Businesses and creators know consistent media builds trust and sales, but lack the time to produce daily/weekly content.
  2. Hiring a full in-house designer + editor + motion team is costly and slow.
  3. Generic templates blend into the feed and get scrolled past in under a second.
- **Who It Is For (3 Core Segments):**
  1. **Business Owners & Brands (ร้านค้า / ธุรกิจ / บริการ):** Single-image & 2-image Facebook/TikTok promo posts, product lookbooks, and brand videos.
  2. **Creators & Knowledge Pages (ครีเอเตอร์ / เพจความรู้):** Consistent 9:16 Lao explainer videos and multi-slide educational carousels.
  3. **Artists & Creative Projects (ศิลปิน / โปรเจกต์สร้างสรรค์):** Kinetic lyric motion videos, 2D/3D animation, and distinct launch visuals.
- **What We Produce:**
  - Single-image (`1 ຮູບ`) & 2-image (`2 ຮູບ`) Facebook/TikTok posts
  - Multi-slide `4:5` Carousels (Editorial, Lifestyle Lookbook, Product)
  - `9:16` Vertical Explainer, Promo, and Kinetic Lyric Motion Videos
  - `16:9` / `9:16` 2D & 3D Animation
  - Brand Visual Direction & Design Systems
- **Transparent Builder Status (Active Development):**
  - Drop Media openly communicates that its production system is **actively evolving and expanding** (`ຢູ່ໃນຊ່ວງພັດທະນາ ແລະ ຂະຫຍາຍຄວາມສາມາດຢ່າງຕໍ່ເນື່ອງ`), welcoming real client projects and co-developing fresh formats together.

---

## 2. Visual Direction — Warm Studio Amber-Orange

- `--bg`: `#11100E` (Warm Cinema Charcoal)
- `--surface`: `#191714` (Warm Espresso Slate)
- `--surface-2`: `#23201B` (Elevated Hover Surface)
- `--paper`: `#F4EFE6` (Warm Archival Paper — high-contrast invitation band)
- `--ink`: `#F4EFE6` (Warm Ivory)
- `--ink-dark`: `#14120F` (Workshop Ink on Amber & Light Paper)
- `--muted`: `#ADA495` (Warm Stone)
- `--subtle`: `#746C60` (Studio Metadata)
- `--accent`: `#E8A22E` (Studio Amber-Orange)
- `--accent-hover`: `#F5B13D`
- **Logo Mark (Option B):** Pure Drop + Play Cutout (`assets/logo-mark.svg`, `assets/logo-lockup.svg`, `favicon.svg`) — flat vector, zero gradients.

---

## 3. Interactive UX Standards

- **IG-Style Photo Carousel UX (`4:5` Multi-Image Cards):**
  - Calm readable `5.5s` per-slide progress (`SLIDE_INTERVAL_MS = 5500`) with smooth real-time top segmented progress bars.
  - **1:1 Horizontal Finger Swipe** on touch devices (`touch-action: pan-y` so vertical page scroll is never hijacked) + subtle hover **`‹` / `›`** arrows on Desktop.
  - **Instant Pause on Touch / Hold / Hover:** Touching or hovering freezes the progress bar at its exact millisecond; releasing or leaving gently resumes auto-progression without requiring extra clicks.
  - **Single-Image Posts (`1 ຮູບ`):** Clean static showcase with zero progress bars or arrows; click opens Lightbox.
- **Separated Video Playback Rules (Desktop vs. Mobile):**
  - **Desktop (`pointer: fine`):** Hero tries unmuted autoplay first (falling back smoothly to muted + amber button if blocked); pauses/mutes immediately when scrolled past.
  - **Mobile (`pointer: coarse`):** Hero auto-plays immediately muted (`playsinline` + `webkit-playsinline` + `canplay` retry) with prominent amber unmute pill; below-the-fold video cards auto-preview muted as they center in viewport.
