import argparse
import json
import os
import random
import re
import time
import unicodedata
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

import yaml


SCRIPT_DIR = Path(__file__).resolve().parent
REPOSITORY_ROOT = Path(
    os.environ.get("REPOSITORY_ROOT", SCRIPT_DIR.parent)
).resolve()


def normalize_title(value: str) -> str:
    normalized = unicodedata.normalize("NFKD", value).casefold()
    normalized = "".join(
        character
        for character in normalized
        if not unicodedata.combining(character)
    )
    return re.sub(r"[^a-z0-9]+", "", normalized)


def load_publication_targets(repository_root: Path) -> list[dict]:
    targets = []
    seen_titles = set()

    for path in sorted((repository_root / "_publications").glob("*.md")):
        contents = path.read_text(encoding="utf-8")
        front_matter = contents.split("---", 2)
        if len(front_matter) < 3:
            continue

        metadata = yaml.safe_load(front_matter[1]) or {}
        title = str(metadata.get("scholar_title") or "").strip()
        normalized_title = normalize_title(title)
        if not normalized_title or normalized_title in seen_titles:
            continue

        seen_titles.add(normalized_title)
        targets.append(
            {
                "publication_id": str(
                    metadata.get("publication_id") or path.stem
                ),
                "title": title,
                "normalized_title": normalized_title,
            }
        )

    if not targets:
        raise RuntimeError("No scholar_title fields were found in _publications")
    return targets


def load_previous_data(path: Path) -> dict:
    if not path.is_file():
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}
    return data if isinstance(data, dict) else {}


def citation_map(data: dict) -> dict:
    records = {}

    publications_by_title = data.get("publications_by_title")
    if isinstance(publications_by_title, dict):
        for key, publication in publications_by_title.items():
            if not isinstance(publication, dict):
                continue
            title = str(publication.get("title") or key)
            normalized_title = normalize_title(title)
            if normalized_title:
                records[normalized_title] = publication

    publications = data.get("publications")
    if isinstance(publications, dict):
        for publication in publications.values():
            if not isinstance(publication, dict):
                continue
            title = str(publication.get("bib", {}).get("title") or "")
            normalized_title = normalize_title(title)
            if normalized_title and normalized_title not in records:
                records[normalized_title] = publication

    return records


def citation_count(publication: dict) -> Optional[int]:
    try:
        count = int(publication.get("num_citations"))
    except (TypeError, ValueError):
        return None
    return count if count >= 0 else None


def compact_record(publication: dict, fallback_title: str, source: str) -> dict:
    title = str(
        publication.get("title")
        or publication.get("bib", {}).get("title")
        or fallback_title
    ).strip()
    record = {
        "title": title or fallback_title,
        "num_citations": citation_count(publication) or 0,
        "source": source,
    }

    publication_id = publication.get("author_pub_id")
    if publication_id:
        record["author_pub_id"] = publication_id

    scholar_url = publication.get("pub_url") or publication.get("eprint_url")
    if scholar_url:
        record["scholar_url"] = scholar_url
    return record


def fetch_author_profile(scholar_id: str) -> tuple[dict, dict]:
    from scholarly import scholarly

    author = scholarly.search_author_id(scholar_id)
    author = (
        scholarly.fill(
            author,
            sections=["basics", "indices", "counts", "publications"],
        )
        or author
    )

    publications_by_id = {}
    publications_by_title = {}
    for publication in author.get("publications", []):
        publication_id = publication.get("author_pub_id")
        if publication_id:
            publications_by_id[publication_id] = publication

        title = str(publication.get("bib", {}).get("title") or "").strip()
        normalized_title = normalize_title(title)
        if normalized_title:
            publications_by_title[normalized_title] = compact_record(
                publication,
                title,
                "author_profile",
            )

    author["publications"] = publications_by_id
    author["publications_by_title"] = publications_by_title
    return author, publications_by_title


def search_publication_by_title(title: str, max_results: int) -> Optional[dict]:
    from scholarly import scholarly

    query_title = title.replace('"', " ")
    search_results = scholarly.search_pubs(f'"{query_title}"')
    normalized_target = normalize_title(title)

    for _ in range(max_results):
        try:
            publication = next(search_results)
        except StopIteration:
            break

        result_title = str(
            publication.get("bib", {}).get("title") or ""
        ).strip()
        if normalize_title(result_title) != normalized_target:
            continue

        return compact_record(publication, title, "title_search")
    return None


