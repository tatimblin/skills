#!/usr/bin/env python3
"""Download YouTube's public storyboard sheets (the scrub-bar thumbnail grids) for private study.

Usage:
  fetch-storyboard.py --out DIR [--after YYYY-MM-DD] [--before YYYY-MM-DD] [--list] SOURCE...

SOURCE is a video id, a watch URL, a youtu.be or /shorts/ link, or a playlist, channel or other listing URL
(expanded to the video ids on that page; YouTube serves roughly the first 100 of a long list). For each video
it reads the watch page's storyboard spec, downloads the largest level's sheets into DIR/<id>/sheetN.png (or
.webp when neither Pillow nor ffmpeg can convert) and writes DIR/<id>/index.json:

  {id, title, publish_date, length_s, frame_w, frame_h, frames, cols, rows, interval_ms, sheets: [{file, first_s}]}

Frames are row-major, cols x rows per sheet: frame k of sheet n shows the film at (n*cols*rows + k) * interval_ms.
--list prints "id | date | title" and downloads nothing. Videos already in DIR (index.json present) are skipped.
The sheets are someone else's footage: keep DIR outside any repository and never commit or ship it.
"""
import argparse, json, os, re, shutil, subprocess, sys, urllib.parse, urllib.request

UA = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36",
    "Accept-Language": "en-US",
}
ID = re.compile(r"^[A-Za-z0-9_-]{11}$")


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read()


def expand(source):
    """Video ids for one SOURCE, in page order."""
    if ID.match(source):
        return [source]
    u = urllib.parse.urlparse(source if "://" in source else "https://" + source)
    q = urllib.parse.parse_qs(u.query)
    if u.netloc.endswith("youtu.be"):
        return [u.path.strip("/")[:11]]
    if u.path == "/watch" and "v" in q and "list" not in q:
        return [q["v"][0]]
    m = re.match(r"^/(shorts|embed|live)/([A-Za-z0-9_-]{11})", u.path)
    if m:
        return [m.group(2)]
    page = f"https://www.youtube.com/playlist?list={q['list'][0]}" if "list" in q else source
    html = get(page).decode("utf8", "ignore")
    seen = []
    for vid in re.findall(r'"videoId":"([A-Za-z0-9_-]{11})"', html):
        if vid not in seen:
            seen.append(vid)
    if not seen:
        raise ValueError(f"no videos found on {page}")
    return seen


def meta(html):
    title = re.search(r'"videoDetails":\{"videoId":"[^"]+","title":"((?:[^"\\]|\\.)*)"', html)
    date = re.search(r'"publishDate":"(\d{4}-\d{2}-\d{2})', html)
    length = re.search(r'"lengthSeconds":"(\d+)"', html)
    return (
        json.loads(f'"{title.group(1)}"') if title else "",
        date.group(1) if date else "",
        int(length.group(1)) if length else 0,
    )


def to_png(raw, png):
    """Convert a sheet to PNG with Pillow or ffmpeg; keep the WebP when neither can."""
    try:
        from PIL import Image
        Image.open(raw).save(png)
    except Exception:
        if not shutil.which("ffmpeg"):
            return raw
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", raw, png], check=True)
    os.remove(raw)
    return png


def fetch(vid, out, after, before, list_only):
    d = os.path.join(out, vid)
    if not list_only and os.path.exists(os.path.join(d, "index.json")):
        print(f"{vid} | skipped, already fetched")
        return
    html = get(f"https://www.youtube.com/watch?v={vid}").decode("utf8", "ignore")
    title, date, length = meta(html)
    if (after and date and date < after) or (before and date and date > before):
        print(f"{vid} | {date} | {title} | outside the date range")
        return
    if list_only:
        print(f"{vid} | {date} | {title}")
        return
    m = re.search(r'"playerStoryboardSpecRenderer":\{"spec":"([^"]*)"', html)
    if not m:
        raise ValueError("no storyboard spec on the watch page")
    parts = m.group(1).replace("\\u0026", "&").split("|")
    base, level = parts[0], len(parts) - 2  # the last level is the largest
    w, h, count, cols, rows, interval, name, sig = parts[-1].split("#")
    count, cols, rows, interval = int(count), int(cols), int(rows), int(interval)
    if interval == 0:
        interval = round(length * 1000 / max(count, 1))
    per = cols * rows
    os.makedirs(d, exist_ok=True)
    sheets = []
    for n in range((count + per - 1) // per):
        url = base.replace("$L", str(level)).replace("$N", name.replace("$M", str(n))) + "&sigh=" + sig.replace("$", "%24")
        raw = os.path.join(d, f"sheet{n}.webp")
        with open(raw, "wb") as f:
            f.write(get(url))
        file = to_png(raw, os.path.join(d, f"sheet{n}.png"))
        sheets.append({"file": os.path.basename(file), "first_s": round(n * per * interval / 1000, 1)})
    index = {"id": vid, "title": title, "publish_date": date, "length_s": length, "frame_w": int(w),
             "frame_h": int(h), "frames": count, "cols": cols, "rows": rows, "interval_ms": interval, "sheets": sheets}
    with open(os.path.join(d, "index.json"), "w") as f:
        json.dump(index, f, indent=1)
    print(f"{vid} | {date} | {title} | {length} s, {count} frames of {w}x{h} every {interval} ms, {len(sheets)} sheets")


def main():
    p = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    p.add_argument("sources", nargs="+", help="ids, watch/youtu.be/shorts URLs, playlist or channel URLs")
    p.add_argument("--out", required=True, help="a scratch directory outside any repository")
    p.add_argument("--after", help="keep videos published on or after YYYY-MM-DD")
    p.add_argument("--before", help="keep videos published on or before YYYY-MM-DD")
    p.add_argument("--list", action="store_true", help="print id | date | title only")
    a = p.parse_args()
    ids = []
    for s in a.sources:
        try:
            ids += [v for v in expand(s) if v not in ids]
        except Exception as e:
            print(f"{s} | error: {e}", file=sys.stderr)
    failed = 0
    for vid in ids:
        try:
            fetch(vid, a.out, a.after, a.before, a.list)
        except Exception as e:
            failed += 1
            print(f"{vid} | error: {e}", file=sys.stderr)
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
