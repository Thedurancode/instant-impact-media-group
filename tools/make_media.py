#!/usr/bin/env python3
"""Build the site's stock-derived media (optional; outputs are committed).

Needs Pillow and imageio-ffmpeg (pip install pillow imageio-ffmpeg) plus the
Montserrat variable font at tools/fonts/Montserrat.ttf (Google Fonts, OFL).

  python3 tools/make_media.py fetch    # download source photos listed in tools/media-src/pexels-ids.txt
  python3 tools/make_media.py images   # industry/hero WebP images
  python3 tools/make_media.py videos   # demonstration portfolio clips + posters

All source photos come from Pexels (Pexels License, free for commercial use).
See docs/CREDITS.md. Demo clips are clearly marked "Demonstration example".
"""
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "tools", "media-src")
FONT = os.path.join(ROOT, "tools", "fonts", "Montserrat.ttf")
IMG_OUT = os.path.join(ROOT, "assets", "img")
VID_OUT = os.path.join(ROOT, "assets", "video", "demo")

GOLD = (245, 184, 46)
WHITE = (255, 255, 255)


def ids():
    rows = []
    with open(os.path.join(SRC, "pexels-ids.txt")) as fh:
        for line in fh:
            if line.strip():
                name, pid = line.split()
                rows.append((name, pid))
    return rows


def fetch():
    for name, pid in ids():
        dest = os.path.join(SRC, name + ".jpg")
        if os.path.exists(dest):
            continue
        url = f"https://images.pexels.com/photos/{pid}/pexels-photo-{pid}.jpeg?cs=tinysrgb&w=1920"
        subprocess.run(["curl", "-sfL", "-o", dest, url], check=True)
        print("fetched", name)


def cover(im, w, h):
    from PIL import Image
    sw, sh = im.size
    scale = max(w / sw, h / sh)
    im = im.resize((round(sw * scale), round(sh * scale)), Image.LANCZOS)
    x = (im.size[0] - w) // 2
    y = (im.size[1] - h) // 2
    return im.crop((x, y, x + w, y + h))


def images():
    from PIL import Image
    os.makedirs(os.path.join(IMG_OUT, "industries"), exist_ok=True)
    for name, _ in ids():
        if name.startswith("alt-"):
            continue  # only used inside the demo videos
        im = Image.open(os.path.join(SRC, name + ".jpg")).convert("RGB")
        base = os.path.join(IMG_OUT, "industries", name)
        for w in (1600, 800):
            h = round(im.size[1] * w / im.size[0])
            im.resize((w, h), Image.LANCZOS).save(f"{base}-{w}.webp", quality=72, method=6)
        print("image", name)


def font(size, weight=800):
    from PIL import ImageFont
    f = ImageFont.truetype(FONT, size)
    try:
        f.set_variation_by_axes([weight])
    except Exception:
        pass
    return f


