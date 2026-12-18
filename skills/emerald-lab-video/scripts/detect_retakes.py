"""Automatic retake, filler, verbal delete-cue, and dead-air detector for voiceover transcripts."""

from __future__ import annotations

import argparse
import json
import re
from difflib import SequenceMatcher
from pathlib import Path
from typing import Any


FILLER_WORDS = {
    "那个", "就是", "然后", "呃", "嗯", "啊", "哦", "哎", "唉", "这个", "对", "好",
    "就是说", "那什么", "算了", "重来", "重说", "等一下", "稍等", "抱歉", "ok",
}
DELETE_CUE_RE = re.compile(r"(这句话删|删掉这句|这句删|删[了掉]|重说一遍|重来一遍|不要这句)")
CLAUSE_END_RE = re.compile(r"[。！？!?]+")
PUNCT_RE = re.compile(r"[\s，。！？、；：“”‘’\"',.!?;:()（）\[\]【】—-]+")
TECH_WORD_RE = re.compile(r"[A-Za-z][A-Za-z0-9_.+-]{1,}")


def normalize_text(text: str) -> str:
    """Strip punctuation and whitespace for fuzzy retake matching."""
    return PUNCT_RE.sub("", (text or "")).lower()


def is_filler_only(norm: str) -> bool:
    """Return True if normalized text consists solely of hesitation/filler tokens."""
    if not norm:
        return True
    stripped = norm
    for fw in sorted(FILLER_WORDS, key=len, reverse=True):
        stripped = stripped.replace(fw, "")
    return len(stripped) <= 1


def extract_highlights(text: str) -> list[str]:
    """Suggest up to 2 salient highlight phrases/terms per spoken sentence."""
    hits: list[str] = []
    for m in TECH_WORD_RE.findall(text or ""):
        if m not in hits and len(hits) < 2:
            hits.append(m)
    return hits


