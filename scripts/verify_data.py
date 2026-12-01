import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "src" / "data" / "chapters.json"
PUBLIC_DIR = ROOT / "public"

EXPECTED_COUNTS = {4: 122, 5: 100, 6: 200, 7: 100, 8: 140}


def main():
    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    chapters = data["chapters"]
    assert len(chapters) == 5, f"Expected 5 chapters, got {len(chapters)}"

    issues = []
    total_q = 0

    for ch in chapters:
        ch_id = ch["id"]
        qs = ch["questions"]
        total_q += len(qs)
        if len(qs) != EXPECTED_COUNTS[ch_id]:
            issues.append(f"Ch{ch_id}: expected {EXPECTED_COUNTS[ch_id]} questions, got {len(qs)}")

        for q in qs:
            qn = q["number"]
            if not q["stem"]:
                issues.append(f"Ch{ch_id} Q{qn}: empty stem")
            if q["correctAnswer"] not in ("A", "B", "C", "D"):
                issues.append(f"Ch{ch_id} Q{qn}: invalid correctAnswer {q['correctAnswer']!r}")
            if q["type"] not in ("theory", "application"):
                issues.append(f"Ch{ch_id} Q{qn}: invalid type {q['type']!r}")
            if not q["topic"]:
                issues.append(f"Ch{ch_id} Q{qn}: empty topic")

            # Check options
            if q["optionsType"] == "image":
                if not q["optionFigure"] or not (PUBLIC_DIR / q["optionFigure"].lstrip("/")).exists():
                    issues.append(f"Ch{ch_id} Q{qn}: missing optionFigure {q['optionFigure']}")
            else:
                for letter in ("A", "B", "C", "D"):
                    val = q["options"].get(letter, "")
                    if not val:
                        issues.append(f"Ch{ch_id} Q{qn}: empty option {letter}")
                    if val.count("$") % 2 != 0:
                        issues.append(f"Ch{ch_id} Q{qn} opt {letter}: unbalanced $: {val!r}")

            if q["stem"].count("$") % 2 != 0:
                issues.append(f"Ch{ch_id} Q{qn} stem: unbalanced $: {q['stem']!r}")

            # Check Hình mention vs figure presence
            if re.search(r"Hình\s+\d+", q["stem"]) and not q["figures"] and not q["optionFigure"]:
                issues.append(f"Ch{ch_id} Q{qn}: mentions Hình but has 0 extracted figures")

            # Check explanation image exists
            exp_rel = q["explanationImage"].lstrip("/")
            if not exp_rel or not (PUBLIC_DIR / exp_rel).exists():
                issues.append(f"Ch{ch_id} Q{qn}: missing explanationImage {q['explanationImage']}")

            for fig in q["figures"]:
                if not (PUBLIC_DIR / fig.lstrip("/")).exists():
                    issues.append(f"Ch{ch_id} Q{qn}: missing figure {fig}")

    print(f"Verified {total_q} questions across {len(chapters)} chapters.")
    print(f"Total issues: {len(issues)}")
    for msg in issues[:40]:
        print(" ", msg)
    if len(issues) > 40:
        print(f"  ... and {len(issues) - 40} more")


if __name__ == "__main__":
    main()