def text_layer(w, h, lines, sub=None, align="bottom"):
    """Transparent overlay: gradient scrim, headline lines, optional subline and DEMO tag."""
    from PIL import Image, ImageDraw
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    # bottom scrim
    for y in range(h // 2, h):
        a = int(200 * ((y - h / 2) / (h / 2)) ** 1.4)
        d.line([(0, y), (w, y)], fill=(8, 8, 8, a))
    unit = min(w, h)
    big = font(int(unit * 0.085), 850)
    small = font(int(unit * 0.036), 600)
    tag = font(int(unit * 0.026), 700)
    pad = int(unit * 0.07)
    y = h - pad
    if sub:
        sb = d.textbbox((0, 0), sub, font=small)
        y -= sb[3]
        d.text((pad, y), sub, font=small, fill=WHITE + (235,))
        y -= int(unit * 0.03)
    for i, line in enumerate(reversed(lines)):
        bb = d.textbbox((0, 0), line, font=big)
        y -= bb[3]
        colour = GOLD if i == 0 else WHITE
        d.text((pad, y), line, font=big, fill=colour + (255,))
        y -= int(unit * 0.012)
    # accent bar
    d.rectangle((pad, y - int(unit * 0.03), pad + int(unit * 0.12), y - int(unit * 0.03) + int(unit * 0.012)), fill=GOLD + (255,))
    # demo tag top-left
    label = "DEMONSTRATION EXAMPLE"
    tb = d.textbbox((0, 0), label, font=tag)
    tx, ty = pad, pad
    d.rectangle((tx - 10, ty - 8, tx + tb[2] + 10, ty + tb[3] + 10), fill=(8, 8, 8, 190))
    d.text((tx, ty), label, font=tag, fill=GOLD + (255,))
    return layer


DEMOS = [
    # id, size, scenes [(photo, lines, sub)]
    ("demo-restaurant-promo", (720, 1280), [
        ("restaurants-hospitality", ["Fired up", "every weekend."], "Reserve your table today"),
        ("alt-chef", ["Made fresh.", "Served hot."], "Book online or call us"),
    ]),
    ("demo-retail-product", (960, 960), [
        ("retail-ecommerce", ["New arrivals", "just landed."], "Shop the collection in store and online"),
        ("alt-cafe", ["Come see", "what's new."], "Open daily"),
    ]),
    ("demo-real-estate-reel", (720, 1280), [
        ("real-estate", ["Just listed.", "Tour it first."], "Schedule a private showing"),
        ("alt-house", ["Room to grow.", "Space to live."], "Ask about this home"),
    ]),
    ("demo-dental-explainer", (1280, 720), [
        ("medical-dental", ["What happens at", "your first visit."], "A calm, step-by-step walkthrough"),
        ("medical-dental", ["Questions?", "We'll walk you through it."], "Book an appointment"),
    ]),
    ("demo-auto-seasonal", (1280, 720), [
        ("automotive-dealerships", ["Winter-ready", "service check."], "Book your seasonal inspection"),
        ("alt-cars", ["Drive into", "the season ready."], "Limited appointment slots"),
    ]),
    ("demo-local-story", (1280, 720), [
        ("local-businesses", ["Built by our", "neighborhood."], "The people behind the counter"),
        ("alt-cafe", ["Come say hello.", "We're open."], "Find us on Main Street"),
    ]),
    ("demo-fitness-reel", (720, 1280), [
        ("fitness-recreation", ["New classes", "start Monday."], "All levels welcome"),
        ("alt-gym", ["Train with", "a coach."], "Claim your first session"),
    ]),
    ("demo-salon-square", (960, 960), [
        ("beauty-wellness", ["Your new look", "starts here."], "Book your appointment"),
        ("alt-salon", ["Fresh color.", "Fresh season."], "Stylists available this week"),
    ]),
    ("demo-event-teaser", (720, 1280), [
        ("entertainment", ["One night.", "Don't miss it."], "Tickets on sale now"),
        ("alt-concert", ["Lights up", "this Friday."], "Doors open at 7"),
    ]),
    ("demo-contractor-explainer", (1280, 720), [
        ("home-improvement", ["From quote", "to finished room."], "How our remodel process works"),
        ("contractors-home-services", ["Licensed crews.", "Clear timelines."], "Request your estimate"),
    ]),
]


def videos():
    import imageio_ffmpeg
    from PIL import Image
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    os.makedirs(VID_OUT, exist_ok=True)
    fps, dur = 30, 4.0
    for vid, (w, h), scenes in DEMOS:
        with tempfile.TemporaryDirectory() as tmp:
            parts = []
            for i, (photo, lines, sub) in enumerate(scenes):
                im = Image.open(os.path.join(SRC, photo + ".jpg")).convert("RGB")
                bg = cover(im, w * 2, h * 2)
                bgp = os.path.join(tmp, f"bg{i}.jpg")
                bg.save(bgp, quality=92)
                ov = text_layer(w, h, lines, sub)
                ovp = os.path.join(tmp, f"ov{i}.png")
                ov.save(ovp)
                if i == 0:
                    poster = cover(im, w, h).convert("RGBA")
                    poster.alpha_composite(ov)
                    poster.convert("RGB").save(os.path.join(VID_OUT, vid + ".webp"), quality=72, method=6)
                frames = int(fps * dur)
                zoom = "min(zoom+0.0009,1.12)" if i % 2 == 0 else "if(eq(on,0),1.12,max(zoom-0.0009,1.0))"
                out = os.path.join(tmp, f"s{i}.mp4")
                filt = (
                    f"[0:v]zoompan=z='{zoom}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={w}x{h}:fps={fps},"
                    f"eq=brightness=-0.04:saturation=0.92[bg];"
                    f"[1:v]format=rgba,fade=t=in:st=0.35:d=0.6:alpha=1[ov];"
                    f"[bg][ov]overlay=0:0:format=auto,format=yuv420p[v]"
                )
                subprocess.run([ff, "-y", "-loglevel", "error", "-loop", "1", "-i", bgp, "-loop", "1", "-i", ovp,
                                "-filter_complex", filt, "-map", "[v]", "-t", str(dur), "-r", str(fps),
                                "-c:v", "libx264", "-preset", "slow", "-crf", "30", out], check=True)
                parts.append(out)
            # crossfade the scenes
            xf = 0.5
            out = os.path.join(VID_OUT, vid + ".mp4")
            subprocess.run([ff, "-y", "-loglevel", "error", "-i", parts[0], "-i", parts[1], "-filter_complex",
                            f"[0:v][1:v]xfade=transition=fade:duration={xf}:offset={dur - xf},format=yuv420p[v]",
                            "-map", "[v]", "-c:v", "libx264", "-preset", "slow", "-crf", "30", "-profile:v", "high",
                            "-movflags", "+faststart", "-an", out], check=True)
            print("video", vid, os.path.getsize(out) // 1024, "KB")

    # hero background loop: landscape montage, very light
    with tempfile.TemporaryDirectory() as tmp:
        shots = ["restaurants-hospitality", "fitness-recreation", "real-estate", "entertainment", "beauty-wellness"]
        parts = []
        w, h, d = 1280, 720, 3.2
        for i, photo in enumerate(shots):
            im = Image.open(os.path.join(SRC, photo + ".jpg")).convert("RGB")
            bgp = os.path.join(tmp, f"h{i}.jpg")
            cover(im, w * 2, h * 2).save(bgp, quality=90)
            if i == 0:
                cover(im, 1600, 900).save(os.path.join(IMG_OUT, "hero-poster-1600.webp"), quality=70, method=6)
                cover(im, 800, 1000).save(os.path.join(IMG_OUT, "hero-poster-800.webp"), quality=68, method=6)
            out = os.path.join(tmp, f"h{i}.mp4")
            frames = int(fps * d)
            subprocess.run([ff, "-y", "-loglevel", "error", "-loop", "1", "-i", bgp, "-filter_complex",
                            f"[0:v]zoompan=z='min(zoom+0.0007,1.1)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={w}x{h}:fps={fps},format=yuv420p[v]",
                            "-map", "[v]", "-t", str(d), "-c:v", "libx264", "-preset", "slow", "-crf", "32", out], check=True)
            parts.append(out)
        # chain xfades
        inputs = []
        for p in parts:
            inputs += ["-i", p]
        chain, last, off = [], "[0:v]", 0.0
        for i in range(1, len(parts)):
            off += d - 0.6
            lab = f"[x{i}]"
            chain.append(f"{last}[{i}:v]xfade=transition=fade:duration=0.6:offset={off:.2f}{lab}")
            last = lab
        chain.append(f"{last}format=yuv420p[v]")
        out = os.path.join(ROOT, "assets", "video", "hero-montage.mp4")
        subprocess.run([ff, "-y", "-loglevel", "error", *inputs, "-filter_complex", ";".join(chain), "-map", "[v]",
                        "-c:v", "libx264", "-preset", "slow", "-crf", "33", "-movflags", "+faststart", "-an", out], check=True)
        print("hero", os.path.getsize(out) // 1024, "KB")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "all"
    if cmd in ("fetch", "all"):
        fetch()
    if cmd in ("images", "all"):
        images()
    if cmd in ("videos", "all"):
        videos()
