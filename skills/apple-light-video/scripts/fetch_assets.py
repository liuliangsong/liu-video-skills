"""Free visual asset planner & fetcher (Simple Icons SVG, Iconify 200k+ SVG, ComfyUI manifest)."""

from __future__ import annotations

import argparse
import json
import re
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any


BRAND_CATALOG: dict[str, dict[str, str]] = {
    "codex": {"slug": "openai", "color": "10A37F", "label": "OpenAI Codex", "iconify": "simple-icons:openai"},
    "openai": {"slug": "openai", "color": "10A37F", "label": "OpenAI", "iconify": "simple-icons:openai"},
    "claude": {"slug": "anthropic", "color": "D97757", "label": "Claude", "iconify": "simple-icons:anthropic"},
    "anthropic": {"slug": "anthropic", "color": "D97757", "label": "Anthropic", "iconify": "simple-icons:anthropic"},
    "github": {"slug": "github", "color": "24292F", "label": "GitHub", "iconify": "simple-icons:github"},
    "gitee": {"slug": "gitee", "color": "C71D23", "label": "Gitee", "iconify": "simple-icons:gitee"},
    "python": {"slug": "python", "color": "3776AB", "label": "Python", "iconify": "logos:python"},
    "blender": {"slug": "blender", "color": "E87D0D", "label": "Blender", "iconify": "logos:blender"},
    "comfyui": {"slug": "comfyui", "color": "2563EB", "label": "ComfyUI", "iconify": "lucide:workflow"},
    "workbuddy": {"slug": "workbuddy", "color": "2563EB", "label": "WorkBuddy", "iconify": "lucide:bot"},
    "workbody": {"slug": "workbuddy", "color": "2563EB", "label": "WorkBuddy", "iconify": "lucide:bot"},
    "remotion": {"slug": "remotion", "color": "0B84F3", "label": "Remotion", "iconify": "lucide:film"},
    "docker": {"slug": "docker", "color": "2496ED", "label": "Docker", "iconify": "logos:docker-icon"},
    "vercel": {"slug": "vercel", "color": "000000", "label": "Vercel", "iconify": "simple-icons:vercel"},
    "cursor": {"slug": "cursor", "color": "2563EB", "label": "Cursor", "iconify": "lucide:terminal"},
    "douyin": {"slug": "tiktok", "color": "FE2C55", "label": "抖音", "iconify": "simple-icons:tiktok"},
    "xiaohongshu": {"slug": "xiaohongshu", "color": "FF2442", "label": "小红书", "iconify": "simple-icons:xiaohongshu"},
    "bilibili": {"slug": "bilibili", "color": "00A1D6", "label": "B站", "iconify": "simple-icons:bilibili"},
}

CONCEPT_ICONS: list[tuple[str, str, str]] = [
    ("下载", "lucide:download", "下载安装"),
    ("安装包", "lucide:package-check", "官方安装包"),
    ("官网", "lucide:globe", "官方网站"),
    ("安全", "lucide:shield-check", "安全验证"),
    ("桌面", "lucide:folder-kanban", "桌面整理"),
    ("文件", "lucide:files", "文件归档"),
    ("焦虑", "lucide:sparkles", "破除焦虑"),
    ("专业名词", "lucide:book-open", "大白话拆解"),
    ("AI", "lucide:cpu", "AI 引擎"),
]


def make_fallback_badge_svg(label: str, hex_color: str = "2563EB") -> str:
    """Create a crisp standalone geometric badge SVG when a network SVG is unavailable."""
    initials = re.sub(r"[^A-Za-z0-9\u4e00-\u9fff]", "", label)[:2].upper() or "AI"
    color = hex_color.lstrip("#")
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">'
        f'<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">'
        f'<stop offset="0%" stop-color="#{color}"/>'
        f'<stop offset="100%" stop-color="#60A5FA"/>'
        f'</linearGradient></defs>'
        '<rect x="6" y="6" width="116" height="116" rx="28" fill="url(#g)"/>'
        f'<text x="64" y="78" text-anchor="middle" font-family="sans-serif" font-size="48" '
        f'font-weight="800" fill="#FFFFFF">{initials}</text>'
        '</svg>\n'
    )


def fetch_url_text(url: str, timeout: int = 12) -> str | None:
    """Fetch UTF-8 SVG/text content from URL safely."""
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "liu-video-skills/1.0"})
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            if resp.status == 200:
                return resp.read().decode("utf-8", errors="replace")
    except (urllib.error.URLError, TimeoutError, ValueError):
        return None
    return None


