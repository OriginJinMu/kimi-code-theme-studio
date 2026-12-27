#!/usr/bin/env bash
# macOS Finder double-click recovery script after Kimi Code updates
set -euo pipefail
cd "$(dirname "$0")"
bash ./install.sh
echo ""
read -r -p "按回车键关闭窗口..." _ || true
