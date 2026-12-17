import json
import re
import sys
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
SKILLS_DIR = REPO_ROOT / "skills"
PIPELINE_DIR = REPO_ROOT / "pipeline"
STUDIO_DIR = REPO_ROOT / "studio"
DOCS_DIR = REPO_ROOT / "docs"

sys.dont_write_bytecode = True
sys.path.insert(0, str(PIPELINE_DIR))
import cut_audio  # noqa: E402
import setup_env  # noqa: E402

EXPECTED_SKILLS = {
    "linear-dark-video": "linear-dark",
    "apple-light-video": "apple-light",
    "warm-graphite-video": "warm-graphite",
    "ivory-editorial-video": "ivory-editorial",
    "monochrome-vercel-video": "monochrome-vercel",
    "vision-glass-video": "vision-glass",
    "emerald-lab-video": "emerald-lab",
}


class TemplatesRepoTests(unittest.TestCase):
    def test_all_seven_skills_complete(self) -> None:
        for slug, theme_id in EXPECTED_SKILLS.items():
            s_dir = SKILLS_DIR / slug
            skill_md = s_dir / "SKILL.md"
            self.assertTrue(skill_md.is_file(), f"Missing SKILL.md for {slug}")
            text = skill_md.read_text(encoding="utf-8")
            self.assertTrue(text.startswith("---\n"), f"Frontmatter missing in {slug}")
            self.assertIn(f"name: {slug}", text)
            self.assertIn("setup_env.py", text)
            self.assertIn(theme_id, text)
            self.assertIn("8.1 Studio Pro", text)
            self.assertIn("gen_blender_3d.py", text)
            self.assertIn("export_nle.py", text)
            self.assertIn("InfiniteStageScene", text)
            self.assertNotIn("VisionGlass 2.0", text)

            for rel in [
                "scripts/setup_env.py",
                "scripts/transcribe.py",
                "scripts/cut_audio.py",
                "scripts/requirements.txt",
                "references/design-tokens.md",
                "references/storyboard-schema.md",
                "templates/studio/package.json",
                "templates/studio/src/Root.tsx",
            ]:
                p = s_dir / rel
                self.assertTrue(p.is_file(), f"Missing {rel} in {slug}")
                self.assertGreater(p.stat().st_size, 0)

            res_pngs = list((s_dir / "resources").glob("*.png"))
            self.assertGreaterEqual(len(res_pngs), 2, f"Expected concept + render PNG in {slug}/resources")
            for png in res_pngs:
                self.assertGreater(png.stat().st_size, 10_000)

            res_mp4s = list((s_dir / "resources").glob("demo_*.mp4"))
            self.assertGreaterEqual(len(res_mp4s), 1, f"Expected 8.1 demo MP4 in {slug}/resources")
            self.assertGreater(res_mp4s[0].stat().st_size, 100_000)

            res_gifs = list((s_dir / "resources").glob("demo_*.gif"))
            self.assertGreaterEqual(len(res_gifs), 1, f"Expected 8.1 demo GIF in {slug}/resources")
            self.assertGreater(res_gifs[0].stat().st_size, 50_000)
            self.assertLess(res_gifs[0].stat().st_size, 4_500_000)

            self.assertFalse((s_dir / "scripts" / "__pycache__").exists(), f"Stray __pycache__ in {slug}")
            for pyf in (s_dir / "scripts").glob("*.py"):
                compile(pyf.read_text(encoding="utf-8"), str(pyf), "exec")

            reqs = (s_dir / "scripts" / "requirements.txt").read_text(encoding="utf-8")
            self.assertIn("transformers", reqs)
            self.assertIn("pillow", reqs)

            for match in re.findall(r"\]\((\./[^)]+)\)", text):
                self.assertTrue((s_dir / match).exists(), f"Broken link {match} in {slug}/SKILL.md")

    def test_renders_and_concepts_present(self) -> None:
        renders = list((DOCS_DIR / "assets" / "renders").glob("*.png"))
        concepts = list((DOCS_DIR / "assets" / "concepts").glob("*.png"))
        self.assertGreaterEqual(len(renders), 10)
        self.assertGreaterEqual(len(concepts), 8)

    def test_studio_themes_and_demo_storyboard(self) -> None:
        themes_ts = (STUDIO_DIR / "src" / "theme" / "themes.ts").read_text(encoding="utf-8")
        for theme_id in EXPECTED_SKILLS.values():
            self.assertIn(f"'{theme_id}'", themes_ts)

        pkg = json.loads((STUDIO_DIR / "package.json").read_text(encoding="utf-8"))
        for dep in ["@remotion/lottie", "@remotion/light-leaks", "@remotion/three", "@remotion/rive", "roughjs", "matter-js"]:
            self.assertIn(dep, pkg.get("dependencies", {}))
        for rel_v7 in [
            "src/components/LottieBadge.tsx",
            "src/components/VoiceVisualizer.tsx",
            "src/components/VoiceCalloutOverlay.tsx",
            "src/components/SceneTimingContext.tsx",
            "src/components/SceneSurfaceBackdrop.tsx",
            "src/components/RoughAnnotation.tsx",
            "src/components/SparkBurst.tsx",
            "src/components/ThreeHeroAccent.tsx",
            "src/components/LiquidSilkShader.tsx",
            "src/components/SplitTextReveal.tsx",
            "src/components/DepthParallaxPlate.tsx",
            "src/components/RiveBadge.tsx",
            "src/components/CinematicAudioLayer.tsx",
            "src/utils/transitions.tsx",
            "src/components/scenes/CardCarouselScene.tsx",
            "src/components/scenes/VisualStoryScene.tsx",
            "src/components/scenes/InfiniteStageScene.tsx",
            "src/assets/lottie/checkmark.json",
            "src/assets/lottie/alert-triangle.json",
            "public/sfx/riser.wav",
            "public/sfx/sub_drop.wav",
            "public/sfx/shimmer_glass.wav",
            "public/sfx/typing_mech.wav",
        ]:
            self.assertTrue((STUDIO_DIR / rel_v7).is_file(), f"Missing 7.0/8.0 artifact: {rel_v7}")
        for script_name in ["record_browser.py", "capture_window.py", "gen_depth.py", "gen_blender_3d.py", "export_nle.py"]:
            self.assertTrue((PIPELINE_DIR / script_name).is_file(), f"Missing pipeline script: {script_name}")

        demo = json.loads((STUDIO_DIR / "src" / "data" / "demo-storyboard.json").read_text(encoding="utf-8"))
        self.assertIn("meta", demo)
        self.assertIn("scenes", demo)
        self.assertIn("captions", demo)

    def test_setup_env_device_routing_and_detect(self) -> None:
        cuda_plan = setup_env.resolve_device_plan({"present": True, "name": "RTX 4060"}, "auto")
        self.assertEqual(cuda_plan["device"], "cuda")
        self.assertEqual(cuda_plan["compute_type"], "float16")

        cpu_plan = setup_env.resolve_device_plan({"present": False, "name": None}, "auto")
        self.assertEqual(cpu_plan["device"], "cpu")
        self.assertEqual(cpu_plan["compute_type"], "int8")

        report = setup_env.detect_environment(REPO_ROOT)
        self.assertIn("ready", report)
        self.assertIn("missing", report)
        self.assertTrue(report["studio"]["template_present"])

    def test_cut_audio_logic(self) -> None:
        transcript = {
            "duration": 5.0,
            "segments": [
                {"id": 0, "start": 0.2, "end": 1.2, "text": "废遍", "words": []},
                {"id": 1, "start": 1.5, "end": 2.8, "text": "保留第一句", "words": []},
                {"id": 2, "start": 3.0, "end": 4.2, "text": "保留第二句", "words": []},
            ],
        }
        edl = {"keep_segment_ids": [1, 2]}
        segs = cut_audio.resolve_keep_items(edl, transcript, duration=5.0, pad_sec=0.05)
        self.assertEqual(len(segs), 2)
        flt, timeline = cut_audio.build_ffmpeg_filter(segs, crossfade_sec=0.02, denoise=True)
        self.assertIn("acrossfade", flt)
        self.assertIn("loudnorm", flt)
        self.assertEqual(len(timeline), 2)


if __name__ == "__main__":
    unittest.main()