def download_brand_or_icon(name: str, out_dir: Path, iconify_override: str | None = None) -> Path:
    """Fetch a clean SVG asset from Iconify / Simple Icons, or synthesize a crisp badge SVG."""
    out_dir.mkdir(parents=True, exist_ok=True)
    key = name.strip().lower()
    meta = BRAND_CATALOG.get(key)
    safe_name = re.sub(r"[^a-zA-Z0-9_-]+", "_", key)
    out_file = out_dir / f"{safe_name}.svg"

    svg_text: str | None = None
    candidates: list[str] = []
    color = meta["color"] if meta else "2563EB"

    if iconify_override or ":" in name:
        ic_id = iconify_override or name
        if ":" in ic_id:
            prefix, icon_name = ic_id.split(":", 1)
            candidates.append(f"https://api.iconify.design/{prefix}/{icon_name}.svg?color=%23{color}")
    if meta:
        if ":" in meta["iconify"]:
            prefix, icon_name = meta["iconify"].split(":", 1)
            candidates.append(f"https://api.iconify.design/{prefix}/{icon_name}.svg?color=%23{color}")
        candidates.append(f"https://cdn.simpleicons.org/{meta['slug']}/{color}")

    for url in candidates:
        res = fetch_url_text(url)
        if res and "<svg" in res.lower():
            svg_text = res
            break

    if not svg_text:
        label = meta["label"] if meta else name.split(":")[-1]
        svg_text = make_fallback_badge_svg(label, hex_color=color)

    out_file.write_text(svg_text, encoding="utf-8")
    return out_file


def plan_visual_beats(captions: list[dict[str, Any]]) -> dict[str, Any]:
    """Scan aligned captions to suggest logos, icons, and ComfyUI illustration prompts."""
    brands_found: list[dict[str, Any]] = []
    seen_brands: set[str] = set()
    icon_cues: list[dict[str, Any]] = []

    for cap in captions:
        txt = str(cap.get("text", ""))
        lower = txt.lower()
        t_start = float(cap.get("startSec", 0))
        for k, info in BRAND_CATALOG.items():
            if k in lower and info["slug"] not in seen_brands:
                seen_brands.add(info["slug"])
                brands_found.append(
                    {
                        "key": k,
                        "name": info["label"],
                        "slug": info["slug"],
                        "atWord": k,
                        "approxSec": t_start,
                    }
                )
        for kw, ic, title in CONCEPT_ICONS:
            if kw.lower() in lower:
                icon_cues.append({"atWord": kw, "icon": ic, "caption": title, "approxSec": t_start})

    return {
        "brands": brands_found,
        "icons": icon_cues[:12],
        "comfy_prompts": [
            "apple visionos spatial frosted glass workspace, glowing holographic neural icons, soft pearl silver lighting, clean minimalist studio editorial illustration",
            "messy desktop folders floating and snapping magnetically into tidy minimalist glass dock, crisp lighting, clean tech editorial art",
        ],
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Plan and fetch free SVG icons/logos from voiceover captions.")
    parser.add_argument("--plan-from", default=None, help="Input aligned_captions.json to generate visual_beats.json")
    parser.add_argument("--out-manifest", default=None, help="Output visual_beats.json path")
    parser.add_argument("--brands", default=None, help="Comma-separated brand names to fetch")
    parser.add_argument("--icons", default=None, help="Comma-separated Iconify icon IDs (e.g. lucide:sparkles)")
    parser.add_argument("--out-dir", default=".", help="Output directory for downloaded SVG assets")
    args = parser.parse_args()

    out_dir = Path(args.out_dir).resolve()

    if args.plan_from:
        payload = json.loads(Path(args.plan_from).resolve().read_text(encoding="utf-8-sig"))
        caps = payload.get("captions", payload if isinstance(payload, list) else [])
        manifest = plan_visual_beats(caps)
        m_out = Path(args.out_manifest).resolve() if args.out_manifest else out_dir / "visual_beats.json"
        m_out.parent.mkdir(parents=True, exist_ok=True)
        m_out.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"Planned {len(manifest['brands'])} brand badges + {len(manifest['icons'])} icons -> {m_out}")

    if args.brands:
        for b in [x.strip() for x in args.brands.split(",") if x.strip()]:
            p = download_brand_or_icon(b, out_dir)
            print(f"Fetched brand SVG: {p}")

    if args.icons:
        for ic in [x.strip() for x in args.icons.split(",") if x.strip()]:
            p = download_brand_or_icon(ic, out_dir, iconify_override=ic)
            print(f"Fetched icon SVG: {p}")


if __name__ == "__main__":
    main()
