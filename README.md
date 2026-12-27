# Kimi Code Theme Studio（主题工坊）v1.0.0

为 **Kimi Code Desktop** 打造的轻量级主题与壁纸工坊：**默认内置原创 4K《暗月棱镜 · 长笛》壁纸、支持拖拽 `.ktp` / `.zip` 主题资源包一键安装、零后端进程、零遥测上传、不改 `app.asar`、可与 KCM 共存。**

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)
![Platform](https://img.shields.io/badge/Platform-macOS%20%7C%20Windows-lightgrey.svg)
![Kimi Code](https://img.shields.io/badge/Kimi%20Code-1.8.0%20%7C%201.8.1-blueviolet.svg)

### 默认主题预览（4K 3840×2160）

![暗月棱镜 · 长笛](docs/preview-default.jpg)

---

## 核心特性

- **极简默认**：安装后壁纸库默认**仅内置《暗月棱镜 · 长笛》4K 壁纸**这一款主题，安装包干净清爽。
- **拖拽资源包即装（`.ktp` / `.zip`）**：打开主题工坊面板，把任意 `.ktp` / `.zip` 主题资源包（或单个 `.mp4` / `.webm` / `.webp` / `.jpg` / `.png` / `.gif`）拖进虚线区即可自动解压、入库并应用。
  - **带 `theme.json` 的标准资源包（`.ktp`）**：一键同时还原壁纸、封面、缩略图、配色预设、强调色、模糊/压暗/浓度与对焦构图参数。
  - **普通 `.zip` 压缩包**：无 `theme.json` 也能自动识别包内视频/图片并完成导入。
  - **内置零依赖 ZIP 引擎**：支持导出当前主题为可分享的 `.ktp` 资源包（前端原生 CRC32 打包），也支持 `DecompressionStream` 解压压缩包。
- **音量调节与一键静音**：支持 `0%–100%` 音量滑杆与静音开关（默认静音防打扰）；窗口隐藏、失焦或切至静态模式时自动停音不漏音。
- **动态 / 静态一键切换**：静态模式立即暂停视频解码与微光粒子，极致省电省内存；导入动态视频时自动抽取高清静态帧（最高 1920px）。
- **口令与直链流式导入（省内存）**：支持 `KCT1:...` 主题口令导入/复制、内置短口令（`FLUTE` / `FLUTE-ABYSS` / `FLUTE-MIST` / `FLUTE-PURE`），以及 `http(s)://` 直链流式播放（零本地 IndexedDB 占用，可选离线缓存）。
- **多方向构图与适配**：提供 `智能自适应`、`自由对焦铺满`、`完整展示` 三种模式；`自由对焦铺满` 附带水平/垂直对焦、画面缩放（100%–135%）与快捷方向按钮（居左/居中/居右/偏上/偏下/还原缩放）。
- **macOS 1.8.1 & 流畅度优化**：修复 macOS 毛玻璃（vibrancy）透明度覆盖、`⌥K` 快捷键与系统深浅色自动联动；GPU 合成层隔离、ProMotion 高刷屏粒子 30fps 节流、`ResizeObserver` 监听无轮询。

---

## Release v1.0.0 附件说明

| 附件 | 说明 |
| :--- | :--- |
| `kimi-code-theme-studio-v1.0.0.zip` | 完整双平台安装包（含 macOS / Windows / Python 脚本、资源包打包工具与默认 4K 长笛壁纸） |
| `default-flute.webp` | 单独发布的 4K 默认壁纸原图（3840×2160 WebP） |
| `flute-prism-pack.ktp` | 官方示例 `.ktp` 主题资源包（可直接拖进面板体验资源包导入） |

---

## 安装指南

### macOS（零 Python / Node 依赖，推荐）

1. 下载并解压 `kimi-code-theme-studio-v1.0.0.zip`。
2. 打开「终端（Terminal.app）」，进入解压目录执行：

   ```bash
   bash ./install.sh
   ```

   自定义安装位置可加参数：`bash ./install.sh --dir "/你的路径/Kimi Code.app/Contents/Resources/desktop-dist"`。
3. 回到 Kimi Code 按 **`⌘R`**（或重开客户端），输入框上方即会出现「主题」小胶囊；按 **`⌥K`** 打开/收起面板，`Esc` 或点击空白处关闭。

> 若在终端或 IDE 中遇到 `Operation not permitted`，请在「系统设置 → 隐私与安全性 → App 管理」开启对应终端开关后重试。

- **更新后恢复**：双击解压目录内的 **`restore.command`**，再按 `⌘R`。
- **卸载**：运行 `bash ./uninstall.sh` 后按 `⌘R` 即恢复官方原貌。

### Windows（零 Python 依赖，推荐）

1. 下载并解压 `kimi-code-theme-studio-v1.0.0.zip`。
2. 右键「在终端中打开」，执行：

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
   ```

   自定义安装目录可加 `-DistDir "你的路径\resources\desktop-dist"`。
3. 回到 Kimi Code 按 **`Ctrl+R`** 生效；按 **`Alt+K`** 打开/收起面板。

- **更新后恢复**：双击包内 **`restore.cmd`**，再按 `Ctrl+R`。
- **卸载**：运行 `powershell -NoProfile -ExecutionPolicy Bypass -File .\uninstall.ps1` 后按 `Ctrl+R`。

### 通用 Python 3 方式

```bash
python3 install.py        # 可选 --dir 指定 desktop-dist
python3 uninstall.py      # 卸载
```

---

## 制作自己的 `.ktp` 主题资源包

### 方式一：面板内一键导出
在 Kimi Code 主题工坊导入本地视频/图片并调好配色与构图后，点击 **「导出当前为 .ktp 资源包」** 即可下载可分享的 `.ktp` 文件。

### 方式二：命令行批量打包（`tools/pack_theme.py`）
```bash
python3 tools/pack_theme.py \
  --media wallpaper.mp4 \
  --poster cover.jpg \
  --thumb thumb.jpg \
  --name "我的自定义主题" \
  --palette prism \
  --out my-theme.ktp
```

### `theme.json` 标准格式（`kct-pack-v1`）
```json
{
  "format": "kct-pack-v1",
  "name": "暗月棱镜 · 长笛",
  "author": "OriginJinMu",
  "kind": "image",
  "media": "wallpaper.webp",
  "thumb": "thumb.jpg",
  "anchorX": 0.34,
  "anchorY": 0.48,
  "motionMode": "dynamic",
  "preset": {
    "palette": "prism",
    "accent": "#8ab4ff",
    "scrim": 28,
    "blur": 0,
    "opacity": 56,
    "fitMode": "adaptive",
    "focusX": 50,
    "focusY": 50,
    "zoom": 100
  }
}
```

---

## 适配版本与安全性说明

- **适配版本**：Kimi Code Desktop **`1.8.0 / 1.8.1`**（macOS & Windows）
- **零侵入原则**：仅向 `desktop-dist/index.html` 插入一行 `<script src="/kct/theme-studio.js?v=...">`，绝不修改 `app.asar`、登录态、Token 或任何 API 请求；精确保留 `/kcm/loader.js`（KCM 共存）。
- **macOS 提示**：修改 `.app` 包内文件会使 Apple 代码签名校验失效（不影响本机运行，卸载或重装官方包即可恢复）；客户端自动更新会替换 `desktop-dist/`，更新后双击 `restore.command` / `restore.cmd` 即可恢复（已导入的主题资源包保存在 IndexedDB 中不会丢失）。

---

## 开源协议

本项目采用 **[GNU General Public License v3.0（GPL-3.0）](LICENSE)** 强开源协议发布。任何再分发或基于本项目的衍生修改作品均须同样以 GPL-3.0 协议开源并披露完整源代码。

© 2026 **OriginJinMu**
