"""Local RTX 4060 ComfyUI client & auto-runner (Z-Image-Turbo GGUF + auto cutout)."""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.parse
import urllib.request
import uuid
from pathlib import Path
from typing import Any


THEME_PALETTES: dict[str, str] = {
    "linear-dark": "color palette harmony of deep obsidian #0A0B0F, electric cyan #38BDF8, and indigo glass",
    "apple-light": "color palette harmony of warm porcelain white #F5F5F7, clean titanium silver, and Klein blue #0066CC",
    "warm-graphite": "color palette harmony of warm matte charcoal #141413, cream highlights, and champagne amber #F59E0B",
    "ivory-editorial": "color palette harmony of Swiss ivory paper #FAF8F3, warm charcoal ink, and vermilion #E14D2A",
    "monochrome-vercel": "color palette harmony of pitch black #000000, pure crisp white, and signal red #EF4444",
    "vision-glass": "color palette harmony of airy porcelain white, soft periwinkle blue #EEF2F9, and luminous sapphire accents #2563EB",
    "emerald-lab": "color palette harmony of deep emerald charcoal #080D0B and luminous mint green #34D399",
    "editorial-paper": "color palette harmony of warm cream parchment #FBF7EE, natural honey oak wood, slate charcoal #334155, and burnt orange accents #EA580C",
}

STYLE_PRESETS: dict[str, str] = {
    "storybook-warm": (
        "Studio Ghibli inspired warm hand-painted watercolor and gouache editorial illustration, "
        "sunlit wooden architect studio interior, warm dappled morning light beams, delicate tactile ink outlines, "
        "cozy orderly desk workspace with notebooks, brass lamp, green potted plant, crisp painterly textures, "
        "strictly no animals, no cats, no anime characters, no people, no text, no watermark"
    ),
    "poster-editorial": (
        "Studio Ghibli inspired warm gouache sunlit interior scene, clean sunlit oak workbench with three glowing "
        "translucent amber glass blueprint trays and brass desk lamp in lower half, upper background shows serene sunlit "
        "cream studio wall with soft window light beams and small potted green plant, completely blank unlabelled surfaces, "
        "strictly no letters, no words, no animals, no cats, no people"
    ),
    "anime": (
        "high-craft modern Japanese anime editorial illustration, Makoto Shinkai inspired luminous atmospheric lighting, "
        "crisp clean cel-shaded linework, expressive anime character and detailed environment, rich translucent light rays, "
        "8k anime key visual, no text, no watermark"
    ),
    "realistic": (
        "cinematic photorealistic editorial photography, natural directional studio sunlight, 35mm lens shallow depth of field, "
        "authentic modern minimalist workspace lifestyle scene, crisp micro-textures, magazine editorial color grading, "
        "no text, no watermark"
    ),
}

THEME_ART_DIRECTIONS: dict[str, str] = {
    "linear-dark": (
        "dark obsidian space background #0A0B0F, electric cyan rim glow #38BDF8, "
        "translucent deep indigo glass geometry, minimal industrial design lighting"
    ),
    "apple-light": (
        "warm porcelain white studio #F5F5F7, Klein blue accent #0066CC, "
        "clean minimalist industrial hardware illustration, soft diffused shadows"
    ),
    "warm-graphite": (
        "warm matte charcoal studio #141413, champagne amber rim light #F59E0B, "
        "magazine editorial product photography, shallow depth of field"
    ),
    "ivory-editorial": (
        "Swiss ivory paper aesthetic #FAF8F3, vermilion ink accent #E14D2A, "
        "architectural editorial illustration, crisp lighting"
    ),
    "monochrome-vercel": (
        "pitch black #000000, razor sharp monochrome white contrast, "
        "signal red accent #EF4444, high-contrast minimalist geometric design"
    ),
    "vision-glass": (
        "spatial translucent frosted glass aesthetic, soft periwinkle studio #EEF2F9, "
        "sapphire crystal refraction #2563EB, airy porcelain white studio lighting"
    ),
    "emerald-lab": (
        "deep blueprint emerald #080D0B, mint neon accents #34D399, "
        "futuristic hardware research lab aesthetic, crisp dark backdrop"
    ),
    "editorial-paper": (
        "warm sunlit cream paper studio #FBF7EE, natural oak wood desk, "
        "clean dark slate wireframe instruments and burnt orange highlight #EA580C, crisp morning sunlight"
    ),
}

