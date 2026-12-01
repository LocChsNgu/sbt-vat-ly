import json
import os
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

import numpy as np
import pymupdf
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
QUESTION_DIR = ROOT / "Question"
EXPLANATION_DIR = ROOT / "Explaination"
OUT_JSON = ROOT / "src" / "data" / "chapters.json"
FIGURES_DIR = ROOT / "public" / "assets" / "figures"
EXPLANATIONS_DIR = ROOT / "public" / "assets" / "explanations"
SCRATCH_OCR_DIR = ROOT / ".cache_ocr_headers"

CHAPTER_META = {
    4: {
        "id": 4,
        "code": "Chương 4",
        "title": "Các định luật thực nghiệm về chất khí",
        "shortTitle": "Chất khí",
        "questionFile": "Chương 4 SBT VL1.pdf",
        "explanationFile": "Chương 4 - Đáp án.pdf",
    },
    5: {
        "id": 5,
        "code": "Chương 5",
        "title": "Các nguyên lý nhiệt động lực học",
        "shortTitle": "Nhiệt động lực học",
        "questionFile": "Chương 5 SBT VL1.pdf",
        "explanationFile": "Chương 5 - Đáp án.pdf",
    },
    6: {
        "id": 6,
        "code": "Chương 6",
        "title": "Điện trường tĩnh",
        "shortTitle": "Điện trường tĩnh",
        "questionFile": "Chương 6 SBT VL1.pdf",
        "explanationFile": "Chương 6 - Đáp án .pdf",
    },
    7: {
        "id": 7,
        "code": "Chương 7",
        "title": "Vật dẫn trong điện trường tĩnh – Điện môi",
        "shortTitle": "Vật dẫn & Điện môi",
        "questionFile": "Chương 7 SBT VL1.pdf",
        "explanationFile": "Chương 7 - Đáp án.pdf",
    },
    8: {
        "id": 8,
        "code": "Chương 8",
        "title": "Từ trường tĩnh",
        "shortTitle": "Từ trường tĩnh",
        "questionFile": "Chương 8 SBT VL1.pdf",
        "explanationFile": "Chương 8 - Đáp án.pdf",
    },
}

# Mathematical Unicode symbols -> standard ASCII or LaTeX
GREEK_TO_LATEX = {
    "α": r"\alpha ",
    "β": r"\beta ",
    "γ": r"\gamma ",
    "δ": r"\delta ",
    "Δ": r"\Delta ",
    "∆": r"\Delta ",
    "ε": r"\epsilon ",
    "ϵ": r"\epsilon ",
    "ζ": r"\zeta ",
    "η": r"\eta ",
    "θ": r"\theta ",
    "ϑ": r"\theta ",
    "λ": r"\lambda ",
    "μ": r"\mu ",
    "ν": r"\nu ",
    "ξ": r"\xi ",
    "π": r"\pi ",
    "ρ": r"\rho ",
    "σ": r"\sigma ",
    "τ": r"\tau ",
    "φ": r"\varphi ",
    "ϕ": r"\phi ",
    "Φ": r"\Phi ",
    "χ": r"\chi ",
    "ψ": r"\psi ",
    "ω": r"\omega ",
    "Ω": r"\Omega ",
    "×": r"\times ",
    "⋅": r"\cdot ",
    "·": r"\cdot ",
    "•": r"\cdot ",
    "÷": r"\div ",
    "±": r"\pm ",
    "∓": r"\mp ",
    "≤": r"\le ",
    "≥": r"\ge ",
    "≠": r"\ne ",
    "≈": r"\approx ",
    "≡": r"\equiv ",
    "∼": r"\sim ",
    "~": r"\sim ",
    "→": r"\to ",
    "⇒": r"\Rightarrow ",
    "⇔": r"\Leftrightarrow ",
    "∞": r"\infty ",
    "∫": r"\int ",
    "∮": r"\oint ",
    "∑": r"\sum ",
    "∂": r"\partial ",
    "∇": r"\nabla ",
    "°": r"^{\circ}",
    "∘": r"^{\circ}",
    "⃗": "",  # handled at char-combination level
}


def normalize_math_char(ch: str) -> tuple[str, bool]:
    """Normalize Mathematical Alphanumeric Unicode characters and detect math chars."""
    if ch == "\u210e":
        return "h", True
    cp = ord(ch)
    # Mathematical Bold / Italic / Sans / etc. Latin & Greek
    if 0x1D400 <= cp <= 0x1D7FF:
        # NFKC converts mathematical styled letters/digits/Greek to normal chars
        norm = unicodedata.normalize("NFKC", ch)
        return norm, True
    if ch in GREEK_TO_LATEX or ch in "√^_{}[]()+-*/=<>|":
        return ch, True
    return ch, False


def normalize_text_math_tokens(text: str) -> str:
    """Convert combining vector arrows and Greek/math symbols into clean LaTeX/text."""
    # Handle combining right arrow above (U+20D7), e.g., E⃗ -> \vec{E}
    out = []
    i = 0
    while i < len(text):
        ch = text[i]
        ch_norm, _ = normalize_math_char(ch)
        # Check if next char is combining right arrow U+20D7 (possibly after space? no, directly after)
        if i + 1 < len(text) and text[i + 1] == "\u20d7":
            tok = GREEK_TO_LATEX.get(ch_norm, ch_norm).strip()
            out.append(rf"\vec{{{tok}}}")
            i += 2
            continue
        # Sometimes PDF places space or subscript before \u20d7? Check if ch itself is \u20d7
        if ch == "\u20d7":
            if out:
                prev = out.pop()
                out.append(rf"\vec{{{prev.strip()}}}")
            i += 1
            continue
        out.append(ch_norm)
        i += 1
    return "".join(out)


def is_math_span(span: dict) -> bool:
    font = span.get("font", "")
    text = span.get("text", "")
    if "CambriaMath" in font or "Symbol" in font or "MT Extra" in font:
        return True
    for ch in text:
        cp = ord(ch)
        if 0x1D400 <= cp <= 0x1D7FF or ch in GREEK_TO_LATEX or ch in "√∫∮∑∂∇":
            return True
    return False


def to_latex_expr(raw: str) -> str:
    """Convert normalized raw span string to LaTeX symbols."""
    s = normalize_text_math_tokens(raw)
    res = []
    for ch in s:
        if ch in GREEK_TO_LATEX:
            res.append(GREEK_TO_LATEX[ch])
        else:
            res.append(ch)
    joined = "".join(res)
    # Clean double spaces around operators
    joined = re.sub(r"\s{2,}", " ", joined)
    return joined


def strip_watermark_from_pil(img: Image.Image) -> Image.Image:
    """Remove light-gray watermark pixels (RGB ~216) while preserving black diagrams/text."""
    arr = np.array(img.convert("RGB"))
    # Watermark is neutral light gray around 195..238
    r, g, b = arr[:, :, 0].astype(int), arr[:, :, 1].astype(int), arr[:, :, 2].astype(int)
    neutral = (np.abs(r - g) < 14) & (np.abs(g - b) < 14) & (np.abs(r - b) < 14)
    light_gray = (r > 188) & (g > 188) & (b > 188)
    mask = neutral & light_gray
    arr[mask] = [255, 255, 255]
    return Image.fromarray(arr)


