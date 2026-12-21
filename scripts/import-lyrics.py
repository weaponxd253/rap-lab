#!/usr/bin/env python3
"""Read the supplied XLSX authoring layout and append validated, status-separated JSON packs.
Uses only Python's standard library; the game never reads Excel. See --help.
"""
import argparse
import collections
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import unicodedata
import xml.etree.ElementTree as ET
import zipfile

ROOT = Path(__file__).resolve().parent.parent
NS = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
REQUIRED = ["lyric id", "pack id", "type", "lyric text", "status"]


def normalized(text):
    return re.sub(r"[^\w]+", " ", unicodedata.normalize("NFKC", text).casefold()).strip()


def slug(text):
    return re.sub(r"[\s_]+", "-", str(text).strip().casefold())


def read_xlsx(path):
    """Resolve sheet relationships and sparse cell addresses; title rows never become data."""
    with zipfile.ZipFile(path) as archive:
        strings = []
        if "xl/sharedStrings.xml" in archive.namelist():
            strings = ["".join(node.itertext()) for node in ET.fromstring(archive.read("xl/sharedStrings.xml")).findall("s:si", NS)]
        rels = {node.get("Id"): node.get("Target") for node in ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))}
        sheets = ET.fromstring(archive.read("xl/workbook.xml")).find("s:sheets", NS)
        for sheet in sheets:
            target = rels[sheet.get("{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id")]
            target = target.lstrip("/") if target.startswith("/") else "xl/" + target
            if ".." in Path(target).parts:
                raise ValueError("Unsafe worksheet relationship")
            header = None
            for row in ET.fromstring(archive.read(target)).findall("s:sheetData/s:row", NS):
                cells = {}
                for cell in row.findall("s:c", NS):
                    column = re.sub(r"\d", "", cell.get("r", ""))
                    value = cell.find("s:v", NS)
                    inline = cell.find("s:is", NS)
                    text = value.text or "" if value is not None else "".join(inline.itertext()) if inline is not None else ""
                    if cell.get("t") == "s":
                        text = strings[int(text)]
                    if cell.find("s:f", NS) is not None:
                        raise ValueError(f"{sheet.get('name')}!{cell.get('r')}: formula in lyric authoring data; use literal reviewed values")
                    cells[column] = text
                if header is None:
                    proposed = {column: value.strip().casefold() for column, value in cells.items()}
                    if all(key in proposed.values() for key in REQUIRED):
                        header = proposed
                    continue
                data = {label: cells.get(column, "").strip() for column, label in header.items() if label}
                if any(data.values()):
                    yield sheet.get("name"), int(row.get("r")), data


def integer(value, default=None):
    if value == "" and default is not None:
        return default
    number = float(value)
    if not number.is_integer():
        raise ValueError(f"Expected integer, received {value!r}")
    return int(number)


def boolean(value):
    if str(value).casefold() in ("", "no", "false", "0"):
        return False
    if str(value).casefold() in ("yes", "true", "1"):
        return True
    raise ValueError(f"Expected Yes/No, received {value!r}")


def category(value, kind, schema, empty=False):
    value = str(value).strip().casefold()
    mapped = schema.get("aliases", {}).get(kind, {}).get(value, slug(value))
    values = schema[kind]
    allowed = {item["id"] if isinstance(item, dict) else item for item in values}
    if empty and not mapped:
        return ""
    if mapped not in allowed:
        raise ValueError(f"Unsupported {kind}: {value!r}")
    return mapped


def list_field(value):
    return [part.strip() for part in re.split(r"[,;|]", value) if part.strip()]


