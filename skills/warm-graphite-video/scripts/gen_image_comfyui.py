"""Local RTX 4060 ComfyUI client & auto-runner for theme-matched editorial illustrations."""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from pathlib import Path
from typing import Any


THEME_ART_DIRECTIONS: dict[str, str] = {
    "linear-dark": "dark obsidian cosmos background #0A0B0F, electric cyan rim glow #38BDF8, deep indigo glass, minimal studio product photography",
    "apple-light": "pure warm porcelain white studio #F5F5F7, Klein blue accent #0066CC, clean minimalist Apple Keynote industrial illustration, soft shadows",
    "warm-graphite": "warm matte charcoal studio #141413, champagne amber rim light #F59E0B, magazine editorial photography, shallow depth of field",
    "ivory-editorial": "Swiss ivory paper texture #FAF8F3, vermilion ink accent #E14D2A, flat architectural vector-inspired editorial poster art",
    "monochrome-vercel": "pitch black #000000, razor sharp monochrome white contrast, signal red highlight #EF4444, high-contrast minimalist editorial art",
    "vision-glass": "Apple VisionOS pure-light frost glass, pastel periwinkle #EEF2F9, refractive crystal panels, sapphire glow #2563EB, airy soft studio light",
    "emerald-lab": "deep blueprint emerald #080D0B, mint neon lines #34D399, futuristic cyber hardware lab illustration, crisp dark backdrop",
}

DEFAULT_NEGATIVE = (
    "text, watermark, signature, blurry, low quality, pixelated, distorted hands, "
    "deformed face, messy clutter, oversaturated neon purple, jpeg artifacts"
)


def is_server_ready(base_url: str) -> bool:
    """Return True if ComfyUI HTTP API is reachable."""
    try:
        with urllib.request.urlopen(f"{base_url.rstrip('/')}/system_stats", timeout=2) as resp:
            return resp.status == 200
    except Exception:
        return False


def find_checkpoint(comfy_dir: Path, explicit: str | None) -> str:
    """Resolve checkpoint filename inside ComfyUI/models/checkpoints."""
    ckpt_dir = comfy_dir / "models" / "checkpoints"
    if explicit:
        return explicit
    files = sorted(list(ckpt_dir.glob("*.safetensors")) + list(ckpt_dir.glob("*.ckpt")))
    if not files:
        raise FileNotFoundError(f"No checkpoints found in {ckpt_dir}")
    return files[0].name


def build_sdxl_turbo_workflow(
    ckpt_name: str,
    prompt: str,
    negative: str,
    width: int,
    height: int,
    steps: int,
    cfg: float,
    seed: int,
) -> dict[str, Any]:
    """Build a standalone single-checkpoint ComfyUI API prompt graph."""
    return {
        "3": {
            "class_type": "KSampler",
            "inputs": {
                "seed": seed,
                "steps": steps,
                "cfg": cfg,
                "sampler_name": "euler_ancestral",
                "scheduler": "normal",
                "denoise": 1.0,
                "model": ["4", 0],
                "positive": ["6", 0],
                "negative": ["7", 0],
                "latent_image": ["5", 0],
            },
        },
        "4": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": ckpt_name}},
        "5": {
            "class_type": "EmptyLatentImage",
            "inputs": {"width": width, "height": height, "batch_size": 1},
        },
        "6": {"class_type": "CLIPTextEncode", "inputs": {"text": prompt, "clip": ["4", 1]}},
        "7": {"class_type": "CLIPTextEncode", "inputs": {"text": negative, "clip": ["4", 1]}},
        "8": {"class_type": "VAEDecode", "inputs": {"samples": ["3", 0], "vae": ["4", 2]}},
        "9": {
            "class_type": "SaveImage",
            "inputs": {"filename_prefix": "liu_video_skill", "images": ["8", 0]},
        },
    }


