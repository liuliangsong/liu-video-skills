"""Resolve word-level voiceover anchors (`atWord` / `triggerWord`) to exact seconds."""

from __future__ import annotations

import argparse
import copy
import json
from pathlib import Path
from typing import Any


def find_word_timestamp(
    keyword: str,
    captions: list[dict[str, Any]],
    scene_start: float,
    scene_end: float,
) -> float | None:
    """Find the spoken startSec of `keyword` inside captions overlapping [scene_start, scene_end]."""
    kw = (keyword or "").strip().lower()
    if not kw:
        return None

    def scan(cands: list[dict[str, Any]]) -> float | None:
        for cap in cands:
            words = cap.get("words") or []
            if words:
                joined = ""
                offsets: list[tuple[int, int, float]] = []
                for w in words:
                    wt = str(w.get("word", "")).strip()
                    if not wt:
                        continue
                    s_idx = len(joined)
                    joined += wt.lower()
                    e_idx = len(joined)
                    offsets.append((s_idx, e_idx, float(w.get("startSec", cap["startSec"]))))
                pos = joined.find(kw)
                if pos != -1:
                    for s_i, e_i, w_sec in offsets:
                        if e_i > pos and s_i <= pos:
                            return w_sec

            cap_text = str(cap.get("text", "")).lower()
            pos = cap_text.find(kw)
            if pos != -1:
                c_start = float(cap["startSec"])
                c_end = float(cap["endSec"])
                ratio = pos / max(len(cap_text), 1)
                return round(c_start + (c_end - c_start) * ratio, 3)
        return None

    in_scene = [
        c for c in captions
        if float(c.get("endSec", 0)) >= scene_start - 0.1 and float(c.get("startSec", 0)) <= scene_end + 0.1
    ]
    hit = scan(in_scene)
    if hit is not None:
        return hit
    return scan(captions)


def resolve_storyboard_anchors(storyboard: dict[str, Any], captions: list[dict[str, Any]]) -> dict[str, Any]:
    """Return a deep copy of storyboard with `atWord`/`triggerWord` converted to exact timestamps."""
    data = copy.deepcopy(storyboard)
    root = data["data"] if "data" in data and isinstance(data["data"], dict) else data
    caps = captions or root.get("captions", [])

    def apply_cue_list(
        items: list[dict[str, Any]] | None,
        s_start: float,
        s_end: float,
        key_word: str = "atWord",
        key_sec: str = "atSec",
        offset_key: str = "offsetSec",
    ) -> None:
        if not items:
            return
        for item in items:
            word = item.get(key_word)
            if word:
                hit = find_word_timestamp(str(word), caps, s_start, s_end)
                if hit is not None:
                    offset = float(item.get(offset_key, 0.0))
                    item[key_sec] = round(max(s_start, min(s_end - 0.15, hit + offset)), 3)

    for sc in root.get("scenes", []):
        s_start = float(sc.get("startSec", 0.0))
        s_end = float(sc.get("endSec", s_start + 3.0))

        apply_cue_list(sc.get("callouts"), s_start, s_end)
        apply_cue_list(sc.get("imageCallouts"), s_start, s_end)
        apply_cue_list(sc.get("cameraCues"), s_start, s_end)
        apply_cue_list(sc.get("semanticFx"), s_start, s_end)
        apply_cue_list(
            sc.get("semanticFx"),
            s_start,
            s_end,
            key_word="clearAtWord",
            key_sec="clearAtSec",
            offset_key="clearOffsetSec",
        )

        strips = sc.get("logoStrips") or []
        apply_cue_list(strips, s_start, s_end)
        for st in strips:
            apply_cue_list(st.get("items"), s_start, s_end)

        props = sc.get("props") or {}
        apply_cue_list(props.get("focusCues"), s_start, s_end)
        apply_cue_list(props.get("chips"), s_start, s_end, key_word="triggerWord", key_sec="triggerSec")
        apply_cue_list(props.get("docs"), s_start, s_end, key_word="focusAtWord", key_sec="focusAtSec")
        apply_cue_list(props.get("nodes"), s_start, s_end)
        apply_cue_list(props.get("underlinePhrases"), s_start, s_end)

    return data


def main() -> None:
    parser = argparse.ArgumentParser(description="Resolve spoken `atWord` cues to exact timestamps.")
    parser.add_argument("--storyboard", required=True, help="Input storyboard / render_props JSON")
    parser.add_argument("--captions", required=True, help="Input aligned_captions.json with words[]")
    parser.add_argument("--out", required=True, help="Output storyboard JSON path")
    args = parser.parse_args()

    sb = json.loads(Path(args.storyboard).resolve().read_text(encoding="utf-8-sig"))
    cap_payload = json.loads(Path(args.captions).resolve().read_text(encoding="utf-8-sig"))
    caps = cap_payload.get("captions", cap_payload if isinstance(cap_payload, list) else [])

    resolved = resolve_storyboard_anchors(sb, caps)
    out_path = Path(args.out).resolve()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(resolved, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Resolved voice anchors -> {out_path}")


if __name__ == "__main__":
    main()
