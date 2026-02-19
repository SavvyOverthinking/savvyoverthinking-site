# Savvy Overthinking — savvyoverthinking.com

Static content aggregator pulling live RSS feeds from Substack and Medium. No build step, no dependencies, no backend.

## File Structure

```
savvyoverthinking-site/
├── index.html          # Entire site (single page)
├── style.css           # All styles
├── app.js              # RSS fetching, notices, rendering
├── notices.json        # Edit this to post notices/announcements
├── Assets/             # Logo images (provided)
└── _headers            # Cloudflare Pages security headers
```

## Local Development

Open `index.html` directly in a browser. RSS feeds are fetched client-side via the rss2json.com proxy — you need an internet connection to see live content. No server, no npm, no build.

## Updating Notices

Edit `notices.json`. Set `active: true` to show a notice. Set an `expires` date (ISO format) to auto-hide it after that date. Deploy the updated file to Cloudflare Pages and it goes live immediately.

```json
{
  "notices": [
    {
      "id": "002",
      "text": "Your announcement text here.",
      "link": "https://example.com/article",
      "linkText": "Read it →",
      "active": true,
      "expires": "2026-06-01"
    }
  ]
}
```

To hide all notices, set `active: false` on all entries (or set an expired date).

---

## Deployment to Cloudflare Pages

### Step 1 — Push to GitHub

```bash
git init
git add .
git commit -m "Initial build"
git remote add origin https://github.com/SavvyOverthinking/savvyoverthinking-site.git
git push -u origin main
```

### Step 2 — Connect to Cloudflare Pages

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages** → **Create application** → **Pages** tab → **Connect to Git**
2. Authorize GitHub and select the `savvyoverthinking-site` repository
3. Configure build settings:
   - **Framework preset:** None
   - **Build command:** *(leave blank)*
   - **Build output directory:** `/` (root — a single forward slash)
4. Click **Save and Deploy**

Cloudflare will assign a URL like `savvyoverthinking-site.pages.dev` within a minute.

### Step 3 — Add Custom Domain in Cloudflare Pages

1. In your Pages project, go to **Custom domains** → **Set up a custom domain**
2. Enter `savvyoverthinking.com`
3. Cloudflare will show you the DNS record to add (see DNS section below)
4. SSL is provisioned automatically after DNS propagates

---

## DNS Instructions (Hover.com)

Log in to [Hover.com](https://www.hover.com) → **DNS** tab for `savvyoverthinking.com`.

### Option A — CNAME Record (Simpler)

> Note: Some registrars do not support CNAME on the root/apex (`@`). Hover supports "CNAME flattening" for the apex, so this works.

1. **Delete** any existing `A` records for the `@` (root) host
2. **Add** a new record:
   - **Type:** CNAME
   - **Host:** `@`
   - **Value:** `savvyoverthinking-site.pages.dev` *(replace with your actual Pages URL)*
   - **TTL:** 3600 (or default)
3. Also add `www`:
   - **Type:** CNAME
   - **Host:** `www`
   - **Value:** `savvyoverthinking-site.pages.dev`

### Option B — Transfer Nameservers to Cloudflare (Recommended for full DNS management)

1. In the Cloudflare dashboard, add `savvyoverthinking.com` as a site (free plan is fine)
2. Cloudflare will scan existing DNS records and show you two nameserver addresses (e.g., `aria.ns.cloudflare.com`, `bob.ns.cloudflare.com`)
3. In Hover → **Domain** tab → **Edit nameservers** → replace with Cloudflare's nameservers
4. DNS propagation takes up to 24 hours (usually faster)
5. Cloudflare then manages all DNS and SSL automatically

### After DNS Propagates

- `https://savvyoverthinking.com` will load the site with a valid SSL certificate
- Cloudflare Pages provisions SSL via Let's Encrypt automatically — no action needed

---

## Feed Sources

| Stream | Platform | Feed URL |
|--------|----------|----------|
| ANALYSIS | Substack | `https://savvyoverthinking.substack.com/feed` |
| OBSERVATION | Medium | `https://medium.com/feed/@savvyoverthinking` |

Feeds are fetched via [rss2json.com](https://rss2json.com) to work around browser CORS restrictions. The free tier allows 10,000 requests/month. Content is cached in `sessionStorage` for 30 minutes per visitor session.

---

## Social Links

- Substack: https://savvyoverthinking.substack.com
- Medium: https://medium.com/@savvyoverthinking
- X/Twitter: https://twitter.com/savvyoverthinking
