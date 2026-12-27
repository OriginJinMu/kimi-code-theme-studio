#!/usr/bin/env bash
# Kimi Code Theme Studio (kct) — macOS zero-dependency installer
# Author: OriginJinMu | License: GNU GPL v3.0 or later
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC_DIR="$ROOT/runtime/kct"
DIST_DIR=""

usage() {
  echo "用法: bash install.sh [--dir <desktop-dist 路径>]"
  exit 1
}

while [ $# -gt 0 ]; do
  case "$1" in
    --dir)
      [ $# -ge 2 ] || usage
      DIST_DIR="$2"
      shift 2
      ;;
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
JS_SRC="$SRC_DIR/theme-studio.js"
CSS_SRC="$SRC_DIR/theme-studio.css"
DEFAULT_IMG="$SRC_DIR/themes/default-flute.webp"

if [ ! -f "$INDEX_PATH" ]; then
  echo "错误: 未找到 ${INDEX_PATH}，自定义安装路径请传 --dir。" >&2
  exit 1
fi
if [ ! -f "$JS_SRC" ] || [ ! -f "$CSS_SRC" ] || [ ! -f "$DEFAULT_IMG" ]; then
  echo "错误: 安装包缺少 runtime/kct 核心文件，请确认已完整解压。" >&2
  exit 1
fi

PROBE="$DIST_DIR/.kct-write-probe.$$"
if ! touch "$PROBE" 2>/dev/null; then
  echo "错误: 无法写入 ${DIST_DIR}（可能被 macOS「App 管理」隐私保护拦截）。" >&2
  echo "请前往「系统设置 → 隐私与安全性 → App 管理」开启当前终端开关后重试，或在弹窗点击「允许」。" >&2
  exit 1
fi
rm -f "$PROBE"

JSC="/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc"
if command -v node >/dev/null 2>&1; then
  node --check "$JS_SRC"
elif [ -x "$JSC" ]; then
  "$JSC" -e "const src = readFile(arguments[0]); new Function(src);" -- "$JS_SRC" >/dev/null
fi

JS_HASH="$(shasum -a 256 "$JS_SRC" | awk '{print substr($1,1,10)}')"
CSS_HASH="$(shasum -a 256 "$CSS_SRC" | awk '{print substr($1,1,6)}')"
IMG_SIZE="$(stat -f%z "$DEFAULT_IMG" 2>/dev/null || wc -c < "$DEFAULT_IMG" | tr -d ' ')"
VER="${JS_HASH}-${CSS_HASH}-${IMG_SIZE}"
TAG="<script src=\"/kct/theme-studio.js?v=${VER}\"></script>"

BAK_ONCE="$DIST_DIR/index.html.bak-kct"
if [ ! -f "$BAK_ONCE" ]; then
  cp -p "$INDEX_PATH" "$BAK_ONCE"
fi
BACKUPS_DIR="$ROOT/backups"
mkdir -p "$BACKUPS_DIR"
STAMP="$(date +%Y%m%d_%H%M%S)"
cp -p "$INDEX_PATH" "$BACKUPS_DIR/index.html.${STAMP}.html"

HAD_KCM=0
if grep -q '/kcm/loader\.js' "$INDEX_PATH"; then
  HAD_KCM=1
fi

DST_KCT="$DIST_DIR/kct"
rm -rf "$DST_KCT"
mkdir -p "$DST_KCT"
cp -R "$SRC_DIR"/. "$DST_KCT"/
chmod -R u+rwX,go+rX "$DST_KCT"

if ! grep -q '</head>' "$INDEX_PATH"; then
  echo "错误: index.html 中未找到 </head>，已中止写入。" >&2
  exit 1
fi

TMP_HTML="$(mktemp)"
trap 'rm -f "$TMP_HTML"' EXIT
KCT_TAG="$TAG" perl -0777 -pe '
  s/\s*<script src="\/kct\/theme-studio\.js[^"]*"><\/script>//g;
  my $tag = $ENV{KCT_TAG};
  s/<\/head>/      $tag\n<\/head>/s;
' "$INDEX_PATH" > "$TMP_HTML"
cat "$TMP_HTML" > "$INDEX_PATH"

COUNT_KCT="$(grep -c '/kct/theme-studio\.js' "$INDEX_PATH" || true)"
NOW_KCM=0
if grep -q '/kcm/loader\.js' "$INDEX_PATH"; then
  NOW_KCM=1
fi
KCM_OK="true"
[ "$HAD_KCM" -ne "$NOW_KCM" ] && KCM_OK="false"

FILES_OK="false"
if [ -f "$DST_KCT/theme-studio.js" ] && [ -f "$DST_KCT/theme-studio.css" ] && [ -f "$DST_KCT/themes/default-flute.webp" ]; then
  FILES_OK="true"
fi

echo "Target: $DIST_DIR"
echo "Tag: $TAG"
echo "kct tag count: $COUNT_KCT (expect 1), KCM preserved: $KCM_OK, files ok: $FILES_OK"
if [ "$COUNT_KCT" -ne 1 ] || [ "$KCM_OK" != "true" ] || [ "$FILES_OK" != "true" ]; then
  echo "安装校验失败！" >&2
  exit 1
fi

echo ""
echo "INSTALL OK! 请回到 Kimi Code 按 ⌘R（或重开客户端）生效；按 ⌥K 打开「主题工坊」。"
