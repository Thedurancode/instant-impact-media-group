#!/usr/bin/env python3
"""Generate the static pages of the Instant Impact Media Group site.

Usage:  python3 tools/build.py

Reads js/site-config.js (the JSON between CONFIG-START / CONFIG-END) and writes:
  index.html, services/, work/, industries/ (+ one folder per industry),
  how-it-works/, about/, consultation/, privacy/, terms/, 404.html,
  sitemap.xml and robots.txt.

Standard library only. Re-run after changing industries or siteUrl in the config.
"""
import datetime
import html
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def _asset_version():
    import hashlib
    h = hashlib.sha1()
    for rel in ("css/site.css", "js/site-config.js", "js/attribution.js", "js/main.js", "js/portfolio.js", "js/consultation.js"):
        with open(os.path.join(ROOT, rel), "rb") as fh:
            h.update(fh.read())
    return h.hexdigest()[:10]


ASSET_VERSION = _asset_version()


def load_config():
    with open(os.path.join(ROOT, "js", "site-config.js"), encoding="utf-8") as fh:
        src = fh.read()
    m = re.search(r"/\*CONFIG-START\*/(.*)/\*CONFIG-END\*/", src, re.S)
    if not m:
        raise SystemExit("CONFIG markers not found in js/site-config.js")
    return json.loads(m.group(1))


CFG = load_config()
SITE = CFG["siteUrl"].rstrip("/") + "/"
NAME = CFG["siteName"]
TODAY = datetime.date.today().isoformat()

e = html.escape


def icon(name, cls=""):
    with open(os.path.join(ROOT, "tools", "icons", name + ".svg"), encoding="utf-8") as fh:
        svg = fh.read()
    path = re.search(r'<path d="([^"]+)"', svg).group(1)
    c = f' class="{cls}"' if cls else ""
    return f'<svg{c} viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="{path}"/></svg>'


def _icon_path(name):
    with open(os.path.join(ROOT, "tools", "icons", name + ".svg"), encoding="utf-8") as fh:
        return re.search(r'<path d="([^"]+)"', fh.read()).group(1)


def brand_icon(name, cls="brand"):
    """Full-colour network logo (official brand colours), drawn from the same glyphs."""
    d = _icon_path(name)
    if name == "facebook":
        inner = f'<circle cx="12" cy="12" r="11" fill="#fff"/><path fill="#0866FF" d="{d}"/>'
    elif name == "instagram":
        inner = ('<defs><radialGradient id="ig-g" cx="0.3" cy="1.07" r="1.3">'
                 '<stop offset="0" stop-color="#FFDD55"/><stop offset=".1" stop-color="#FFDD55"/>'
                 '<stop offset=".5" stop-color="#FF543E"/><stop offset="1" stop-color="#C837AB"/></radialGradient>'
                 '<linearGradient id="ig-b" x1="0" y1="0" x2=".3" y2=".6"><stop offset="0" stop-color="#3771C8"/>'
                 '<stop offset="1" stop-color="#6600FF" stop-opacity="0"/></linearGradient></defs>'
                 '<rect width="24" height="24" rx="6.5" fill="url(#ig-g)"/><rect width="24" height="24" rx="6.5" fill="url(#ig-b)"/>'
                 f'<path fill="#fff" transform="translate(4.2 4.2) scale(.65)" d="{d}"/>')
    elif name == "tiktok":
        inner = (f'<path fill="#25F4EE" transform="translate(-.7 -.5)" d="{d}"/>'
                 f'<path fill="#FE2C55" transform="translate(.7 .5)" d="{d}"/>'
                 f'<path fill="#fff" d="{d}"/>')
    elif name == "youtube":
        inner = f'<path fill="#fff" d="M9 8h7v8H9z"/><path fill="#FF0000" d="{d}"/>'
    elif name == "linkedin":
        inner = f'<rect x="1.5" y="1.5" width="21" height="21" rx="2" fill="#fff"/><path fill="#0A66C2" d="{d}"/>'
    else:  # x: monochrome by design
        inner = f'<path fill="#fff" d="{d}"/>'
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">{inner}</svg>'


PLATFORMS = [("facebook", "Facebook"), ("instagram", "Instagram"), ("tiktok", "TikTok"),
             ("youtube", "YouTube"), ("linkedin", "LinkedIn"), ("x", "X")]

NAV = [
    ("home", "Home", ""),
    ("services", "Our Services", "services/"),
    ("work", "Our Work", "work/"),
    ("industries", "Industries", "industries/"),
    ("how", "How It Works", "how-it-works/"),
    ("about", "About Us", "about/"),
]

STREAKS = '<span class="streaks" aria-hidden="true"><i></i><i></i><i></i></span>'


# ---------------------------------------------------------------- shared chrome

def header(root, active):
    items = []
    for i, (key, label, href) in enumerate(NAV):
        cur = ' aria-current="page"' if key == active else ""
        items.append(f'<li style="--i:{i}"><a href="{root}{href}"{cur}>{e(label)}</a></li>')
    cta_cur = ' aria-current="page"' if active == "consultation" else ""
    items.append(f'<li class="nav-cta-item" style="--i:{len(NAV)}"><a class="btn btn-primary btn-lg" href="{root}consultation/" data-cta="nav-mobile">Schedule a Free Consultation</a></li>')
    return f"""<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="{root}" aria-label="{e(NAME)}, home">
      <img src="{root}assets/brand/logo-480.png" width="480" height="240" alt="{e(NAME)}">
    </a>
    <nav class="primary-nav" id="primary-nav" aria-label="Main">
      <ul class="nav-list">
        {''.join(items)}
      </ul>
    </nav>
    <a class="btn btn-primary header-cta" href="{root}consultation/" data-cta="header"{cta_cur}>Free Consultation</a>
    <button class="nav-toggle" type="button" aria-controls="primary-nav" aria-expanded="false">
      <span class="visually-hidden">Menu</span>
      <span class="nav-toggle-bars" aria-hidden="true"><span></span><span></span><span></span></span>
    </button>
  </div>
</header>"""


def footer(root):
    quick = "".join(f'<li><a href="{root}{href}">{e(label)}</a></li>' for _, label, href in NAV)
    quick += f'<li><a href="{root}consultation/">Free Consultation</a></li>'
    social = "".join(
        f'<li data-social="{k}" hidden><a rel="noopener" target="_blank" aria-label="{e(lbl)} (opens in a new tab)">{icon(k)}</a></li>'
        for k, lbl in PLATFORMS)
    year = datetime.date.today().year
    return f"""<footer class="site-footer">
  <div class="wrap">
    <div class="footer-grid">
      <div class="footer-brand">
        <img src="{root}assets/brand/logo-960.png" width="960" height="480" alt="{e(NAME)}" loading="lazy">
        <p class="company">Instant Impact Media Group</p>
        <p class="tagline">Built for Impact. Driven by Results.</p>
        <p>A Motion Core Labs LLC Company.</p>
        <p>Powered by Instant Video Studio.</p>
      </div>
      <nav aria-label="Quick links">
        <h2>Quick Links</h2>
        <ul class="footer-links">{quick}</ul>
      </nav>
      <nav aria-label="Company links">
        <h2>Company</h2>
        <ul class="footer-links">
          <li data-link="careers" hidden><a>Careers and Sales Opportunities</a></li>
          <li data-link="clientLogin" hidden><a>Client Login</a></li>
          <li data-link="salesRepLogin" hidden><a>Sales Representative Login</a></li>
          <li><a href="{root}privacy/">Privacy Policy</a></li>
          <li><a href="{root}terms/">Terms of Service</a></li>
        </ul>
      </nav>
      <div data-config-block="social" hidden>
        <h2>Follow Us</h2>
        <ul class="social-links">{social}</ul>
      </div>
    </div>
    <div class="footer-bottom">
      <p>&copy; {year} Instant Impact Media Group, a division of Motion Core Labs LLC. All rights reserved.</p>
      <p>CREATE. PUBLISH. GROW.</p>
    </div>
  </div>
</footer>"""


