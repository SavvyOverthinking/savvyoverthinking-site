# Build Brief: savvyoverthinking.com
**For Claude Code — Autonomous Build, Minimal Human Involvement**

---

## Project Overview

Build a static content aggregator site for **savvyoverthinking.com** that pulls RSS feeds from two existing publications and displays them in a two-stream layout. No CMS, no backend, no build pipeline. The site fetches live RSS feeds client-side on page load and renders content dynamically. The only manual maintenance ever required is editing a single JSON file to post notices.

Deploy to **Cloudflare Pages** connected to the GitHub repo. Domain is managed at Hover.com — DNS instructions are included at the end of this brief.

---

## File Structure

Create the following structure in the project directory:

```
savvyoverthinking/
├── index.html          # Main page (the entire site)
├── style.css           # All styles
├── app.js              # RSS fetching and rendering logic
├── notices.json        # Manually edited for site notices/announcements
├── assets/
│   ├── logo-rect.png          # Rectangular banner logo
│   ├── logo-square.png        # Square logo (for favicon and nav)
│   └── favicon.ico            # Generated from logo-square
└── _headers            # Cloudflare Pages headers file
```

---

## Design System

### Brand Colors
```css
--yellow: #F5C400;
--yellow-dark: #D4A900;
--yellow-geometric: rgba(180, 130, 0, 0.15); /* for facet overlays */
--near-black: #1A1A1A;
--dark-card: #222222;
--white: #FFFFFF;
--light-bg: #F4F4F4;
--border-light: #E8E8E8;
--text-primary: #1A1A1A;
--text-secondary: #666666;
```

### Typography
Import from Google Fonts:
- **Display/Headlines:** `Barlow Condensed` — weight 700 (used for SAVVY-register text, Analysis stream headlines)
- **Label/Stamp:** `Share Tech Mono` — weight 400 (used for OVERTHINKING-register text, Observation stream card headers, dates, labels)
- **Body:** `Barlow` — weight 400 and 500 (excerpts and general text)

Typography rules:
- Stream label "SAVVY AI / ANALYSIS": Barlow Condensed 700, tracked, yellow background, near-black text
- Stream label "OVERTHINKING BUSINESS / OBSERVATION": Share Tech Mono, dark background, white text, slight letter-spacing
- Analysis card titles: Barlow Condensed 700, large, near-black
- Observation card titles: Share Tech Mono, all-caps, white text on dark header band
- All dates: Share Tech Mono, small, secondary color
- Excerpts: Barlow 400, readable size

### Geometric Background
The hero has a faceted geometric pattern like the logo background — subtle low-contrast angular polygons in slightly darker/lighter yellow. Implement this as an SVG pattern or CSS clip-path shapes layered behind the logo. Do not use a flat yellow. Reference: the logo PNG files show the exact effect — triangular facets creating a crystalline yellow surface.

---

## Layout Specification

### Navigation Bar
- Fixed, white background, 1px bottom border `#E8E8E8`
- Left: small square logo (40px), links to `#top`
- Right: two nav links — **ANALYSIS** and **OBSERVATION** — in Barlow Condensed 700, all-caps, tracked
- Clicking a nav link smooth-scrolls to that stream column OR filters the visible cards (either approach works — filter is better UX on mobile)
- No other nav elements

### Hero Section
- Full-width, yellow geometric background
- Centered rectangular logo image (the banner version), max-width 500px
- Below logo, one line of text in Barlow Condensed, light weight, tracked, dark: **"Strategy. AI. The patterns everyone's too busy to name."**
- Generous vertical padding — hero should be tall, breathable
- No buttons, no CTAs in hero

### Notices Bar (conditional)
- Renders only if `notices.json` contains at least one active notice
- Thin band between hero and content columns
- Near-black background, yellow text, Share Tech Mono font
- If multiple notices, rotate through them with a simple fade every 6 seconds
- Each notice can have optional link

### Content Area — Two Column Layout
Below the hero, full-width container splits 50/50 into two columns with a thin vertical rule between them (1px, `#E8E8E8`). On mobile, stacks vertically.

**Left Column — SAVVY AI / ANALYSIS (Substack feed)**

