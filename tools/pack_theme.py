#!/usr/bin/env python3
"""Build a drag-and-drop .ktp Theme Pack (ZIP STORE) for Kimi Code Theme Studio.

Example:
  python3 tools/pack_theme.py --media wall.mp4 --poster cover.jpg --thumb thumb.jpg \
      --name "暗月棱镜 · 长笛" --palette prism --out flute-prism.ktp
"""
import argparse
import json
import os
import zipfile

VIDEO_EXTS = {'.mp4', '.webm'}
IMAGE_EXTS = {'.webp', '.jpg', '.jpeg', '.png', '.gif'}


def main():
    ap = argparse.ArgumentParser(description='Pack a wallpaper video or image into a .ktp Theme Pack')
    ap.add_argument('--media', required=True, help='Path to wallpaper video (.mp4/.webm) or image (.webp/.jpg/.png/.gif)')
    ap.add_argument('--name', required=True, help='Display name of the theme')
    ap.add_argument('--out', required=True, help='Output .ktp file path')
    ap.add_argument('--poster', help='Optional static cover image for video wallpapers')
    ap.add_argument('--thumb', help='Optional card thumbnail image')
    ap.add_argument('--palette', default='prism', choices=['prism', 'abyss', 'mist', 'pure'])
    ap.add_argument('--accent', default='#8ab4ff')
    ap.add_argument('--scrim', type=int, default=28)
    ap.add_argument('--blur', type=int, default=0)
    ap.add_argument('--opacity', type=int, default=56)
    ap.add_argument('--fit-mode', default='adaptive', choices=['adaptive', 'cover', 'contain'])
    ap.add_argument('--motion-mode', default='dynamic', choices=['dynamic', 'static'])
    ap.add_argument('--anchor-x', type=float, default=0.34)
    ap.add_argument('--anchor-y', type=float, default=0.48)
    ap.add_argument('--author', default='OriginJinMu')
    args = ap.parse_args()

    if not os.path.isfile(args.media):
        raise SystemExit(f'media file not found: {args.media}')
    ext = os.path.splitext(args.media)[1].lower()
    if ext in VIDEO_EXTS:
        kind = 'video'
    elif ext in IMAGE_EXTS:
        kind = 'image'
    else:
        raise SystemExit(f'unsupported media extension: {ext}')

    media_arc = f'wallpaper{ext}'
    manifest = {
        'format': 'kct-pack-v1',
        'name': args.name,
        'author': args.author,
        'kind': kind,
        'media': media_arc,
        'anchorX': max(0.0, min(1.0, args.anchor_x)),
        'anchorY': max(0.0, min(1.0, args.anchor_y)),
        'motionMode': args.motion_mode,
        'preset': {
            'palette': args.palette,
            'accent': args.accent,
            'scrim': max(0, min(95, args.scrim)),
            'blur': max(0, min(20, args.blur)),
            'opacity': max(20, min(100, args.opacity)),
            'fitMode': args.fit_mode,
            'focusX': 50,
            'focusY': 50,
            'zoom': 100,
        },
    }

    entries = []
    if args.poster:
        if not os.path.isfile(args.poster):
            raise SystemExit(f'poster file not found: {args.poster}')
        p_ext = os.path.splitext(args.poster)[1].lower()
        p_arc = f'poster{p_ext}'
        manifest['poster'] = p_arc
        entries.append((args.poster, p_arc))

    if args.thumb:
        if not os.path.isfile(args.thumb):
            raise SystemExit(f'thumb file not found: {args.thumb}')
        t_ext = os.path.splitext(args.thumb)[1].lower()
        t_arc = f'thumb{t_ext}'
        manifest['thumb'] = t_arc
        entries.append((args.thumb, t_arc))

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    with zipfile.ZipFile(args.out, 'w', compression=zipfile.ZIP_STORED) as zf:
        zf.writestr('theme.json', json.dumps(manifest, ensure_ascii=False, indent=2).encode('utf-8'))
        zf.write(args.media, arcname=media_arc)
        for src, arc in entries:
            zf.write(src, arcname=arc)

    print(f'PACK OK: {args.out} ({os.path.getsize(args.out)} bytes)')


if __name__ == '__main__':
    main()
