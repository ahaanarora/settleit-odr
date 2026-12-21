"""
Legal Corpus Ingestion and Section Chunker
Parses official India Code statute text placed in services/legal/corpus/raw/
and generates structured JSON entries per section.
"""

import os
import re
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Dict, Any, Optional

CORPUS_DIR = Path(__file__).resolve().parent
RAW_DIR = CORPUS_DIR / "raw"
STRUCTURED_DIR = CORPUS_DIR / "structured"
MASTER_FILE = CORPUS_DIR / "provisions.json"

SECTION_PATTERN = re.compile(
    r"^(?:SECTION|RULE|ARTICLE|CLAUSE)\s+([\w\(\)\.\-]+)\s*[\-–:]\s*(.+)$",
    re.IGNORECASE | re.MULTILINE
)

def slugify(text: str) -> str:
    cleaned = re.sub(r"[^\w\s-]", "", text.lower()).strip()
    return re.sub(r"[\s_-]+", "_", cleaned)

def parse_raw_file(file_path: Path) -> List[Dict[str, Any]]:
    """
    Parses a raw statute text file chunking by Section / Rule.
    Extracts metadata headers if present.
    """
    with open(file_path, "r", encoding="utf-8") as f:
        content = f.read()

    # Extract metadata block if present
    act_name = file_path.stem.replace("_", " ").title()
    act_year = 2023
    source_url = "https://www.indiacode.nic.in"
    
    metadata_match = re.search(r"\[METADATA\](.*?)(\n\n|\r\n\r\n)", content, re.DOTALL)
    if metadata_match:
        meta_block = metadata_match.group(1)
        for line in meta_block.splitlines():
            line = line.strip()
            if line.startswith("ACT_NAME:"):
                act_name = line.split(":", 1)[1].strip()
            elif line.startswith("ACT_YEAR:"):
                try:
                    act_year = int(line.split(":", 1)[1].strip())
                except ValueError:
                    pass
            elif line.startswith("SOURCE_URL:"):
                source_url = line.split(":", 1)[1].strip()

    # Find section headers and their offsets
    matches = list(SECTION_PATTERN.finditer(content))
    if not matches:
        return []

    sections = []
    for i, match in enumerate(matches):
        sec_num = match.group(1).strip()
        heading = match.group(2).strip()
        start_idx = match.end()
        end_idx = matches[i + 1].start() if i + 1 < len(matches) else len(content)
        sec_text = content[start_idx:end_idx].strip()

        sec_id = f"{slugify(act_name)}_{act_year}_{slugify(sec_num)}"

        record = {
            "id": sec_id,
            "act": act_name,
            "year": act_year,
            "section_number": sec_num,
            "heading": heading,
            "text": sec_text,
            "source_url": source_url,
            "verified_by": None,
            "verified_on": None,
            "verification_status": "unverified",
            "is_placeholder": True,
            "version": 1,
            "history": [
                {
                    "version": 1,
                    "action": "ingested_from_raw",
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                    "source_file": file_path.name
                }
            ]
        }
        sections.append(record)

    return sections

def ingest_all_raw(raw_dir: Path = RAW_DIR) -> List[Dict[str, Any]]:
    """
    Ingests all raw files from raw_dir, chunks them, writes structured JSON,
    and updates the master provisions.json.
    """
    STRUCTURED_DIR.mkdir(parents=True, exist_ok=True)
    all_sections: List[Dict[str, Any]] = []

    for file_path in raw_dir.glob("*.txt"):
        sections = parse_raw_file(file_path)
        if sections:
            act_slug = slugify(sections[0]["act"])
            output_file = STRUCTURED_DIR / f"{act_slug}_{sections[0]['year']}.json"
            with open(output_file, "w", encoding="utf-8") as f:
                json.dump(sections, f, indent=2, ensure_ascii=False)
            all_sections.extend(sections)
            print(f"[Loader] Ingested {len(sections)} sections from {file_path.name} -> {output_file.name}")

    # Also load any pre-existing verified provisions in master file to preserve verification status
    existing_map = {}
    if MASTER_FILE.exists():
        try:
            with open(MASTER_FILE, "r", encoding="utf-8") as f:
                existing_data = json.load(f)
                for item in existing_data:
                    existing_map[item["id"]] = item
        except Exception:
            pass

    # Merge while preserving existing verifications
    merged_sections = []
    seen_ids = set()
    for item in all_sections:
        item_id = item["id"]
        seen_ids.add(item_id)
        if item_id in existing_map:
            # Preserve human verification fields
            item["verified_by"] = existing_map[item_id].get("verified_by")
            item["verified_on"] = existing_map[item_id].get("verified_on")
            item["verification_status"] = existing_map[item_id].get("verification_status", "unverified")
            item["history"] = existing_map[item_id].get("history", item["history"])
        merged_sections.append(item)

    # Keep any existing provisions that weren't in raw files
    for item_id, item in existing_map.items():
        if item_id not in seen_ids:
            merged_sections.append(item)

    with open(MASTER_FILE, "w", encoding="utf-8") as f:
        json.dump(merged_sections, f, indent=2, ensure_ascii=False)

    print(f"[Loader] Master provisions updated: {len(merged_sections)} total provisions in {MASTER_FILE.name}")
    return merged_sections

if __name__ == "__main__":
    ingest_all_raw()
