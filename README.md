# Instant Impact Media Group website

Marketing site for Instant Impact Media Group, a division of Motion Core Labs LLC.
Spec: Thedurancode/instant-video-studio#8 (copy in `docs/issue-8.html`).

Live preview: https://thedurancode.github.io/instant-impact-media-group/

Plain HTML, CSS and JavaScript, hosted on GitHub Pages from `main` (root). No build step is needed to
serve it; `tools/build.py` regenerates the HTML pages when industries or the site URL change.

## Pages

| Page | Path |
| --- | --- |
| Home | `/` |
| Our Services | `/services/` |
| Our Work (video portfolio) | `/work/` |
| Industries | `/industries/` and `/industries/<slug>/` (12 pages) |
| How It Works | `/how-it-works/` |
| About Us | `/about/` |
| Free Consultation | `/consultation/` |
| Privacy Policy, Terms of Service | `/privacy/`, `/terms/` |

Plus `sitemap.xml`, `robots.txt`, `404.html`, `site.webmanifest`.

## Day-to-day changes: `js/site-config.js`

Everything the client is likely to change lives in one file. Empty strings mean "not available yet" and
keep the matching link or feature hidden, so nothing on the site points to a placeholder.

| Setting | Effect | Rebuild? |
| --- | --- | --- |
| `form.endpoint` | URL of the deployed Worker (`.../api/consultation`). Empty: form shows "not connected yet" and sends nothing. | No |
| `form.turnstileSiteKey` | Shows the Cloudflare Turnstile check on the form. Set together with the Worker's `TURNSTILE_SECRET`. | No |
| `contact.email`, `contact.phone` | Offered as alternatives in form messages. | No |
| `social.*` | Footer social icons appear only for filled-in `https://` URLs. | No |
| `links.careers`, `links.clientLogin`, `links.salesRepLogin` | Footer links appear only once a URL is set. | No |
| `analytics.gtmContainerId`, `ga4MeasurementId`, `metaPixelId` | Loads the tool only when set. Events: `cta_click`, `portfolio_play`, `generate_lead` (conversion, includes `rep_ref`). | No |
| `attribution.days` | How long a `?ref=` / UTM first touch is remembered (default 90). | No |
| `portfolio[]` | Portfolio entries (see below). | No |
| `industries[]` | Industry cards and landing pages. | **Yes** |
| `siteUrl` | Canonical URLs, Open Graph, sitemap. Change when the custom domain goes live. | **Yes** |

Rebuild with `python3 tools/build.py` (Python 3 standard library only), then commit the changed files.

### Add a portfolio video

Add an object to `portfolio`:

```json
{
  "id": "unique-id",
  "title": "Spring menu launch",
  "summary": "One sentence about the video.",
  "industry": "restaurants-hospitality",
  "categories": ["business-promotions", "social-reels"],
  "format": "vertical",
  "source": { "type": "file", "src": "assets/video/client/spring-menu.mp4" },
  "poster": "assets/video/client/spring-menu.jpg",
  "demo": false
}
```

- `format`: `vertical` (9:16), `square` (1:1) or `landscape` (16:9).
- `source.type`: `file` (uploaded MP4/WebM, or any https URL to one), `youtube` (`"id": "VIDEO_ID"`), or
  `vimeo` (`"id": "123456789"`). YouTube entries can omit `poster`.
- `categories`: keys from `portfolioCategories`.
- `demo: true` shows the "Demonstration example" badge. The ten current entries are demonstrations built
  from stock photos; set `demo: false` only for real, approved client work, and remove the demos when real
  work replaces them. Keep uploaded videos small (720p H.264, `-movflags +faststart`, a few MB at most).

Deep links: `/work/?category=social-reels`, `/work/?industry=real-estate`, `/work/?video=<id>`.

### Add an industry

Add an object to `industries` (copy an existing one: `slug`, `name`, `short`, `image`, `imageAlt`,
`headline`, `intro`, `challenges`, `services`, `contentTypes`), add images at
`assets/img/industries/<slug>-800.webp` and `-1600.webp`, then run `python3 tools/build.py`. The landing
page, the cards on Home and Industries, the form's industry list, portfolio filters and the sitemap all
update.

## Lead capture and rep attribution

- `js/attribution.js` runs on every page. It captures `?ref=` (sales rep id), UTM parameters and ad click ids,
  stores them in `localStorage` for `attribution.days` (first touch wins; last touch is also kept) and falls
  back to carrying `?ref=` through internal links if storage is blocked.
- `js/consultation.js` validates the form (required fields, email, phone, URL, consent), sends the data plus
  attribution to `form.endpoint`, and shows the confirmation only when the server returns a saved lead id.
  Network or server errors keep the form filled in and explain what happened.
- `worker/` contains the Cloudflare Worker + D1 backend (lead database, Turnstile, honeypot, rate limit,
  rep assignment, email/webhook notification, CRM export). See `worker/README.md` to deploy it.

## Media

No client footage exists yet. Photos are from Pexels; demo clips and the hero montage were generated from
them by `tools/make_media.py` (needs Pillow + imageio-ffmpeg, not required to run the site). Sources and
licenses: `docs/CREDITS.md`. The hero video only loads on wide screens without Data Saver or reduced motion;
everyone else gets the still poster.

The supplied logo (`assets/logo-original.png`) is used unaltered; `assets/brand/` holds resized copies,
a favicon made from its clapperboard mark, and the Open Graph image.

## Local preview

```bash
python3 -m http.server 8000
# open http://localhost:8000/
```