Column header:
- Yellow background band (`--yellow`)
- Text: "SAVVY AI / ANALYSIS" — Barlow Condensed 700, near-black, all-caps, tracked
- Small yellow left-border accent line on the left edge

Article cards:
- White background, subtle border `#E8E8E8`, slight border-radius (4px)
- Small yellow left-border accent (3px solid `--yellow`) on each card
- Title: Barlow Condensed 700, ~22px, near-black, links to original article
- Excerpt: Barlow 400, ~14px, secondary text color, 2-3 lines max (truncate with ellipsis)
- Date: Share Tech Mono, small, secondary color, bottom of card
- Hover: card lifts slightly (transform: translateY(-2px)), shadow increases
- Cards separated by 12px gap

**Right Column — OVERTHINKING BUSINESS / OBSERVATION (Medium feed)**

Column header:
- Near-black background (`--near-black`)
- Text: "OVERTHINKING BUSINESS / OBSERVATION" — Share Tech Mono, white, tracked
- Styled like the "OVERTHINKING" bar from the logo

Article cards:
- White background body, but with a near-black header band at top of each card
- Title: Share Tech Mono, all-caps, white text ON the dark header band, ~16px, tracked — the dark band is part of the card, not a separate element
- Excerpt: Barlow 400, ~14px, secondary text color, below the dark band, standard white card background
- Date: Share Tech Mono, small, secondary color, bottom of card
- Hover: same lift effect as Analysis cards
- Cards separated by 12px gap

### Footer
- Near-black background
- Three sections, centered:
  1. Logo (small, white version or just text "SAVVY OVERTHINKING" in Barlow Condensed)
  2. Subscribe/Follow links: "Subscribe on Substack" | "Follow on Medium" | "Follow on X @savvyoverthinking" — these are plain text links, Share Tech Mono, yellow, spaced with bullets
  3. Copyright line: small, grey, Share Tech Mono

---

## RSS Feed Configuration

### Feed URLs
```javascript
const FEEDS = {
  analysis: {
    label: "SAVVY AI / ANALYSIS",
    url: "https://savvyoverthinking.substack.com/feed",
    stream: "analysis",
    linkBase: "https://savvyoverthinking.substack.com"
  },
  observation: {
    label: "OVERTHINKING BUSINESS / OBSERVATION", 
    url: "https://medium.com/feed/@savvyoverthinking",
    stream: "observation",
    linkBase: "https://medium.com/@savvyoverthinking"
  }
}
```

### RSS Fetching Strategy
Medium and Substack do not set permissive CORS headers, so direct `fetch()` from the browser will fail. Use a CORS proxy. Recommended: `https://api.rss2json.com/v1/api.json?rss_url=ENCODED_URL` — free tier allows 10,000 requests/month which is ample. This converts RSS to JSON and handles CORS.

Fallback: if the proxy fails, show a graceful "Content temporarily unavailable — read directly on [platform]" card with a link.

