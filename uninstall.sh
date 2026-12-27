#!/usr/bin/env bash
# Kimi Code Theme Studio (kct) — macOS uninstaller (preserves KCM)
# Author: OriginJinMu | License: GNU GPL v3.0 or later
set -euo pipefail

DIST_DIR=""
KEEP_FILES=0

usage() {
  echo "用法: bash uninstall.sh [--dir <desktop-dist 路径>] [--keep-files]"
  exit 1
}

while [ $# -gt 0 ]; do
  case "$1" in
    --dir) [ $# -ge 2 ] || usage; DIST_DIR="$2"; shift 2 ;;
    --keep-files) KEEP_FILES=1; shift ;;
    -h|--help) usage ;;
    *) echo "未知参数: $1" >&2; usage ;;
  esac
done

if [ -z "$DIST_DIR" ]; then
  if [ -d "/Applications/Kimi Code.app/Contents/Resources/desktop-dist" ]; then
    DIST_DIR="/Applications/Kimi Code.app/Contents/Resources/desktop-dist"
  elif [ -d "$HOME/Applications/Kimi Code.app/Contents/Resources/desktop-dist" ]; then
    DIST_DIR="$HOME/Applications/Kimi Code.app/Contents/Resources/desktop-dist"
  else
    DIST_DIR="/Applications/Kimi Code.app/Contents/Resources/desktop-dist"
  fi
fi

INDEX_PATH="$DIST_DIR/index.html"
if [ ! -f "$INDEX_PATH" ]; then
  echo "错误: 未找到 ${INDEX_PATH}" >&2
  exit 1
fi

PROBE="$DIST_DIR/.kct-write-probe.$$"
if ! touch "$PROBE" 2>/dev/null; then
  echo "错误: 无法写入 ${DIST_DIR}（可能被 macOS「App 管理」隐私保护拦截）。" >&2
  echo "请前往「系统设置 → 隐私与安全性 → App 管理」开启当前终端开关后重试。" >&2
  exit 1
fi
rm -f "$PROBE"

HAD_KCM=0
grep -q '/kcm/loader\.js' "$INDEX_PATH" && HAD_KCM=1

TMP_HTML="$(mktemp)"
trap 'rm -f "$TMP_HTML"' EXIT
perl -0777 -pe 's/\s*<script src="\/kct\/theme-studio\.js[^"]*"><\/script>//g;' "$INDEX_PATH" > "$TMP_HTML"
cat "$TMP_HTML" > "$INDEX_PATH"

[ "$KEEP_FILES" -eq 0 ] && rm -rf "$DIST_DIR/kct"

NOW_KCM=0
grep -q '/kcm/loader\.js' "$INDEX_PATH" && NOW_KCM=1
if grep -q 'kct/theme-studio\.js' "$INDEX_PATH" || [ "$HAD_KCM" -ne "$NOW_KCM" ]; then
  echo "卸载校验失败！" >&2
  exit 1
fi

echo "UNINSTALL OK! 请回到 Kimi Code 按 ⌘R 恢复官方原貌。"
