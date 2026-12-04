import json
import os
import re
import urllib.request
import urllib.error
import pymupdf

PDF_PATH = "Bản sao của [2024] SAT Digital Pratice Test Book.pdf"
FIG_DIR = os.path.join("public", "assets", "sat-figures")
ENV_PATH = ".env.local"

os.makedirs(FIG_DIR, exist_ok=True)


def load_env(path: str) -> dict[str, str]:
    env: dict[str, str] = {}
    if not os.path.exists(path):
        return env
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def clean_text(s: str) -> str:
    s = s.replace("\u202d", "").replace("\u202c", "").replace("\u00a0", " ")
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r"\n{3,}", "\n\n", s)
    return s.strip()


def infer_rw_domain(stem: str, passage: str) -> str:
    low = (stem + " " + passage).lower()
    if "conforms to the conventions of standard english" in low:
        return "Standard English Conventions"
    if "most logical transition" in low or "accomplish this goal" in low or "notes" in low:
        return "Expression of Ideas"
    if "closest in meaning" in low or "overall structure" in low or "function of the underlined" in low or "main purpose" in low:
        return "Craft and Structure"
    return "Information and Ideas"


def infer_math_domain(stem: str) -> str:
    low = stem.lower()
    if any(w in low for w in ["circle", "triangle", "angle", "radius", "diameter", "volume", "area", "perpendicular", "parallel", "sine", "cosine"]):
        return "Geometry and Trigonometry"
    if any(w in low for w in ["table", "graph", "survey", "mean", "median", "percent", "probability", "scatter", "data"]):
        return "Problem-Solving and Data Analysis"
    if any(w in low for w in ["quadratic", "parabola", "polynomial", "exponent", "function", "vertex"]):
        return "Advanced Math"
    return "Algebra"


def parse_choices_from_text(text: str) -> tuple[str, list[dict[str, str]]]:
    # Split body vs A) ... B) ... C) ... D) ...
    m = re.search(r"(?:^|\n)\s*A\)", text)
    if not m:
        return text.strip(), []
    body = text[: m.start()].strip()
    choices_part = text[m.start() :].strip()

    labels = ["A", "B", "C", "D"]
    choices: list[dict[str, str]] = []
    positions = []
    for lbl in labels:
        match = re.search(rf"(?:^|\s){lbl}\)", choices_part)
        if match:
            positions.append((lbl, match.start(), match.end()))

    for idx, (lbl, _, end_pos) in enumerate(positions):
        next_start = positions[idx + 1][1] if idx + 1 < len(positions) else len(choices_part)
        c_text = clean_text(choices_part[end_pos:next_start])
        choices.append({"label": lbl, "text": c_text or f"Option {lbl} (see figure)"})

    return body, choices


