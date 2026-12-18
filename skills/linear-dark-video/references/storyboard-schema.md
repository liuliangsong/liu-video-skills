# Storyboard & EDL JSON Schemas (7.0 Pure-Light Master Edition)

## 1. `edl.json` (Input to `pipeline/cut_audio.py`)
```json
{
  "keep": [
    {
      "segment_id": 1,
      "start": 4.2,
      "end": 7.85,
      "text": "轻盈通透的玻璃质感，小红书和抖音极其吸睛",
      "highlight": ["轻盈通透的玻璃质感"]
    }
  ]
}
```

## 2. `render_props.json` (Passed to Remotion `--props`)
```json
{
  "data": {
    "meta": {
      "title": "Episode Title",
      "verticalHookLine1": "普通人从零学 AI",
      "verticalHookLine2": "装好 WorkBuddy 整理桌面",
      "episodeTag": "EP.01 · 从零学 AI",
      "fps": 30,
      "theme": "vision-glass",
      "audioSrc": "episodes/ep01/mixed_master.wav",
      "voiceAudioSrc": "episodes/ep01/clean.wav",
      "bgmVolume": 0,
      "enableSfx": true,
      "subtitleStyle": "soft-paper",
      "coverStyle": "poster",
      "coverImageSrc": "episodes/ep01/cover_desk_luxury_3x4.png",
      "coverImage16x9Src": "episodes/ep01/cover_desk_luxury_16x9.png",
      "coverKicker": "最近最火的 AI 智能体",
      "coverHeadlineLine1": "刷到一堆",
      "coverHeadlineLine2": "AI工具",
      "coverPunchline": "别被焦虑带偏",
      "coverSubhook": "先拿顺手工具，干成第一件小事",
      "coverCards": [
        { "name": "Codex", "iconSrc": "episodes/ep01/icons/codex.svg" },
        { "name": "WorkBuddy", "iconSrc": "episodes/ep01/icons/workbuddy.svg", "highlighted": true },
        { "name": "Claude", "iconSrc": "episodes/ep01/icons/claude.svg" }
      ]
    },
    "chapters": [
      { "id": "ch1", "number": "01", "title": "告别焦虑", "startSec": 0, "endSec": 15 }
    ],
    "scenes": [
      {
        "id": "s1a",
        "chapterId": "ch1",
        "startSec": 0,
        "endSec": 7.5,
        "surface": "light",
        "transition": "zoom-whip",
        "type": "visual-story",
        "props": {
          "imageSrc": "episodes/ep01/plate_1_anxiety.jpg",
          "mediaType": "depth-2.5d",
          "depthMapSrc": "episodes/ep01/plate_1_anxiety_depth.png",
          "parallaxStrength": 0.04,
          "kicker": "EP.01 · 从零学 AI",
          "headline": "静态 3D 底图，秒变真立体空间",
          "highlight": "真立体空间",
          "subcopy": "Depth Anything V2 实时推算景深，前景玻璃与背景产生真实视差",
          "kenBurns": "zoom-in",
          "chips": [
            { "label": "告别专业术语", "sublabel": "全程只讲大白话", "triggerSec": 1.2, "tone": "accent" }
          ]
        }
      },
      {
        "id": "s4",
        "chapterId": "ch1",
        "startSec": 7.5,
        "endSec": 12.0,
        "surface": "light",
        "transition": "cube",
        "type": "asset-showcase",
        "props": {
          "windowTitle": "WorkBuddy 官网实录",
          "mediaType": "video",
          "assetSrc": "episodes/ep01/workbuddy_web.mp4",
          "focusCues": [
            {
              "atSec": 8.0,
              "xPct": 40.5,
              "yPct": 44.5,
              "wPct": 19.0,
              "hPct": 9.2,
              "label": "2.1x 立体抽离放大镜 · 立即下载",
              "zoomScale": 1.16,
              "clickRipple": true,
              "roughOutline": true,
              "loupe": true,
              "loupeZoom": 2.1
            }
          ]
        }
      },
      {
        "id": "s11",
        "chapterId": "ch1",
        "startSec": 12.0,
        "endSec": 16.0,
        "surface": "light",
        "transition": "flip",
        "type": "desktop-tidy",
        "props": {
          "heading": "Matter.js 刚体物理掉落 → 磁力归档",
          "physicsDrop": true,
          "files": [
            { "name": "工作方案", "category": 0, "ext": "DOCX" }
          ],
          "folders": ["文档资料", "图片截图", "安装包工具"],
          "doneBadge": "第一件小事 · 自动整理完成"
        }
      }
    ],
    "captions": []
  }
}
```

## 3. VisionGlass 11.0 (Editorial Paper) + 10.0 Studio Pro Capabilities Reference
- **11.0 Editorial Paper Theme & Soft Subtitles (`theme: "editorial-paper"`, `subtitleStyle: "soft-paper"`)**: warm paper canvas (`#FBF7EE`), slate wireframe borders (`#475569`), single burnt-orange focal accent (`#EA580C`), clean chapter pill, hidden audio waveform, and calm borderless warm-white captions — tailored for 16:9 / 3:4 high-craft tech explainers.
- **11.0 Five "Act-Out-The-Action" Motion-Diagram Scenes** (see [planning.md](./planning.md)):
  - `document-desk`: scattered angled wireframe doc/chat/table/checklist sheets focusing in sequence on `focusAtWord`.
  - `track-flow`: U-shaped conveyor ribbon with live orange progress rail & sequential SVG line-art icons (`house` / `doc` / `gear` / `check`).
  - `story-window`: crisp macOS 3-dot framed window showcasing `--style storybook-warm` watercolor illustrations + optional `split-right` mini wireframe cards.
  - `pinned-note`: tactile paper note with push-pin, folded top-right corner, voice-triggered orange hand-drawn underlines (`underlinePhrases`), and optional `sideCard`.
  - `clean-screen-demo`: distraction-free large-frame software walkthrough with subtle top-left badge.