def sticky_cta(root):
    return f"""<div class="sticky-cta" data-sticky-cta inert>
  <a class="btn btn-primary btn-lg" href="{root}consultation/" data-cta="sticky-mobile">Schedule a Free Consultation</a>
</div>"""


def page(path, *, title, description, body, active="", og_image=None, scripts=(), schema=None, robots=None):
    """Write a page. `path` is the folder relative to the site root ('' for home)."""
    depth = 0 if path in ("", "404.html") else path.strip("/").count("/") + 1
    root = "../" * depth
    url = SITE + ("" if path in ("",) else path)
    og = og_image or "assets/brand/og-default.jpg"
    og_abs = SITE + og
    ld = ""
    if schema:
        ld = '<script type="application/ld+json">' + json.dumps(schema, separators=(",", ":")) + "</script>"
    extra = "".join(f'<script src="{root}{s}?v={ASSET_VERSION}" defer></script>' for s in scripts)
    robots_meta = f'<meta name="robots" content="{robots}">' if robots else ""
    doc = f"""<!doctype html>
<html lang="en" data-root="{root}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(description)}">
{robots_meta}
<link rel="canonical" href="{e(url)}">
<meta name="theme-color" content="#080808">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{e(NAME)}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(description)}">
<meta property="og:url" content="{e(url)}">
<meta property="og:image" content="{e(og_abs)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e(title)}">
<meta name="twitter:description" content="{e(description)}">
<meta name="twitter:image" content="{e(og_abs)}">
<link rel="icon" href="{root}favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="{root}assets/brand/icon-32.png">
<link rel="apple-touch-icon" href="{root}assets/brand/icon-180.png">
<link rel="manifest" href="{root}site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Montserrat:wght@700;800;900&display=swap">
<link rel="stylesheet" href="{root}css/site.css?v={ASSET_VERSION}">
<script>
  (function () {{
    var d = document.documentElement;
    d.classList.add('js');
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) d.classList.add('motion-ok');
  }})();
</script>
<script src="{root}js/site-config.js?v={ASSET_VERSION}"></script>
<script src="{root}js/attribution.js?v={ASSET_VERSION}"></script>
<script src="{root}js/main.js?v={ASSET_VERSION}" defer></script>
{extra}
{ld}
</head>
<body>
{header(root, active)}
<main id="main" tabindex="-1">
{body(root)}
</main>
{footer(root)}
{"" if active == "consultation" else sticky_cta(root)}
</body>
</html>
"""
    doc = re.sub(r"\n{3,}", "\n\n", doc)
    out = os.path.join(ROOT, path if path.endswith(".html") else os.path.join(path, "index.html"))
    os.makedirs(os.path.dirname(out) or ROOT, exist_ok=True)
    with open(out, "w", encoding="utf-8") as fh:
        fh.write(doc)
    return url


# ---------------------------------------------------------------- shared content

SERVICES = [
    ("video-advertising", "Video Advertising",
     "Professional promotional videos designed to showcase businesses, products and services.",
     ["Promotional videos for your business, products and services",
      "Versions sized for each platform you publish on",
      "Branded openings, closings and calls to action"]),
    ("social-content", "Social Media Content Creation",
     "Engaging short-form videos, reels and branded content optimized for social media platforms.",
     ["Short-form videos and reels", "Branded posts and story content", "Captions and hashtags written for each platform"]),
    ("management-publishing", "Social Media Management and Publishing",
     "Complete scheduling and publishing of approved content directly to clients' authorized social media accounts.",
     ["Content calendars planned around your goals", "Scheduling and publishing of approved content",
      "Platform-specific formatting before anything goes live"]),
    ("brand-strategy", "Brand Content Strategy",
     "Personalized content strategies that align with each client's brand identity, audience and business objectives.",
     ["Brand discovery and audience research", "Content themes and posting plans", "Consistent tone, look and messaging"]),
    ("promotional-campaigns", "Promotional Campaigns",
     "Content for seasonal promotions, special offers, product launches, events and business announcements.",
     ["Seasonal and holiday promotions", "Product launches and special offers", "Event and announcement campaigns"]),
    ("explainer-videos", "Product and Service Explainer Videos",
     "Professional videos that communicate the benefits, features and value of a business's products or services.",
     ["Clear walkthroughs of what you offer", "Benefit-focused scripts", "Formats for social, web and presentations"]),
    ("reporting-optimization", "Performance Reporting and Optimization",
     "Monitor available content performance metrics and refine future content strategies.",
     ["Review of available platform metrics", "Insights on what is resonating with your audience",
      "Ongoing refinements to your content plan"]),
]

PUBLISH_SERVICES = ["Content scheduling", "Social media publishing", "Platform-specific video formatting",
                    "Caption writing", "Hashtag optimization", "Content calendars", "Brand consistency",
                    "Performance monitoring"]

STEPS = [
    ("Consultation", "One of our marketing representatives meets with you to understand your business, objectives and target audience."),
    ("Brand Discovery", "We research your business, website, products, services, branding and marketing needs."),
    ("Content Strategy", "We develop a personalized content plan aligned with your marketing objectives."),
    ("Content Creation", "We produce customized professional video advertisements and social media content."),
    ("Client Review and Approval", "You review and approve your content before anything is published."),
    ("Scheduling and Publishing", "We schedule and publish approved content across your authorized social media platforms."),
    ("Performance and Optimization", "We review available performance metrics and continually refine your content strategy."),
]

ADVANTAGES = ["Complete done-for-you video marketing", "Professional branded content", "Consistent social media presence",
              "Managed content scheduling and publishing", "Personalized content strategies", "Dedicated creative team",
              "Multi-platform content distribution", "Proprietary video creation technology",
              "Client approval before publication", "Performance-focused marketing"]

