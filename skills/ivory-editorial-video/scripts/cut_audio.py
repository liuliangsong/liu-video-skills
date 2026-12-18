"""Smart voiceover splicer: cleans audio, removes retakes/silences via EDL, and remaps captions."""

from __future__ import annotations

import argparse
import difflib
import json
import re
import subprocess
from pathlib import Path
from typing import Any


TOKEN_RE = re.compile(r"[A-Za-z0-9_.+#-]+|[\u4e00-\u9fff]|[^\s]")
PUNCT_ONLY_RE = re.compile(r"^[，。！？、；：,.!?;:「」『』“”\"'()（）《》【】—…]+$")


def _expand_raw_words(raw_words: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Expand multi-character CJK ASR tokens into per-character timings for clean alignment."""
    expanded: list[dict[str, Any]] = []
    for w in raw_words:
        txt = str(w.get("word", "")).strip()
        if not txt:
            continue
        s = float(w.get("start", 0.0))
        e = max(s + 0.02, float(w.get("end", s + 0.05)))
        sub_toks = TOKEN_RE.findall(txt)
        spoken_subs = [t for t in sub_toks if not PUNCT_ONLY_RE.match(t)]
        if len(spoken_subs) <= 1:
            if spoken_subs:
                expanded.append({"word": spoken_subs[0], "start": s, "end": e})
            continue
        # Only expand multi-char CJK or mixed CJK+ASCII sub-tokens proportionally
        weights = [max(1.0, len(t) * 0.55) if re.match(r"^[A-Za-z0-9_.+#-]+$", t) else 1.0 for t in spoken_subs]
        total_w = sum(weights) or 1.0
        cur = s
        span = e - s
        for t, wt in zip(spoken_subs, weights):
            dur = span * (wt / total_w)
            nxt = min(e, cur + dur)
            expanded.append({"word": t, "start": cur, "end": max(cur + 0.015, nxt)})
            cur = nxt
    return expanded


def _proportional_span(tokens: list[str], start_sec: float, end_sec: float) -> list[dict[str, Any]]:
    """Distribute time interval proportionally across tokens."""
    if not tokens:
        return []
    span = max(0.03 * len(tokens), end_sec - start_sec)
    weights = [max(1.0, len(t) * 0.55) if re.match(r"^[A-Za-z0-9_.+#-]+$", t) else 1.0 for t in tokens]
    total_w = sum(weights) or 1.0
    out: list[dict[str, Any]] = []
    cur = start_sec
    for tok, wt in zip(tokens, weights):
        dur = span * (wt / total_w)
        nxt = min(max(end_sec, start_sec + span), cur + dur)
        out.append({"word": tok, "start": cur, "end": max(cur + 0.015, nxt)})
        cur = nxt
    return out


def align_words_to_display_text(
    display_text: str,
    raw_words: list[dict[str, Any]],
    start_sec: float,
    end_sec: float,
) -> list[dict[str, Any]]:
    """Align ASR word timings onto the corrected display text via SequenceMatcher."""
    all_disp = TOKEN_RE.findall(display_text or "")
    if not all_disp:
        return []

    disp_spoken_indices = [idx for idx, t in enumerate(all_disp) if not PUNCT_ONLY_RE.match(t)]
    disp_spoken = [all_disp[idx] for idx in disp_spoken_indices]
    expanded_raw = _expand_raw_words(raw_words)

    if not expanded_raw or not disp_spoken:
        return synthesize_word_timings(display_text, start_sec, end_sec)

    raw_norm = [w["word"].lower() for w in expanded_raw]
    disp_norm = [t.lower() for t in disp_spoken]
    matcher = difflib.SequenceMatcher(None, raw_norm, disp_norm, autojunk=False)

    aligned_spoken: list[dict[str, Any]] = [{"word": t, "start": start_sec, "end": start_sec} for t in disp_spoken]
    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag == "equal":
            for k in range(j2 - j1):
                rw = expanded_raw[i1 + k]
                aligned_spoken[j1 + k] = {"word": disp_spoken[j1 + k], "start": rw["start"], "end": rw["end"]}
        elif tag == "replace":
            s_span = expanded_raw[i1]["start"]
            e_span = expanded_raw[i2 - 1]["end"]
            chunk = _proportional_span(disp_spoken[j1:j2], s_span, e_span)
            for k, cw in enumerate(chunk):
                aligned_spoken[j1 + k] = cw
        elif tag == "insert":
            left_end = expanded_raw[i1 - 1]["end"] if i1 > 0 else start_sec
            right_start = expanded_raw[i1]["start"] if i1 < len(expanded_raw) else end_sec
            if right_start <= left_end + 0.02:
                right_start = min(end_sec, left_end + 0.08 * (j2 - j1))
            chunk = _proportional_span(disp_spoken[j1:j2], left_end, right_start)
            for k, cw in enumerate(chunk):
                aligned_spoken[j1 + k] = cw

    # Re-insert punctuation tokens cleanly right after their preceding spoken word
    spoken_map = {orig_idx: aligned_spoken[s_i] for s_i, orig_idx in enumerate(disp_spoken_indices)}
    final_words: list[dict[str, Any]] = []
    last_end = start_sec
    for orig_idx, tok in enumerate(all_disp):
        if orig_idx in spoken_map:
            item = spoken_map[orig_idx]
            s = max(start_sec, min(end_sec - 0.015, float(item["start"])))
            e = max(s + 0.015, min(end_sec, float(item["end"])))
            final_words.append({"word": tok, "start": round(s, 3), "end": round(e, 3)})
            last_end = e
        else:
            p_start = max(start_sec, last_end - 0.01)
            p_end = min(end_sec, p_start + 0.04)
            final_words.append({"word": tok, "start": round(p_start, 3), "end": round(max(p_start + 0.01, p_end), 3)})
    return final_words


def synthesize_word_timings(text: str, start_sec: float, end_sec: float) -> list[dict[str, Any]]:
    """Generate deterministic proportional word timings when raw ASR words are unavailable."""
    raw_tokens = TOKEN_RE.findall(text or "")
    if not raw_tokens:
        return []
    span = max(0.05, end_sec - start_sec)
    weights = [max(1.0, len(tok) * 0.55) if re.match(r"^[A-Za-z0-9_.+#-]+$", tok) else (0.25 if re.match(r"^[，。！？、；：,.!?;:]$", tok) else 1.0) for tok in raw_tokens]
    total_w = sum(weights) or 1.0
    words: list[dict[str, Any]] = []
    cursor = start_sec
    for tok, w in zip(raw_tokens, weights):
        dur = span * (w / total_w)
        w_end = min(end_sec, cursor + dur)
        words.append(
            {
                "word": tok,
                "start": round(cursor, 3),
                "end": round(max(cursor + 0.01, w_end), 3),
            }
        )
        cursor = w_end
    return words


def collect_words_in_interval(
    transcript: dict[str, Any] | None,
    start_sec: float,
    end_sec: float,
    fallback_text: str,
) -> list[dict[str, Any]]:
    """Collect word timings across all overlapping transcript segments, with deterministic fallback."""
    if transcript:
        hits: list[dict[str, Any]] = []
        for seg in transcript.get("segments", []):
            if float(seg.get("end", 0)) < start_sec - 0.05 or float(seg.get("start", 0)) > end_sec + 0.05:
                continue
            for w in seg.get("words") or []:
                ws = float(w.get("start", 0))
                we = float(w.get("end", 0))
                if we >= start_sec - 0.04 and ws <= end_sec + 0.04:
                    hits.append({"word": w["word"], "start": ws, "end": we})
        if hits:
            return hits
    return synthesize_word_timings(fallback_text, start_sec, end_sec)


def probe_duration(audio_path: Path) -> float:
    """Probe media duration in seconds using ffprobe."""
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        str(audio_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", check=True)
    return float(res.stdout.strip())


def resolve_keep_items(
    edl: dict[str, Any],
    transcript: dict[str, Any] | None,
    duration: float,
    pad_sec: float,
) -> list[dict[str, Any]]:
    """Resolve EDL keep intervals, apply padding, and prevent neighbor overlap."""
    seg_by_id: dict[int, dict[str, Any]] = {}
    if transcript:
        for seg in transcript.get("segments", []):
            seg_by_id[int(seg["id"])] = seg

    raw_items: list[dict[str, Any]] = []
    if "keep" in edl:
        for entry in edl["keep"]:
            if isinstance(entry, int):
                base = seg_by_id[entry]
                raw_items.append(dict(base))
            else:
                merged = dict(seg_by_id.get(entry.get("segment_id", -1), {}))
                merged.update(entry)
                raw_items.append(merged)
    elif "keep_segment_ids" in edl:
        for seg_id in edl["keep_segment_ids"]:
            raw_items.append(dict(seg_by_id[int(seg_id)]))
    else:
        raise ValueError("edl.json must contain either 'keep' or 'keep_segment_ids'.")

    resolved: list[dict[str, Any]] = []
    for item in raw_items:
        start = max(0.0, float(item["start"]) - pad_sec)
        end = min(duration, float(item["end"]) + pad_sec)
        if end <= start + 0.04:
            continue
        if resolved and start < resolved[-1]["end"]:
            mid = (resolved[-1]["raw_end"] + float(item["start"])) / 2.0
            resolved[-1]["end"] = max(resolved[-1]["start"] + 0.04, min(resolved[-1]["end"], mid))
            start = max(resolved[-1]["end"], start)
        if end <= start + 0.04:
            continue
        display_text = str(item.get("text", "")).strip()
        raw_words = list(item.get("words") or [])
        if not raw_words:
            raw_words = collect_words_in_interval(transcript, start, end, display_text)
        seg_words = (
            align_words_to_display_text(display_text, raw_words, start, end)
            if display_text
            else raw_words
        )
        resolved.append(
            {
                "start": round(start, 4),
                "end": round(end, 4),
                "raw_start": float(item["start"]),
                "raw_end": float(item["end"]),
                "text": display_text,
                "highlight": list(item.get("highlight", [])),
                "words": seg_words,
            }
        )
    return resolved


def build_ffmpeg_filter(
    segments: list[dict[str, Any]],
    crossfade_sec: float,
    denoise: bool,
) -> tuple[str, list[tuple[float, float]]]:
    """Build FFmpeg filter_complex string and compute exact output timeline bounds."""
    lines: list[str] = []
    if denoise:
        lines.append(
            "[0:a]highpass=f=75,afftdn=nf=-25,acompressor=threshold=-18dB:ratio=3:attack=15:release=120[clean]"
        )
        src_label = "clean"
    else:
        src_label = "0:a"

    n = len(segments)
    split_labels = "".join(f"[sp{i}]" for i in range(n))
    if n > 1:
        lines.append(f"[{src_label}]asplit={n}{split_labels}")
    else:
        lines.append(f"[{src_label}]anull[sp0]")

    for i, seg in enumerate(segments):
        lines.append(f"[sp{i}]atrim=start={seg['start']:.4f}:end={seg['end']:.4f},asetpts=PTS-STARTPTS[s{i}]")

    timeline: list[tuple[float, float]] = []
    first_dur = segments[0]["end"] - segments[0]["start"]
    timeline.append((0.0, first_dur))

    if n == 1:
        last_label = "s0"
    else:
        cur_label = "s0"
        for i in range(1, n):
            prev_start, prev_end = timeline[-1]
            prev_dur = prev_end - prev_start
            cur_dur = segments[i]["end"] - segments[i]["start"]
            cf = min(crossfade_sec, prev_dur * 0.35, cur_dur * 0.35)
            out_label = f"m{i}"
            if cf >= 0.005:
                lines.append(f"[{cur_label}][s{i}]acrossfade=d={cf:.4f}:c1=tri:c2=tri[{out_label}]")
                new_start = prev_end - cf
            else:
                lines.append(f"[{cur_label}][s{i}]concat=n=2:v=0:a=1[{out_label}]")
                new_start = prev_end
            timeline.append((new_start, new_start + cur_dur))
            cur_label = out_label
        last_label = cur_label

    if denoise:
        lines.append(f"[{last_label}]loudnorm=I=-14:TP=-1.5:LRA=11[aout]")
    else:
        lines.append(f"[{last_label}]anull[aout]")

    return ";".join(lines), timeline


def main() -> None:
    parser = argparse.ArgumentParser(description="Cut and stitch voiceover audio from EDL.")
    parser.add_argument("--input", required=True, help="Raw input audio/video path")
    parser.add_argument("--edl", required=True, help="Path to edl.json")
    parser.add_argument("--transcript", default=None, help="Optional transcript.json for word timestamps")
    parser.add_argument("--output-audio", required=True, help="Output clean WAV path")
    parser.add_argument("--output-captions", required=True, help="Output aligned captions JSON path")
    parser.add_argument("--crossfade-ms", type=float, default=20.0, help="Crossfade milliseconds at cuts")
    parser.add_argument("--pad-ms", type=float, default=60.0, help="Padding milliseconds around kept clips")
    parser.add_argument("--no-denoise", action="store_true", help="Disable denoise/loudnorm filter chain")
    args = parser.parse_args()

    input_path = Path(args.input).resolve()
    edl_path = Path(args.edl).resolve()
    out_audio = Path(args.output_audio).resolve()
    out_captions = Path(args.output_captions).resolve()
    out_audio.parent.mkdir(parents=True, exist_ok=True)
    out_captions.parent.mkdir(parents=True, exist_ok=True)

    edl = json.loads(edl_path.read_text(encoding="utf-8-sig"))
    transcript = (
        json.loads(Path(args.transcript).resolve().read_text(encoding="utf-8-sig"))
        if args.transcript
        else None
    )

    duration = probe_duration(input_path)
    segments = resolve_keep_items(edl, transcript, duration, args.pad_ms / 1000.0)
    if not segments:
        raise RuntimeError("No valid segments left after resolving EDL.")

    filter_complex, timeline = build_ffmpeg_filter(
        segments,
        crossfade_sec=args.crossfade_ms / 1000.0,
        denoise=not args.no_denoise,
    )

    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(input_path),
        "-filter_complex",
        filter_complex,
        "-map",
        "[aout]",
        "-ar",
        "48000",
        "-ac",
        "1",
        "-c:a",
        "pcm_s16le",
        str(out_audio),
    ]
    subprocess.run(cmd, check=True, capture_output=True, text=True, encoding="utf-8")

    final_duration = probe_duration(out_audio)
    captions: list[dict[str, Any]] = []
    for seg, (out_start, out_end) in zip(segments, timeline):
        offset = out_start - seg["start"]
        mapped_words = [
            {
                "word": w["word"],
                "startSec": round(max(out_start, float(w["start"]) + offset), 3),
                "endSec": round(min(out_end, float(w["end"]) + offset), 3),
            }
            for w in seg.get("words", [])
            if float(w["end"]) >= seg["start"] and float(w["start"]) <= seg["end"]
        ]
        captions.append(
            {
                "startSec": round(out_start, 3),
                "endSec": round(out_end, 3),
                "text": seg["text"],
                "highlight": seg["highlight"],
                "words": mapped_words,
            }
        )

    payload = {
        "audioPath": str(out_audio),
        "durationSec": round(final_duration, 3),
        "captions": captions,
    }
    out_captions.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Spliced {len(captions)} segments -> {out_audio} ({final_duration:.2f}s)")


if __name__ == "__main__":
    main()
