"""Automatic transparent PNG foreground cutout via rembg (BiRefNet-general / fallback)."""

from __future__ import annotations

import argparse
from pathlib import Path


def crop_alpha_bounds(img: "Image.Image", padding_px: int = 12, alpha_thresh: int = 12) -> "Image.Image":
    """Crop transparent margins around foreground object while keeping balanced padding."""
    if img.mode != "RGBA":
        img = img.convert("RGBA")
    alpha = img.getchannel("A")
    mask = alpha.point(lambda p: 255 if p > alpha_thresh else 0)
    bbox = mask.getbbox()
    if not bbox:
        return img
    left = max(0, bbox[0] - padding_px)
    top = max(0, bbox[1] - padding_px)
    right = min(img.width, bbox[2] + padding_px)
    bottom = min(img.height, bbox[3] + padding_px)
    return img.crop((left, top, right, bottom))


def remove_background(
    input_path: Path,
    output_path: Path,
    model_name: str = "birefnet-general",
    trim: bool = True,
    padding_px: int = 14,
) -> Path:
    """Remove background from `input_path` and write RGBA cutout PNG to `output_path`."""
    from PIL import Image
    from rembg import new_session, remove

    candidates = [model_name]
    for fb in ("birefnet-general", "isnet-general-use", "u2net"):
        if fb not in candidates:
            candidates.append(fb)

    last_err: Exception | None = None
    session = None
    chosen = model_name
    for cand in candidates:
        try:
            session = new_session(cand)
            chosen = cand
            break
        except Exception as exc:
            last_err = exc
            print(f"[remove_bg] Model '{cand}' unavailable ({exc}); trying fallback...")

    if session is None:
        raise RuntimeError(f"Failed to initialize any rembg session: {last_err}")

    src_img = Image.open(input_path).convert("RGBA")
    out_img = remove(src_img, session=session)
    if not isinstance(out_img, Image.Image):
        from io import BytesIO

        out_img = Image.open(BytesIO(out_img)).convert("RGBA")

    if trim:
        out_img = crop_alpha_bounds(out_img, padding_px=padding_px)

    output_path.parent.mkdir(parents=True, exist_ok=True)
    out_img.save(output_path, format="PNG")
    print(f"Cutout saved ({chosen}, {out_img.width}x{out_img.height}) -> {output_path}")
    return output_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Remove image background into transparent PNG.")
    parser.add_argument("--input", required=True, help="Source image path")
    parser.add_argument("--output", required=True, help="Output RGBA PNG path")
    parser.add_argument("--model", default="birefnet-general", help="rembg model name")
    parser.add_argument("--no-trim", action="store_true", help="Do not crop transparent border")
    parser.add_argument("--padding", type=int, default=14, help="Crop border padding in pixels")
    args = parser.parse_args()

    remove_background(
        input_path=Path(args.input).resolve(),
        output_path=Path(args.output).resolve(),
        model_name=args.model,
        trim=not args.no_trim,
        padding_px=args.padding,
    )


if __name__ == "__main__":
    main()
