#!/usr/bin/env python3
"""Build BHCC catalog course code -> COID index from official Course Descriptions listing."""

from __future__ import annotations

import json
import re
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from scripts.verify_bhcc_prerequisites import (  # noqa: E402
    page_content_score,
    title_code,
)

OUT_PATH = ROOT / "data" / "processed" / "bhcc_catalog_coid_index.json"
CATOID = 15
SOURCE_URL = (
    "https://catalog.bhcc.edu/content.php?catoid=15&expand=1&navoid=787&print="
)
LIST_PAGE_BASE = (
    "https://catalog.bhcc.edu/content.php"
    "?catoid=15&navoid=787"
    "&filter%5Bitem_type%5D=3&filter%5Bonly_active%5D=1&filter%5B3%5D=1"
    "&filter%5Bcpage%5D={page}&expand=1&print"
)
COURSE_URL = "https://catalog.bhcc.edu/preview_course_nopop.php?catoid=15&coid={coid}"
UA = (
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
)
COOKIE_JAR = Path("/tmp/bhcc_catalog_cookies.txt")
COID_MIN, COID_MAX = 12_800, 15_100
PROBE_WORKERS = 8

_H3_RE = re.compile(r"<h3>\s*([A-Z]{2,5}-\d{3}[A-Za-z]?)\b[^<]*</h3>", re.I)
_CPAGE_RE = re.compile(r"filter%5Bcpage%5D=(\d+)")
_ANCHOR_TAG_RE = re.compile(r"<a\b[^>]*>", re.I)


def _seed_waf_cookies() -> None:
    """Obtain AWS WAF cookies so curl can fetch content.php (plain curl gets HTTP 202)."""
    cookie_path = json.dumps(str(COOKIE_JAR))
    list_url = json.dumps(LIST_PAGE_BASE.format(page=1))
    script = f"""
const {{ chromium }} = require('@playwright/test');
(async () => {{
  const browser = await chromium.launch({{ headless: true }});
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto('https://catalog.bhcc.edu/index.php?catoid=15', {{
    waitUntil: 'networkidle', timeout: 120000
  }});
  await page.goto({list_url}, {{ waitUntil: 'networkidle', timeout: 120000 }});
  const cookies = await context.cookies();
  const lines = ['# Netscape HTTP Cookie File'];
  for (const c of cookies) {{
    const domain = c.domain.startsWith('.') ? c.domain : '.' + c.domain;
    lines.push([
      domain, 'TRUE', c.path, c.secure ? 'TRUE' : 'FALSE',
      Math.floor(c.expires || (Date.now()/1000 + 3600)), c.name, c.value
    ].join('\\t'));
  }}
  require('fs').writeFileSync({cookie_path}, lines.join('\\n'));
  await browser.close();
}})();
"""
    subprocess.run(
        ["node", "-e", script],
        cwd=ROOT / "web",
        check=True,
        timeout=180,
        capture_output=True,
    )


def curl_fetch(
    url: str, *, retries: int = 5, cookie_jar: Path | None = COOKIE_JAR
) -> tuple[str | None, bool]:
    """Return (html, curl_ok). curl_ok means non-empty body >50KB."""
    args = ["curl", "-sSL", "-A", UA, "--retry", str(retries), "--retry-delay", "2", url]
    if cookie_jar is not None:
        args[2:2] = ["-b", str(cookie_jar), "-c", str(cookie_jar)]
    best: str | None = None
    for attempt in range(retries):
        proc = subprocess.run(args, capture_output=True, timeout=120, check=False)
        if proc.returncode != 0:
            time.sleep(2 * (attempt + 1))
            continue
        body = proc.stdout.decode("utf-8", errors="replace")
        if body and (_H3_RE.search(body) or len(body) > 50_000):
            best = body
        if body and len(body) > 50_000:
            return body, True
        time.sleep(2 * (attempt + 1))
    return best, bool(best and len(best) > 50_000)


def plain_curl_works(url: str) -> bool:
    """True when curl without cookies returns listing HTML >50KB."""
    _, ok = curl_fetch(url, retries=3, cookie_jar=None)
    return ok


def curl_get(url: str) -> str | None:
    try:
        proc = subprocess.run(
            [
                "curl",
                "-sSL",
                "-A",
                UA,
                "-b",
                str(COOKIE_JAR),
                "-c",
                str(COOKIE_JAR),
                "--connect-timeout",
                "8",
                "--max-time",
                "25",
                "--retry",
                "1",
                url,
            ],
            capture_output=True,
            timeout=30,
            check=False,
        )
    except subprocess.TimeoutExpired:
        return None
    if proc.returncode != 0 or not proc.stdout:
        return None
    html = proc.stdout.decode("utf-8", errors="replace")
    if len(html) < 500 or "awsWafCookieDomainList" in html[:2500]:
        return None
    return html


def fetch_course_page(coid: int) -> tuple[str, int, str] | None:
    html = curl_get(COURSE_URL.format(coid=coid))
    if not html:
        return None
    code = title_code(html)
    if not code:
        return None
    return code, coid, html