def write_results(data: dict, output_directory: Path) -> None:
    output_directory.mkdir(parents=True, exist_ok=True)
    (output_directory / "gs_data.json").write_text(
        json.dumps(data, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    shield_data = {
        "schemaVersion": 1,
        "label": "citations",
        "message": str(data.get("citedby", 0)),
    }
    (output_directory / "gs_data_shieldsio.json").write_text(
        json.dumps(shield_data, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def main() -> None:
    parser = argparse.ArgumentParser(
        description=(
            "Collect exact-title Google Scholar citation counts, optionally "
            "supplemented by an author profile."
        )
    )
    parser.add_argument(
        "--previous",
        type=Path,
        default=SCRIPT_DIR / "previous_gs_data.json",
        help="Previous gs_data.json used when Scholar is temporarily unavailable.",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=SCRIPT_DIR / "results",
        help="Directory for generated JSON files.",
    )
    parser.add_argument(
        "--offline",
        action="store_true",
        help="Skip Scholar requests and only validate metadata/fallback handling.",
    )
    args = parser.parse_args()

    targets = load_publication_targets(REPOSITORY_ROOT)
    previous_data = load_previous_data(args.previous)
    previous_records = citation_map(previous_data)
    scholar_id = os.environ.get("GOOGLE_SCHOLAR_ID", "").strip()
    max_results = max(
        1,
        int(os.environ.get("SCHOLAR_MAX_RESULTS", "5")),
    )
    query_delay = max(
        0.0,
        float(os.environ.get("SCHOLAR_QUERY_DELAY_SECONDS", "3")),
    )

    profile_data = None
    profile_records = {}
    errors = []
    if scholar_id and not args.offline:
        try:
            profile_data, profile_records = fetch_author_profile(scholar_id)
        except Exception as error:  # Scholar can fail with CAPTCHA/429 responses.
            errors.append(f"author profile: {type(error).__name__}: {error}")

    resolved_records = {}
    fresh_count = 0
    stale_count = 0
    missing_count = 0
    title_query_count = 0

    for target in targets:
        normalized_title = target["normalized_title"]
        record = profile_records.get(normalized_title)

        if record is None and not args.offline:
            try:
                record = search_publication_by_title(
                    target["title"],
                    max_results,
                )
                title_query_count += 1
            except Exception as error:  # Keep processing and retain stale data.
                title_query_count += 1
                errors.append(
                    f'{target["publication_id"]}: '
                    f"{type(error).__name__}: {error}"
                )

            if query_delay and target is not targets[-1]:
                time.sleep(query_delay + random.uniform(0, query_delay * 0.35))

        if record is not None:
            record = dict(record)
            record["publication_id"] = target["publication_id"]
            record["matched_title"] = target["title"]
            record["stale"] = False
            resolved_records[normalized_title] = record
            fresh_count += 1
            continue

        previous_record = previous_records.get(normalized_title)
        if previous_record is not None and citation_count(previous_record) is not None:
            record = compact_record(
                previous_record,
                target["title"],
                "previous_cache",
            )
            record["publication_id"] = target["publication_id"]
            record["matched_title"] = target["title"]
            record["stale"] = True
            resolved_records[normalized_title] = record
            stale_count += 1
        else:
            missing_count += 1

    output = dict(previous_data)
    if profile_data is not None:
        output.update(profile_data)
    output["updated"] = datetime.now(timezone.utc).isoformat()
    output["publications_by_title"] = resolved_records
    if not isinstance(output.get("publications"), dict):
        output["publications"] = {}

    if profile_data is None:
        output["citedby"] = sum(
            citation_count(record) or 0
            for record in resolved_records.values()
        )

    output["crawl_status"] = {
        "targets": len(targets),
        "fresh": fresh_count,
        "stale": stale_count,
        "missing": missing_count,
        "title_queries": title_query_count,
        "profile_configured": bool(scholar_id),
        "offline": args.offline,
        "errors": errors,
    }

    write_results(output, args.output_dir)
    print(
        "Citation crawl complete: "
        f"{fresh_count} fresh, {stale_count} cached, "
        f"{missing_count} missing, {len(errors)} errors."
    )


if __name__ == "__main__":
    main()