def convert(row, schema, workbook, sheet, source_row):
    for field in REQUIRED:
        if not row.get(field):
            raise ValueError(f"Required field is blank: {field}")
    lyric_id, pack_id = row["lyric id"], row["pack id"]
    if lyric_id in ('__proto__', 'constructor', 'prototype'):
        raise ValueError('Reserved lyric ID')
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}", lyric_id):
        raise ValueError("Invalid stable lyric ID")
    if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}", pack_id):
        raise ValueError("Invalid content pack ID")
    lines = [line.strip() for line in row["lyric text"].replace("\r\n", "\n").replace("\r", "\n").split("\n") if line.strip()]
    if not lines or len(lines) > 64 or any(len(line) > 1000 for line in lines):
        raise ValueError("A passage needs 1–64 nonempty lines, at most 1000 characters each")
    kind = category(row["type"], "types", schema)
    if kind == "couplet" and len(lines) != 2 or kind == "four-bars" and len(lines) != 4 or kind == "bar" and len(lines) != 1:
        raise ValueError(f"{kind} has an incompatible line count ({len(lines)})")
    start, end = integer(row.get("year from", ""), 1984), integer(row.get("year to", "")) if row.get("year to") else None
    if not 1900 <= start <= 2200 or end is not None and not start <= end <= 2200:
        raise ValueError("Invalid inclusive year range")
    difficulty = integer(row.get("difficulty", ""), 1)
    if not 1 <= difficulty <= 5:
        raise ValueError("Difficulty must be 1–5")
    minimum = integer(row.get("min rating", ""), 0)
    if not 0 <= minimum <= 100:
        raise ValueError("Min rating must be 0–100")
    requirements = {}
    skill = slug(row.get("skill", ""))
    if skill and skill != "none":
        if skill not in schema["attributes"]:
            raise ValueError(f"Unknown artist attribute {skill}")
        requirements[skill] = minimum
    elif minimum:
        raise ValueError("A rating requirement needs an attribute")
    if row.get("attribute requirements"):
        extra = json.loads(row["attribute requirements"])
        if not isinstance(extra, dict):
            raise ValueError("Attribute requirements must be a JSON object")
        for key, value in extra.items():
            if key not in schema["attributes"] or not isinstance(value, (float, int)) or isinstance(value, bool) or not 0 <= value <= 100:
                raise ValueError("Invalid additional attribute requirement")
            requirements[key] = value
    styles = [category(value, "styles", schema) for value in list_field(row.get("style", ""))]
    concepts = [category(value, "concepts", schema) for value in list_field(row.get("theme", ""))]
    tones = [category(value, "tones", schema) for value in list_field(row.get("mood", ""))]
    trigger = category(row.get("career trigger", "none"), "triggers", schema, empty=True)
    status = category(row["status"], "statuses", schema)
    rhyme = row.get("rhyme", "Free") or "Free"
    if not re.fullmatch(r"[A-Za-z]{1,64}", rhyme):
        raise ValueError("Rhyme scheme must be letter tags or Free")
    entry = {"id": lyric_id, "packId": pack_id, "type": kind, "lines": lines, "styles": styles, "concepts": concepts, "tones": tones,
             "eraFrom": start, "eraTo": end, "rhymeScheme": rhyme, "rhymeGroups": list_field(row.get("phonetic rhyme group", "")),
             "difficulty": difficulty, "requirements": requirements, "careerTriggers": [trigger] if trigger else [],
             "explicit": boolean(row.get("explicit", "No")), "status": status,
             "source": {"workbook": workbook.name, "sheet": sheet, "row": source_row}, "notes": row.get("notes", "")}
    for field, key, kind in [("narrative stage", "narrativeStage", "narrativeStages")]:
        if row.get(field):
            entry[key] = category(row[field], kind, schema)
    for field, key in [("regions", "regions"), ("motifs", "motifs"), ("devices", "devices")]:
        if row.get(field):
            entry[key] = list_field(row[field])
    if row.get("sections"):
        entry["sections"] = [category(value, "sections", schema) for value in list_field(row["sections"])]
    if row.get("syllables"):
        syllables = [integer(v) for v in list_field(row["syllables"])]
        if len(syllables) != len(lines) or any(n < 1 or n > 100 for n in syllables):
            raise ValueError("Syllables must contain one 1–100 estimate per line")
        entry["syllables"] = syllables
    for field, key in [("sequence id", "sequenceId"), ("variant of", "variantOf"), ("clean variant id", "cleanVariantId")]:
        if row.get(field):
            entry[key] = row[field]
    if row.get("sequence position"):
        entry["sequencePosition"] = integer(row["sequence position"])
    if row.get("extra metadata"):
        value = json.loads(row["extra metadata"])
        if not isinstance(value, dict):
            raise ValueError("Extra metadata must be a JSON object")
        entry["extensions"] = value
    return entry