CUTOUT_OBJECT_DIRECTIONS: dict[str, str] = {
    "vision-glass": (
        "isolated centered single 3D translucent sapphire glass object, clean white seamless studio background #FFFFFF, "
        "soft specular rim highlight #2563EB, minimalist hardware industrial design, crisp silhouette, no text, no clutter"
    ),
    "apple-light": (
        "isolated centered single 3D anodized white and Klein blue ceramic glass object, "
        "clean pure white studio background #FFFFFF, soft studio key light, crisp silhouette, no text"
    ),
    "linear-dark": (
        "isolated centered single 3D obsidian and cyan luminous crystal object, "
        "clean uniform light gray studio background #E5E7EB, crisp edges, no text"
    ),
    "warm-graphite": (
        "isolated centered single 3D smoked amber glass and matte titanium object, "
        "clean pure white studio background #FFFFFF, warm rim glow #F59E0B, crisp edges, no text"
    ),
    "ivory-editorial": (
        "isolated centered single 3D matte ceramic and vermilion glass geometric object, "
        "clean pure white studio background #FFFFFF, crisp silhouette, no text"
    ),
    "monochrome-vercel": (
        "isolated centered single 3D brushed titanium and glass object with red LED accent, "
        "clean uniform white studio background #FFFFFF, crisp silhouette, no text"
    ),
    "emerald-lab": (
        "isolated centered single 3D frosted emerald crystal and dark metal module, "
        "clean uniform light gray studio background #E5E7EB, mint core glow #34D399, no text"
    ),
    "editorial-paper": (
        "isolated centered single tactile industrial matte cream ceramic and brass stationery instrument with burnt orange indicator, "
        "clean uniform pure white studio background #FFFFFF, soft studio shadow, crisp silhouette, no text"
    ),
}

DEFAULT_NEGATIVE = (
    "text, watermark, signature, blurry, low quality, pixelated, distorted hands, "
    "deformed face, messy clutter, fruit, jpeg artifacts"
)


def is_server_ready(base_url: str) -> bool:
    """Return True if ComfyUI HTTP API is reachable."""
    try:
        with urllib.request.urlopen(f"{base_url.rstrip('/')}/system_stats", timeout=2) as resp:
            return resp.status == 200
    except Exception:
        return False


def find_zimage_assets(comfy_dir: Path) -> tuple[str, str, str] | None:
    """Locate Z-Image-Turbo GGUF UNET, Qwen3-4B GGUF text encoder, and ae.safetensors VAE."""
    unet_dir = comfy_dir / "models" / "unet"
    diff_dir = comfy_dir / "models" / "diffusion_models"
    te_dir = comfy_dir / "models" / "text_encoders"
    clip_dir = comfy_dir / "models" / "clip"
    vae_dir = comfy_dir / "models" / "vae"

    unets = sorted(
        list(unet_dir.glob("*z_image*.gguf")) + list(diff_dir.glob("*z_image*.gguf")),
        key=lambda p: p.name.lower(),
    )
    clips = sorted(
        list(te_dir.glob("*Qwen3-4B*.gguf")) + list(clip_dir.glob("*Qwen3-4B*.gguf")),
        key=lambda p: p.name.lower(),
    )
    if not unets or not clips:
        return None

    vae_candidates = list(vae_dir.glob("ae.safetensors")) + list(vae_dir.rglob("ae.safetensors"))
    if not vae_candidates:
        return None
    vae_rel = str(vae_candidates[0].relative_to(vae_dir)).replace("\\", "/")
    return unets[0].name, clips[0].name, vae_rel


def find_checkpoint(comfy_dir: Path, explicit: str | None) -> str:
    """Resolve fallback checkpoint filename inside ComfyUI/models/checkpoints."""
    ckpt_dir = comfy_dir / "models" / "checkpoints"
    if explicit:
        return explicit
    files = sorted(list(ckpt_dir.glob("*.safetensors")) + list(ckpt_dir.glob("*.ckpt")))
    if not files:
        raise FileNotFoundError(f"No checkpoints found in {ckpt_dir}")
    return files[0].name


