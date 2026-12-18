#!/usr/bin/env python3
"""
Add a new research paper to data/research.json directly from an arXiv link or ID.
Uses only the Python 3 standard library (no pip installs required).

Usage:
    python3 scripts/add_paper.py https://arxiv.org/abs/2401.12345
    python3 scripts/add_paper.py 2401.12345 --venue "ICML 2026" --status Conference --code https://github.com/you/repo --featured
"""

import argparse
import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RESEARCH_JSON = ROOT / "data" / "research.json"
ARXIV_API = "https://export.arxiv.org/api/query?id_list={arxiv_id}"
ATOM_NS = {"atom": "http://www.w3.org/2005/Atom"}


def extract_arxiv_id(raw: str) -> str:
    """Accepts a bare arXiv ID (2401.12345v1) or full URL (https://arxiv.org/abs/2401.12345)."""
    cleaned = raw.strip().rstrip("/")
    match = re.search(r"(\d{4}\.\d{4,5}(?:v\d+)?|[a-z\-]+(?:\.[A-Z]{2})?/\d{7}(?:v\d+)?)", cleaned)
    if not match:
        raise ValueError(f"Could not extract a valid arXiv ID from: {raw}")
    return match.group(1)


def fetch_arxiv_metadata(arxiv_id: str) -> dict:
    url = ARXIV_API.format(arxiv_id=arxiv_id)
    req = urllib.request.Request(url, headers={"User-Agent": "academic-site-updater/1.0"})
    with urllib.request.urlopen(req, timeout=15) as resp:
        xml_bytes = resp.read()

    root = ET.fromstring(xml_bytes)
    entry = root.find("atom:entry", ATOM_NS)
    if entry is None:
        raise RuntimeError(f"No arXiv entry found for ID: {arxiv_id}")

    title = " ".join((entry.findtext("atom:title", default="", namespaces=ATOM_NS)).split())
    summary = " ".join((entry.findtext("atom:summary", default="", namespaces=ATOM_NS)).split())
    published = entry.findtext("atom:published", default="", namespaces=ATOM_NS)
    year = int(published[:4]) if len(published) >= 4 and published[:4].isdigit() else 2026

    authors = [
        " ".join((a.findtext("atom:name", default="", namespaces=ATOM_NS)).split())
        for a in entry.findall("atom:author", ATOM_NS)
    ]

    first_last = authors[0].split()[-1].lower() if authors else "paper"
    first_word = re.sub(r"[^a-z0-9]", "", title.split()[0].lower()) if title else "work"
    cite_key = f"{re.sub(r'[^a-z0-9]', '', first_last)}{year}{first_word}"
    bibtex_authors = " and ".join(authors)
    clean_id = re.sub(r"v\d+$", "", arxiv_id)

    bibtex = (
        f"@article{{{cite_key},\n"
        f"  title={{{title}}},\n"
        f"  author={{{bibtex_authors}}},\n"
        f"  journal={{arXiv preprint arXiv:{clean_id}}},\n"
        f"  year={{{year}}}\n"
        f"}}"
    )

    first_sentence = summary.split(". ")[0].strip()
    if first_sentence and not first_sentence.endswith("."):
        first_sentence += "."

    return {
        "id": f"arxiv-{clean_id.replace('.', '-').replace('/', '-')}",
        "title": title,
        "authors": authors,
        "venue": "arXiv Preprint",
        "year": year,
        "status": "Preprint",
        "featured": False,
        "tldr": first_sentence,
        "abstract": summary,
        "tags": ["AI/ML"],
        "links": {
            "arxiv": f"https://arxiv.org/abs/{clean_id}",
            "pdf": f"https://arxiv.org/pdf/{clean_id}.pdf",
            "code": "",
            "project": "",
        },
        "bibtex": bibtex,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Add an arXiv paper to data/research.json")
    parser.add_argument("arxiv", help="arXiv URL or ID (e.g. https://arxiv.org/abs/2401.12345)")
    parser.add_argument("--venue", help="Override venue name (e.g. 'NeurIPS 2026')")
    parser.add_argument("--status", default="Preprint", help="Badge status (Preprint, Conference, Workshop, Note)")
    parser.add_argument("--tags", help="Comma-separated tags (e.g. 'Optimization,Theory')")
    parser.add_argument("--code", default="", help="Optional GitHub code repository URL")
    parser.add_argument("--project", default="", help="Optional project page URL")
    parser.add_argument("--featured", action="store_true", help="Pin this paper to the Home page")
    args = parser.parse_args()

    arxiv_id = extract_arxiv_id(args.arxiv)
    print(f"Fetching metadata for arXiv:{arxiv_id} ...")
    paper = fetch_arxiv_metadata(arxiv_id)

    if args.venue:
        paper["venue"] = args.venue
    if args.status:
        paper["status"] = args.status
    if args.tags:
        paper["tags"] = [t.strip() for t in args.tags.split(",") if t.strip()]
    if args.code:
        paper["links"]["code"] = args.code
    if args.project:
        paper["links"]["project"] = args.project
    paper["featured"] = bool(args.featured)

    existing = json.loads(RESEARCH_JSON.read_text(encoding="utf-8")) if RESEARCH_JSON.exists() else []
    existing = [p for p in existing if p.get("id") != paper["id"]]
    existing.insert(0, paper)

    RESEARCH_JSON.write_text(json.dumps(existing, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Added '{paper['title']}' to {RESEARCH_JSON.relative_to(ROOT)}")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"Error: {exc}", file=sys.stderr)
        sys.exit(1)
