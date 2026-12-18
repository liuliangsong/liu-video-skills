# 分镜“动作导演”前置门禁 (`planning.md`)

> 参考抖音精选 / 知识区高审美信息图标准：拒绝「大标题 + 副标题 + 3 个标签」的 PPT 复读机分镜。  
> **核心准则：观众会记住的那一下，谁对谁做了什么动作，把这段要讲的判断演出来。**

## 一、写 `storyboard.json` 前的灵魂三问

每写一段分镜（`3–7s`），先写清下面三列再挑组件：

| 列项 | 问自己 | 示例 |
| :--- | :--- | :--- |
| **配音原文** | 这几秒口播在说什么判断？ | “你把画面任务、研究资料、对话记录、代码修改全塞在同一个窗口里。” |
| **视觉动作（看到什么）** | 谁对谁做了什么动作？**不要用“卡片列出4点”敷衍** | 桌面散落多张手绘线框文档，说到哪张哪张亮橙色框浮起、其余后退虚化。 |
| **匹配场景组件** | 用哪个组件演出这个动作？ | `document-desk`（配 `focusAtWord` 自动切换焦点） |

## 二、反 PPT 组件选型对照表

- **痛点 / 混杂 / 对比多份上下文** → `document-desk`（`docs[]` + `focusAtWord`）
- **流程拉长 / 累积 / 上下文溢出 / 分流** → `track-flow`（U 型几何轨道 + 进度线 + `nodes[].atWord`）
- **概念隐喻 / 场景切换 / 设计规范展示** → `story-window`（macOS 三点白窗画框 + 暖水彩插画 + 左侧小卡对比）
- **核心判断 / 一句话原则 / 正反对照总结** → `pinned-note`（图钉折角纸卡 + 随语音画出的橙色手绘下划线 + 左下参考卡）
- **真实操作证据 / 终端或网页演示** → `clean-screen-demo`（大画幅无干扰录屏 + 左上角克制小标）

## 三、视觉与动效融合铁律（原引擎底座 + 结构化信息图）

1. **保留原有引擎核心优势（不可降级）**：完整保留每个模板自带的**背景与材质**（`LiquidSilkShader` GLSL 丝绸流光、景深光斑、`GlassPanel` 磨砂玻璃与 3D 质感）、**镜头与转场**（`CameraRig` 呼吸景深、`InfiniteStage` 空间穿梭、`whip-pan` / `match-zoom` / `zoom-whip` / `flip` / `cube`）和**语音联动特效**（`logoStrips`、`imageCallouts` 抠图指向与虚焦推拉、`semanticFx`、`VoiceVisualizer`、`CinematicAudioLayer` 情绪混音）。
2. **叠加结构化信息图与动作表达**：需要拆解对比、步骤或核心结论时，混排反 PPT 动图组件（`document-desk` / `track-flow` / `story-window` / `pinned-note` / `clean-screen-demo`），**组件会自动继承当前主题的磨砂玻璃与立体景深材质**，不再变成死板白底 PPT。
3. **配图与字幕克制高级**：AI 生成配图优先 `--style storybook-warm | poster-editorial | realistic | cutout`（拒绝违和动漫风），装入 `story-window` 或 `Cover3x4` / `Cover16x9`（`coverStyle: "poster"`）；字幕推荐克制通透的 `subtitleStyle: "soft-paper"`，**自动适配各主题的磨砂白/暗玻璃质感**，不让彩色弹跳词条喧宾夺主。
4. **纯暖纸主题仅为可选项**：`editorial-paper` 仅作为可选静态纸感风格保留；7 套主模板（`vision-glass`、`linear-dark` 等）始终锁定各自的主题背景、3D 镜头转场与语音联动特效。