def build_zimage_turbo_gguf_workflow(
    unet_name: str,
    clip_name: str,
    vae_name: str,
    prompt: str,
    width: int,
    height: int,
    steps: int,
    cfg: float,
    seed: int,
) -> dict[str, Any]:
    """Build Z-Image-Turbo GGUF ComfyUI API prompt graph for 8GB VRAM GPUs."""
    # Align dimensions to multiples of 16 for 16-channel SD3/Flux VAE
    w = max(256, (width // 16) * 16)
    h = max(256, (height // 16) * 16)
    return {
        "1": {"class_type": "UnetLoaderGGUF", "inputs": {"unet_name": unet_name}},
        "2": {
            "class_type": "CLIPLoaderGGUF",
            "inputs": {"clip_name": clip_name, "type": "lumina2"},
        },
        "3": {"class_type": "VAELoader", "inputs": {"vae_name": vae_name}},
        "4": {"class_type": "CLIPTextEncode", "inputs": {"text": prompt, "clip": ["2", 0]}},
        "5": {"class_type": "ConditioningZeroOut", "inputs": {"conditioning": ["4", 0]}},
        "6": {
            "class_type": "EmptySD3LatentImage",
            "inputs": {"width": w, "height": h, "batch_size": 1},
        },
        "7": {
            "class_type": "KSampler",
            "inputs": {
                "seed": seed,
                "steps": steps,
                "cfg": cfg,
                "sampler_name": "euler",
                "scheduler": "simple",
                "denoise": 1.0,
                "model": ["1", 0],
                "positive": ["4", 0],
                "negative": ["5", 0],
                "latent_image": ["6", 0],
            },
        },
        "8": {"class_type": "VAEDecode", "inputs": {"samples": ["7", 0], "vae": ["3", 0]}},
        "9": {
            "class_type": "SaveImage",
            "inputs": {"filename_prefix": "liu_zimage_turbo", "images": ["8", 0]},
        },
    }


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
    """Build fallback standalone checkpoint ComfyUI API prompt graph."""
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
    style: str = "editorial",
    comfy_dir: Path = Path(r"E:\ComfyUI"),
    base_url: str = "http://127.0.0.1:8188",
    ckpt: str | None = None,
    width: int | None = None,
    height: int | None = None,
    steps: int | None = None,
    cfg: float | None = None,
    seed: int = 42,
    auto_start: bool = True,
    cutout: bool = False,
) -> Path:
    """Submit prompt to local ComfyUI (Z-Image-Turbo GGUF preferred) and optionally strip background."""
    proc: subprocess.Popen[bytes] | None = None
    zimage_assets = None if ckpt else find_zimage_assets(comfy_dir)
    if style == "cutout":
        cutout = True

    if width is None or height is None:
        w = 768 if cutout else 896
        h = 768 if cutout else 512
    else:
        w, h = width, height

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

        if cutout:
            art_dir = CUTOUT_OBJECT_DIRECTIONS.get(theme, CUTOUT_OBJECT_DIRECTIONS["vision-glass"])
        elif style in STYLE_PRESETS:
            palette = THEME_PALETTES.get(theme, THEME_PALETTES["vision-glass"])
            art_dir = f"{STYLE_PRESETS[style]}, {palette}"
        else:
            art_dir = THEME_ART_DIRECTIONS.get(theme, THEME_ART_DIRECTIONS["vision-glass"])
        full_prompt = f"{prompt}, {art_dir}"

        if zimage_assets:
            unet_name, clip_name, vae_name = zimage_assets
            wf = build_zimage_turbo_gguf_workflow(
                unet_name=unet_name,
                clip_name=clip_name,
                vae_name=vae_name,
                prompt=full_prompt,
                width=w,
                height=h,
                steps=steps if steps is not None else 8,
                cfg=cfg if cfg is not None else 1.0,
                seed=seed,
            )
        else:
            ckpt_name = find_checkpoint(comfy_dir, ckpt)
            wf = build_sdxl_turbo_workflow(
                ckpt_name=ckpt_name,
                prompt=full_prompt,
                negative=DEFAULT_NEGATIVE,
                width=w,
                height=h,
                steps=steps if steps is not None else 4,
                cfg=cfg if cfg is not None else 1.5,
                seed=seed,
            )

        client_id = str(uuid.uuid4())
        queued = post_json(f"{base_url.rstrip('/')}/prompt", {"prompt": wf, "client_id": client_id})
        prompt_id = queued["prompt_id"]

        deadline = time.time() + 240
        raw_out = out_path
        tmp_dir_obj: tempfile.TemporaryDirectory[str] | None = None
        if cutout:
            tmp_dir_obj = tempfile.TemporaryDirectory(prefix="vg_comfy_raw_")
            raw_out = Path(tmp_dir_obj.name) / "raw.png"

        try:
            while time.time() < deadline:
                hist = get_json(f"{base_url.rstrip('/')}/history/{prompt_id}")
                if prompt_id in hist:
                    outputs = hist[prompt_id].get("outputs", {})
                    images = outputs.get("9", {}).get("images", [])
                    if images:
                        download_output_image(base_url, images[0], raw_out)
                        if cutout:
                            sys.path.insert(0, str(Path(__file__).resolve().parent))
                            from remove_bg import remove_background

                            remove_background(raw_out, out_path, model_name="birefnet-general", trim=True)
                        return out_path
                time.sleep(0.8)
            raise TimeoutError(f"ComfyUI prompt {prompt_id} did not finish within 240s.")
        finally:
            if tmp_dir_obj is not None:
                tmp_dir_obj.cleanup()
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
    parser.add_argument(
        "--style",
        default="editorial",
        choices=["editorial", "storybook-warm", "poster-editorial", "anime", "realistic", "cutout"],
        help="Illustration art direction preset",
    )
    parser.add_argument("--comfy-dir", default=r"E:\ComfyUI")
    parser.add_argument("--url", default="http://127.0.0.1:8188")
    parser.add_argument("--ckpt", default=None)
    parser.add_argument("--width", type=int, default=None)
    parser.add_argument("--height", type=int, default=None)
    parser.add_argument("--steps", type=int, default=None)
    parser.add_argument("--cfg", type=float, default=None)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--no-auto-start", action="store_true")
    parser.add_argument("--cutout", action="store_true", help="Strip background into transparent RGBA PNG")
    args = parser.parse_args()

    out = generate_image(
        prompt=args.prompt,
        out_path=Path(args.out).resolve(),
        theme=args.theme,
        style=args.style,
        comfy_dir=Path(args.comfy_dir).resolve(),
        base_url=args.url,
        ckpt=args.ckpt,
        width=args.width,
        height=args.height,
        steps=args.steps,
        cfg=args.cfg,
        seed=args.seed,
        auto_start=not args.no_auto_start,
        cutout=args.cutout,
    )
    print(f"Generated ComfyUI illustration -> {out}")


if __name__ == "__main__":
    main()