def better_candidate(
    code: str,
    coid: int,
    score: int,
    bucket: dict[str, tuple[int, int]],
) -> None:
    prev = bucket.get(code)
    if not prev or score > prev[0] or (score == prev[0] and coid < prev[1]):
        bucket[code] = (score, coid)


def parse_listing_html(html: str) -> tuple[set[str], dict[str, tuple[int, int]]]:
    """Return course codes on page and link-derived code -> (score, coid)."""
    codes: set[str] = set()
    for m in _H3_RE.finditer(html):
        codes.add(m.group(1).upper())

    links: dict[str, tuple[int, int]] = {}
    for anchor in _ANCHOR_TAG_RE.findall(html):
        label = re.search(
            r'aria-label="View course details for ([A-Z]{2,5}-\d{3}[A-Za-z]?)"',
            anchor,
            re.I,
        )
        coid_m = re.search(r"coid=(\d+)", anchor)
        if not label or not coid_m:
            continue
        code = label.group(1).upper()
        coid = int(coid_m.group(1))
        # Listing cross-links are authoritative when present.
        better_candidate(code, coid, 100, links)

    return codes, links


def discover_pages(first_html: str) -> list[int]:
    pages = {1}
    for m in _CPAGE_RE.finditer(first_html):
        pages.add(int(m.group(1)))
    return sorted(pages)


def probe_missing_codes(
    all_codes: set[str], bucket: dict[str, tuple[int, int]]
) -> None:
    remaining = set(all_codes) - set(bucket.keys())
    if not remaining:
        return
    with ThreadPoolExecutor(max_workers=PROBE_WORKERS) as pool:
        futures = {
            pool.submit(fetch_course_page, coid): coid for coid in range(COID_MIN, COID_MAX)
        }
        for fut in as_completed(futures):
            if not remaining:
                break
            try:
                row = fut.result()
            except Exception:
                continue
            if not row:
                continue
            code, coid, html = row
            if code not in all_codes:
                continue
            better_candidate(code, coid, page_content_score(html), bucket)
            if code in remaining:
                remaining.discard(code)


def bhcc_catalog_fallback() -> dict[str, int]:
    path = ROOT / "data" / "course_catalogs" / "bhcc.json"
    if not path.is_file():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    out: dict[str, int] = {}
    for course in data.get("courses", []):
        block = course.get("prerequisite_catalog_verification") or {}
        coid = block.get("coid")
        if not coid:
            continue
        code = re.sub(r"\s+", "-", course.get("code", "").strip().upper())
        out[code] = int(coid)
    return out


def main() -> None:
    curl_plain_ok = plain_curl_works(SOURCE_URL)
    _seed_waf_cookies()

    first_html, ok = curl_fetch(LIST_PAGE_BASE.format(page=1))
    if not first_html:
        first_html, ok = curl_fetch(SOURCE_URL)
    curl_listing_ok = ok and first_html is not None and len(first_html) > 50_000

    if not first_html:
        raise SystemExit("Failed to fetch BHCC course listing HTML")

    pages = discover_pages(first_html)
    html_parts = [first_html]
    for page in pages:
        if page == 1:
            continue
        body, _ = curl_fetch(LIST_PAGE_BASE.format(page=page))
        if body:
            html_parts.append(body)
        time.sleep(0.3)

    all_codes: set[str] = set()
    bucket: dict[str, tuple[int, int]] = {}
    for chunk in html_parts:
        codes, links = parse_listing_html(chunk)
        all_codes.update(codes)
        for code, pair in links.items():
            better_candidate(code, pair[1], pair[0], bucket)

    probe_missing_codes(all_codes, bucket)
    if all_codes - set(bucket):
        probe_missing_codes(all_codes, bucket)

    for code, coid in bhcc_catalog_fallback().items():
        if code in all_codes and code not in bucket:
            better_candidate(code, coid, 40, bucket)

    resolved = {code: pair[1] for code, pair in bucket.items()}
    still_missing = sorted(all_codes - set(resolved.keys()))
    if still_missing:
        print(
            "Warning: still unmapped after probe:",
            still_missing[:20],
            file=sys.stderr,
        )

    codes_out = {
        code: {"coid": resolved[code], "url": COURSE_URL.format(coid=resolved[code])}
        for code in sorted(all_codes)
        if code in resolved
    }

    payload = {
        "catoid": CATOID,
        "source_url": SOURCE_URL,
        "built_at": datetime.now(timezone.utc).isoformat(),
        "codes": codes_out,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")

    stubs = [
        "BME-100", "CHM-121", "BIO-108", "COM-172", "COM-211", "COM-212", "COM-272", "COM-299",
        "ECO-220", "ENR-267", "KOR-101", "KOR-102", "MUS-137", "SCI-105", "ELL-114",
    ]
    print(json.dumps({
        "mapped_count": len(codes_out),
        "heading_count": len(all_codes),
        "curl_plain_ua_ok": curl_plain_ok,
        "curl_with_waf_session_ok": curl_listing_ok,
        "stub_codes": {s: codes_out.get(s) for s in stubs},
        "missing_from_index": still_missing,
    }, indent=2))


if __name__ == "__main__":
    main()