def load_existing(output):
    ids, texts, files = {}, {}, {}
    for folder in (output / "packs", output / "review"):
        for path in sorted(folder.glob("*.json")) if folder.exists() else []:
            data = json.loads(path.read_text(encoding="utf-8"))
            entries = data.get("entries", []) if isinstance(data, dict) else data
            if not isinstance(entries, list):
                raise ValueError(f"Invalid existing pack: {path}")
            files[path] = data
            for entry in entries:
                key = entry["id"]
                if key in ids:
                    raise ValueError(f"Existing content has duplicate ID {key}")
                ids[key] = (entry, path)
                text = normalized(" ".join(entry.get("lines", [])))
                if text:
                    texts.setdefault(text, []).append(key)
    return ids, texts, files


def prepare_import(workbook, output, schema_path=ROOT / "assets/lyrics/schema.json", development=False, append=False, promote_approved=False):
    schema = json.loads(Path(schema_path).read_text(encoding="utf-8"))
    existing_ids, existing_texts, files = load_existing(output)
    rows, errors, warnings, skipped, seen_ids, seen_texts, promotions = [], [], [], [], set(), {}, []
    for sheet, number, row in read_xlsx(workbook):
        location = f"{sheet}!row {number}"
        try:
            entry = convert(row, schema, workbook, sheet, number)
            key, text = entry["id"], normalized(" ".join(entry["lines"]))
            if key in seen_ids:
                raise ValueError(f"Duplicate lyric ID in workbook: {key}")
            seen_ids.add(key)
            if text in seen_texts:
                raise ValueError(f"Duplicate normalized lyric text with {seen_texts[text]}")
            seen_texts[text] = key
            if key in existing_ids:
                old, old_path = existing_ids[key]
                if {k: v for k, v in old.items() if k != 'source'} != {k: v for k, v in entry.items() if k != 'source'}:
                    if promote_approved and old.get('status') == 'draft' and entry['status'] == 'approved':
                        promotions.append((old, old_path, entry))
                    else:
                        raise ValueError(f"Existing ID {key} differs; refusing overwrite (review and migrate explicitly)")
                else:
                    skipped.append(key)
                    rows.append(entry)
                    continue
            duplicates = [old_id for old_id in existing_texts.get(text, []) if old_id != key]
            if duplicates:
                raise ValueError(f"Duplicate normalized lyric text with existing {', '.join(duplicates)}")
            rows.append(entry)
        except (ValueError, TypeError, KeyError) as error:
            errors.append(f"{location}: {error}")
    if not seen_ids:
        errors.append("No lyric records found; expected the supplied 'Lyric ID' header layout")
    grouped = collections.defaultdict(list)
    for entry in rows:
        if entry["id"] in skipped:
            continue
        if entry["status"] == "approved":
            path = output / "packs" / f"{entry['packId']}.json"
        elif development:
            path = output / "review" / f"{entry['packId']}.{entry['status']}.json"
        else:
            continue
        grouped[path].append(entry)
    writes = {}
    for path, entries in grouped.items():
        old = files.get(path)
        if old is not None and not append:
            errors.append(f"{path}: appending new records requires explicit --append; existing IDs are never overwritten")
            continue
        prior = old.get("entries", []) if isinstance(old, dict) else old or []
        writes[path] = {"version": 1, "id": entries[0]["packId"], "status": entries[0]["status"], "entries": [*prior, *entries]}
    for old, path, entry in promotions:
        original = writes.get(path, files[path])
        if isinstance(original, list):
            original = {'version': 1, 'id': old['packId'], 'status': 'draft', 'entries': original}
        writes[path] = {**original, 'entries': [e for e in original['entries'] if e['id'] != entry['id']]}
        digest = hashlib.sha256(json.dumps(old, sort_keys=True).encode()).hexdigest()[:12]
        history = output / 'review/history' / (re.sub(r'[^A-Za-z0-9_-]', '_', old['id']) + '-' + digest + '.json')
        if not history.exists():
            writes[history] = {'version': 1, 'event': 'explicit-approved-import', 'previous': old, 'approvedSource': entry['source']}
    manifest_path = output / 'manifest.json'
    manifest = json.loads(manifest_path.read_text(encoding='utf-8')) if manifest_path.exists() else {'version': 1, 'approvedPacks': [], 'developmentPacks': []}
    if not isinstance(manifest, dict) or any(not isinstance(manifest.get(k, []), list) for k in ['approvedPacks', 'developmentPacks']):
        raise ValueError('Invalid existing lyric manifest')
    registry = {**manifest, 'approvedPacks': list(manifest.get('approvedPacks', [])), 'developmentPacks': list(manifest.get('developmentPacks', []))}
    for entry in rows:
        if entry['status'] == 'approved':
            key, path = 'approvedPacks', f"packs/{entry['packId']}.json"
        elif development and entry['status'] == 'draft':
            key, path = 'developmentPacks', f"review/{entry['packId']}.draft.json"
        else:
            continue
        if path not in registry[key]:
            registry[key].append(path)
    if registry != manifest:
        writes[manifest_path] = registry
    report = {"workbook": workbook.name, "dryRun": True, "records": len(rows), "counts": dict(collections.Counter(e["status"] for e in rows)),
              "errors": errors, "warnings": warnings, "unchangedIds": skipped,
              "plannedFiles": {str(path): len(data["entries"]) for path, data in writes.items() if 'entries' in data},
              "registryUpdated": registry != manifest, "promotedIds": [entry['id'] for _, _, entry in promotions],
              "draftPolicy": "Draft remains Draft; review packs are development-only and excluded from production exports."}
    return report, writes


