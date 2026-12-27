#!/usr/bin/env python3
"""Kimi Code Theme Studio (kct) cross-platform installer."""
import argparse
import hashlib
import os
import re
import shutil
import subprocess
import sys
from datetime import datetime

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC_DIR = os.path.join(ROOT, 'runtime', 'kct')
TAG_RE = re.compile(r'\s*<script src="/kct/theme-studio\.js[^"]*"></script>')


def default_dist():
    local = os.environ.get('LOCALAPPDATA')
    if local:
        p = os.path.join(local, 'Programs', 'Kimi Code', 'resources', 'desktop-dist')
        if os.path.isdir(p):
            return p
    for mac in (
        '/Applications/Kimi Code.app/Contents/Resources/desktop-dist',
        os.path.expanduser('~/Applications/Kimi Code.app/Contents/Resources/desktop-dist'),
    ):
        if os.path.isdir(mac):
            return mac
    return os.path.join(local or '', 'Programs', 'Kimi Code', 'resources', 'desktop-dist')


def main():
    ap = argparse.ArgumentParser(description='Install Kimi Code Theme Studio (kct) into desktop-dist')
    ap.add_argument('--dir', default=default_dist(), help='Target desktop-dist directory')
    args = ap.parse_args()

    dist = os.path.abspath(args.dir)
    index_path = os.path.join(dist, 'index.html')
    if not os.path.isfile(index_path):
        raise SystemExit(f'index.html not found in {dist}. Pass --dir if custom location.')
    js_src = os.path.join(SRC_DIR, 'theme-studio.js')
    css_src = os.path.join(SRC_DIR, 'theme-studio.css')
    img_src = os.path.join(SRC_DIR, 'themes', 'default-flute.webp')
    for req in (js_src, css_src, img_src):
        if not os.path.isfile(req):
            raise SystemExit(f'missing required file: {req}')

    node = shutil.which('node')
    if node:
        subprocess.run([node, '--check', js_src], check=True)

    hsh = hashlib.sha256()
    with open(js_src, 'rb') as f:
        hsh.update(f.read())
    with open(css_src, 'rb') as f:
        hsh.update(f.read())
    hsh.update(str(os.path.getsize(img_src)).encode())
    ver = hsh.hexdigest()[:12]

    with open(index_path, 'r', encoding='utf-8') as f:
        html = f.read()
    bak_once = os.path.join(dist, 'index.html.bak-kct')
    if not os.path.exists(bak_once):
        shutil.copy2(index_path, bak_once)
    bak_dir = os.path.join(ROOT, 'backups')
    os.makedirs(bak_dir, exist_ok=True)
    ts = datetime.now().strftime('%Y%m%d_%H%M%S')
    with open(os.path.join(bak_dir, f'index.html.{ts}.html'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(html)

    had_kcm = '/kcm/loader.js' in html
    dst_kct = os.path.join(dist, 'kct')
    if os.path.isdir(dst_kct):
        shutil.rmtree(dst_kct)
    shutil.copytree(SRC_DIR, dst_kct)

    clean = TAG_RE.sub('', html)
    if '</head>' not in clean:
        raise SystemExit('</head> not found in index.html; aborted.')
    tag = f'<script src="/kct/theme-studio.js?v={ver}"></script>'
    new_html = clean.replace('</head>', f'      {tag}\n</head>', 1)
    with open(index_path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(new_html)

    with open(index_path, 'r', encoding='utf-8') as f:
        chk = f.read()
    cnt = chk.count('/kct/theme-studio.js')
    kcm_ok = ('/kcm/loader.js' in chk) == had_kcm
    files_ok = all(os.path.isfile(os.path.join(dst_kct, rel)) for rel in (
        'theme-studio.js', 'theme-studio.css', os.path.join('themes', 'default-flute.webp')
    ))
    print('target:', dist)
    print('tag:', tag)
    print(f'kct tag count: {cnt} (expect 1), KCM preserved: {kcm_ok}, files ok: {files_ok}')
    if cnt != 1 or not kcm_ok or not files_ok:
        raise SystemExit('post-install verification FAILED')
    rk = '⌘R' if sys.platform == 'darwin' else 'Ctrl+R'
    hk = '⌥K' if sys.platform == 'darwin' else 'Alt+K'
    print(f'INSTALL OK! Press {rk} in Kimi Code to apply ({hk} opens Theme Studio).')


if __name__ == '__main__':
    main()