FAQ = [
    ("What types of businesses do you work with?",
     "We work with small and medium-sized businesses, including restaurants, automotive dealerships, real estate, medical and dental practices, home improvement, contractors and home services, beauty and wellness, retail and e-commerce, fitness, professional services, entertainment and local businesses. If your industry is not listed, ask us during your free consultation."),
    ("Do you create videos specifically for my business?",
     "Yes. Your content is customized to your business, brand, products, services and audience. It is not generic template content."),
    ("Do I need to provide my own video footage?",
     "Not necessarily. During your consultation we will look at what you already have, such as photos, video clips and your website, and recommend the right approach for creating your content."),
    ("Can you create content using my existing website and brand assets?",
     "Yes. Your website, logo, photos and brand guidelines help us keep every piece of content consistent with your brand."),
    ("Do you manage posting to my social media accounts?",
     "Yes. We schedule and publish your approved content to your authorized social media accounts. Publishing is subject to supported platform integrations, account permissions and your authorization."),
    ("Which social media platforms do you support?",
     "We create and publish content for platforms including Facebook, Instagram, TikTok, YouTube, LinkedIn and X, subject to supported platform integrations and account permissions. We will confirm the right platforms for your business during your consultation."),
    ("Can I approve my videos before they are published?",
     "Yes. You review and approve your content before anything is published."),
    ("Do you create different video formats for each social media platform?",
     "Yes. We format content for each platform, including vertical, square and landscape versions, so it looks right wherever it appears."),
    ("Can you create advertisements for special promotions?",
     "Yes. We create content for seasonal promotions, special offers, product launches, events and business announcements."),
    ("How do I get started?",
     "Schedule a free consultation. One of our marketing representatives will learn about your business and goals and walk you through how we can help."),
    ("Do you offer paid advertising campaign management?",
     "Our core service is creating your content and managing its scheduling and publishing. If you are interested in paid advertising campaigns, bring it up during your free consultation and your representative will explain the options available for your business."),
]


def faq_html(first=5):
    """First few questions shown, the rest one tap away. Every answer stays in the page (and in FAQ schema)."""
    def item(q, a):
        return f'<details><summary>{e(q)}</summary><div class="answer"><p>{e(a)}</p></div></details>'
    head = "".join(item(q, a) for q, a in FAQ[:first])
    rest = "".join(item(q, a) for q, a in FAQ[first:])
    more = ""
    if rest:
        more = (f'<details class="faq-more"><summary><span class="when-closed">Show {len(FAQ) - first} more questions</span>'
                f'<span class="when-open">Show fewer questions</span></summary>{rest}</details>')
    return f'<div class="faq">{head}{more}</div>'


