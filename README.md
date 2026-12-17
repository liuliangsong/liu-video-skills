# Liu Video Skills · AI 自媒体视频剪辑技能库

**录完一段磕绊口播，10 分钟自动出片——7 套旗舰级视觉皮肤 × 1 套代码化 Remotion 引擎 × 7 款可独立安装的 Agent Skill。**

[![License: MIT](https://img.shields.io/badge/License-MIT-2563EB.svg)](LICENSE)
[![Remotion 4](https://img.shields.io/badge/Engine-Remotion%204-38BDF8.svg)](studio/package.json)
[![Python 3.10+](https://img.shields.io/badge/Audio%20Pipeline-Python%203.10%2B-10B981.svg)](pipeline/requirements.txt)
[![Themes: 7](https://img.shields.io/badge/Themes-7%20Styles%20%2B%209%3A16%20%2B%203%3A4-F59E0B.svg)](docs/themes-gallery.md)

[核心痛点与架构](#为什么做这个项目) · [7 套视觉模板实机图鉴](#7-套固定视觉模板实机总览) · [多端套壳效果](#一套母版全平台输出) · [一键安装 Skill](#一键安装任意风格-skill) · [完整图鉴](docs/themes-gallery.md) · [快速部署](docs/quickstart.md) · [Gitee 镜像](https://gitee.com/liu-liangsong/liu-video-skills)

---

## 为什么做这个项目

做 AI 自媒体最消耗精力的，往往不是“写观点”，而是三件机械重复的事：

1. **纯 AI 抽卡视频没有辨识度**：每次生成的画风、字体、节奏都在飘，观众刷到滑走根本记不住你是谁。
2. **自己录口播难免说错、卡顿、重说**：一句话录了三遍才顺，传统剪辑软件里人工听打、删气口、对齐字幕动辄两三小时。
3. **跨平台分发要重复剪好几遍**：B站/YouTube 要 16:9 横屏，抖音/小红书/视频号要 9:16 竖屏防遮挡，小红书还要单独做 3:4 封面。

**Liu Video Skills** 把整条工作流做成「**固定工程模板 + AI 导演编排**」：你只管录原始口播和丢入自己的截图/录屏，剩下的去重精剪、分镜对齐与多端渲染全部自动化完成。

---

## 端到端自动化架构

```text
[你的输入] 磕绊原始录音（说错不用停，重说一遍即可） + 截图 / 录屏 / 文档素材
      │
      ▼  阶段 1｜RTX GPU 语音精剪（pipeline/transcribe.py + cut_audio.py）
         ├─ faster-whisper 毫秒级字时间戳转写
         ├─ 自动识别并删掉重复重说、口癖与过长气口
         └─ FFmpeg 降噪 + -14 LUFS 响度统一 + 交叉淡化拼接 + 重映射字幕 JSON
      │
      ▼  阶段 2｜AI 场景编排（storyboard.json · 每 3~8 秒一个视觉节拍）
         └─ 5 大内置组件：开场 Hook / 3D 节点流 / 素材聚光灯展示 / 数据对比 / 章节转场
      │
      ▼  阶段 3｜Remotion 4 × Blender Cycles × 电影声场 8.1 Studio Pro 统一引擎（7 套独立视觉设计系统 × 共享 8.1 多引擎内核：卡片形态、字体栈、对齐排版、背景几何、字幕条、转场节奏全面区分）
         ├─ 8.1 真光追 3D：`pipeline/gen_blender_3d.py --theme <theme>` 本地 4060 棱镜色散光追 B-Roll
         ├─ 8.1 无限画布 & 定向模糊：`InfiniteStageScene` 3D 连续运镜 + 视差玻璃碎片 + `whip-pan` / `match-zoom` SVG 运动模糊
         ├─ 8.1 电影声场 & NLE 导出：`CinematicAudioLayer` BGM 戏剧留白 + Riser / Sub-Drop + `export_nle.py` 达芬奇 FCPXML / 剪映草稿
         ├─ 7.0 核心特效：7 主题适配 GLSL `LiquidSilkShader` + Three.js 光学玻璃 + `SplitTextReveal` + 3D 放大镜 + 2.5D 景深视差 + `matter-js` + `@remotion/rive`
         ├─ Master16x9 (1920×1080)  ──▶ B站 / YouTube / X (Twitter)
         ├─ Vertical9x16 (1080×1920)──▶ 抖音 / 小红书 / 视频号（全画幅满屏排版 + 安全区避让）
         └─ Cover3x4 (1080×1440)    ──▶ 小红书 / 抖音高颜值统一封面
```

---

## 7 套固定视觉模板实机总览

以下预览图**全部由本仓库 `studio/` Remotion 工程实机渲染导出**（并非静态概念图），所有组件只需在 `storyboard.json` 中修改一行 `"theme"` 字段即可全局无缝切换：

| 方案 | 主题 ID & 对应 Skill | 视觉气质与资源链接 | 8.1 动态 GIF 演示（原地自动播放） |
| :---: | :--- | :--- | :---: |
| **方案 1** | `linear-dark`<br>[`linear-dark-video`](skills/linear-dark-video/SKILL.md) | 深空渐变 `#0A0B0F` + 点阵 + 电光青 `#38BDF8`<br>**B站 / YouTube** · [高清静图](docs/assets/renders/render_1_linear_dark.png) · [6s有声MP4](docs/assets/demos/demo_1_linear_dark.mp4) | ![Linear 深空动态演示](docs/assets/demos/demo_1_linear_dark.gif) |
| **方案 2** | `apple-light`<br>[`apple-light-video`](skills/apple-light-video/SKILL.md) | Apple 暖瓷白 `#F5F5F7` + 悬浮白卡 + 克莱因蓝<br>**小红书 / 抖音** · [高清静图](docs/assets/renders/render_2_apple_light.png) · [6s有声MP4](docs/assets/demos/demo_2_apple_light.mp4) | ![Apple 暖瓷动态演示](docs/assets/demos/demo_2_apple_light.gif) |
| **方案 3** | `warm-graphite`<br>[`warm-graphite-video`](skills/warm-graphite-video/SKILL.md) | 暖哑光石墨 `#141413` + 象牙白 + 香槟琥珀<br>**深度长评** · [高清静图](docs/assets/renders/render_3_warm_graphite.png) · [6s有声MP4](docs/assets/demos/demo_3_warm_graphite.mp4) | ![暖炭琥珀动态演示](docs/assets/demos/demo_3_warm_graphite.gif) |
| **方案 5** | `ivory-editorial`<br>[`ivory-editorial-video`](skills/ivory-editorial-video/SKILL.md) | 暖米白方格纸 `#FAF8F3` + 朱砂红 `#E14D2A`<br>**小红书科普** · [高清静图](docs/assets/renders/render_5_ivory_editorial.png) · [6s有声MP4](docs/assets/demos/demo_5_ivory_editorial.mp4) | ![瑞士纸感动态演示](docs/assets/demos/demo_5_ivory_editorial.gif) |
| **方案 6** | `monochrome-vercel`<br>[`monochrome-vercel-video`](skills/monochrome-vercel-video/SKILL.md) | 纯黑 `#000000` + 十字网格 `+` + 信号红 `#EF4444`<br>**抖音 / X** · [高清静图](docs/assets/renders/render_6_monochrome_vercel.png) · [6s有声MP4](docs/assets/demos/demo_6_monochrome_vercel.mp4) | ![Vercel 黑白动态演示](docs/assets/demos/demo_6_monochrome_vercel.gif) |
| **方案 7** | `vision-glass` *(旗舰默认)*<br>[`vision-glass-video`](skills/vision-glass-video/SKILL.md) | 柔光雾感 `#EEF2F9` + 液态玻璃 + 宝石蓝 `#2563EB`<br>**全平台推荐** · [高清静图](docs/assets/renders/render_7_vision_glass.png) · [6s有声MP4](docs/assets/demos/demo_7_vision_glass.mp4) | ![VisionOS 液态玻璃动态演示](docs/assets/demos/demo_7_vision_glass.gif) |
| **方案 8** | `emerald-lab`<br>[`emerald-lab-video`](skills/emerald-lab-video/SKILL.md) | 深墨绿 `#080D0B` + 蓝图网格 + 薄荷翡翠 `#34D399`<br>**Agent 实战** · [高清静图](docs/assets/renders/render_8_emerald_lab.png) · [6s有声MP4](docs/assets/demos/demo_8_emerald_lab.mp4) | ![翡翠实验室动态演示](docs/assets/demos/demo_8_emerald_lab.gif) |

> 想看「**原始设计概念图 vs Remotion 实机渲染图**」逐套对比及完整 HEX 设计 Token，请查看 👉 [完整视觉图鉴（themes-gallery.md）](docs/themes-gallery.md)。

---

## 一套母版，全平台输出

只需写一份分镜数据，**方案 4（9:16 竖屏套壳安全区规范）** 会自动把 16:9 主舞台居中嵌入竖屏画框，上方放置双行钩子大标题，字幕独立置于舞台正下方，彻底避开抖音/小红书右侧点赞栏与底部文案区遮挡；同时自动生成 3:4 封面图：

| 方案 7 · 9:16 竖屏动态演示 | 方案 1 · 9:16 暗黑动态演示 | 方案 7 · 3:4 小红书封面 |
| :---: | :---: | :---: |
| ![VisionGlass 9:16 动态演示](docs/assets/demos/demo_7_vision_glass.gif) | ![Linear Dark 9:16 动态演示](docs/assets/demos/demo_1_linear_dark.gif) | ![VisionGlass 3:4 封面实机渲染](docs/assets/renders/render_cover_3x4.png) |

---

## 一键安装任意风格 Skill

本仓库内置 **7 款开箱即用、可独立安装的 Agent Skill**——每款均自带 **Step 0 环境自动体检脚本（`setup_env.py`）**、音频精剪脚本、完整 Remotion 模板源码与设计参考图：
* **有 NVIDIA 显卡（如 RTX 4060）**：AI 自动提示并一键安装 PyTorch CUDA + `faster-whisper`（秒级 GPU 转写）；
* **无独显 / Mac 轻薄本**：自动分流为轻量 CPU `int8` 模式（仅约 250MB，无需白下 2.6GB CUDA 依赖），并自动初始化 Remotion 工程。

```sh
# 方案 7（旗舰默认）：Apple VisionOS 空间液态玻璃
npx skills add ./ --skill vision-glass-video

# 其他 6 套风格按需单独安装：
npx skills add ./ --skill linear-dark-video         # 方案 1：Linear 深空微光
npx skills add ./ --skill apple-light-video         # 方案 2：Apple 暖瓷极简
npx skills add ./ --skill warm-graphite-video       # 方案 3：暖炭编辑部琥珀
npx skills add ./ --skill ivory-editorial-video     # 方案 5：瑞士纸感杂志
npx skills add ./ --skill monochrome-vercel-video   # 方案 6：Vercel 极致黑白
npx skills add ./ --skill emerald-lab-video         # 方案 8：翡翠极客实验室
```

安装后只需对你的 Agent 说：
> “我把原始录音和截图放在目录里了，帮我删掉重说和卡顿的地方，然后用 `vision-glass-video` 模板生成 16:9、9:16 视频和 3:4 封面。”

---

## 本地快速跑通（3 分钟）

详细环境安装（Windows / RTX GPU / FFmpeg / Remotion）与 5 步实操命令见 👉 [快速部署与使用指南（quickstart.md）](docs/quickstart.md)。

```powershell
# 1. 启动 Remotion 可视化预览（自带 7 主题示例工程）
cd studio
pnpm install
pnpm run typecheck
pnpm dev

# 2. 一键渲染成品
pnpm render:16x9
pnpm render:9x16
pnpm render:cover
```

---

## 仓库同步与开源协议

* **GitHub 主仓**：https://github.com/liuliangsong/liu-video-skills
* **Gitee 镜像**：https://gitee.com/liu-liangsong/liu-video-skills
* **系统维护 Skill 集合**：[liu-agent-skills](https://github.com/liuliangsong/liu-agent-skills)

本项目代码与模板采用 [MIT 许可证](LICENSE) 开源，欢迎 Fork 打造你自己的专属视觉频道模板。