def post_json(url: str, payload: dict[str, Any]) -> dict[str, Any]:
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def get_json(url: str) -> dict[str, Any]:
    with urllib.request.urlopen(url, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def download_output_image(base_url: str, image_info: dict[str, str], out_path: Path) -> None:
    qs = urllib.parse.urlencode(
        {
            "filename": image_info["filename"],
            "subfolder": image_info.get("subfolder", ""),
            "type": image_info.get("type", "output"),
        }
    )
    url = f"{base_url.rstrip('/')}/view?{qs}"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(url, timeout=30) as resp:
        out_path.write_bytes(resp.read())


def generate_image(
    prompt: str,
    out_path: Path,
    theme: str = "vision-glass",
    comfy_dir: Path = Path(r"E:\ComfyUI"),
    base_url: str = "http://127.0.0.1:8188",
    ckpt: str | None = None,
    width: int = 896,
    height: int = 512,
    steps: int = 4,
    cfg: float = 1.5,
    seed: int = 42,
    auto_start: bool = True,
) -> Path:
    """Submit a generation prompt to local ComfyUI and save output image to `out_path`."""
    proc: subprocess.Popen[bytes] | None = None
    try:
        if not is_server_ready(base_url):
            if not auto_start:
                raise RuntimeError(f"ComfyUI server is not running at {base_url}")
            main_py = comfy_dir / "main.py"
            if not main_py.is_file():
                raise FileNotFoundError(f"ComfyUI not found at {main_py}")
            env = os.environ.copy()
            proc = subprocess.Popen(
                [sys.executable, str(main_py), "--listen", "127.0.0.1", "--port", "8188", "--lowvram"],
                cwd=str(comfy_dir),
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                env=env,
            )
            deadline = time.time() + 120
            while time.time() < deadline:
                if is_server_ready(base_url):
                    break
                if proc.poll() is not None:
                    raise RuntimeError(f"ComfyUI exited early with code {proc.returncode}")
                time.sleep(1.5)
            else:
                raise TimeoutError("Timed out waiting 120s for ComfyUI HTTP server.")

        art_dir = THEME_ART_DIRECTIONS.get(theme, THEME_ART_DIRECTIONS["vision-glass"])
        full_prompt = f"{prompt}, {art_dir}"
        ckpt_name = find_checkpoint(comfy_dir, ckpt)
        wf = build_sdxl_turbo_workflow(ckpt_name, full_prompt, DEFAULT_NEGATIVE, width, height, steps, cfg, seed)

        client_id = str(uuid.uuid4())
        queued = post_json(f"{base_url.rstrip('/')}/prompt", {"prompt": wf, "client_id": client_id})
        prompt_id = queued["prompt_id"]

        deadline = time.time() + 180
        while time.time() < deadline:
            hist = get_json(f"{base_url.rstrip('/')}/history/{prompt_id}")
            if prompt_id in hist:
                outputs = hist[prompt_id].get("outputs", {})
                images = outputs.get("9", {}).get("images", [])
                if images:
                    download_output_image(base_url, images[0], out_path)
                    return out_path
            time.sleep(0.8)
        raise TimeoutError(f"ComfyUI prompt {prompt_id} did not finish within 180s.")
    finally:
        if proc is not None and proc.poll() is None:
            proc.terminate()
            try:
                proc.wait(timeout=10)
            except subprocess.TimeoutExpired:
                proc.kill()


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate theme-matched illustration via local ComfyUI.")
    parser.add_argument("--prompt", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--theme", default="vision-glass")
    parser.add_argument("--comfy-dir", default=r"E:\ComfyUI")
    parser.add_argument("--url", default="http://127.0.0.1:8188")
    parser.add_argument("--ckpt", default=None)
    parser.add_argument("--width", type=int, default=896)
    parser.add_argument("--height", type=int, default=512)
    parser.add_argument("--steps", type=int, default=4)
    parser.add_argument("--cfg", type=float, default=1.5)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--no-auto-start", action="store_true")
    args = parser.parse_args()

    out = generate_image(
        prompt=args.prompt,
        out_path=Path(args.out).resolve(),
        theme=args.theme,
        comfy_dir=Path(args.comfy_dir).resolve(),
        base_url=args.url,
        ckpt=args.ckpt,
        width=args.width,
        height=args.height,
        steps=args.steps,
        cfg=args.cfg,
        seed=args.seed,
        auto_start=not args.no_auto_start,
    )
    print(f"Generated ComfyUI illustration -> {out}")


if __name__ == "__main__":
    main()