def parse_pdf():
    doc = pymupdf.open(PDF_PATH)
    questions = []
    q_counters: dict[tuple[int, int, str], int] = {}

    for pno in range(len(doc)):
        page = doc[pno]
        full_text = page.get_text("text")
        header_match = re.search(
            r"Test\s*(\d+)\s*[-–]\s*Module\s*(\d+)\s*[-–]\s*(Reading and Writing|Math)",
            full_text,
            re.IGNORECASE,
        )
        if not header_match:
            continue
        if "DIRECTIONS" in full_text and "27 QUESTIONS" in full_text:
            continue
        if "For multiple-choice questions, solve each problem" in full_text:
            continue

        test_num = int(header_match.group(1))
        mod_num = int(header_match.group(2))
        section = (
            "Reading and Writing"
            if "reading" in header_match.group(3).lower()
            else "Math"
        )

        # Collect blocks in left (x < 306) and right (x >= 306) columns
        raw_blocks = page.get_text("blocks")
        page_imgs = page.get_image_info(xrefs=True)
        page_drawings = page.get_drawings()
        underline_lines = [
            dr["rect"]
            for dr in page_drawings
            if dr["rect"].height <= 4 and dr["rect"].width >= 10 and 80 < dr["rect"].y0 < 710
        ]
        page_words = page.get_text("words") if underline_lines and section == "Reading and Writing" else []

        for col_idx, (x_min, x_max) in enumerate([(0, 306), (306, 612)]):
            col_blocks = []
            for b in raw_blocks:
                bx0, by0, bx1, by1, btext, *_ = b
                cx = (bx0 + bx1) / 2
                if not (x_min <= cx < x_max):
                    continue
                if by0 < 58 or by1 > 735:
                    continue
                txt = clean_text(btext)
                if not txt or "AMERICAN STUDY" in txt:
                    continue
                if re.fullmatch(r"\d{1,3}", txt) and by0 > 720:
                    continue

                if page_words and any(
                    ul.x1 >= bx0 and ul.x0 <= bx1 and ul.y0 >= by0 - 2 and ul.y0 <= by1 + 6
                    for ul in underline_lines
                ):
                    bwords = [
                        w for w in page_words
                        if w[0] >= bx0 - 2 and w[2] <= bx1 + 2 and w[1] >= by0 - 2 and w[3] <= by1 + 2
                    ]
                    if bwords:
                        bwords.sort(key=lambda w: (w[5], w[6], w[7]))
                        parts = []
                        in_u = False
                        last_line = None
                        for wx0, wy0, wx1, wy1, wtxt, bno, lno, wno in bwords:
                            wclean = clean_text(wtxt)
                            if not wclean:
                                continue
                            is_u = any(
                                -2.5 <= ul.y0 - wy1 <= 5.0 and min(wx1, ul.x1) - max(wx0, ul.x0) >= 3
                                for ul in underline_lines
                            )
                            if last_line is not None and lno != last_line:
                                parts.append("\n")
                            elif parts:
                                parts.append(" ")
                            if is_u and not in_u:
                                parts.append("<u>")
                                in_u = True
                            elif not is_u and in_u:
                                # Put closing tag before trailing space/newline
                                if parts and parts[-1] in (" ", "\n"):
                                    sep = parts.pop()
                                    parts.append("</u>")
                                    parts.append(sep)
                                else:
                                    parts.append("</u>")
                                in_u = False
                            parts.append(wclean)
                            last_line = lno
                        if in_u:
                            parts.append("</u>")
                        txt = clean_text("".join(parts))

                col_blocks.append((bx0, by0, bx1, by1, txt))

            col_blocks.sort(key=lambda b: b[1])
            if not col_blocks:
                continue

            # Segment column into questions by finding D) endings
            segments = []
            cur_blocks = []
            for blk in col_blocks:
                cur_blocks.append(blk)
                if re.search(r"(?:^|\n|\s)D\)", blk[4]):
                    # Check if next block is continuation of D) (e.g. wrapped line before next passage)
                    segments.append(cur_blocks)
                    cur_blocks = []
            if cur_blocks:
                # Merge trailing short D)-continuation into previous segment if it doesn't start a new question
                if (
                    segments
                    and len(cur_blocks) == 1
                    and len(cur_blocks[0][4]) < 120
                    and not any(re.search(r"(?:^|\n|\s)A\)", b[4]) for b in cur_blocks)
                    and section == "Reading and Writing"
                ):
                    segments[-1].extend(cur_blocks)
                else:
                    segments.append(cur_blocks)

            for seg_idx, seg in enumerate(segments):
                seg_text = "\n".join(b[4] for b in seg)
                if len(seg_text) < 20:
                    continue

                # Determine bounding box of this question in the column (including any figures above it)
                y_top = max(60, seg[0][1] - 12)
                if seg_idx > 0:
                    y_top = max(y_top, segments[seg_idx - 1][-1][3] + 4)
                elif section == "Math":
                    # Include figure/graph above the first question in Math column
                    y_top = 60
                y_bot = min(736, seg[-1][3] + 10)
                if seg_idx + 1 < len(segments):
                    # Don't bleed into next question text
                    y_bot = min(y_bot, segments[seg_idx + 1][0][1] - 4)

                # Check if any image or non-trivial drawing overlaps this question region
                has_visual = False
                fig_top = y_top
                for img_info in page_imgs:
                    ib = img_info["bbox"]
                    icx = (ib[0] + ib[2]) / 2
                    if x_min <= icx < x_max and ib[3] >= y_top - 160 and ib[1] <= y_bot:
                        # Ensure it doesn't belong to previous segment
                        if seg_idx == 0 or ib[1] >= segments[seg_idx - 1][-1][3]:
                            has_visual = True
                            fig_top = min(fig_top, max(60, ib[1] - 6))
                if not has_visual and section == "Math":
                    for dr in page_drawings:
                        rb = dr["rect"]
                        rcx = (rb.x0 + rb.x1) / 2
                        if (
                            x_min <= rcx < x_max
                            and (rb.width > 18 or rb.height > 18)
                            and rb.y1 >= y_top - 160
                            and rb.y0 <= y_bot
                        ):
                            if seg_idx == 0 or rb.y0 >= segments[seg_idx - 1][-1][3]:
                                has_visual = True
                                fig_top = min(fig_top, max(60, rb.y0 - 6))

                key = (test_num, mod_num, section)
                q_counters[key] = q_counters.get(key, 0) + 1
                q_num = q_counters[key]
                sec_slug = "rw" if section == "Reading and Writing" else "math"
                q_id = f"sat24-t{test_num}-m{mod_num}-{sec_slug}-q{q_num}"

                image_url = None
                if has_visual or section == "Math":
                    crop_rect = pymupdf.Rect(
                        max(40, x_min + 4),
                        fig_top,
                        min(572, x_max - 4),
                        y_bot,
                    )
                    if crop_rect.height > 20 and crop_rect.width > 40:
                        pix = page.get_pixmap(
                            matrix=pymupdf.Matrix(2, 2), clip=crop_rect
                        )
                        fname = f"{q_id}.png"
                        pix.save(os.path.join(FIG_DIR, fname))
                        image_url = f"/assets/sat-figures/{fname}"

                body, choices = parse_choices_from_text(seg_text)
                is_spr = len(choices) < 2
                if is_spr:
                    choices = []

                # Split passage vs stem for RW
                passage = None
                stem = body
                if section == "Reading and Writing":
                    q_mark_idx = body.rfind("Which choice")
                    if q_mark_idx == -1:
                        q_mark_idx = body.rfind("Based on the text")
                    if q_mark_idx > 40:
                        passage = body[:q_mark_idx].strip()
                        stem = body[q_mark_idx:].strip()

                domain = (
                    infer_rw_domain(stem, passage or "")
                    if section == "Reading and Writing"
                    else infer_math_domain(stem)
                )
                difficulty = (
                    "Easy" if q_num <= 7 else ("Medium" if q_num <= 16 else "Hard")
                )

                questions.append(
                    {
                        "id": q_id,
                        "externalId": f"T{test_num}M{mod_num}-{q_num}",
                        "assessment": f"SAT 2024 Practice Test {test_num}",
                        "section": section,
                        "domain": domain,
                        "skill": f"Test {test_num} · Module {mod_num}",
                        "difficulty": difficulty,
                        "format": "spr" if is_spr else "mcq",
                        "passage": passage,
                        "imageUrl": image_url,
                        "imageAlt": f"SAT Test {test_num} Module {mod_num} Q{q_num} Figure"
                        if image_url
                        else None,
                        "stem": stem or f"See figure for Test {test_num} Module {mod_num} Question {q_num}.",
                        "choices": choices,
                        "correctAnswer": "A" if not is_spr else "0",
                        "rationale": f"Imported from 2024 Digital SAT Practice Test {test_num}, Module {mod_num} ({section}).",
                        "source": "imported",
                        "importedAt": "2026-12-04T00:00:00.000Z",
                    }
                )

    return questions