### Fetching Logic
```javascript
// Pseudocode — implement fully
async function fetchFeed(feedConfig) {
  const proxyUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feedConfig.url)}`;
  const response = await fetch(proxyUrl);
  const data = await response.json();
  return data.items.slice(0, 8); // Show 8 most recent per stream
}
```

Parse each item for: `title`, `description` (strip HTML for excerpt, truncate to ~150 chars), `pubDate` (format as "MMM YYYY"), `link`.

Strip all HTML tags from descriptions before rendering. Do not render raw HTML from RSS items.

### Load Behavior
- Both feeds fetch in parallel (`Promise.all`)
- Show skeleton loading cards while fetching (grey animated pulse placeholders, same dimensions as real cards)
- Skeleton: 3 placeholder cards per column, pulsing grey bars where title/excerpt/date would be
- On success: fade in real cards replacing skeletons
- Cache fetched content in `sessionStorage` with a 30-minute TTL so repeat visitors in the same session don't re-fetch

---

## Notices System

`notices.json` format:
```json
{
  "notices": [
    {
      "id": "001",
      "text": "New piece on the Substack: The Agents Are Here. They're Still Us.",
      "link": "https://savvyoverthinking.substack.com/p/the-agents-are-here",
      "linkText": "Read it →",
      "active": true,
      "expires": "2026-03-01"
    }
  ]
}
```

Logic: fetch `notices.json` on page load. Filter for `active: true` and where `expires` is in the future (or not set). If any notices exist, render the notices bar. If none, notices bar is hidden entirely.

---

## Social/Subscribe Links

Hardcode these in the footer and optionally in a small sticky bar or sidebar element:

```
Substack: https://savvyoverthinking.substack.com
Medium: https://medium.com/@savvyoverthinking
X/Twitter: https://twitter.com/savvyoverthinking
```

---

## Cloudflare Pages Deployment

### `_headers` file (place in project root)
```
/*
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Cache-Control: public, max-age=3600
```

### Deployment Steps (document in README.md)
1. Push project to GitHub repo (e.g., `github.com/SavvyOverthinking/savvyoverthinking-site`)
2. Go to Cloudflare Pages dashboard → Create application → Connect to Git
3. Select the repo, build settings: **Framework preset: None**, build command: blank, output directory: `/` (root)
4. Deploy. Cloudflare assigns a `*.pages.dev` URL immediately.
5. Add custom domain `savvyoverthinking.com` in Pages settings

### DNS Instructions for Hover.com (document in README.md)
In Hover DNS settings for savvyoverthinking.com:
- Delete any existing A records for `@`
- Add CNAME record: Name `@`, Value: the assigned `*.pages.dev` URL
- OR: Transfer nameservers to Cloudflare for full DNS management (recommended but optional)
- Cloudflare Pages will provision SSL automatically once DNS propagates (up to 24 hours)

---

## Performance & Technical Requirements

- **No frameworks, no npm, no build step.** Pure HTML, CSS, JS. The site must work by opening `index.html` in a browser for local development.
- **Single page.** Everything is `index.html`. No routing.
- **Mobile responsive.** Breakpoint at 768px — columns stack, nav collapses gracefully (both nav links remain visible, just smaller).
- **Lighthouse score target:** 90+ performance. No render-blocking resources. CSS and JS in `<head>` with `defer` on scripts.
- **Accessibility:** Semantic HTML, proper `alt` tags on logo images, sufficient color contrast on all text.
- **No analytics, no cookies, no tracking** of any kind. The site is clean.

---

## Logo Asset Notes

Logo files will be provided in `assets/` directory by the user:
- `logo-rect.png` — banner format, use in hero section
- `logo-square.png` — square format, use in nav (40px) and footer
- `savvy_logo_round.png` — optional use for favicon or social meta

Generate `favicon.ico` from `logo-square.png` — can use a `<link rel="icon">` pointing to the PNG directly for simplicity.

Add Open Graph meta tags using the square logo:
```html
<meta property="og:title" content="Savvy Overthinking">
<meta property="og:description" content="Strategy. AI. The patterns everyone's too busy to name.">
<meta property="og:image" content="/assets/logo-square.png">
<meta property="og:url" content="https://savvyoverthinking.com">
<meta name="twitter:card" content="summary">
```

---

## Quality Checklist Before Handoff

Claude Code should verify before completing:
- [ ] Both RSS feeds load and render real cards (test with actual feed URLs)
- [ ] CORS proxy fallback works if feeds fail
- [ ] Skeleton loading states display correctly
- [ ] Notices bar appears when `notices.json` has active items, hidden when empty
- [ ] Mobile layout stacks correctly at 768px
- [ ] Nav filter/scroll works for both streams
- [ ] Footer subscribe links all point to correct URLs
- [ ] `_headers` file present for Cloudflare
- [ ] `README.md` includes deployment steps and DNS instructions
- [ ] No console errors on load
- [ ] Geometric hero background implemented (not flat yellow)
- [ ] Typography matches spec — Barlow Condensed for Analysis register, Share Tech Mono for Observation register

---

## What NOT to Build

- No CMS, no admin panel, no login
- No comment system
- No search functionality
- No pagination (8 items per stream is enough)
- No JavaScript framework (no React, Vue, etc.)
- No npm dependencies
- No server-side code of any kind
