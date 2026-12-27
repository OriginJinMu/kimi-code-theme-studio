#!/usr/bin/env python3
"""Kimi Code Theme Studio (kct) cross-platform uninstaller."""
import argparse
import os
import re
import shutil
import sys
from install import default_dist

TAG_RE = re.compile(r'\s*<script src="/kct/theme-studio\.js[^"]*"></script>')


def main():
    ap = argparse.ArgumentParser(description='Uninstall Kimi Code Theme Studio (kct) without touching KCM')
    ap.add_argument('--dir', default=default_dist(), help='Target desktop-dist directory')
    ap.add_argument('--keep-files', action='store_true', help='Only remove the script tag, keep desktop-dist/kct')
    args = ap.parse_args()

    dist = os.path.abspath(args.dir)
    index_path = os.path.join(dist, 'index.html')
    if not os.path.isfile(index_path):
        raise SystemExit(f'index.html not found in {dist}')

    with open(index_path, 'r', encoding='utf-8') as f:
        html = f.read()
    had_kcm = '/kcm/loader.js' in html
    new_html = TAG_RE.sub('', html)
    with open(index_path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(new_html)

    dst_kct = os.path.join(dist, 'kct')
    if not args.keep_files and os.path.isdir(dst_kct):
        shutil.rmtree(dst_kct)

    with open(index_path, 'r', encoding='utf-8') as f:
        chk = f.read()
    assert 'kct/theme-studio.js' not in chk
    assert ('/kcm/loader.js' in chk) == had_kcm
    rk = '⌘R' if sys.platform == 'darwin' else 'Ctrl+R'
    print(f'UNINSTALL OK. Press {rk} in Kimi Code to restore official appearance.')


if __name__ == '__main__':
    main()