def trim_white_margins(img: Image.Image, pad: int = 8) -> Image.Image:
    arr = np.array(img.convert("RGB"))
    mask = (arr < 246).any(axis=2)
    ys, xs = np.where(mask)
    if len(ys) == 0:
        return img
    y0 = max(0, int(ys.min()) - pad)
    y1 = min(img.height, int(ys.max()) + pad + 1)
    x0 = max(0, int(xs.min()) - pad)
    x1 = min(img.width, int(xs.max()) + pad + 1)
    return img.crop((x0, y0, x1, y1))


def find_fraction_bars(spans: list[dict], bars: list[dict]) -> list[dict]:
    """Identify which horizontal black bars are fraction bars (have spans above and below)."""
    frac_bars = []
    for bar in bars:
        bx0, by0, bx1, by1 = bar["x0"], bar["y0"], bar["x1"], bar["y1"]
        bcy = (by0 + by1) / 2
        bw = bx1 - bx0
        if bw < 5:
            continue
        above = [
            s for s in spans
            if s["text"].strip()
            and s["x1"] > bx0 - 4 and s["x0"] < bx1 + 4
            and (s["y0"] + s["y1"]) / 2 < bcy - 1.0
            and bcy - (s["y0"] + s["y1"]) / 2 < 16
        ]
        below = [
            s for s in spans
            if s["text"].strip()
            and s["x1"] > bx0 - 4 and s["x0"] < bx1 + 4
            and (s["y0"] + s["y1"]) / 2 > bcy + 1.0
            and (s["y0"] + s["y1"]) / 2 - bcy < 16
        ]
        if above and below:
            # Reject diagram/prose lines: real fraction numerators/denominators are short math expressions
            above_txt = "".join(s["text"] for s in above).strip()
            below_txt = "".join(s["text"] for s in below).strip()
            if len(above_txt) > 35 or len(below_txt) > 35:
                continue
            if any(len(s["text"].strip().split()) >= 4 and s["size"] >= 11.5 for s in above + below):
                continue
            # Make sure it's not a radical overbar: radical overbar has √ immediately to the left at similar y
            is_sqrt_bar = False
            for s in spans:
                if "√" in s["text"] and abs(s["x1"] - bx0) < 8 and abs(s["y0"] - by0) < 10:
                    is_sqrt_bar = True
                    break
            if not is_sqrt_bar:
                frac_bars.append(bar)
    return frac_bars


