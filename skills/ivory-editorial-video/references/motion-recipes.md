# Motion Recipes · 动效配方与时间形态规范

> 提炼自 OpenMotion (`nexu-io/openmotion` Apache-2.0: `motion-craft.md`、`motion-phrases.md`、`liquid-glass-widgets`、`ui-3d-reveal`、`ink-water`) 并映射为 Remotion 组件参数预设（[motionRecipes.ts](../../templates/studio/src/theme/motionRecipes.ts)）。

## 1. 六大核心编排原则（避免 PPT 感）

1. **相位编排而非单一渐显**：每个关键动作拆分为 `蓄势/预备 → 快速位移 → 接触/落定 → 次级跟随 → 稳定可读停留`。不允许只让容器滑入后干等完一整段。
2. **文字稳定供阅读**：标题或图片呼出卡进入落点后保持零抖动停留；需要表现张力时，用词级节奏点亮（`karaoke-word`）或局部放大，不要让整段大段小字持续晃动。
3. **声画因果对齐**：声音对齐到“接触、停稳、语义反转、图片弹出落点”，**绝对不要每个字都配 `click.wav`** 造成听觉疲劳。
4. **单焦点主导**：`ImageCalloutOverlay` 或 `FocusCue` 放大高亮时，其余辅助元素降透明度让位；不同元素按职责交错（0.10s–0.14s）而非同时全部涌入。
5. **语音词级锚点优先**：关键配图与 Logo 条通过 `"atWord": "<关键词>"` 绑定到 `words[]` 时间戳，确保观众听到词的那一瞬间刚好看见对应视觉元素。
6. **精确硬件/机械 vs 液态物理区分**：
   - `vision-glass` / `apple-light` / `warm-graphite` / `linear-dark`：使用阻尼流畅弹簧与三次方快出缓入；
   - `ivory-editorial` / `monochrome-vercel` / `emerald-lab`：使用利落无回弹机械/印刷停顿（`snappyCrisp`）。

## 2. Remotion 配方数值预设 (`MOTION_RECIPES`)

| 配方名 | 用途 | 时长/弹簧参数 | 错峰 Stagger |
| :--- | :--- | :--- | :--- |
| `cardEntrance` | 卡片 / 面板入场（源自 `liquid-glass-widgets` `0.46s power3.out`） | `14` 帧 / `damping: 22, stiffness: 210, mass: 0.75` | `4` 帧 (`0.12s`) |
| `pillPop` | 标签 / Pill / Logo 芯片（源自 `0.32s power3.out`） | `10` 帧 / `damping: 18, stiffness: 280, mass: 0.6` | `3` 帧 (`0.10s`) |
| `calloutSlideIn` | `ImageCalloutOverlay` 侧边弹入 + 缩放回弹 | `damping: 16, stiffness: 230, mass: 0.72` | 紧随词锚点 `0` 帧 |
| `calloutExit` | `ImageCalloutOverlay` / `LogoStrip` 柔和退场 | 末 `8` 帧 `Easing.in(Easing.cubic)` | — |
| `arrowDraw` | SVG 手绘指示箭头勾勒（`@remotion/paths` `evolvePath`） | 起于入场后第 `3` 帧，持续 `14` 帧 | 与卡片错峰 `3` 帧 |
| `karaokeWordPop` | 当前朗读词逐字高光微弹 | `scale(1 -> 1.07)`，`damping: 16, stiffness: 320, mass: 0.45` | 按真实 `words[]` |
| `counterSweep` | 指标/进度条平滑拉满（源自 `1.7s–2.4s power2.out`） | `48`–`66` 帧 `Easing.out(Easing.quad)` | 容器落定后 `12` 帧 |
| `anticipationPull` | 3D 运镜起飞前小幅反向蓄力（AE anticipation） | 前 `6` 帧 `Easing.inOut(Easing.cubic)` | 运镜前 |
| `snappyCrisp` | 黑白 HUD / 瑞士印刷无回弹急停 | `damping: 28, stiffness: 340, mass: 0.65` | `3` 帧 |
