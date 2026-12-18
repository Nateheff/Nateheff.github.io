#!/usr/bin/env python3
"""
Scan all Markdown files in posts/ and rebuild posts/index.json automatically.
Uses only the Python 3 standard library (no pip installs required).

Usage:
    python3 scripts/sync_posts.py
"""

import json
import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
POSTS_DIR = ROOT / "posts"
INDEX_JSON = POSTS_DIR / "index.json"


def parse_frontmatter(text: str) -> tuple[dict, str]:
    """Parse lightweight YAML frontmatter delimited by --- lines."""
    match = re.match(r"^---\s*\n(.*?)\n---\s*\n?(.*)$", text, flags=re.DOTALL)
    if not match:
        return {}, text

    raw_meta, body = match.group(1), match.group(2)
    meta: dict = {}
    for line in raw_meta.splitlines():
        line = line.strip()
        if not line or line.startswith("#") or ":" not in line:
            continue
        key, val = line.split(":", 1)
        key = key.strip()
        val = val.strip()

        # Parse inline list: ["Tag 1", "Tag 2"]
        if val.startswith("[") and val.endswith("]"):
            inner = val[1:-1].strip()
            if not inner:
                meta[key] = []
            else:
                meta[key] = [item.strip().strip('"').strip("'") for item in inner.split(",") if item.strip()]
        else:
            meta[key] = val.strip('"').strip("'")
    return meta, body


def estimate_read_time(body: str) -> str:
    words = len(re.findall(r"\b\w+\b", body))
    minutes = max(1, math.ceil(words / 220))
    return f"{minutes} min read"


def first_paragraph(body: str) -> str:
    for block in re.split(r"\n\s*\n", body.strip()):
        cleaned = block.strip()
        if cleaned and not cleaned.startswith(("#", "```", "$$", ">")):
            plain = re.sub(r"[*_`\[\]]", "", cleaned)
            return plain[:180].rstrip() + ("..." if len(plain) > 180 else "")
    return ""


def main() -> None:
    posts = []
    for md_path in sorted(POSTS_DIR.glob("*.md")):
        raw = md_path.read_text(encoding="utf-8")
        meta, body = parse_frontmatter(raw)
        slug = md_path.stem
        date_match = re.match(r"^(\d{4}-\d{2}-\d{2})", slug)
        default_date = date_match.group(1) if date_match else "2026-01-01"

        posts.append(
            {
                "slug": slug,
                "file": f"posts/{md_path.name}",
                "title": meta.get("title") or slug.replace("-", " ").title(),
                "date": meta.get("date") or default_date,
                "readTime": meta.get("readTime") or estimate_read_time(body),
                "tags": meta.get("tags") if isinstance(meta.get("tags"), list) else ["Notes"],
                "summary": meta.get("summary") or first_paragraph(body),
            }
        )

    posts.sort(key=lambda item: (item["date"], item["slug"]), reverse=True)
    INDEX_JSON.write_text(json.dumps(posts, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Indexed {len(posts)} post(s) -> {INDEX_JSON.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