def reconstruct_inline_spans(spans: list[dict], bars: list[dict]) -> str:
    """Reconstruct a single horizontal math/text line with superscripts, subscripts, and radicals."""
    if not spans:
        return ""
    spans = sorted(spans, key=lambda s: (s["x0"], s["y0"]))

    # Find dominant baseline font size and y-center
    non_empty = [s for s in spans if s["text"].strip()]
    if not non_empty:
        return " "
    sizes = [s["size"] for s in non_empty]
    base_size = max(sizes) if max(sizes) - min(sizes) < 1.5 else sorted(sizes)[len(sizes) // 2]
    # Prefer CambriaMath/Times normal size spans for baseline cy
    base_spans = [s for s in non_empty if s["size"] >= base_size * 0.88]
    if not base_spans:
        base_spans = non_empty
    base_cy = sum((s["y0"] + s["y1"]) / 2 for s in base_spans) / len(base_spans)

    # Identify radical overbars among remaining bars
    sqrt_bars = []
    for bar in bars:
        for s in non_empty:
            if "√" in s["text"] and s["x0"] <= bar["x0"] + 6 and abs(s["y0"] - bar["y0"]) < 14:
                sqrt_bars.append(bar)
                break

    # Build tokens as (is_math, text_chunk)
    chunks: list[tuple[bool, str]] = []
    i = 0
    while i < len(spans):
        s = spans[i]
        txt = s["text"]
        if not txt:
            i += 1
            continue

        # Check if this span starts a radical with an overbar
        if "√" in txt:
            # Find matching sqrt bar starting near this span
            matching_bar = None
            for b in sqrt_bars:
                if b["x0"] >= s["x0"] - 4 and b["x0"] <= s["x1"] + 6 and abs(s["y0"] - b["y0"]) < 14:
                    matching_bar = b
                    break
            if matching_bar is not None:
                # Split txt at √
                pre, post = txt.split("√", 1)
                if pre:
                    chunks.append((is_math_span(s), to_latex_expr(pre)))
                # Collect all spans inside [matching_bar.x0 - 2, matching_bar.x1 + 2]
                inner = []
                if post:
                    inner.append({**s, "text": post, "x0": s["x0"] + 6})
                j = i + 1
                while j < len(spans) and spans[j]["x0"] < matching_bar["x1"] - 1:
                    inner.append(spans[j])
                    j += 1
                inner_latex = reconstruct_inline_spans(inner, [b for b in bars if b is not matching_bar])
                # Strip outer $ if any
                inner_latex = inner_latex.strip()
                if inner_latex.startswith("$") and inner_latex.endswith("$"):
                    inner_latex = inner_latex[1:-1]
                chunks.append((True, rf"\sqrt{{{inner_latex}}}"))
                i = j
                continue

        cy = (s["y0"] + s["y1"]) / 2
        is_sub_or_sup = s["size"] < base_size * 0.86 and len(txt.strip()) > 0
        latex_txt = to_latex_expr(txt)
        if is_sub_or_sup:
            # Check relative to nearest preceding base span if available, else base_cy
            ref_cy = base_cy
            ref_y0 = min(x["y0"] for x in base_spans)
            ref_y1 = max(x["y1"] for x in base_spans)
            for k in range(i - 1, -1, -1):
                if spans[k]["size"] >= base_size * 0.88 and spans[k]["text"].strip():
                    ref_cy = (spans[k]["y0"] + spans[k]["y1"]) / 2
                    ref_y0 = spans[k]["y0"]
                    ref_y1 = spans[k]["y1"]
                    break
            stripped = latex_txt.strip()
            if stripped.startswith("^{") or stripped.startswith("_{"):
                chunks.append((True, stripped))
            elif cy < ref_cy - 0.5 or s["y0"] < ref_y0 - 0.3:
                chunks.append((True, f"^{{{stripped}}}"))
            elif cy > ref_cy + 0.8 or s["y1"] > ref_y1 + 0.5:
                chunks.append((True, f"_{{{stripped}}}"))
            else:
                chunks.append((is_math_span(s), latex_txt))
        else:
            chunks.append((is_math_span(s), latex_txt))
        i += 1

    return merge_chunks_to_markdown_math(chunks)


def merge_chunks_to_markdown_math(chunks: list[tuple[bool, str]]) -> str:
    """Merge adjacent (is_math, str) chunks into smooth prose + $...$ KaTeX runs."""
    if not chunks:
        return ""
    merged: list[tuple[bool, str]] = []
    for is_m, txt in chunks:
        if not txt:
            continue
        if not is_m and txt.strip() == "" and merged:
            # Keep whitespace attached to current run if inside math or prose
            prev_m, prev_t = merged[-1]
            merged[-1] = (prev_m, prev_t + txt)
            continue
        if merged and merged[-1][0] == is_m:
            merged[-1] = (is_m, merged[-1][1] + txt)
        else:
            merged.append((is_m, txt))

    out = []
    for is_m, txt in merged:
        if is_m:
            lead = " " if txt.startswith(" ") else ""
            trail = " " if txt.endswith(" ") else ""
            core = txt.strip()
            if not core:
                out.append(txt)
                continue
            # Fix dangling space between variable and _{sub} or ^{sup}
            core = re.sub(r"\s+([_^])", r"\1", core)
            out.append(f"{lead}${core}${trail}")
        else:
            out.append(txt)
    res = "".join(out)
    # Merge adjacent $...$$...$ or $...$ $...$ when separated only by optional space
    res = re.sub(r"\$(\s*)\$", lambda m: " " if m.group(1) else "", res)
    # Fix punctuation or numbers pulled weirdly
    res = re.sub(r"\s+([,.;:?!])", r"\1", res)
    return res


def reconstruct_region(spans: list[dict], bars: list[dict]) -> str:
    """Recursively reconstruct a multi-line or fraction-containing region into text + KaTeX."""
    if not spans:
        return ""

    # Group spans into horizontal visual bands (rows) unless bridged by a fraction bar
    # First sort by y0
    spans = sorted(spans, key=lambda s: (s["y0"], s["x0"]))
    frac_bars = find_fraction_bars(spans, bars)

    if not frac_bars:
        # Preserve PyMuPDF's native line grouping (line_id) when available so superscripts/subscripts
        # never bleed into an adjacent line.
        by_line: dict[tuple[int, int, int], list[dict]] = {}
        fallback_spans = []
        for s in spans:
            if not s["text"].strip() and s["text"] != " ":
                continue
            lid = s.get("line_id")
            if lid is not None:
                by_line.setdefault(lid, []).append(s)
            else:
                fallback_spans.append(s)
        if by_line and not fallback_spans:
            ordered_lines = sorted(by_line.values(), key=lambda ln: (min(x["y0"] for x in ln), min(x["x0"] for x in ln)))
            rendered_lines = [reconstruct_inline_spans(line, bars).strip() for line in ordered_lines]
            return " ".join(l for l in rendered_lines if l)

        lines: list[list[dict]] = []
        for s in spans:
            if not s["text"].strip() and s["text"] != " ":
                continue
            cy = (s["y0"] + s["y1"]) / 2
            placed = False
            for line in lines:
                l_y0 = min(x["y0"] for x in line)
                l_y1 = max(x["y1"] for x in line)
                if l_y0 - 4 <= cy <= l_y1 + 4:
                    line.append(s)
                    placed = True
                    break
            if not placed:
                lines.append([s])
        rendered_lines = [reconstruct_inline_spans(line, bars).strip() for line in lines]
        return " ".join(l for l in rendered_lines if l)

    # Group into vertical bands without bleeding across adjacent prose lines.
    # Each fraction bar claims the y-range of its immediate numerator/denominator spans.
    bands: list[tuple[float, float]] = []
    items_y = [(s["y0"], s["y1"]) for s in spans if s["text"].strip()]
    for b in frac_bars:
        bcy = (b["y0"] + b["y1"]) / 2
        near = [
            s for s in spans
            if s["text"].strip()
            and s["x1"] > b["x0"] - 4 and s["x0"] < b["x1"] + 4
            and abs((s["y0"] + s["y1"]) / 2 - bcy) < 14
        ]
        if near:
            items_y.append((min(s["y0"] for s in near), max(s["y1"] for s in near)))
        else:
            items_y.append((b["y0"] - 8, b["y1"] + 8))

    for y0, y1 in sorted(items_y):
        if not bands or y0 > bands[-1][1] - 0.5:
            bands.append((y0, y1))
        else:
            bands[-1] = (bands[-1][0], max(bands[-1][1], y1))

    if len(bands) > 1:
        parts = []
        for by0, by1 in bands:
            sub_spans = [s for s in spans if (s["y0"] + s["y1"]) / 2 >= by0 - 1 and (s["y0"] + s["y1"]) / 2 <= by1 + 1]
            sub_bars = [b for b in bars if b["y0"] >= by0 - 1 and b["y1"] <= by1 + 1]
            part = reconstruct_region(sub_spans, sub_bars)
            if part:
                parts.append(part)
        return " ".join(parts)

    # Single vertical band containing >= 1 fraction bars:
    # Sort fraction bars from widest to narrowest; pick widest bar, split left / inside / right by x
    main_bar = max(frac_bars, key=lambda b: b["x1"] - b["x0"])
    bx0, by0, bx1, by1 = main_bar["x0"], main_bar["y0"], main_bar["x1"], main_bar["y1"]
    bcy = (by0 + by1) / 2

    left_spans, right_spans = [], []
    num_spans, den_spans = [], []

    for s in spans:
        scx = (s["x0"] + s["x1"]) / 2
        scy = (s["y0"] + s["y1"]) / 2
        if s["x1"] <= bx0 + 1.5 and abs(scy - bcy) < 18:
            # Wait: could be slightly overlapping at edge, check center
            if scx < bx0:
                left_spans.append(s)
                continue
        if s["x0"] >= bx1 - 1.5 and abs(scy - bcy) < 18:
            if scx > bx1:
                right_spans.append(s)
                continue
        if s["x1"] > bx0 - 3 and s["x0"] < bx1 + 3:
            if scy < bcy:
                num_spans.append(s)
            else:
                den_spans.append(s)
        elif scx < bx0:
            left_spans.append(s)
        else:
            right_spans.append(s)

    rem_bars = [b for b in bars if b is not main_bar]
    left_bars = [b for b in rem_bars if b["x1"] <= bx0 + 2]
    right_bars = [b for b in rem_bars if b["x0"] >= bx1 - 2]
    num_bars = [b for b in rem_bars if b["x0"] >= bx0 - 4 and b["x1"] <= bx1 + 4 and (b["y0"] + b["y1"]) / 2 < bcy]
    den_bars = [b for b in rem_bars if b["x0"] >= bx0 - 4 and b["x1"] <= bx1 + 4 and (b["y0"] + b["y1"]) / 2 > bcy]

    left_str = reconstruct_region(left_spans, left_bars).strip()
    num_str = reconstruct_region(num_spans, num_bars).strip()
    den_str = reconstruct_region(den_spans, den_bars).strip()
    right_str = reconstruct_region(right_spans, right_bars).strip()

    def unwrap_math(t: str) -> str:
        return t.strip().replace("$", "")

    den_clean = den_str.strip()
    trailing_punct = ""
    if not right_str and den_clean:
        m_tp = re.match(r"^(.*?)([.,;:]+)$", den_clean)
        if m_tp and m_tp.group(1).strip():
            den_clean = m_tp.group(1)
            trailing_punct = m_tp.group(2)

    frac_latex = rf"$\frac{{{unwrap_math(num_str)}}}{{{unwrap_math(den_clean)}}}${trailing_punct}"
    combined = " ".join(p for p in [left_str, frac_latex, right_str] if p)
    combined = re.sub(r"\$(\s*)\$", lambda m: " " if m.group(1) else "", combined)
    combined = re.sub(r"\s+([,.;:?!])", r"\1", combined)
    return combined


def parse_answer_key(doc: pymupdf.Document) -> dict[int, str]:
    full_text = "\n".join(p.get_text() for p in doc)
    idx = full_text.rfind("ĐÁP ÁN")
    if idx == -1:
        raise RuntimeError("Could not find ĐÁP ÁN section")
    ans_text = full_text[idx:]
    answers = {}
    for num_s, letter in re.findall(r"(\d+)\s*([A-D])", ans_text):
        answers[int(num_s)] = letter
    return answers


def classify_question(stem: str, options: dict[str, str], section: str) -> str:
    """Classify a physics question as 'theory' (Lý thuyết) or 'application' (Vận dụng)."""
    s_lower = stem.lower()
    # Strong calculation/numerical cues -> application
    has_numbers_with_units = bool(
        re.search(
            r"\b\d+([.,]\d+)?\s*(k?j|m?a|m?v|k?v|m?t|µt|μt|cm|mm|km|dm|m\b|kg|g\b|mol|lít|lit|atm|pa|kpa|bar|k\b|°c|∘c|hz|rad|độ|phút|giây|s\b|n/c|c/m|µc|nc|pc|f\b|µf|pf|nf)",
            s_lower,
        )
    )
    has_numeric_options = any(
        re.search(r"\d+([.,]\d+)?\s*(k?j|m?t|µt|v\b|a\b|k\b|m/s|pa|atm|lít|n/c|c\b|f\b|%|lần)", v.lower())
        for v in options.values()
    )
    calc_verbs = bool(
        re.search(
            r"(tính\s|xác định\s+(giá trị|nhiệt độ|áp suất|thể tích|công\b|nhiệt lượng|hiệu suất|điện dung|cường độ|độ lớn|vận tốc|khối lượng|thời gian|lực|từ trường|cảm ứng từ|điện thế|năng lượng|động năng|nội năng|entropy|bán kính|chu kỳ|tần số|số mol|công suất))",
            s_lower,
        )
    )
    theory_cues = bool(
        re.search(
            r"(thông số nào|phát biểu nào|câu nào\s+(sau đây\s+)?(đúng|sai)|chọn câu\s+(đúng|sai)|khẳng định nào|hệ thức nào|công thức nào|biểu thức nào|định nghĩa|ý nghĩa|đặc trưng cho|liên quan trực tiếp|tính chất nào|nguyên lý\s+(i|ii|1|2)|định luật\s+.*là|đơn vị\s+(của|đo)|đường nào\s+sau đây|đồ thị nào|khi\s+đặt\s+.*thì|trong\s+hiện tượng nào|quá trình nào\s+sau đây)",
            s_lower,
        )
    )
    if has_numbers_with_units or has_numeric_options:
        return "application"
    if theory_cues and not calc_verbs:
        return "theory"
    if calc_verbs:
        return "application"
    # If options are purely algebraic formulas for a specific physical geometry (e.g., khung dây, dây dẫn) -> application unless asking "công thức nào đúng về định luật..."
    if any(w in s_lower for w in ["cho khung dây", "cho dây điện", "một tụ phẳng", "bong bóng", "cho dòng điện", "một hạt", "cho mạch điện", "một bình", "một khối khí", "một lượng khí"]):
        if not theory_cues:
            return "application"
    return "theory"


def infer_ch5_topic(stem: str) -> str:
    s = stem.lower()
    if any(w in s for w in ["carnot", "động cơ", "tủ lạnh", "máy lạnh", "máy nhiệt", "hiệu suất", "tác nhân"]):
        return "Chủ đề 3: Máy nhiệt"
    if any(w in s for w in ["entropy", "nguyên lý ii", "nguyên lý 2", "thuận nghịch", "bất thuận nghịch", "hỗn loạn"]):
        return "Chủ đề 2: Nguyên lý II - Nhiệt động học - Entropy"
    return "Chủ đề 1: Nguyên lý I - Nhiệt động học"


def clean_topic_label(raw_topic: str) -> str:
    t = raw_topic.strip()
    # Normalize "Chủ đề 1: Phương trình..." or "Chủ đề: Tụ điện"
    t = re.sub(r"\s+", " ", t)
    return t


def parse_question_pdf(ch_id: int, pdf_path: Path) -> dict:
    doc = pymupdf.open(pdf_path)
    answers = parse_answer_key(doc)

    # Determine where ĐÁP ÁN starts (page & y)
    ans_page_idx = len(doc) - 1
    ans_y = 999999.0
    for pi, page in enumerate(doc):
        txt = page.get_text()
        if "ĐÁP ÁN" in txt:
            for b in page.get_text("dict")["blocks"]:
                if "lines" in b:
                    for l in b["lines"]:
                        lt = "".join(s["text"] for s in l["spans"]).strip()
                        if lt.startswith("ĐÁP ÁN"):
                            ans_page_idx = pi
                            ans_y = l["bbox"][1]
                            break

    # Collect stream of spans, black bars, and images with global Y
    PAGE_STRIDE = 1000.0
    all_spans = []
    all_bars = []
    all_images = []

    for pi, page in enumerate(doc):
        if pi > ans_page_idx:
            break
        y_off = pi * PAGE_STRIDE
        max_y = ans_y if pi == ans_page_idx else 728.0

        # Images
        for img_idx, img_info in enumerate(page.get_images(full=True)):
            rects = page.get_image_rects(img_info[0])
            for rect in rects:
                if rect.y0 < max_y and rect.width > 12 and rect.height > 12:
                    all_images.append({
                        "page_idx": pi,
                        "rect": rect,
                        "gy0": y_off + rect.y0,
                        "gy1": y_off + rect.y1,
                        "x0": rect.x0,
                        "x1": rect.x1,
                    })

        # Black horizontal bars (fraction / radical lines)
        for d in page.get_drawings():
            is_black = d.get("fill") == (0.0, 0.0, 0.0) or d.get("color") == (0.0, 0.0, 0.0)
            if not is_black:
                continue
            r = d["rect"]
            if r.y0 < max_y and r.height <= 2.5 and r.width >= 5.0:
                all_bars.append({
                    "x0": r.x0,
                    "y0": y_off + r.y0,
                    "x1": r.x1,
                    "y1": y_off + r.y1,
                })

        # Text spans
        for bi, b in enumerate(page.get_text("dict")["blocks"]):
            if "lines" not in b:
                continue
            for li, l in enumerate(b["lines"]):
                if l["bbox"][1] >= max_y or l["bbox"][1] < 38:
                    continue
                # Skip standalone page numbers at bottom
                line_txt = "".join(s["text"] for s in l["spans"]).strip()
                if l["bbox"][1] > 720 and re.fullmatch(r"\d+", line_txt):
                    continue
                if l["bbox"][1] < 48 and re.fullmatch(r"\d+", line_txt):
                    continue
                for s in l["spans"]:
                    all_spans.append({
                        "x0": s["bbox"][0],
                        "y0": y_off + s["bbox"][1],
                        "x1": s["bbox"][2],
                        "y1": y_off + s["bbox"][3],
                        "size": s["size"],
                        "font": s["font"],
                        "text": s["text"],
                        "page_idx": pi,
                        "line_id": (pi, bi, li),
                        "local_y0": s["bbox"][1],
                        "local_y1": s["bbox"][3],
                    })

    # Group spans into logical lines to locate Section, Topic, and Câu markers
    all_spans.sort(key=lambda s: (s["y0"], s["x0"]))
    lines = []
    for s in all_spans:
        cy = (s["y0"] + s["y1"]) / 2
        if not lines or abs(cy - lines[-1]["cy"]) > 5.0:
            lines.append({"cy": cy, "y0": s["y0"], "y1": s["y1"], "spans": [s]})
        else:
            lines[-1]["spans"].append(s)
            lines[-1]["y0"] = min(lines[-1]["y0"], s["y0"])
            lines[-1]["y1"] = max(lines[-1]["y1"], s["y1"])

    events = []
    shared_prompts = []
    current_section = "Cơ bản"
    current_topic = ""
    for line in lines:
        line["spans"].sort(key=lambda s: s["x0"])
        txt = "".join(s["text"] for s in line["spans"]).strip()
        if not txt:
            continue
        if re.match(r"^CHƯƠNG\s+\d+", txt, re.I):
            continue
        if re.match(r"^A\.\s*BÀI TẬP CƠ BẢN", txt, re.I):
            current_section = "Cơ bản"
            events.append({"kind": "meta", "y": line["y0"], "section": current_section, "topic": current_topic})
            continue
        if re.match(r"^B\.\s*BÀI TẬP NÂNG CAO", txt, re.I):
            current_section = "Nâng cao"
            if ch_id == 5:
                current_topic = ""
            events.append({"kind": "meta", "y": line["y0"], "section": current_section, "topic": current_topic})
            continue
        if re.match(r"^Chủ đề(\s+\d+)?\s*:", txt, re.I):
            current_topic = clean_topic_label(txt)
            events.append({"kind": "meta", "y": line["y0"], "section": current_section, "topic": current_topic})
            continue
        m_shared = re.match(r"^Đề\s+cho\s+(?:các\s+)?câu\s+(\d+)\s*[-–]\s*(\d+)\s*[:.]", txt, re.I)
        if m_shared:
            s_a, s_b = int(m_shared.group(1)), int(m_shared.group(2))
            events.append({"kind": "meta", "y": line["y0"], "section": current_section, "topic": current_topic})
            shared_prompts.append({"start": s_a, "end": s_b, "y": line["y0"]})
            continue
        m_cau = re.match(r"^Câu\s+(\d+)\s*[:.]", txt)
        if m_cau:
            q_num = int(m_cau.group(1))
            events.append({
                "kind": "question",
                "num": q_num,
                "y": line["y0"],
                "section": current_section,
                "topic": current_topic,
            })

    q_events = [e for e in events if e["kind"] == "question"]
    fig_dir = FIGURES_DIR / f"ch{ch_id}"
    fig_dir.mkdir(parents=True, exist_ok=True)

    # Extract shared context text & figures for "Đề cho các câu A-B:" blocks
    shared_context_by_q: dict[int, dict] = {}
    for sp_blk in shared_prompts:
        next_q_ys = [qe["y"] for qe in q_events if qe["y"] > sp_blk["y"]]
        blk_end = min(next_q_ys) - 1.5 if next_q_ys else (sp_blk["y"] + 150)
        blk_spans = [s for s in all_spans if sp_blk["y"] - 1.5 <= (s["y0"] + s["y1"]) / 2 <= blk_end]
        blk_bars = [b for b in all_bars if sp_blk["y"] - 1.5 <= (b["y0"] + b["y1"]) / 2 <= blk_end]
        blk_imgs = [im for im in all_images if sp_blk["y"] - 5 <= (im["gy0"] + im["gy1"]) / 2 <= blk_end + 5]
        ctx_text = reconstruct_region(blk_spans, blk_bars).strip()
        ctx_figs = []
        for im_i, im in enumerate(blk_imgs):
            page = doc[im["page_idx"]]
            clip = pymupdf.Rect(max(30, im["x0"] - 8), max(20, im["rect"].y0 - 4), min(565, im["x1"] + 8), min(740, im["rect"].y1 + 18))
            pix = page.get_pixmap(clip=clip, dpi=200)
            pil = strip_watermark_from_pil(Image.frombytes("RGB", [pix.width, pix.height], pix.samples))
            pil = trim_white_margins(pil, pad=8)
            out_name = f"shared_{sp_blk['start']}_{sp_blk['end']}_fig{im_i+1}.png"
            pil.save(fig_dir / out_name)
            ctx_figs.append(f"/assets/figures/ch{ch_id}/{out_name}")
        for qn in range(sp_blk["start"], sp_blk["end"] + 1):
            shared_context_by_q[qn] = {"text": ctx_text, "figures": ctx_figs}

    questions = []
    for idx, qe in enumerate(q_events):
        q_num = qe["num"]
        y_start = qe["y"] - 1.5
        y_end = q_events[idx + 1]["y"] - 1.5 if idx + 1 < len(q_events) else (ans_page_idx * PAGE_STRIDE + ans_y - 2)
        # Also stop before any meta header (Section B / Chủ đề) that precedes the next question
        for me in events:
            if me["kind"] == "meta" and qe["y"] < me["y"] < y_end:
                y_end = min(y_end, me["y"] - 1.5)

        q_spans = [s for s in all_spans if y_start <= (s["y0"] + s["y1"]) / 2 <= y_end]
        q_bars = [b for b in all_bars if y_start <= (b["y0"] + b["y1"]) / 2 <= y_end]
        q_imgs = [im for im in all_images if y_start - 5 <= (im["gy0"] + im["gy1"]) / 2 <= y_end + 5]
        # If no image center fell strictly inside, check tall right-side diagrams overlapping the stem
        if not q_imgs:
            stem_preview = "".join(s["text"] for s in q_spans)
            if re.search(r"Hình\s+\d+", stem_preview, re.I):
                q_imgs = [
                    im for im in all_images
                    if im["gy1"] > y_start + 8 and im["gy0"] < y_end - 8
                    and im["x0"] > 300
                ]

        # Locate option markers A., B., C., D. (Bold, or left-margin x0 < 85 with explicit dot)
        opt_anchors = []
        sorted_q_spans = sorted(q_spans, key=lambda x: (x["y0"], x["x0"]))
        for si, s in enumerate(sorted_q_spans):
            st = unicodedata.normalize("NFKC", s["text"].strip())
            is_bold = "Bold" in s["font"] or any(0x1D400 <= ord(ch) <= 0x1D433 for ch in s["text"])
            if not is_bold and s["x0"] >= 85:
                continue
            m_opt = re.match(r"^([A-D])(\..*)?$", st)
            if not m_opt:
                continue
            letter = m_opt.group(1)
            has_dot = bool(m_opt.group(2))
            if not has_dot:
                for sj in range(si + 1, min(si + 3, len(sorted_q_spans))):
                    ns = sorted_q_spans[sj]
                    if abs(ns["y0"] - s["y0"]) < 6 and ns["text"].lstrip().startswith("."):
                        has_dot = True
                        break
            if not has_dot:
                continue
            prev_on_line = [
                ps for ps in sorted_q_spans[:si]
                if abs((ps["y0"] + ps["y1"]) / 2 - (s["y0"] + s["y1"]) / 2) < 6 and ps["text"].strip()
            ]
            gap_ok = (s["x0"] < 95) or (not prev_on_line) or (s["x0"] - prev_on_line[-1]["x1"] > 8.0)
            if gap_ok:
                opt_anchors.append((letter, s))

        # Deduplicate; if PDF author had a typo (e.g. A, B, B, D), assign sequential missing letter
        seen_letters = {}
        for letter, sp in sorted(opt_anchors, key=lambda x: (x[1]["y0"], x[1]["x0"])):
            if letter not in seen_letters:
                seen_letters[letter] = sp
            elif len(seen_letters) < 4:
                for cand in ("A", "B", "C", "D"):
                    if cand not in seen_letters:
                        seen_letters[cand] = sp
                        break

        # Determine stem end y
        if seen_letters:
            first_opt_y = min(sp["y0"] for sp in seen_letters.values()) - 10.0
        elif q_imgs:
            # Image-based options (like Ch4 Câu 11)
            first_opt_y = min(im["gy0"] for im in q_imgs) - 4.0
        else:
            first_opt_y = y_end

        stem_spans = [s for s in q_spans if (s["y0"] + s["y1"]) / 2 < first_opt_y]
        stem_bars = [b for b in q_bars if (b["y0"] + b["y1"]) / 2 < first_opt_y]

        # Strip "Câu X:" prefix cleanly from stem_spans
        cleaned_stem_spans = []
        removed_prefix = False
        for s in sorted(stem_spans, key=lambda x: (x["y0"], x["x0"])):
            if not removed_prefix and re.match(r"^Câu\s+\d+\s*[:.]?", s["text"].strip()):
                new_t = re.sub(r"^Câu\s+\d+\s*[:.]?\s*", "", s["text"], count=1)
                removed_prefix = True
                if new_t:
                    cleaned_stem_spans.append({**s, "text": new_t})
                continue
            if not removed_prefix and s["text"].strip().startswith(":"):
                new_t = s["text"].lstrip(": ")
                removed_prefix = True
                if new_t:
                    cleaned_stem_spans.append({**s, "text": new_t})
                continue
            # Also handle leading ":" right after "Câu X"
            if removed_prefix and not cleaned_stem_spans and s["text"].startswith(":"):
                new_t = s["text"].lstrip(": ")
                if new_t:
                    cleaned_stem_spans.append({**s, "text": new_t})
                continue
            cleaned_stem_spans.append(s)

        # If image sits on the right side of the stem (like Hình 8.24 / 8.25), exclude spans inside image rect
        stem_imgs = [im for im in q_imgs if (im["gy0"] + im["gy1"]) / 2 < first_opt_y or seen_letters]
        #Wait: check if image is actually an option image (no seen_letters and image below stem)
        option_figure = None
        figure_urls = []

        if not seen_letters and q_imgs:
            # Render the option image(s) cleanly
            im = q_imgs[0]
            page = doc[im["page_idx"]]
            clip = pymupdf.Rect(max(30, im["x0"] - 12), max(20, im["rect"].y0 - 8), min(565, im["x1"] + 12), min(760, im["rect"].y1 + 22))
            pix = page.get_pixmap(clip=clip, dpi=200)
            pil = strip_watermark_from_pil(Image.frombytes("RGB", [pix.width, pix.height], pix.samples))
            pil = trim_white_margins(pil, pad=10)
            out_name = f"q{q_num}_opts.png"
            pil.save(fig_dir / out_name)
            option_figure = f"/assets/figures/ch{ch_id}/{out_name}"
        else:
            for im_i, im in enumerate(q_imgs):
                page = doc[im["page_idx"]]
                # Include caption ("Hình X.Y") just below image if present
                cap_bottom = im["rect"].y1 + 18
                clip = pymupdf.Rect(max(30, im["x0"] - 8), max(20, im["rect"].y0 - 4), min(565, im["x1"] + 8), min(740, cap_bottom))
                pix = page.get_pixmap(clip=clip, dpi=200)
                pil = strip_watermark_from_pil(Image.frombytes("RGB", [pix.width, pix.height], pix.samples))
                pil = trim_white_margins(pil, pad=8)
                out_name = f"q{q_num}_fig{im_i+1}.png"
                pil.save(fig_dir / out_name)
                figure_urls.append(f"/assets/figures/ch{ch_id}/{out_name}")

        # Exclude any caption spans ("Hình 8.24") that sit directly under an extracted figure
        filtered_stem_spans = []
        for s in cleaned_stem_spans:
            in_fig_cap = False
            for im in q_imgs:
                if (
                    im["x0"] - 15 <= s["x0"] <= im["x1"] + 15
                    and im["gy1"] - 4 <= s["y0"] <= im["gy1"] + 22
                    and re.match(r"^(Hình|H\.)", s["text"].strip(), re.I)
                ):
                    in_fig_cap = True
                    break
            if not in_fig_cap:
                filtered_stem_spans.append(s)

        stem_text = reconstruct_region(filtered_stem_spans, stem_bars).strip()
        stem_text = re.sub(r"^[:.\s]+", "", stem_text)

        # Extract options A, B, C, D bounding boxes
        options = {"A": "", "B": "", "C": "", "D": ""}
        if seen_letters:
            # Group anchors into rows (y within 12pt)
            anchor_list = sorted(seen_letters.items(), key=lambda x: (x[1]["y0"], x[1]["x0"]))
            rows: list[list[tuple[str, dict]]] = []
            for l_char, sp in anchor_list:
                if not rows or abs(sp["y0"] - rows[-1][0][1]["y0"]) > 12:
                    rows.append([(l_char, sp)])
                else:
                    rows[-1].append((l_char, sp))

            for r_idx, row in enumerate(rows):
                row.sort(key=lambda x: x[1]["x0"])
                row_y0 = min(sp["y0"] for _, sp in row) - 8.0
                if r_idx + 1 < len(rows):
                    row_y1 = min(sp["y0"] for _, sp in rows[r_idx + 1]) - 6.0
                else:
                    row_y1 = y_end
                # Don't bleed into figure below options if figure starts strictly below the row's option labels
                row_sp_bottom = max(sp["y1"] for _, sp in row)
                for im in q_imgs:
                    if im["gy0"] > row_sp_bottom + 2.0 and im["gy0"] < row_y1:
                        row_y1 = im["gy0"] - 2.0

                for c_idx, (l_char, sp) in enumerate(row):
                    cx0 = sp["x0"] - 2.0
                    cx1 = row[c_idx + 1][1]["x0"] - 4.0 if c_idx + 1 < len(row) else 560.0
                    # Avoid overlapping a right-side figure (like Hình 8.24)
                    for im in q_imgs:
                        if im["gy0"] < row_y1 and im["gy1"] > row_y0 and im["x0"] > cx0 + 20:
                            cx1 = min(cx1, im["x0"] - 4.0)

                    opt_spans = []
                    skip_leading_dot = False
                    for s in sorted(q_spans, key=lambda x: (x["y0"], x["x0"])):
                        scx = (s["x0"] + s["x1"]) / 2
                        scy = (s["y0"] + s["y1"]) / 2
                        if row_y0 <= scy <= row_y1 and cx0 <= scx <= cx1:
                            if s is sp:
                                rem = re.sub(r"^[A-D]\.?\s*", "", s["text"])
                                if "." not in s["text"]:
                                    skip_leading_dot = True
                                if rem:
                                    opt_spans.append({**s, "text": rem})
                            else:
                                if skip_leading_dot:
                                    skip_leading_dot = False
                                    rem = re.sub(r"^\.\s*", "", s["text"])
                                    if rem:
                                        opt_spans.append({**s, "text": rem})
                                else:
                                    opt_spans.append(s)
                    opt_bars = [
                        b for b in q_bars
                        if row_y0 <= (b["y0"] + b["y1"]) / 2 <= row_y1
                        and cx0 <= (b["x0"] + b["x1"]) / 2 <= cx1
                    ]
                    options[l_char] = reconstruct_region(opt_spans, opt_bars).strip()

        topic = qe["topic"]
        if ch_id == 5 and not topic:
            topic = infer_ch5_topic(stem_text)
        if not topic:
            topic = "Tổng hợp"

        shared_ctx = shared_context_by_q.get(q_num)
        full_prompt_for_cls = ((shared_ctx["text"] + " ") if shared_ctx else "") + stem_text
        q_type = classify_question(full_prompt_for_cls, options, qe["section"])

        if shared_ctx:
            for f_url in shared_ctx["figures"]:
                if f_url not in figure_urls:
                    figure_urls.append(f_url)

        questions.append({
            "id": f"ch{ch_id}-q{q_num}",
            "chapterId": ch_id,
            "number": q_num,
            "sharedContext": shared_ctx["text"] if shared_ctx else "",
            "stem": stem_text,
            "options": options,
            "optionsType": "image" if option_figure else "text",
            "optionFigure": option_figure,
            "figures": figure_urls,
            "correctAnswer": answers.get(q_num, ""),
            "type": q_type,
            "section": qe["section"],
            "topic": topic,
            "explanationImage": "",
            "explanationNote": "",
        })

    # Map Hình X.Y referenced in questions to extracted figures in the same chapter
    hinh_to_url: dict[str, str] = {}
    for q in questions:
        if q["figures"]:
            for h_num in re.findall(r"Hình\s+(\d+\.\d+)", q["stem"], re.I):
                hinh_to_url.setdefault(f"Hình {h_num}", q["figures"][0])
    for im in all_images:
        cap_spans = [
            s for s in all_spans
            if im["x0"] - 25 <= s["x0"] <= im["x1"] + 25
            and im["gy1"] - 6 <= s["y0"] <= im["gy1"] + 24
        ]
        cap_txt = "".join(s["text"] for s in sorted(cap_spans, key=lambda x: (x["y0"], x["x0"]))).strip()
        m_h = re.search(r"Hình\s+(\d+\.\d+)", cap_txt, re.I)
        if m_h:
            key = f"Hình {m_h.group(1)}"
            if key not in hinh_to_url:
                page = doc[im["page_idx"]]
                clip = pymupdf.Rect(max(30, im["x0"] - 8), max(20, im["rect"].y0 - 4), min(565, im["x1"] + 8), min(740, im["rect"].y1 + 18))
                pix = page.get_pixmap(clip=clip, dpi=200)
                pil = strip_watermark_from_pil(Image.frombytes("RGB", [pix.width, pix.height], pix.samples))
                pil = trim_white_margins(pil, pad=8)
                safe_name = f"fig_{m_h.group(1).replace('.', '_')}.png"
                pil.save(fig_dir / safe_name)
                hinh_to_url[key] = f"/assets/figures/ch{ch_id}/{safe_name}"

    for q in questions:
        for h_num in re.findall(r"Hình\s+(\d+\.\d+)", q["stem"], re.I):
            key = f"Hình {h_num}"
            if key in hinh_to_url and hinh_to_url[key] not in q["figures"]:
                q["figures"].append(hinh_to_url[key])

    return questions


def run_winrt_ocr_batch(header_dir: Path) -> dict[str, str]:
    ps_script = SCRATCH_OCR_DIR / "run_ocr.ps1"
    out_json = SCRATCH_OCR_DIR / "ocr_results.json"
    ps_code = rf"""
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {{ $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' }})[0]
Function Await($WinRtTask, $ResultType) {{
    $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
    $netTask = $asTask.Invoke($null, @($WinRtTask))
    $netTask.Wait(-1) | Out-Null
    $netTask.Result
}}
[Windows.Storage.StorageFile, Windows.Storage, ContentType=WindowsRuntime] | Out-Null
[Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType=WindowsRuntime] | Out-Null
[Windows.Media.Ocr.OcrEngine, Windows.Media.Ocr, ContentType=WindowsRuntime] | Out-Null
$ocr = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
$results = @{{}}
Get-ChildItem -Path "{header_dir}" -Filter "*.png" | Sort-Object Name | ForEach-Object {{
    $file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($_.FullName)) ([Windows.Storage.StorageFile])
    $stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
    $decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
    $bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
    $res = Await ($ocr.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
    $results[$_.Name] = $res.Text
    $stream.Dispose()
}}
$results | ConvertTo-Json -Compress | Out-File -FilePath "{out_json}" -Encoding utf8
"""
    ps_script.write_text(ps_code, encoding="utf-8")
    subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(ps_script)], check=True)
    return json.loads(out_json.read_text(encoding="utf-8-sig"))