def upload_to_supabase(questions: list[dict]):
    env = load_env(ENV_PATH)
    url = env.get("NEXT_PUBLIC_SUPABASE_URL")
    key = env.get("SUPABASE_SERVICE_ROLE_KEY")
    if not url or not key:
        print("Missing Supabase env vars in .env.local")
        return

    endpoint = f"{url}/rest/v1/sat_questions?on_conflict=id"
    headers = {
        "apikey": key,
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates",
    }

    batch_size = 50
    uploaded = 0
    for i in range(0, len(questions), batch_size):
        batch = questions[i : i + batch_size]
        rows = [
            {
                "id": q["id"],
                "external_id": q["externalId"],
                "section": q["section"],
                "domain": q["domain"],
                "difficulty": q["difficulty"],
                "source": "imported",
                "payload": q,
            }
            for q in batch
        ]
        req = urllib.request.Request(
            endpoint,
            data=json.dumps(rows).encode("utf-8"),
            headers=headers,
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                if resp.status in (200, 201, 204):
                    uploaded += len(batch)
        except urllib.error.HTTPError as e:
            print("Supabase HTTP error:", e.code, e.read().decode("utf-8", errors="ignore"))
            break
    print(f"Uploaded {uploaded} / {len(questions)} questions to Supabase sat_questions.")


if __name__ == "__main__":
    qs = parse_pdf()
    print(f"Parsed {len(qs)} total questions from {PDF_PATH}")
    rw_cnt = sum(1 for q in qs if q["section"] == "Reading and Writing")
    math_cnt = sum(1 for q in qs if q["section"] == "Math")
    img_cnt = sum(1 for q in qs if q.get("imageUrl"))
    print(f"  RW: {rw_cnt}, Math: {math_cnt}, With Figure PNG: {img_cnt}")
    upload_to_supabase(qs)