def split_segments_into_clauses(segments: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Split multi-sentence Whisper segments into timed clause units using word timestamps."""
    clauses: list[dict[str, Any]] = []
    cid = 0
    for seg in segments:
        words = seg.get("words") or []
        seg_start = float(seg.get("start", 0.0))
        seg_end = float(seg.get("end", seg_start))
        if not words:
            clauses.append(
                {
                    "id": cid,
                    "parent_id": seg.get("id", cid),
                    "start": seg_start,
                    "end": seg_end,
                    "text": str(seg.get("text", "")).strip(),
                    "words": [],
                }
            )
            cid += 1
            continue

        buf_words: list[dict[str, Any]] = []
        buf_text = ""
        for w in words:
            wt = str(w.get("word", ""))
            buf_words.append(w)
            buf_text += wt
            if CLAUSE_END_RE.search(wt):
                c_start = float(buf_words[0].get("start", seg_start))
                c_end = float(buf_words[-1].get("end", seg_end))
                clean = buf_text.strip(" ,，。")
                if clean:
                    clauses.append(
                        {
                            "id": cid,
                            "parent_id": seg.get("id", cid),
                            "start": round(c_start, 3),
                            "end": round(max(c_start + 0.05, c_end), 3),
                            "text": buf_text.strip(),
                            "words": list(buf_words),
                        }
                    )
                    cid += 1
                buf_words = []
                buf_text = ""
        if buf_words:
            c_start = float(buf_words[0].get("start", seg_start))
            c_end = float(buf_words[-1].get("end", seg_end))
            if buf_text.strip(" ,，。"):
                clauses.append(
                    {
                        "id": cid,
                        "parent_id": seg.get("id", cid),
                        "start": round(c_start, 3),
                        "end": round(max(c_start + 0.05, c_end), 3),
                        "text": buf_text.strip(),
                        "words": list(buf_words),
                    }
                )
                cid += 1
    return clauses


def analyze_transcript(
    transcript: dict[str, Any],
    similarity_threshold: float = 0.48,
    max_lookahead: int = 3,
    min_blip_sec: float = 0.35,
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    """Analyze transcript clauses and recommend keep vs drop decisions."""
    raw_segments = list(transcript.get("segments", []))
    segments = split_segments_into_clauses(raw_segments)
    n = len(segments)
    decisions: list[dict[str, Any]] = []

    norms = [normalize_text(str(s.get("text", ""))) for s in segments]

    for idx, seg in enumerate(segments):
        norm = norms[idx]
        start = float(seg.get("start", 0.0))
        end = float(seg.get("end", start))
        dur = max(0.0, end - start)
        raw_text = str(seg.get("text", "")).strip()

        action = "keep"
        reason = "clean"
        replaced_by: int | None = None

        if DELETE_CUE_RE.search(raw_text):
            action = "drop_delete_cue"
            reason = "包含口头删除指令（如“删掉/重说”）"
        elif is_filler_only(norm):
            action = "drop_filler"
            reason = "仅包含口癖/语气词"
        elif dur < min_blip_sec and len(norm) <= 2 and not re.search(r"[a-z0-9]", norm):
            action = "drop_blip"
            reason = f"极短气口杂音 ({dur:.2f}s)"
        else:
            for nxt in range(idx + 1, min(n, idx + 1 + max_lookahead)):
                nxt_raw = str(segments[nxt].get("text", "")).strip()
                nxt_norm = norms[nxt]
                if not nxt_norm or is_filler_only(nxt_norm) or DELETE_CUE_RE.search(nxt_raw):
                    continue
                nxt_start = float(segments[nxt].get("start", end))
                if nxt_start - end > 12.0:
                    break

                sim = SequenceMatcher(None, norm, nxt_norm).ratio()
                lead_prefix = len(norm) >= 4 and len(nxt_norm) >= 4 and norm[:4] == nxt_norm[:4]
                false_start = len(norm) >= 3 and len(nxt_norm) > len(norm) and norm in nxt_norm

                if (sim >= similarity_threshold or lead_prefix or false_start) and len(nxt_norm) >= len(norm) * 0.72:
                    action = "drop_retake"
                    replaced_by = int(segments[nxt].get("id", nxt))
                    reason = f"疑似重说/卡壳（与 #{replaced_by} 相似度 {sim:.2f}，保留后一遍）"
                    break

        decisions.append(
            {
                "segment_id": int(seg.get("id", idx)),
                "start": round(start, 3),
                "end": round(end, 3),
                "duration": round(dur, 3),
                "text": raw_text,
                "action": action,
                "reason": reason,
                "replaced_by": replaced_by,
                "words": list(seg.get("words") or []),
            }
        )

    keep_entries = [
        {
            "segment_id": d["segment_id"],
            "start": d["start"],
            "end": d["end"],
            "text": d["text"],
            "highlight": extract_highlights(d["text"]),
            "words": d["words"],
        }
        for d in decisions
        if d["action"] == "keep"
    ]

    edl = {
        "source": transcript.get("source", ""),
        "keep": keep_entries,
        "summary": {
            "total_segments": len(decisions),
            "kept_segments": len(keep_entries),
            "dropped_segments": len(decisions) - len(keep_entries),
        },
    }
    return edl, decisions


def format_report_md(decisions: list[dict[str, Any]], edl: dict[str, Any]) -> str:
    """Format a human/agent-reviewable markdown retake audit report."""
    s = edl["summary"]
    lines = [
        "# 口播自动重说/口癖/废遍检测报告",
        "",
        f"- 细分子句总数：{s['total_segments']} · **保留：{s['kept_segments']}** · **建议剔除：{s['dropped_segments']}**",
        "",
        "## 建议剔除清单",
        "",
        "| ID | 时间区间 | 状态 | 原因 | 原文 |",
        "| :-: | :-: | :-: | :--- | :--- |",
    ]
    for d in decisions:
        if d["action"] == "keep":
            continue
        lines.append(
            f"| #{d['segment_id']} | {d['start']:.2f}s–{d['end']:.2f}s | `{d['action']}` | {d['reason']} | {d['text']} |"
        )
    lines.extend(["", "## 保留分段概览", ""])
    for d in decisions:
        if d["action"] == "keep":
            lines.append(f"- `#{d['segment_id']}` [{d['start']:.2f}s–{d['end']:.2f}s]: {d['text']}")
    return "\n".join(lines) + "\n"


def main() -> None:
    parser = argparse.ArgumentParser(description="Auto-detect retakes and fillers in transcript.json.")
    parser.add_argument("--transcript", required=True, help="Path to Whisper/FunASR transcript.json")
    parser.add_argument("--out-edl", required=True, help="Output suggested edl.json path")
    parser.add_argument("--out-report", default=None, help="Optional Markdown audit report path")
    parser.add_argument("--similarity", type=float, default=0.48, help="SequenceMatcher threshold for retakes")
    args = parser.parse_args()

    transcript_path = Path(args.transcript).resolve()
    transcript = json.loads(transcript_path.read_text(encoding="utf-8-sig"))
    edl, decisions = analyze_transcript(transcript, similarity_threshold=args.similarity)

    out_edl = Path(args.out_edl).resolve()
    out_edl.parent.mkdir(parents=True, exist_ok=True)
    out_edl.write_text(json.dumps(edl, ensure_ascii=False, indent=2), encoding="utf-8")

    if args.out_report:
        out_report = Path(args.out_report).resolve()
        out_report.parent.mkdir(parents=True, exist_ok=True)
        out_report.write_text(format_report_md(decisions, edl), encoding="utf-8")

    s = edl["summary"]
    print(f"Analyzed {s['total_segments']} clauses -> keep {s['kept_segments']}, drop {s['dropped_segments']} ({out_edl})")


if __name__ == "__main__":
    main()