def parse_header_question_nums(ocr_text: str) -> list[int]:
    """Parse question number or range from OCR'd header like 'Chương 4 – Câu 120 – 121'."""
    t = ocr_text.replace("—", "-").replace("–", "-").replace("−", "-")
    m = re.search(r"[Cc][aåàáâäăạảãâu]{1,3}\s*([\dA-Za-z\s,\-]+)", t)
    if not m:
        m2 = re.search(r"\d+\s*-\s*(.+)", t)
        tail = m2.group(1) if m2 else t
    else:
        tail = m.group(1)
    # Fix common OCR digit confusions in the question-number tail (e.g. 'GO' -> '60')
    tail = re.sub(r"\bGO\b", "60", tail)
    tail = re.sub(r"(?<=\d)[Oo]", "0", tail)
    tail = re.sub(r"[Oo](?=\d)", "0", tail)
    # Check range like "120 - 121"
    m_range = re.search(r"(\d+)\s*-\s*(\d+)", tail)
    if m_range:
        a, b = int(m_range.group(1)), int(m_range.group(2))
        if a <= b and b - a <= 5:
            return list(range(a, b + 1))
    nums = [int(n) for n in re.findall(r"\d+", tail)]
    return nums


def extract_explanations(chapters_questions: dict[int, list[dict]]) -> None:
    SCRATCH_OCR_DIR.mkdir(parents=True, exist_ok=True)
    ocr_cache = SCRATCH_OCR_DIR / "ocr_results.json"
    page_counts = {}
    for ch_id, meta in CHAPTER_META.items():
        pdf_path = EXPLANATION_DIR / meta["explanationFile"]
        doc = pymupdf.open(pdf_path)
        page_counts[ch_id] = len(doc)
        out_dir = EXPLANATIONS_DIR / f"ch{ch_id}"
        out_dir.mkdir(parents=True, exist_ok=True)

        # Skip heavy image rendering if already cached from prior run
        if ocr_cache.exists() and len(list(out_dir.glob("*.webp"))) == len(doc):
            continue

        for pi, page in enumerate(doc):
            hdr_clip = pymupdf.Rect(38, 45, 556, 86)
            hdr_pix = page.get_pixmap(clip=hdr_clip, dpi=180)
            hdr_pix.save(SCRATCH_OCR_DIR / f"ch{ch_id}_p{pi+1:03d}.png")

            full_pix = page.get_pixmap(dpi=150)
            arr = np.frombuffer(full_pix.samples, dtype=np.uint8).reshape(full_pix.height, full_pix.width, full_pix.n)
            h_lim = int(full_pix.height * 0.92)
            mask = (arr[:h_lim, :, :3] < 246).any(axis=2)
            ys, xs = np.where(mask)
            if len(ys) > 0:
                x0 = max(0, int(xs.min()) - 6)
                y0 = max(0, int(ys.min()) - 6)
                x1 = min(full_pix.width, int(xs.max()) + 6)
                y1 = min(h_lim, int(ys.max()) + 6)
                card_img = Image.fromarray(arr[y0:y1, x0:x1, :3])
            else:
                card_img = Image.fromarray(arr[:h_lim, :, :3])
            card_img.save(out_dir / f"p{pi+1:03d}.webp", format="WEBP", quality=88)

    if ocr_cache.exists():
        print("Using cached OCR results from .cache_ocr_headers/ocr_results.json...")
        ocr_map = json.loads(ocr_cache.read_text(encoding="utf-8-sig"))
    else:
        print("Running WinRT OCR on all explanation card headers...")
        ocr_map = run_winrt_ocr_batch(SCRATCH_OCR_DIR)

    # Map each chapter's pages sequentially and verify monotonicity
    for ch_id, q_list in chapters_questions.items():
        total_q = len(q_list)
        total_p = page_counts[ch_id]
        raw_page_nums: list[list[int]] = []
        for p in range(1, total_p + 1):
            key = f"ch{ch_id}_p{p:03d}.png"
            nums = parse_header_question_nums(ocr_map.get(key, ""))
            raw_page_nums.append(nums)

        # Clean/validate sequential monotonicity
        assigned: dict[int, tuple[str, str]] = {}
        expected_next = 1
        for pi, nums in enumerate(raw_page_nums):
            p_num = pi + 1
            img_url = f"/assets/explanations/ch{ch_id}/p{p_num:03d}.webp"
            valid = [n for n in nums if expected_next - 1 <= n <= total_q and n < expected_next + 6]
            if not valid:
                # Try next page hint
                next_hint = None
                if pi + 1 < total_p:
                    next_nums = raw_page_nums[pi + 1]
                    if next_nums and expected_next < next_nums[0] <= expected_next + 4:
                        next_hint = next_nums[0]
                if next_hint:
                    valid = list(range(expected_next, next_hint))
                else:
                    valid = [expected_next]
            note = f"Giải thích chung Câu {valid[0]} – {valid[-1]}" if len(valid) > 1 else ""
            for qn in valid:
                assigned[qn] = (img_url, note)
            expected_next = valid[-1] + 1

        # Fill any gaps if OCR missed a range
        last_img = f"/assets/explanations/ch{ch_id}/p001.webp"
        for q in q_list:
            qn = q["number"]
            if qn in assigned:
                q["explanationImage"], q["explanationNote"] = assigned[qn]
                last_img = q["explanationImage"]
            else:
                q["explanationImage"] = last_img
                q["explanationNote"] = "(Xem thẻ giải thích liền trước)"
                print(f"  WARN Ch{ch_id} Q{qn} fell back to {last_img}")


def main():
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    chapters_out = []
    chapters_questions: dict[int, list[dict]] = {}

    for ch_id, meta in CHAPTER_META.items():
        pdf_path = QUESTION_DIR / meta["questionFile"]
        print(f"Parsing {meta['questionFile']}...")
        qs = parse_question_pdf(ch_id, pdf_path)
        chapters_questions[ch_id] = qs
        topics = []
        for q in qs:
            if q["topic"] not in topics:
                topics.append(q["topic"])
        theory_cnt = sum(1 for q in qs if q["type"] == "theory")
        app_cnt = sum(1 for q in qs if q["type"] == "application")
        print(f"  Ch{ch_id}: {len(qs)} questions (Lý thuyết={theory_cnt}, Vận dụng={app_cnt}, Topics={len(topics)})")
        chapters_out.append({
            "id": ch_id,
            "code": meta["code"],
            "title": meta["title"],
            "shortTitle": meta["shortTitle"],
            "topics": topics,
            "questions": qs,
        })

    extract_explanations(chapters_questions)

    OUT_JSON.write_text(json.dumps({"chapters": chapters_out}, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved {OUT_JSON}")


if __name__ == "__main__":
    main()
