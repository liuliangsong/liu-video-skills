"""Broadcast speech enhancement via DeepFilterNet3 (48kHz GPU/CPU) with FFmpeg fallback."""

from __future__ import annotations

import argparse
import dataclasses
import subprocess
import sys
import tempfile
import types
from pathlib import Path


def install_torchaudio_backend_shim() -> None:
    """Provide torchaudio.backend.common.AudioMetaData shim for torchaudio >= 2.9."""
    import torchaudio

    if hasattr(torchaudio, "backend"):
        return

    @dataclasses.dataclass
    class AudioMetaData:  # noqa: D401 - mirrors legacy torchaudio struct
        sample_rate: int = 48000
        num_frames: int = 0
        num_channels: int = 1
        bits_per_sample: int = 16
        encoding: str = "PCM_S"

    backend_mod = types.ModuleType("torchaudio.backend")
    common_mod = types.ModuleType("torchaudio.backend.common")
    common_mod.AudioMetaData = AudioMetaData
    backend_mod.common = common_mod
    torchaudio.backend = backend_mod
    sys.modules["torchaudio.backend"] = backend_mod
    sys.modules["torchaudio.backend.common"] = common_mod


def decode_to_48k_mono_wav(input_path: Path, wav_path: Path) -> None:
    """Decode any audio/video container to 48kHz mono PCM s16le WAV via FFmpeg."""
    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(input_path),
        "-vn",
        "-ar",
        "48000",
        "-ac",
        "1",
        "-c:a",
        "pcm_s16le",
        str(wav_path),
    ]
    subprocess.run(cmd, check=True, capture_output=True, text=True, encoding="utf-8")


def enhance_with_deepfilter(src_wav: Path, dst_wav: Path) -> None:
    """Run DeepFilterNet3 neural speech enhancement on a 48kHz mono WAV."""
    import numpy as np
    import soundfile as sf
    import torch

    install_torchaudio_backend_shim()
    from df.enhance import enhance, init_df

    audio_np, sr = sf.read(str(src_wav), dtype="float32")
    if audio_np.ndim > 1:
        audio_np = np.mean(audio_np, axis=1)
    if sr != 48000:
        raise ValueError(f"Expected 48000 Hz audio for DeepFilterNet3, got {sr} Hz")

    model, df_state, _ = init_df()
    audio_tensor = torch.from_numpy(np.ascontiguousarray(audio_np)).unsqueeze(0)
    enhanced = enhance(model, df_state, audio_tensor)
    enhanced_np = enhanced.squeeze(0).detach().cpu().numpy().astype(np.float32)
    sf.write(str(dst_wav), enhanced_np, 48000, subtype="PCM_16")


def broadcast_polish_ffmpeg(src_wav: Path, out_wav: Path, denoise_fallback: bool = False) -> None:
    """Apply broadcast vocal presence, compression, and -14 LUFS loudness normalization."""
    filters = ["highpass=f=75"]
    if denoise_fallback:
        filters.append("afftdn=nf=-25")
    filters.append("acompressor=threshold=-18dB:ratio=2.5:attack=15:release=120")
    filters.append("loudnorm=I=-14:TP=-1.5:LRA=11")
    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(src_wav),
        "-af",
        ",".join(filters),
        "-ar",
        "48000",
        "-ac",
        "1",
        "-c:a",
        "pcm_s16le",
        str(out_wav),
    ]
    subprocess.run(cmd, check=True, capture_output=True, text=True, encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description="Enhance voiceover audio with DeepFilterNet3.")
    parser.add_argument("--input", required=True, help="Raw input audio/video path")
    parser.add_argument("--output", required=True, help="Output enhanced 48kHz mono WAV path")
    parser.add_argument(
        "--engine",
        default="auto",
        choices=["auto", "deepfilter", "ffmpeg"],
        help="Enhancement backend (auto uses DeepFilterNet3 with FFmpeg fallback)",
    )
    args = parser.parse_args()

    in_path = Path(args.input).resolve()
    out_path = Path(args.output).resolve()
    out_path.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory(prefix="vg_enhance_") as tmp:
        tmp_dir = Path(tmp)
        raw_48k = tmp_dir / "raw_48k.wav"
        df_wav = tmp_dir / "df_48k.wav"
        decode_to_48k_mono_wav(in_path, raw_48k)

        used_engine = "ffmpeg"
        if args.engine in ("auto", "deepfilter"):
            try:
                enhance_with_deepfilter(raw_48k, df_wav)
                used_engine = "deepfilternet3"
            except Exception as exc:
                if args.engine == "deepfilter":
                    raise
                print(f"[enhance_audio] DeepFilterNet3 unavailable ({exc}); falling back to FFmpeg.")

        if used_engine == "deepfilternet3":
            broadcast_polish_ffmpeg(df_wav, out_path, denoise_fallback=False)
        else:
            broadcast_polish_ffmpeg(raw_48k, out_path, denoise_fallback=True)

    print(f"Enhanced voiceover ({used_engine}) -> {out_path}")


if __name__ == "__main__":
    main()