def markdown(report):
    lines = ["# Lyric library import report", "", f"Source: {report['workbook']}", f"Mode: {'dry run' if report['dryRun'] else 'import'}", "",
             f"Validated records: {report['records']}; status counts: {json.dumps(report['counts'], sort_keys=True)}.",
             f"Unchanged IDs skipped: {len(report['unchangedIds'])}.", "", report["draftPolicy"], "", "## Planned/exported content packs", ""]
    if report.get('promotedIds'):
        lines.extend(['Explicitly approved imports (prior Draft snapshots retained in review/history): ' + ', '.join(report['promotedIds']), ''])
    if report.get('registryUpdated'):
        lines.extend(['Pack manifest will be appended without removing existing registrations.', ''])
    lines.extend(f"- `{path}`: {count} entries" for path, count in report["plannedFiles"].items())
    for heading, key in [("Validation errors", "errors"), ("Warnings", "warnings")]:
        lines.extend(["", "## " + heading, ""])
        lines.extend(["- " + text for text in report[key]] or ["None."])
    return "\n".join(lines) + "\n"


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook", type=Path)
    parser.add_argument("--output", type=Path, default=ROOT / "assets/lyrics")
    parser.add_argument("--schema", type=Path, default=ROOT / "assets/lyrics/schema.json")
    parser.add_argument("--development", action="store_true", help="Export Draft/Retired entries to separate review packs without approving them")
    parser.add_argument("--append", action="store_true", help="Explicitly append new IDs to existing packs; changed IDs still fail")
    parser.add_argument("--promote-approved", action="store_true", help="Explicitly import workbook Approved rows over existing Draft IDs, preserving previous Draft snapshots in review/history")
    parser.add_argument("--dry-run", action="store_true", help="Validate/report without writing any file")
    parser.add_argument("--report", type=Path, help="Write Markdown report when not in dry-run mode")
    args = parser.parse_args(argv)
    try:
        report, writes = prepare_import(args.workbook, args.output, args.schema, args.development, args.append, args.promote_approved)
        report["dryRun"] = args.dry_run
        if not report["errors"] and not args.dry_run:
            for path, data in writes.items():
                path.parent.mkdir(parents=True, exist_ok=True)
                temporary = path.with_suffix(path.suffix + ".tmp")
                temporary.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
                os.replace(temporary, path)
        if args.report and not args.dry_run:
            args.report.parent.mkdir(parents=True, exist_ok=True)
            args.report.write_text(markdown(report), encoding="utf-8")
        print(markdown(report))
        return 1 if report["errors"] else 0
    except (OSError, ValueError, ET.ParseError, zipfile.BadZipFile, KeyError) as error:
        print(f"Import failed: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
