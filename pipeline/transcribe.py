"""GPU-accelerated voiceover transcription using FunASR Paraformer-zh (Chinese primary) or faster-whisper."""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
from pathlib import Path
from typing import Any

WORD_TOKEN_RE = re.compile(r"[A-Za-z0-9_.+#-]+|[\u4e00-\u9fff]")
FULL_TOKEN_RE = re.compile(r"[A-Za-z0-9_.+#-]+|[\u4e00-\u9fff]|[^\s]")


def register_nvidia_dll_dirs() -> None:
    """Register pip-installed NVIDIA cuBLAS/cuDNN bin directories on Windows."""
    if os.name != "nt":
        return
    venv_site = Path(sys.prefix) / "Lib" / "site-packages" / "nvidia"
    if not venv_site.exists():
        return
    for bin_dir in venv_site.glob("*/bin"):
        if bin_dir.is_dir():
            os.add_dll_directory(str(bin_dir))
            os.environ["PATH"] = f"{bin_dir};{os.environ.get('PATH', '')}"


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


def format_ts(sec: float) -> str:
    """Format seconds as MM:SS.cc."""
    mins = int(sec // 60)
    rem = sec - mins * 60
    return f"{mins:02d}:{rem:05.2f}"


def resolve_runtime_device(device: str, compute_type: str) -> tuple[str, str]:
    """Auto-select CUDA float16 when available, otherwise fall back to CPU int8."""
    if device == "auto":
        try:
            import ctranslate2

            resolved_device = "cuda" if ctranslate2.get_cuda_device_count() > 0 else "cpu"
        except Exception:
            resolved_device = "cpu"
    else:
        resolved_device = device

    if compute_type == "auto":
        resolved_compute = "float16" if resolved_device == "cuda" else "int8"
    else:
        resolved_compute = compute_type

    return resolved_device, resolved_compute


def map_sentence_timestamps_to_words(
    text: str,
    timestamps_ms: list[list[int]] | list[tuple[int, int]],
    sent_start_sec: float,
    sent_end_sec: float,
) -> list[dict[str, Any]]:
    """Map FunASR per-token [start_ms, end_ms] timestamps back onto display text tokens."""
    spoken_tokens = WORD_TOKEN_RE.findall(text or "")
    if not spoken_tokens:
        return []

    if timestamps_ms and len(timestamps_ms) == len(spoken_tokens):
        return [
            {
                "word": tok,
                "start": round(float(ts[0]) / 1000.0, 3),
                "end": round(max(float(ts[0]) / 1000.0 + 0.02, float(ts[1]) / 1000.0), 3),
                "probability": 1.0,
            }
            for tok, ts in zip(spoken_tokens, timestamps_ms)
        ]

    # Map proportionally when punctuation/merged subwords alter length slightly
    if timestamps_ms:
        words: list[dict[str, Any]] = []
        n_tok = len(spoken_tokens)
        n_ts = len(timestamps_ms)
        for idx, tok in enumerate(spoken_tokens):
            ts_idx = min(n_ts - 1, int(idx * n_ts / max(1, n_tok)))
            ts = timestamps_ms[ts_idx]
            s = float(ts[0]) / 1000.0
            e = max(s + 0.02, float(ts[1]) / 1000.0)
            words.append({"word": tok, "start": round(s, 3), "end": round(e, 3), "probability": 0.98})
        return words

    span = max(0.05, sent_end_sec - sent_start_sec)
    step = span / len(spoken_tokens)
    return [
        {
            "word": tok,
            "start": round(sent_start_sec + i * step, 3),
            "end": round(sent_start_sec + (i + 1) * step, 3),
            "probability": 0.95,
        }
        for i, tok in enumerate(spoken_tokens)
    ]


def transcribe_funasr(
    input_path: Path,
    device: str,
    hotwords: str,
) -> tuple[list[dict[str, Any]], str]:
    """Run FunASR Paraformer-zh + FSMN-VAD + CT-Punc with native CIF word timestamps."""
    import torch
    from funasr import AutoModel

    use_cuda = (device == "cuda") or (device == "auto" and torch.cuda.is_available())
    runtime_dev = "cuda:0" if use_cuda else "cpu"
    print(f"FunASR runtime: device={runtime_dev}, model=paraformer-zh+fsmn-vad+ct-punc")

    model = AutoModel(
        model="paraformer-zh",
        vad_model="fsmn-vad",
        punc_model="ct-punc",
        device=runtime_dev,
        disable_update=True,
    )
    gen_kwargs: dict[str, Any] = {
        "input": str(input_path),
        "batch_size_s": 300,
        "sentence_timestamp": True,
    }
    if hotwords.strip():
        gen_kwargs["hotword"] = hotwords.strip()

    res = model.generate(**gen_kwargs)
    if not res:
        return [], "funasr:paraformer-zh"

    item0 = res[0]
    sent_infos = item0.get("sentence_info") or []
    segments: list[dict[str, Any]] = []

    if sent_infos:
        for idx, s in enumerate(sent_infos):
            text = str(s.get("text", "")).strip()
            if not text:
                continue
            start_sec = round(float(s.get("start", 0)) / 1000.0, 3)
            end_sec = round(float(s.get("end", 0)) / 1000.0, 3)
            ts_list = s.get("timestamp") or []
            words = map_sentence_timestamps_to_words(text, ts_list, start_sec, end_sec)
            segments.append(
                {
                    "id": idx,
                    "start": start_sec,
                    "end": max(round(start_sec + 0.05, 3), end_sec),
                    "text": text,
                    "words": words,
                }
            )
    else:
        full_text = str(item0.get("text", "")).strip()
        ts_list = item0.get("timestamp") or []
        if full_text:
            s_sec = round(float(ts_list[0][0]) / 1000.0, 3) if ts_list else 0.0
            e_sec = round(float(ts_list[-1][1]) / 1000.0, 3) if ts_list else 0.5
            words = map_sentence_timestamps_to_words(full_text, ts_list, s_sec, e_sec)
            segments.append({"id": 0, "start": s_sec, "end": e_sec, "text": full_text, "words": words})

    return segments, "funasr:paraformer-zh"


def transcribe_whisper(
    input_path: Path,
    model_name: str,
    device: str,
    compute_type: str,
    prompt: str,
) -> tuple[list[dict[str, Any]], str, str]:
    """Run faster-whisper fallback transcription with DTW word timestamps."""
    from faster_whisper import WhisperModel

    resolved_device, resolved_compute = resolve_runtime_device(device, compute_type)
    print(f"Whisper runtime: device={resolved_device}, compute_type={resolved_compute}")

    model = WhisperModel(model_name, device=resolved_device, compute_type=resolved_compute)
    raw_segments, info = model.transcribe(
        str(input_path),
        language="zh",
        vad_filter=True,
        vad_parameters={"min_silence_duration_ms": 280, "speech_pad_ms": 80},
        word_timestamps=True,
        initial_prompt=prompt,
    )

    segments: list[dict[str, Any]] = []
    for idx, seg in enumerate(raw_segments):
        words = [
            {
                "word": w.word,
                "start": round(float(w.start), 3),
                "end": round(float(w.end), 3),
                "probability": round(float(w.probability), 3),
            }
            for w in (seg.words or [])
        ]
        segments.append(
            {
                "id": idx,
                "start": round(float(seg.start), 3),
                "end": round(float(seg.end), 3),
                "text": seg.text.strip(),
                "words": words,
            }
        )
    return segments, f"faster-whisper:{model_name}", info.language


def main() -> None:
    parser = argparse.ArgumentParser(description="Transcribe voiceover audio with word timestamps.")
    parser.add_argument("--input", required=True, help="Path to raw audio or video file")
    parser.add_argument("--output", required=True, help="Path to output transcript.json")
    parser.add_argument(
        "--engine",
        default="auto",
        choices=["auto", "funasr", "whisper"],
        help="ASR backend: auto prefers FunASR Paraformer-zh for Chinese and falls back to faster-whisper",
    )
    parser.add_argument("--model", default="large-v3-turbo", help="Whisper model name or local path")
    parser.add_argument("--device", default="auto", help="Inference device: auto, cuda, or cpu")
    parser.add_argument("--compute-type", default="auto", help="ctranslate2 compute type: auto, float16, or int8")
    parser.add_argument(
        "--hotwords",
        default="Codex WorkBuddy Claude GitHub Remotion ComfyUI OpenMotion VisionOS AI Agent",
        help="Space-separated domain hotwords for FunASR biasing",
    )
    parser.add_argument(
        "--prompt",
        default="以下是AI自媒体口播录音，包含Codex、WorkBuddy、Claude、GitHub、Agent、Remotion、ComfyUI、抖音、小红书、B站等中英文科技词汇，请使用简体中文输出标点。",
        help="Initial prompt for Whisper fallback",
    )
    args = parser.parse_args()

    register_nvidia_dll_dirs()
    input_path = Path(args.input).resolve()
    output_path = Path(args.output).resolve()
    output_path.parent.mkdir(parents=True, exist_ok=True)
    duration = probe_duration(input_path)

    segments: list[dict[str, Any]] = []
    used_model = ""
    language = "zh"

    if args.engine in ("auto", "funasr"):
        try:
            segments, used_model = transcribe_funasr(input_path, args.device, args.hotwords)
        except Exception as exc:
            if args.engine == "funasr":
                raise
            print(f"[transcribe] FunASR unavailable ({exc}); falling back to faster-whisper.")

    if not segments:
        segments, used_model, language = transcribe_whisper(
            input_path,
            args.model,
            args.device,
            args.compute_type,
            args.prompt,
        )

    readable_lines = [
        f"[{format_ts(item['start'])} - {format_ts(item['end'])}] #{item['id']}: {item['text']}"
        for item in segments
    ]
    payload = {
        "source": str(input_path),
        "duration": round(duration, 3),
        "language": language,
        "model": used_model,
        "segments": segments,
    }

    output_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    txt_path = output_path.with_suffix(".txt")
    txt_path.write_text("\n".join(readable_lines) + "\n", encoding="utf-8")
    print(f"Transcribed {len(segments)} segments via {used_model} ({duration:.2f}s) -> {output_path}")


if __name__ == "__main__":
    main()
