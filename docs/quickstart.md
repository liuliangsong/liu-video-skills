# 快速部署与 5 步实战指南

[返回首页](../README.md) · [查看完整视觉图鉴](themes-gallery.md)

---

## 一、环境准备（支持一键自动体检与安装）

本仓库提供纯 Python 标准库编写的 `pipeline/setup_env.py`（已同步内置到全部 7 个 Skill 的 `scripts/` 中），可自动检测系统与显卡并分流安装：

```powershell
# 1. 只读体检（自动识别是否有 NVIDIA 显卡、FFmpeg、Node.js 与 Python 环境）
python .\pipeline\setup_env.py --check --workspace . --json

# 2. 一键自动补齐缺失环境（有 N 卡装 CUDA 加速版，无独显自动切轻量 CPU 版）
python .\pipeline\setup_env.py --install --workspace .
```

如需纯手动分步安装，也可按以下三步操作：

### 1. 基础运行依赖
* **Node.js 20+** 与 **pnpm**（用于 Remotion 4 渲染）
* **Python 3.10+**（推荐 3.11）
* **FFmpeg**（用于人声降噪、交叉淡化无爆音拼接与响度标准化）

Windows 下可通过 `winget` 一键安装：

```powershell
winget install --id Gyan.FFmpeg -e
winget install --id Python.Python.3.11 -e
```

### 2. 配置 Python 语音识别环境（推荐 NVIDIA CUDA）

```powershell
python -m venv .venv
# 如需 RTX 显卡 GPU 加速，先安装 PyTorch CUDA 12.4：
.\.venv\Scripts\python.exe -m pip install torch torchaudio --index-url https://download.pytorch.org/whl/cu124
# 再安装 faster-whisper 与音频依赖：
.\.venv\Scripts\python.exe -m pip install -r .\pipeline\requirements.txt
```

### 3. 安装 Remotion 视频引擎依赖

```powershell
cd studio
pnpm install
pnpm run typecheck
```

---

## 二、5 步标准生产流水线

### 第 1 步：准备本期素材
新建一期目录 `episodes\ep01\{raw, assets, output}`：
* **`raw\`**：放入你的原始口播录音（小技巧：录错、卡壳或语气不满意时**不要按暂停**，停顿 1 秒直接从这句开头重说一遍）。
* **`assets\`**：放入想在视频中展示的截图、录屏、PDF 切片或实测画面（供 Remotion 引用的文件可复制到 `studio\public\episodes\ep01\`）。

### 第 2 步：GPU 毫秒级转写

```powershell
.\.venv\Scripts\python.exe .\pipeline\transcribe.py `
  --input .\episodes\ep01\raw\voice.wav `
  --output .\episodes\ep01\output\transcript.json
```

输出 `transcript.json`（含字级时间戳）与便于核对的 `transcript.txt`。

### 第 3 步：自动删重说与去气口

由 Agent（或手动）审校 `transcript.txt`，保留每句话最流畅的最终版本并剔除废遍和口癖，保存为 `edl.json` 后运行：

```powershell
.\.venv\Scripts\python.exe .\pipeline\cut_audio.py `
  --input .\episodes\ep01\raw\voice.wav `
  --edl .\episodes\ep01\output\edl.json `
  --transcript .\episodes\ep01\output\transcript.json `
  --output-audio .\episodes\ep01\output\clean.wav `
  --output-captions .\episodes\ep01\output\aligned_captions.json
```

`cut_audio.py` 会自动完成高通滤波、降噪、`-14 LUFS` 平台标准响度统一、20ms 交叉淡化无爆音拼接，并将所有字幕与字级时间戳精确重映射到裁剪后的新时间轴。

### 第 4 步：编写 `storyboard.json` 并选择视觉主题
在 `meta.theme` 中填入任意一款视觉方案 ID（默认为 `"vision-glass"`）：
`linear-dark` | `apple-light` | `warm-graphite` | `ivory-editorial` | `monochrome-vercel` | `vision-glass` | `emerald-lab`

包装为 `{ "data": <storyboard> }` 保存为 `render_props.json`。

### 第 5 步：可视化预览与多端出片

```powershell
cd studio
# 本地实时交互预览
pnpm dev

# 一套数据同时导出 16:9 横屏、9:16 竖屏、3:4 封面
pnpm exec remotion render Master16x9 ..\episodes\ep01\output\master_16x9.mp4 --props=..\episodes\ep01\output\render_props.json
pnpm exec remotion render Vertical9x16 ..\episodes\ep01\output\vertical_9x16.mp4 --props=..\episodes\ep01\output\render_props.json
pnpm exec remotion still Cover3x4 ..\episodes\ep01\output\cover_3x4.png --props=..\episodes\ep01\output\render_props.json
```