- **11.0 Poster Cover Mode (`coverStyle: "poster"`, `coverSticker`)**: high-impact `Cover3x4` & `Cover16x9` thumbnails pairing full-bleed `--style poster-editorial` artwork with bold contour typography + angled burnt-orange sticker badge.
- **10.0 Broadcast Audio & Chinese Precision ASR (`enhance_audio.py` + `transcribe.py` + `cut_audio.py`)**: DeepFilterNet3 (`48kHz`) speech enhancement + FunASR `paraformer-zh` (`fsmn-vad` + `ct-punc` + hotwords) + `SequenceMatcher` corrected-text word re-alignment (`words[]` always matches edited Chinese/English captions cleanly).
- **10.0 Z-Image-Turbo GGUF Style Presets & Cover System (`gen_image_comfyui.py --style storybook-warm|poster-editorial|editorial|realistic|cutout` + `Cover3x4` + `Cover16x9`)**: local RTX 4060 `Z-Image-Turbo` GGUF + `rembg` (`birefnet-general`).
- **10.0 True 3D Linkage (`SceneRenderer.tsx`, `ImageCalloutOverlay.tsx`, `SemanticFxOverlay.tsx`)**:
  - `imageCallouts[].cutout: true` renders floating transparent PNGs with colored drop-shadow & gentle levitation; `focusPull: true` scales & subtly blurs background main stage while active.
  - `imageCallouts[].arrowToPct: { x, y }` computes exact full-canvas quadratic Bezier coordinates + moving vector arrowhead + pulsing target ring.
  - `semanticFx: [{ kind: "jargon-flood" | "clean-sweep", atWord, clearAtWord, terms, label }]` floods frosted terminology pills on keyword and implodes/clears them into a sapphire shockwave on breath cues.
- **9.0 Word-Level Karaoke Captions (`@remotion/captions` `createTikTokStyleCaptions` + `words[]`)**: `cut_audio.py --transcript transcript.json` aligns & preserves `words[]` timings; `SubtitleBar.tsx` illuminates each spoken word in real time across all 5 theme subtitle styles.
- **9.0 Spoken-Word Visual Anchors (`resolve_anchors.py`)**: specify `"atWord": "WorkBuddy"` (or `"triggerWord"` / `"clearAtWord"`) on `imageCallouts`, `logoStrips`, `semanticFx`, `callouts`, `focusCues`, and `cameraCues` to snap overlays to the exact millisecond the keyword is spoken.
- **9.0 Free Asset Engine (`fetch_assets.py`) & Retake Auto-Detection (`detect_retakes.py`)**: fetches SVG brand logos / Iconify icons (`Simple Icons` + `Iconify`) and detects repeated takes, fillers, and spoken delete cues automatically.
- **9.0 @remotion/media + Bundled Fonts + Zod Schema**: locked `4.0.550` Remotion packages, `<Audio>`/`<Video>` from `@remotion/media`, `@remotion/fonts` local font loader, and `CompositionPropsSchema` runtime validation in `Root.tsx`.
- **8.1 RTX 4060 Ray-Traced Prismatic 3D (`scripts/gen_blender_3d.py`)**: renders headless Blender Cycles OptiX 3-channel chromatic-dispersion crystal glass, brushed-titanium hardware bezels, camera-invisible colored reflector ribbons, and pearl cyclorama floors (`prism-orbit`, `glass-cards-wave`, `floating-core`) for `VisualStoryScene` `mediaType: "video"`, paired with 4-uniform iridescent `LiquidSilkShader`, clear-center scrim, depth-layered `InfiniteStage` parallax shards, and micro-pop `SubtitleBar` keywords.
- **8.0 `infinite-stage` Continuous 3D Space (`InfiniteStageScene`)**: flies smoothly across world-space stations (`x`, `y`, `z`, `rotateY`, `focusAtSec`) with AE anticipation/overshoot curves, velocity directional SVG blur, and animated connector paths.
- **8.0 Cinema Transitions & Motion Blur**: `"whip-pan"`, `"match-zoom"`, and `"anticipation": true` on `cameraCues` with automatic velocity-coupled SVG directional blur.
- **8.0 Cinema Audio Emotion Engine (`CinematicAudioLayer`)**: `"dramaticDrop": true` on punchline scenes (or `meta.audioBeats`) triggers `0.40s` BGM silence drop + `riser.wav` + `sub_drop.wav` + `shimmer_glass.wav`.
- **8.0 NLE Hand-off (`scripts/export_nle.py`)**: exports `timeline.fcpxml` (FCPXML 1.10) + `jianying_draft/draft_content.json` for DaVinci Resolve / JianYing fine-tuning.
- **7.0 Core**: `LiquidSilkShader`, optical `ThreeHeroAccent`, `SplitTextReveal`, `AssetShowcaseScene` `loupe: true`, `DepthParallaxPlate` (`gen_depth.py`), `DesktopTidyScene` `physicsDrop: true` (`matter-js`), and `RiveBadge`.
