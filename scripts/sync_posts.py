#!/usr/bin/env python3
"""
Scan Markdown files in posts/ and research/ and rebuild their index.json manifests.
Uses only the Python 3 standard library (no pip installs required).

Usage:
    python3 scripts/sync_posts.py
"""

import json
import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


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
        key, val = key.strip(), val.strip()

        if val.startswith("[") and val.endswith("]"):
            inner = val[1:-1].strip()
            meta[key] = (
                [item.strip().strip('"').strip("'") for item in inner.split(",") if item.strip()]
                if inner
                else []
            )
        elif val.lower() in ("true", "false"):
            meta[key] = val.lower() == "true"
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
        if cleaned and not cleaned.startswith(("#", "```", "$$", ">", "!")):
            plain = re.sub(r"[*_`\[\]]", "", cleaned)
            return plain[:180].rstrip() + ("..." if len(plain) > 180 else "")
    return ""


def sync_folder(folder_name: str, is_research: bool = False) -> None:
    folder = ROOT / folder_name
    if not folder.exists():
        return

    items = []
    for md_path in sorted(folder.glob("*.md")):
        raw = md_path.read_text(encoding="utf-8")
        meta, body = parse_frontmatter(raw)
        slug = md_path.stem
        date_match = re.match(r"^(\d{4}-\d{2}-\d{2})", slug)
        default_date = date_match.group(1) if date_match else "2026-01-01"

        entry = {
            "slug": slug,
            "file": f"{folder_name}/{md_path.name}",
            "title": meta.get("title") or slug.replace("-", " ").title(),
            "date": meta.get("date") or default_date,
            "readTime": meta.get("readTime") or estimate_read_time(body),
            "tags": meta.get("tags") if isinstance(meta.get("tags"), list) else ["Notes"],
            "summary": meta.get("summary") or first_paragraph(body),
        }
        if is_research:
            entry["status"] = meta.get("status") or "Active"
            entry["featured"] = bool(meta.get("featured", False))
            entry["links"] = {
                "project": meta.get("project", ""),
                "code": meta.get("code", ""),
                "arxiv": meta.get("arxiv", ""),
                "pdf": meta.get("pdf", ""),
            }
        items.append(entry)

    items.sort(key=lambda item: (item["date"], item["slug"]), reverse=True)
    index_json = folder / "index.json"
    index_json.write_text(json.dumps(items, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Indexed {len(items)} item(s) -> {index_json.relative_to(ROOT)}")


def main() -> None:
    sync_folder("posts", is_research=False)
    sync_folder("research", is_research=True)


if __name__ == "__main__":
    main()