def faq_schema():
    return {"@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQ]}


ORG = {
    "@type": "Organization",
    "@id": SITE + "#org",
    "name": NAME,
    "url": SITE,
    "logo": SITE + "assets/brand/logo-960.png",
    "slogan": "Built for Impact. Driven by Results.",
    "parentOrganization": {"@type": "Organization", "name": "Motion Core Labs LLC"},
}


def cta_band(root, heading="Let's Make an Impact.",
             text="Tell us about your business and marketing goals. A marketing representative will connect with you to talk through how we can help strengthen your brand's online presence."):
    return f"""<section class="cta-band" aria-labelledby="cta-band-h">
  <div class="big-streaks" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="wrap cta-band-grid">
    <div>
      <h2 class="h2" id="cta-band-h">{e(heading)}</h2>
      <p>{e(text)}</p>
    </div>
    <div class="btn-row">
      <a class="btn btn-primary btn-lg" href="{root}consultation/" data-cta="band">Schedule a Free Consultation</a>
    </div>
  </div>
</section>"""


def industry_cards(root, heading_level="h3", rail=False):
    cards = []
    for ind in CFG["industries"]:
        img = ind["image"]
        cards.append(f"""<li><a class="industry-card" href="{root}industries/{ind['slug']}/">
  <img src="{root}{img}-800.webp" width="800" height="533" alt="" loading="lazy" decoding="async">
  <span class="label">{e(ind['name'])}</span>
</a></li>""")
    if rail:
        return f'<ul class="industry-grid industry-rail rail" data-rail>{"".join(cards)}</ul>'
    return f'<ul class="industry-grid">{"".join(cards)}</ul>'


def pillar_icons():
    create = '<svg class="pillar-icon" viewBox="0 0 64 64" aria-hidden="true"><rect pathLength="1" x="8" y="26" width="48" height="30" rx="3"/><path pathLength="1" d="M8 26 L52 12 L55 21"/><path pathLength="1" d="M20 22 L26 14 M32 18 L38 10"/><path pathLength="1" d="M27 34 L40 41 L27 48 Z"/></svg>'
    publish = '<svg class="pillar-icon" viewBox="0 0 64 64" aria-hidden="true"><rect pathLength="1" x="8" y="14" width="40" height="40" rx="3"/><line pathLength="1" x1="8" y1="24" x2="48" y2="24"/><line pathLength="1" x1="18" y1="8" x2="18" y2="18"/><line pathLength="1" x1="38" y1="8" x2="38" y2="18"/><path pathLength="1" d="M30 46 L58 30 L46 58 L42 44 Z"/></svg>'
    grow = '<svg class="pillar-icon" viewBox="0 0 64 64" aria-hidden="true"><line pathLength="1" x1="8" y1="56" x2="58" y2="56"/><rect pathLength="1" x="12" y="40" width="9" height="16"/><rect pathLength="1" x="27" y="30" width="9" height="26"/><rect pathLength="1" x="42" y="20" width="9" height="36"/><polyline pathLength="1" points="10,30 24,20 34,24 54,8"/><polyline pathLength="1" points="44,8 54,8 54,18"/></svg>'
    return create, publish, grow


def platforms_html():
    return '<ul class="platforms">' + "".join(
        f'<li>{brand_icon(k)}<span>{e(lbl)}</span></li>' for k, lbl in PLATFORMS) + "</ul>"


# ---------------------------------------------------------------- pages

def build_home():
    c, p, g = pillar_icons()
    queue = "".join(
        f'<li style="--i:{i}">{brand_icon(k)}<span class="name">{e(lbl)}</span>'
        f'<span class="state"><span class="s-sched">Scheduled</span><span class="s-pub">Published</span></span></li>'
        for i, (k, lbl) in enumerate(PLATFORMS))
    steps = "".join(
        f'<li><span class="n" aria-hidden="true">{i}</span><strong><span class="visually-hidden">Step {i}: </span>{e(t)}</strong><p>{e(d)}</p></li>'
        for i, (t, d) in enumerate(STEPS, 1))
    adv = "".join(f"<li>{STREAKS}<span>{e(a)}</span></li>" for a in ADVANTAGES)
    pub = "".join(f"<li>{e(s)}</li>" for s in PUBLISH_SERVICES)
    svc = "".join(
        f'<li><a class="service-card" href="{{root}}services/#{sid}"><h3>{e(t)}</h3><p>{e(d)}</p><span class="more">See what\'s included</span></a></li>'
        for sid, t, d, _ in SERVICES)

    def body(root):
        return f"""
<section class="hero" aria-labelledby="hero-h">
  <div class="hero-media" aria-hidden="true">
    <picture>
      <source media="(min-width: 800px)" srcset="{root}assets/img/hero-poster-wide.webp">
      <img src="{root}assets/img/hero-poster-tall.webp" width="540" height="960" alt="" fetchpriority="high">
    </picture>
    <video muted loop playsinline autoplay preload="none" data-hero-video="{root}assets/video/hero-1280.mp4" data-hero-video-tall="{root}assets/video/hero-540x960.mp4"></video>
  </div>
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <h1 class="display hero-title" id="hero-h"><span class="line"><span>Built for Impact.</span></span><span class="line gold"><span>Driven by Results.</span></span></h1>
      <p class="lede hero-lede">We create, manage and publish professional video content across your social media platforms, so you can focus on running your business.</p>
      <div class="hero-ctas">
        <a class="btn btn-primary btn-lg" href="{root}consultation/" data-cta="hero">Schedule a Free Consultation</a>
        <a class="btn btn-secondary btn-lg" href="{root}work/" data-cta="hero-work">View Our Work</a>
      </div>
    </div>
    <div class="console" aria-hidden="true">
      <div class="phone"><div class="phone-screen">
        <img src="{root}assets/video/demo/demo-restaurant-promo.webp" width="720" height="1280" alt="" loading="lazy">
        <video muted loop playsinline preload="none" data-phone-video="{root}assets/video/demo/demo-restaurant-promo.mp4"></video>
      </div></div>
      <div class="queue">
        <p class="queue-title"><span>This week's reel</span><span class="queue-status"><span class="s-sched">Publishing</span><span class="s-pub">Published</span></span></p>
        <ul>{queue}</ul>
        <span class="queue-bar"></span>
      </div>
    </div>
  </div>
</section>
<div class="clapper-rule" aria-hidden="true"></div>

<section class="section" aria-labelledby="solution-h">
  <div class="wrap solution-grid">
    <div class="section-head">
      <h2 class="h2" id="solution-h">You Run Your Business. We Handle Your Content.</h2>
      <p class="lede">Instant Impact Media Group provides a complete, managed video marketing solution. From developing creative concepts and producing professional videos to scheduling and publishing content across your social media platforms, we handle the entire process.</p>
    </div>
    <ol class="pillars" data-pillars>
      <li class="pillar">{c}<div><h3 class="pillar-word">CREATE</h3><p>Professional, customized promotional videos and branded social media content.</p></div></li>
      <li class="pillar">{p}<div><h3 class="pillar-word">PUBLISH</h3><p>Managed scheduling and publishing across your connected social media platforms.</p></div></li>
      <li class="pillar">{g}<div><h3 class="pillar-word">GROW</h3><p>Strategic content designed to increase brand visibility, encourage engagement and support business growth.</p></div></li>
    </ol>
  </div>
</section>

<section class="section bg-charcoal" aria-labelledby="everywhere-h">
  <div class="wrap publish-grid">
    <div>
      <h2 class="h2" id="everywhere-h">Your Business. Everywhere.</h2>
      <p class="kicker">We Create It. We Manage It. We Publish It.</p>
      <p class="lede">Our team handles the entire content publishing process, helping your business maintain a consistent and professional presence across its social media channels.</p>
      {platforms_html()}
    </div>
    <div>
      <h3 class="h3 handle-h">What we handle for you</h3>
      <ul class="handle-chips">{pub}</ul>
      <p class="fineprint">Publishing is subject to supported platform integrations, account permissions and client authorization.</p>
    </div>
  </div>
</section>

<section class="section" aria-labelledby="services-h">
  <div class="wrap">
    <div class="section-head">
      <h2 class="h2" id="services-h">Our Services</h2>
      <p class="lede">Everything your business needs to show up on social media with professional video, from the first idea to the published post.</p>
    </div>
    <ul class="service-cards rail" data-rail>{svc.replace('{root}', root)}<li><a class="service-card is-cta" href="{root}consultation/" data-cta="services-card"><h3>Not sure where to start?</h3><p>Tell us about your business and we will recommend the right mix of services.</p><span class="more">Schedule a Free Consultation</span></a></li></ul>
  </div>
</section>

<section class="section bg-ink" aria-labelledby="industries-h">
  <div class="wrap">
    <div class="section-head">
      <h2 class="h2" id="industries-h">Industries We Serve</h2>
      <p class="lede">Content built around how your customers choose, whatever your business.</p>
    </div>
    {industry_cards(root, rail=True)}
    <div class="btn-row mt-l"><a class="btn btn-secondary" href="{root}industries/">All Industries</a></div>
  </div>
</section>

<section class="section" aria-labelledby="work-h">
  <div class="wrap">
    <div class="section-head">
      <h2 class="h2" id="work-h">See What Impact Looks Like.</h2>
      <p class="lede">Vertical, square and landscape content made for the platforms your customers use. The pieces below are demonstration examples of the types of content we create.</p>
    </div>
    <ul class="portfolio-grid portfolio-rail rail" data-portfolio-teaser data-limit="6" data-rail></ul>
    <div class="btn-row mt-l"><a class="btn btn-secondary" href="{root}work/" data-cta="home-work">View Our Work</a></div>
  </div>
</section>

<section class="section bg-charcoal" aria-labelledby="how-h">
  <div class="wrap">
    <div class="section-head">
      <h2 class="h2" id="how-h">How It Works</h2>
      <p class="lede">A complete managed process, from your first conversation to published content and ongoing refinement. Nothing is published without your approval.</p>
    </div>
    <ol class="steps-rail rail" data-rail>{steps}</ol>
    <div class="btn-row mt-l"><a class="btn btn-secondary" href="{root}how-it-works/">See the Full Process</a></div>
  </div>
</section>

<section class="section" aria-labelledby="why-h">
  <div class="wrap">
    <div class="section-head">
      <h2 class="h2" id="why-h">More Than Content. Real Impact.</h2>
      <p class="lede">Why businesses choose Instant Impact Media Group.</p>
    </div>
    <ul class="advantages">{adv}</ul>
  </div>
</section>

<section class="section-tight" aria-labelledby="tech-h">
  <div class="wrap">
    {tech_block(root)}
  </div>
</section>

<section class="section" aria-labelledby="faq-h">
  <div class="wrap">
    <div class="section-head">
      <h2 class="h2" id="faq-h">Frequently Asked Questions</h2>
      <p class="lede">Have a question that isn't answered here? Your free consultation is the best place to get answers specific to your business.</p>
    </div>
    {faq_html()}
  </div>
</section>
{cta_band(root)}
"""

    page("", title="Instant Impact Media Group | Video Content and Social Media Publishing",
         description="Instant Impact Media Group creates, manages and publishes professional video content across your social media platforms. Schedule a free consultation.",
         body=body, active="home", scripts=("js/portfolio.js",),
         schema={"@context": "https://schema.org", "@graph": [ORG, {"@type": "WebSite", "url": SITE, "name": NAME}, faq_schema()]})


def tech_block(root):
    return f"""<div class="tech">
  <div>
    <h2 class="h2" id="tech-h">Powered by Innovation. Perfected by Creativity.</h2>
    <p class="lede" style="margin-top:20px">Instant Impact Media Group combines professional creative expertise with proprietary video creation technology developed by our parent company, Motion Core Labs LLC.</p>
    <p class="muted">Powered by Instant Video Studio, our creative team leverages advanced technology to streamline production, maintain brand consistency and create compelling content across multiple digital platforms.</p>
    <p class="powered">{STREAKS}<span>Powered by Instant Video Studio</span></p>
  </div>
  <ul class="tech-benefits">
    <li><strong>Streamlined production</strong><span>Your content moves from concept to finished video efficiently.</span></li>
    <li><strong>Brand consistency</strong><span>Your colors, logo and messaging stay consistent across every piece.</span></li>
    <li><strong>Built for every platform</strong><span>Compelling content prepared for each platform you publish on.</span></li>
  </ul>
</div>"""


def page_hero(root, h1, lede, crumbs=None, image=None, image_alt="", ctas=True, h1_id="page-h"):
    crumb = ""
    if crumbs:
        lis = "".join(f'<li><a href="{root}{href}">{e(lbl)}</a></li>' if href is not None else f'<li aria-current="page">{e(lbl)}</li>'
                      for lbl, href in crumbs)
        crumb = f'<nav aria-label="Breadcrumb"><ol class="breadcrumb">{lis}</ol></nav>'
    media = ""
    cls = "page-hero"
    if image:
        cls += " has-image"
        media = f"""<div class="page-hero-media"><picture>
  <source media="(min-width: 800px)" srcset="{root}{image}-1600.webp">
  <img src="{root}{image}-800.webp" width="800" height="533" alt="{e(image_alt)}" fetchpriority="high">
</picture></div>"""
    else:
        media = '<div class="streak-bg" aria-hidden="true"><i></i><i></i><i></i></div>'
    btns = ""
    if ctas:
        btns = f'<div class="btn-row"><a class="btn btn-primary btn-lg" href="{root}consultation/" data-cta="page-hero">Schedule a Free Consultation</a></div>'
    return f"""<section class="{cls}" aria-labelledby="{h1_id}">
  {media}
  <div class="wrap">
    {crumb}
    <h1 class="display" id="{h1_id}" style="font-size:clamp(2.5rem,7vw,5rem)">{h1}</h1>
    <p class="lede">{e(lede)}</p>
    {btns}
  </div>
</section>"""


def build_services():
    def body(root):
        jump = "".join(f'<li><a class="chip" href="#{sid}">{e(t)}</a></li>' for sid, t, _, _ in SERVICES)
        blocks = []
        for i, (sid, t, d, bullets) in enumerate(SERVICES):
            lis = "".join(f"<li>{e(b)}</li>" for b in bullets)
            blocks.append(f"""<article class="service-detail" id="{sid}">
  <div><h2>{e(t)}</h2></div>
  <div>
    <p class="lede">{e(d)}</p>
    <h3>What this can include</h3>
    <ul class="check-list">{lis}</ul>
  </div>
</article>""")
            if i in (2, 5):
                blocks.append(f'<div class="inline-cta"><p>Not sure which services fit your business?</p><a class="btn btn-primary" href="{root}consultation/" data-cta="services-inline">Schedule a Free Consultation</a></div>')
        return f"""
{page_hero(root, "Video content, created and published for you.", "From promotional videos to managed social media publishing, every service is customized to your business and handled by our team. Services and arrangements are tailored to each business during your free consultation.")}
<nav class="jump-nav" aria-label="Services on this page">
  <div class="wrap"><ul class="jump-chips">{jump}</ul></div>
</nav>
<section class="section-tight" aria-label="Service details">
  <div class="wrap">
    {''.join(blocks)}
  </div>
</section>
<section class="section bg-charcoal" aria-labelledby="pub-h">
  <div class="wrap publish-grid">
    <div>
      <h2 class="h2" id="pub-h">Your Business. Everywhere.</h2>
      <p class="kicker" style="margin-top:18px">We Create It. We Manage It. We Publish It.</p>
      <p class="lede">Content is formatted for each platform and published on a consistent schedule to your authorized accounts.</p>
    </div>
    <div>{platforms_html()}<p class="fineprint">Publishing is subject to supported platform integrations, account permissions and client authorization.</p></div>
  </div>
</section>
{cta_band(root)}
"""
    page("services/", title="Our Services | Video Advertising and Social Media Publishing | Instant Impact Media Group",
         description="Video advertising, social media content creation, managed publishing, brand content strategy, promotional campaigns, explainer videos and performance reporting.",
         body=body, active="services",
         schema={"@context": "https://schema.org", "@graph": [ORG] + [
             {"@type": "Service", "name": t, "description": d, "provider": {"@id": SITE + "#org"}} for _, t, d, _ in SERVICES]})


def build_work():
    def body(root):
        chips = ['<button class="chip" type="button" data-filter-cat="all" aria-pressed="true">All Videos</button>']
        chips += [f'<button class="chip" type="button" data-filter-cat="{c["key"]}" aria-pressed="false">{e(c["label"])}</button>'
                  for c in CFG["portfolioCategories"]]
        opts = '<option value="all">All industries</option>' + "".join(
            f'<option value="{i["slug"]}">{e(i["name"])}</option>' for i in CFG["industries"])
        return f"""
{page_hero(root, "See What Impact Looks Like.", "A look at the professional video content we create for businesses: promotions, product ads, reels, explainers, seasonal campaigns and brand stories, in vertical, square and landscape formats.", ctas=False)}
<section class="section-tight" aria-labelledby="portfolio-h">
  <div class="wrap">
    <h2 class="visually-hidden" id="portfolio-h">Video portfolio</h2>
    <div class="demo-notice" role="note">{STREAKS}<p><strong>Demonstration examples.</strong> The videos below are demonstration projects created to show the types of content we produce. They use licensed stock imagery and do not represent actual client work. Client projects and case studies will be added as they become available.</p></div>
    <div class="filters">
      <div>
        <p class="group-label" id="cat-label" style="margin:0 0 10px">Filter by category</p>
        <div class="filter-chips" role="group" aria-labelledby="cat-label" data-chip-scroller>{''.join(chips)}</div>
      </div>
      <div class="select-wrap">
        <label for="industry-filter">Filter by industry</label>
        <select id="industry-filter">{opts}</select>
      </div>
    </div>
    <p class="visually-hidden" aria-live="polite" data-portfolio-count></p>
    <ul class="portfolio-grid" data-portfolio-full></ul>
    <noscript><p class="empty-state">Turn on JavaScript to browse and play the portfolio videos.</p></noscript>
  </div>
</section>
{cta_band(root, "Picture your business here.", "Tell us about your business and goals, and we will show you the kind of content we can create and publish for you.")}
"""
    page("work/", title="Our Work | Video Portfolio | Instant Impact Media Group",
         description="Browse demonstration examples of the promotional videos, product ads, social media reels, explainers and seasonal campaigns we create for businesses.",
         body=body, active="work", scripts=("js/portfolio.js",),
         schema={"@context": "https://schema.org", "@graph": [ORG]})


def build_industries():
    def body(root):
        return f"""
{page_hero(root, "Industries We Serve", "Every industry reaches customers differently. We build content around how your customers search, scroll and decide, then publish it where they spend their time.", crumbs=[("Home", ""), ("Industries", None)])}
<section class="section" aria-labelledby="ind-list-h">
  <div class="wrap">
    <h2 class="visually-hidden" id="ind-list-h">Choose your industry</h2>
    {industry_cards(root)}
    <div class="inline-cta mt-l"><p>Don't see your industry? We work with businesses of many kinds.</p><a class="btn btn-primary" href="{root}consultation/" data-cta="industries-inline">Schedule a Free Consultation</a></div>
  </div>
</section>
{cta_band(root)}
"""
    page("industries/", title="Industries We Serve | Instant Impact Media Group",
         description="Video content and managed social media publishing for restaurants, automotive, real estate, medical and dental, home services, beauty, retail, fitness, professional services, entertainment and local businesses.",
         body=body, active="industries",
         schema={"@context": "https://schema.org", "@graph": [ORG, {
             "@type": "ItemList", "itemListElement": [
                 {"@type": "ListItem", "position": i, "url": SITE + f"industries/{ind['slug']}/", "name": ind["name"]}
                 for i, ind in enumerate(CFG["industries"], 1)]}]})

    for ind in CFG["industries"]:
        build_industry(ind)


def build_industry(ind):
    slug, name = ind["slug"], ind["name"]

    def body(root):
        ch = "".join(f"<li>{e(c)}</li>" for c in ind["challenges"])
        offers = "".join(f'<div class="offer"><h3>{e(s["title"])}</h3><p>{e(s["text"])}</p></div>' for s in ind["services"])
        types = "".join(f"<li>{e(t)}</li>" for t in ind["contentTypes"])
        return f"""
{page_hero(root, e(f"Video Marketing for {name}"), ind["intro"], crumbs=[("Home", ""), ("Industries", "industries/"), (name, None)], image=ind["image"], image_alt=ind.get("imageAlt", ""))}
<section class="section" aria-labelledby="challenges-h">
  <div class="wrap two-col">
    <div>
      <h2 class="h2" id="challenges-h">{e(ind["headline"])}</h2>
      <p class="lede" style="margin-top:20px">The marketing challenges we hear most from {e(name.lower())} businesses, and how a managed content program helps.</p>
    </div>
    <div>
      <h3 class="h3" style="margin-bottom:14px">Common marketing challenges</h3>
      <ul class="challenge-list">{ch}</ul>
    </div>
  </div>
</section>
<section class="section bg-charcoal" aria-labelledby="offer-h">
  <div class="wrap">
    <div class="section-head">
      <h2 class="h2" id="offer-h">How we help {e(name.lower())} businesses</h2>
      <p class="lede">We create the content, manage the calendar and publish approved posts to your authorized social media accounts.</p>
    </div>
    <div class="offer-grid rail" data-rail>{offers}</div>
  </div>
</section>
<section class="section" aria-labelledby="types-h">
  <div class="wrap">
    <div class="section-head">
      <h2 class="h2" id="types-h">Recommended video content</h2>
      <p class="lede">Content types that work well for {e(name.lower())}. We tailor the mix to your goals during your consultation.</p>
    </div>
    <ul class="content-types">{types}</ul>
  </div>
</section>
<section class="section bg-ink" aria-labelledby="examples-h">
  <div class="wrap">
    <div class="section-head">
      <h2 class="h2" id="examples-h">Portfolio examples</h2>
      <p class="lede">Demonstration examples of content for this industry and similar businesses. These are not actual client projects.</p>
    </div>
    <ul class="portfolio-grid portfolio-rail rail" data-portfolio-teaser data-industry="{slug}" data-limit="3" data-rail></ul>
    <div class="btn-row mt-l">
      <a class="btn btn-primary" href="{root}consultation/?industry={slug}" data-cta="industry">Schedule a Free Consultation</a>
      <a class="btn btn-secondary" href="{root}work/?industry={slug}">View Our Work</a>
    </div>
  </div>
</section>
{cta_band(root, f"Let's Make an Impact for your business.")}
"""
    title = f"Video Marketing for {name} | Instant Impact Media Group"
    desc = f"Professional video content and managed social media publishing for {name.lower()}. {ind['headline']} Schedule a free consultation."
    url = SITE + f"industries/{slug}/"
    page(f"industries/{slug}/", title=title, description=desc[:300], body=body, active="industries",
         og_image=ind["image"] + "-1600.webp", scripts=("js/portfolio.js",),
         schema={"@context": "https://schema.org", "@graph": [
             ORG,
             {"@type": "Service", "name": f"Video marketing for {name}", "serviceType": "Video content creation and social media publishing",
              "audience": {"@type": "BusinessAudience", "name": name}, "provider": {"@id": SITE + "#org"}, "url": url},
             {"@type": "BreadcrumbList", "itemListElement": [
                 {"@type": "ListItem", "position": 1, "name": "Home", "item": SITE},
                 {"@type": "ListItem", "position": 2, "name": "Industries", "item": SITE + "industries/"},
                 {"@type": "ListItem", "position": 3, "name": name, "item": url}]}]})


def build_how():
    def body(root):
        steps = "".join(
            f'<li class="step"><span class="step-num" aria-hidden="true">{i}</span><div><h3><span class="step-label">Step {i}</span>{e(t)}</h3><p>{e(d)}</p></div></li>'
            for i, (t, d) in enumerate(STEPS, 1))
        return f"""
{page_hero(root, "How It Works", "A complete managed marketing process. We handle the strategy, creation, scheduling and publishing, and you approve everything before it goes live.")}
<section class="section" aria-labelledby="steps-h">
  <div class="wrap" style="max-width:900px">
    <h2 class="visually-hidden" id="steps-h">Our seven-step process</h2>
    <ol class="steps">{steps}</ol>
  </div>
</section>
<section class="section bg-charcoal" aria-labelledby="faq-h">
  <div class="wrap">
    <div class="section-head"><h2 class="h2" id="faq-h">Frequently Asked Questions</h2></div>
    {faq_html()}
  </div>
</section>
{cta_band(root, "Step one is a conversation.", "Schedule your free consultation and a marketing representative will learn about your business, goals and audience.")}
"""
    page("how-it-works/", title="How It Works | Managed Video Marketing Process | Instant Impact Media Group",
         description="Consultation, brand discovery, content strategy, creation, client approval, scheduling and publishing, and ongoing optimization. See our complete managed process.",
         body=body, active="how",
         schema={"@context": "https://schema.org", "@graph": [ORG, faq_schema(), {
             "@type": "HowTo", "name": "How Instant Impact Media Group manages your video marketing",
             "step": [{"@type": "HowToStep", "position": i, "name": t, "text": d} for i, (t, d) in enumerate(STEPS, 1)]}]})


def build_about():
    def body(root):
        adv = "".join(f"<li>{STREAKS}<span>{e(a)}</span></li>" for a in ADVANTAGES)
        return f"""
{page_hero(root, "About Us", "A technology-powered digital marketing and content creation agency for small and medium-sized businesses.", ctas=False)}
<section class="section" aria-labelledby="who-h">
  <div class="wrap about-grid">
    <div>
      <h2 class="h2" id="who-h">Who we are</h2>
      <p class="lede" style="margin-top:22px">Instant Impact Media Group is a technology-powered digital marketing and content creation agency dedicated to helping small and medium-sized businesses strengthen their online presence.</p>
      <p class="muted">We combine creative storytelling, strategic video marketing and managed social media publishing to provide businesses with a complete content marketing solution.</p>
      <p class="muted">Instant Impact Media Group is a division of Motion Core Labs LLC.</p>
      <div class="btn-row mt-l"><a class="btn btn-primary" href="{root}consultation/" data-cta="about">Schedule a Free Consultation</a></div>
    </div>
    <div class="about-logo"><img src="{root}assets/brand/logo-960.png" width="960" height="480" alt="{e(NAME)} logo" loading="lazy"></div>
  </div>
</section>
<section class="section bg-charcoal" aria-labelledby="why-h">
  <div class="wrap">
    <div class="section-head">
      <h2 class="h2" id="why-h">More Than Content. Real Impact.</h2>
      <p class="lede">Why businesses choose Instant Impact Media Group.</p>
    </div>
    <ul class="advantages">{adv}</ul>
  </div>
</section>
<section class="section" aria-labelledby="tech-h">
  <div class="wrap">{tech_block(root)}</div>
</section>
{cta_band(root)}
"""
    page("about/", title="About Us | Instant Impact Media Group, a Motion Core Labs LLC Company",
         description="Instant Impact Media Group is a technology-powered digital marketing and content creation agency helping small and medium-sized businesses strengthen their online presence.",
         body=body, active="about", schema={"@context": "https://schema.org", "@graph": [ORG]})


GOALS = ["Increase Brand Awareness", "Promote Products and Services", "Generate More Leads", "Improve Social Media Presence",
         "Increase Customer Engagement", "Create Professional Video Content", "Manage Social Media Publishing", "Other"]
SOCIALS = ["Facebook", "Instagram", "TikTok", "YouTube", "LinkedIn", "X", "Google Business Profile", "None yet"]


def build_consultation():
    def body(root):
        ind_opts = '<option value="">Select your industry</option>' + "".join(
            f'<option value="{i["slug"]}">{e(i["name"])}</option>' for i in CFG["industries"]) + '<option value="other">Other</option>'

        def options(name, values, kind="checkbox"):
            out = []
            # each option is a large tappable chip; the native input stays for keyboard and screen readers
            for v in values:
                vid = name + "-" + re.sub(r"[^a-z0-9]+", "-", v.lower()).strip("-")
                out.append(f'<label class="option" for="{vid}"><input type="{kind}" id="{vid}" name="{name}" value="{e(v)}"><span>{e(v)}</span></label>')
            return "".join(out)

        def field(fid, label, type_="text", req=True, auto="", extra="", hint="", full=False):
            extra += ' enterkeyhint="next"'
            star = '<span class="req" aria-hidden="true">*</span>' if req else ""
            r = " required" if req else ""
            h = f'<span class="hint" id="{fid}-hint">{e(hint)}</span>' if hint else ""
            desc = f"{fid}-error" + (f" {fid}-hint" if hint else "")
            ac = f' autocomplete="{auto}"' if auto else ""
            cls = "field full" if full else "field"
            return f"""<div class="{cls}"><label for="{fid}">{e(label)}{star}</label>{h}<input type="{type_}" id="{fid}" name="{fid}"{ac}{r}{extra} aria-describedby="{desc}"><span class="field-error" id="{fid}-error"></span></div>"""

        return f"""
<section class="page-hero" aria-labelledby="page-h">
  <div class="streak-bg" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="wrap">
    <h1 class="display" id="page-h" style="font-size:clamp(2.5rem,7vw,5rem)">Let's Make an Impact.</h1>
    <p class="lede">Tell us about your business and marketing goals. One of our marketing representatives will connect with you to discuss how Instant Impact Media Group can help strengthen your brand's online presence.</p>
  </div>
</section>
<section class="section-tight">
  <div class="wrap form-shell">
    <div class="form-card">
      <div data-form-status></div>
      <form id="consultation-form" novalidate>
        <div class="form-grid">
          {field("firstName", "First Name", auto="given-name", extra=' autocapitalize="words" spellcheck="false"')}
          {field("lastName", "Last Name", auto="family-name", extra=' autocapitalize="words" spellcheck="false"')}
          {field("businessName", "Business Name", auto="organization", full=True, extra=' autocapitalize="words"')}
          {field("email", "Business Email", type_="email", auto="email", extra=' inputmode="email" autocapitalize="off" spellcheck="false" placeholder="you@yourbusiness.com"')}
          {field("phone", "Phone Number", type_="tel", auto="tel", extra=' inputmode="tel" placeholder="(555) 123-4567"')}
          {field("website", "Business Website", type_="url", req=False, auto="url", extra=' inputmode="url" autocapitalize="off" spellcheck="false" placeholder="yourbusiness.com"')}
          {field("location", "Business Location", auto="address-level2", hint="City and state", extra=' autocapitalize="words" placeholder="City, State"')}
          <div class="field"><label for="industry">Industry<span class="req" aria-hidden="true">*</span></label><select id="industry" name="industry" required aria-describedby="industry-error">{ind_opts}</select><span class="field-error" id="industry-error"></span></div>
          <fieldset class="field" id="contactMethod-group" aria-describedby="contactMethod-error">
            <legend>Preferred Contact Method<span class="req" aria-hidden="true">*</span></legend>
            <div class="options options-seg">{options("contactMethod", ["Phone call", "Email", "Text message"], "radio")}</div>
            <span class="field-error" id="contactMethod-error"></span>
          </fieldset>
          <fieldset class="field full" id="platforms-group">
            <legend>Current Social Media Platforms</legend>
            <div class="options">{options("platforms", SOCIALS)}</div>
          </fieldset>
          <fieldset class="field full" id="goals-group" aria-describedby="goals-error goals-hint">
            <legend>Marketing Goals<span class="req" aria-hidden="true">*</span></legend>
            <span class="hint" id="goals-hint">Tap all that apply.</span>
            <div class="options options-tiles">{options("goals", GOALS)}</div>
            <span class="field-error" id="goals-error"></span>
          </fieldset>
          <div class="field full"><label for="details">Additional Information</label><textarea id="details" name="details" maxlength="3000" rows="4" placeholder="Anything that would help us prepare, such as upcoming promotions or events." aria-describedby="details-error"></textarea><span class="field-error" id="details-error"></span></div>
          <div class="hp" aria-hidden="true"><label for="company_fax">Leave this field empty</label><input type="text" id="company_fax" name="company_fax" tabindex="-1" autocomplete="off"></div>
          <div class="field full">
            <label class="consent" for="consent"><input type="checkbox" id="consent" name="consent" value="yes" required aria-describedby="consent-error"><span>I agree that Instant Impact Media Group may contact me by phone, email or text message about my consultation request. Message and data rates may apply. I can opt out at any time. See our <a href="{root}privacy/">Privacy Policy</a>.<span class="req" aria-hidden="true">*</span></span></label>
            <span class="field-error" id="consent-error"></span>
          </div>
          <div class="field full" data-turnstile hidden></div>
        </div>
        <div class="form-actions">
          <button class="btn btn-primary btn-lg" type="submit">Request My Free Consultation</button>
          <p class="privacy-note">Fields marked <span class="req">*</span> are required. We use your information only to respond to your request and discuss our services. We never sell your information.</p>
        </div>
      </form>
    </div>
    <aside class="form-aside" aria-labelledby="expect-h">
      <h2 class="h3" id="expect-h" style="margin-bottom:16px">What happens next</h2>
      <ol class="steps-compact" style="grid-template-columns:1fr">
        <li><span class="n">1</span><div><strong>We review your request</strong><span class="muted small">A marketing representative looks over your business and goals.</span></div></li>
        <li><span class="n">2</span><div><strong>We reach out</strong><span class="muted small">We contact you using your preferred contact method.</span></div></li>
        <li><span class="n">3</span><div><strong>Your free consultation</strong><span class="muted small">We talk through your goals and recommend a content plan. Service details and arrangements are discussed here.</span></div></li>
      </ol>
    </aside>
  </div>
</section>
"""
    page("consultation/", title="Free Consultation | Instant Impact Media Group",
         description="Schedule a free consultation with Instant Impact Media Group. Tell us about your business and goals and a marketing representative will connect with you.",
         body=body, active="consultation", scripts=("js/consultation.js",),
         schema={"@context": "https://schema.org", "@graph": [ORG]})


def build_legal():
    def privacy(root):
        return f"""
{page_hero(root, "Privacy Policy", "How Instant Impact Media Group collects, uses and protects your information.", ctas=False)}
<section class="section-tight"><div class="wrap prose">
<p class="muted">Last updated: {TODAY}</p>
<p>Instant Impact Media Group, a division of Motion Core Labs LLC ("we", "us"), operates this website. This policy explains what information we collect through the website and how we use it.</p>
<h2>Information you give us</h2>
<p>When you request a free consultation we collect the information you enter in the form: your name, business name, business email, phone number, business website, business location, industry, preferred contact method, current social media platforms, marketing goals and any additional information you choose to share.</p>
<h2>Information collected automatically</h2>
<ul>
<li><strong>Referral and campaign information.</strong> If you arrive through a link that contains a sales representative referral code or campaign (UTM) parameters, we store that information in your browser for up to 90 days and include it with any consultation request, so your request can be routed to the right person.</li>
<li><strong>Basic technical information.</strong> When you submit the form our server records the submission date and time, the page you submitted from, the referring website, your browser's user agent and a one-way hashed form of your IP address used for spam prevention.</li>
<li><strong>Spam protection.</strong> The form may use Cloudflare Turnstile to tell people from automated bots. Turnstile is subject to Cloudflare's privacy policy.</li>
<li><strong>Analytics.</strong> If analytics tools are enabled on this site, they may use cookies or similar technologies to measure visits and conversions in aggregate.</li>
</ul>
<h2>How we use your information</h2>
<ul>
<li>To respond to your consultation request and contact you using your preferred contact method.</li>
<li>To assign your request to the appropriate sales representative.</li>
<li>To understand which marketing channels bring people to our website.</li>
<li>To protect the website and our systems from spam and abuse.</li>
</ul>
<h2>How we share information</h2>
<p>We do not sell your personal information. We share it only with service providers that help us operate the website, store consultation requests and send notifications, and only as needed to provide those services, or when required by law.</p>
<h2>Retention and security</h2>
<p>Consultation requests are transmitted over encrypted connections and stored in a secured database with restricted access. We keep request information for as long as needed to respond to you and manage our business relationship, unless you ask us to delete it.</p>
<h2>Your choices</h2>
<p>You can opt out of further contact at any time by telling your representative or replying to any message from us. You can also ask us to access, correct or delete the information you submitted. You can clear stored referral information at any time by clearing your browser's site data.</p>
<h2>Children</h2>
<p>This website is intended for businesses and is not directed to children under 13.</p>
<h2>Changes</h2>
<p>We may update this policy from time to time. The date at the top of this page shows when it was last changed.</p>
<h2>Contact</h2>
<p>For privacy questions or requests, contact your Instant Impact Media Group representative or <a href="{root}consultation/">reach us through our consultation form</a>.</p>
</div></section>
"""

    def terms(root):
        return f"""
{page_hero(root, "Terms of Service", "The terms that apply when you use this website.", ctas=False)}
<section class="section-tight"><div class="wrap prose">
<p class="muted">Last updated: {TODAY}</p>
<p>This website is operated by Instant Impact Media Group, a division of Motion Core Labs LLC. By using the website you agree to these terms.</p>
<h2>Use of the website</h2>
<p>You may use this website to learn about our services and to request a consultation. You agree not to misuse the website, interfere with its operation or submit false, misleading or automated requests.</p>
<h2>Information on this website</h2>
<p>Website content describes our services in general terms. Specific services, deliverables and arrangements are agreed individually with each client and are not offered through this website. We do not guarantee any particular sales, revenue, engagement or marketing results.</p>
<h2>Portfolio examples</h2>
<p>Videos labeled as demonstration examples were created to illustrate the types of content we produce. They use licensed stock imagery and do not depict actual client work or any real business.</p>
<h2>Intellectual property</h2>
<p>The Instant Impact Media Group name, logo and website content belong to Motion Core Labs LLC or its licensors. Platform names and logos shown on this website belong to their respective owners and are used only to identify those platforms.</p>
<h2>Third-party services</h2>
<p>Social media platforms and other third-party services are operated by their owners. Publishing to any platform is subject to that platform's terms, supported integrations, account permissions and client authorization.</p>
<h2>Limitation of liability</h2>
<p>The website is provided "as is". To the extent permitted by law, we are not liable for any indirect or consequential loss arising from your use of the website.</p>
<h2>Changes</h2>
<p>We may update these terms from time to time. The date at the top of this page shows when they were last changed.</p>
</div></section>
"""
    page("privacy/", title="Privacy Policy | Instant Impact Media Group",
         description="How Instant Impact Media Group collects, uses and protects information submitted through this website.",
         body=privacy)
    page("terms/", title="Terms of Service | Instant Impact Media Group",
         description="Terms that apply to the use of the Instant Impact Media Group website.", body=terms)


def build_404():
    def body(root):
        return f"""
{page_hero(root, "Page not found.", "The page you're looking for has moved or doesn't exist. Head back home, or schedule your free consultation.", ctas=False)}
<section class="section-tight"><div class="wrap btn-row">
<a class="btn btn-primary" href="{root}consultation/">Schedule a Free Consultation</a>
<a class="btn btn-secondary" href="{root}">Back to Home</a>
</div></section>"""
    # GitHub Pages serves 404.html from any depth, so links must be absolute.
    base = re.sub(r"^https?://[^/]+", "", SITE)

    def abs_body(_root):
        return body(base)
    page("404.html", title="Page Not Found | Instant Impact Media Group", description="Page not found.",
         body=abs_body, robots="noindex")
    # rewrite relative asset paths in the 404 to absolute ones
    p = os.path.join(ROOT, "404.html")
    with open(p, encoding="utf-8") as fh:
        doc = fh.read()
    doc = doc.replace('data-root=""', f'data-root="{base}"')
    doc = re.sub(r'(href|src|srcset)="(?!https?:|#|/|data:)([^"]*)"', lambda m: f'{m.group(1)}="{base}{m.group(2)}"', doc)
    with open(p, "w", encoding="utf-8") as fh:
        fh.write(doc)


def build_meta_files(urls):
    pages = ["", "services/", "work/", "industries/"] + [f"industries/{i['slug']}/" for i in CFG["industries"]] + \
            ["how-it-works/", "about/", "consultation/", "privacy/", "terms/"]
    rows = []
    for p in pages:
        pri = "1.0" if p == "" else ("0.9" if p in ("consultation/", "services/") else "0.8" if p.startswith("industries") or p in ("work/", "how-it-works/", "about/") else "0.3")
        rows.append(f"  <url><loc>{e(SITE + p)}</loc><lastmod>{TODAY}</lastmod><priority>{pri}</priority></url>")
    with open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8") as fh:
        fh.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(rows) + "\n</urlset>\n")
    with open(os.path.join(ROOT, "robots.txt"), "w", encoding="utf-8") as fh:
        fh.write(f"User-agent: *\nAllow: /\n\nSitemap: {SITE}sitemap.xml\n")
    manifest = {"name": NAME, "short_name": "Instant Impact", "start_url": "./", "display": "standalone",
                "background_color": "#080808", "theme_color": "#080808",
                "icons": [{"src": "assets/brand/icon-192.png", "sizes": "192x192", "type": "image/png"},
                          {"src": "assets/brand/icon-512.png", "sizes": "512x512", "type": "image/png"}]}
    with open(os.path.join(ROOT, "site.webmanifest"), "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, indent=2)


def main():
    build_home()
    build_services()
    build_work()
    build_industries()
    build_how()
    build_about()
    build_consultation()
    build_legal()
    build_404()
    build_meta_files(None)
    print("built", len(CFG["industries"]) + 10, "pages for", SITE)


if __name__ == "__main__":
    main()
