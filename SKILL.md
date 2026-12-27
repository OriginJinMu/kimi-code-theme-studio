---
name: kimi-code-theme-studio
description: 为 Kimi Code Desktop（macOS / Windows）安装、卸载、恢复 Kimi Code Theme Studio（kct）主题工坊，并支持 .ktp / .zip 主题资源包打包指引。
---

# Kimi Code Theme Studio（kct）v1.0.0 安装与维护指引

本工具仅向 `desktop-dist/index.html` 注入一行 `<script src="/kct/theme-studio.js?v=...">`，不修改 `app.asar` 或官方 bundle，可与 KCM 共存。

## 安装
- **macOS**：`bash "<解压目录>/install.sh"`（自定义路径加 `--dir "<desktop-dist 路径>"`），完成后提示用户在 Kimi Code 按 `⌘R` 生效、`⌥K` 打开面板。
- **Windows**：`powershell -NoProfile -ExecutionPolicy Bypass -File "<解压目录>\install.ps1"`，完成后按 `Ctrl+R` 生效、`Alt+K` 打开面板。
- **通用**：`python3 install.py`。

## 卸载
运行 `uninstall.sh`（macOS）、`uninstall.ps1`（Windows）或 `uninstall.py`，只移除 `/kct/theme-studio.js` 与 `desktop-dist/kct/`，不动 KCM。

## 资源包导入与制作
- 打开主题工坊面板后，直接把 `.ktp` / `.zip` 主题资源包（或单个视频/图片）拖入虚线框即可安装。
- 命令行打包：`python3 tools/pack_theme.py --media <file> --name "<主题名>" --out <output.ktp>`。

## 验收标准
- `index.html` 中 `/kct/theme-studio.js` 恰好出现 1 次，原有 `/kcm/loader.js`（若有）完整保留。
- `desktop-dist/kct/theme-studio.js`、`theme-studio.css`、`themes/default-flute.webp` 存在。
- `app.asar` 与主程序二进制未改动。
