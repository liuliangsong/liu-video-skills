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
import detect_retakes  # noqa: E402
import resolve_anchors  # noqa: E402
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
                "scripts/enhance_audio.py",
                "scripts/transcribe.py",
                "scripts/detect_retakes.py",
                "scripts/cut_audio.py",
                "scripts/fetch_assets.py",
                "scripts/resolve_anchors.py",
                "scripts/gen_image_comfyui.py",
                "scripts/remove_bg.py",
                "scripts/requirements.txt",
                "references/design-tokens.md",
                "references/storyboard-schema.md",
                "references/motion-recipes.md",
                "references/planning.md",
                "templates/studio/package.json",
                "templates/studio/src/Root.tsx",
                "templates/studio/src/compositions/Cover3x4.tsx",
                "templates/studio/src/compositions/Cover16x9.tsx",
                "templates/studio/src/types/storyboardSchema.ts",
                "templates/studio/src/theme/fonts.ts",
                "templates/studio/src/theme/motionRecipes.ts",
                "templates/studio/src/components/ImageCalloutOverlay.tsx",
                "templates/studio/src/components/LogoStripOverlay.tsx",
                "templates/studio/src/components/SemanticFxOverlay.tsx",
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
        deps = pkg.get("dependencies", {})
        for dep in [
            "@remotion/lottie", "@remotion/light-leaks", "@remotion/three", "@remotion/rive",
            "@remotion/media", "@remotion/fonts", "@remotion/captions", "roughjs", "matter-js", "zod",
        ]:
            self.assertIn(dep, deps)
        remotion_versions = {v for k, v in deps.items() if k == "remotion" or k.startswith("@remotion/")}
        self.assertEqual(len(remotion_versions), 1, f"All @remotion packages must share one locked version, got {remotion_versions}")
        for rel_v7 in [
            "src/components/LottieBadge.tsx",
            "src/components/VoiceVisualizer.tsx",
            "src/components/VoiceCalloutOverlay.tsx",
            "src/components/ImageCalloutOverlay.tsx",
            "src/components/LogoStripOverlay.tsx",
            "src/components/SemanticFxOverlay.tsx",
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
            "src/compositions/Cover3x4.tsx",
            "src/compositions/Cover16x9.tsx",
            "src/theme/fonts.ts",
            "src/theme/motionRecipes.ts",
            "src/types/storyboardSchema.ts",
            "src/utils/transitions.tsx",
            "src/components/scenes/CardCarouselScene.tsx",
            "src/components/scenes/VisualStoryScene.tsx",
            "src/components/scenes/InfiniteStageScene.tsx",
            "src/components/scenes/DocumentDeskScene.tsx",
            "src/components/scenes/TrackFlowScene.tsx",
            "src/components/scenes/StoryWindowScene.tsx",
            "src/components/scenes/PinnedNoteScene.tsx",
            "src/components/scenes/CleanScreenDemoScene.tsx",
            "src/assets/lottie/checkmark.json",
            "src/assets/lottie/alert-triangle.json",
            "public/sfx/riser.wav",
            "public/sfx/sub_drop.wav",
            "public/sfx/shimmer_glass.wav",
            "public/sfx/typing_mech.wav",
        ]:
            self.assertTrue((STUDIO_DIR / rel_v7).is_file(), f"Missing 7.0/8.0 artifact: {rel_v7}")
        for tsx_rel in ["src/compositions/Master16x9.tsx", "src/compositions/Vertical9x16.tsx", "src/components/CinematicAudioLayer.tsx", "src/components/SfxAudio.tsx"]:
            txt = (STUDIO_DIR / tsx_rel).read_text(encoding="utf-8")
            self.assertIn("@remotion/media", txt, f"{tsx_rel} should import Audio/Video from @remotion/media")
        for script_name in ["enhance_audio.py", "record_browser.py", "capture_window.py", "gen_depth.py", "gen_blender_3d.py", "gen_image_comfyui.py", "remove_bg.py", "fetch_assets.py", "resolve_anchors.py", "detect_retakes.py", "export_nle.py"]:
            self.assertTrue((PIPELINE_DIR / script_name).is_file(), f"Missing pipeline script: {script_name}")
        comfy_py = (PIPELINE_DIR / "gen_image_comfyui.py").read_text(encoding="utf-8")
        self.assertIn("STYLE_PRESETS", comfy_py)
        self.assertIn('"anime"', comfy_py)
        self.assertIn('"realistic"', comfy_py)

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
        self.assertGreater(len(segs[0]["words"]), 0, "cut_audio should synthesize/populate word timings")
        flt, timeline = cut_audio.build_ffmpeg_filter(segs, crossfade_sec=0.02, denoise=True)
        self.assertIn("acrossfade", flt)
        self.assertIn("loudnorm", flt)
        self.assertEqual(len(timeline), 2)

        raw_words = [
            {"word": "最", "start": 0.1, "end": 0.3},
            {"word": "近", "start": 0.3, "end": 0.5},
            {"word": "okbbody", "start": 0.6, "end": 1.2},
            {"word": "工", "start": 1.3, "end": 1.5},
            {"word": "具", "start": 1.5, "end": 1.8},
        ]
        aligned = cut_audio.align_words_to_display_text("最近WorkBuddy工具", raw_words, 0.0, 2.0)
        self.assertEqual([w["word"] for w in aligned], ["最", "近", "WorkBuddy", "工", "具"])
        self.assertAlmostEqual(aligned[2]["start"], 0.6, places=2)
        self.assertAlmostEqual(aligned[2]["end"], 1.2, places=2)

    def test_detect_retakes_and_resolve_anchors(self) -> None:
        mock_transcript = {
            "source": "demo.wav",
            "segments": [
                {"id": 0, "start": 0.0, "end": 1.8, "text": "这句话删掉。", "words": []},
                {"id": 1, "start": 2.0, "end": 4.0, "text": "这是测试第一句。", "words": []},
                {"id": 2, "start": 4.2, "end": 6.4, "text": "这是测试第一句加强版。", "words": []},
            ],
        }
        edl, decisions = detect_retakes.analyze_transcript(mock_transcript)
        self.assertEqual(decisions[0]["action"], "drop_delete_cue")
        self.assertEqual(decisions[1]["action"], "drop_retake")
        self.assertEqual(edl["summary"]["kept_segments"], 1)

        sb = {
            "scenes": [
                {
                    "id": "s1",
                    "startSec": 0.0,
                    "endSec": 5.0,
                    "imageCallouts": [{"atSec": 0.0, "atWord": "WorkBuddy", "src": "x.png"}],
                    "semanticFx": [{"kind": "jargon-flood", "atSec": 0.0, "atWord": "打开", "clearAtWord": "WorkBuddy"}],
                }
            ]
        }
        caps = [
            {
                "startSec": 0.0,
                "endSec": 4.0,
                "text": "打开WorkBuddy工具",
                "words": [
                    {"word": "打开", "startSec": 0.2, "endSec": 0.6},
                    {"word": "WorkBuddy", "startSec": 1.35, "endSec": 1.9},
                ],
            }
        ]
        out = resolve_anchors.resolve_storyboard_anchors(sb, caps)
        self.assertAlmostEqual(out["scenes"][0]["imageCallouts"][0]["atSec"], 1.35, places=2)
        self.assertAlmostEqual(out["scenes"][0]["semanticFx"][0]["atSec"], 0.2, places=2)
        self.assertAlmostEqual(out["scenes"][0]["semanticFx"][0]["clearAtSec"], 1.35, places=2)


if __name__ == "__main__":
    unittest.main()
