/* Kimi Code Theme Studio (kct) v1.0.1
 * Clean-room pure-frontend theme & wallpaper engine with zero-dependency drag-and-drop .ktp/.zip theme packs.
 * Author: OriginJinMu
 * License: GNU GPL v3.0 or later
 */
(() => {
  if (window.__kctStudioLoaded) return;
  window.__kctStudioLoaded = true;

  const VERSION = '1.0.1';
  const STORAGE_KEY = 'kct.studio.v1';
  const DB_NAME = 'kct-studio-db';
  const DB_STORE = 'packs';
  const IS_MAC = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
  const HOTKEY_HINT = IS_MAC ? '⌥K' : 'Alt+K';
  const GLINT_FRAME_MS = 33;

  let scriptOriginUrl = '';
  let buildTag = String(Date.now());
  try {
    scriptOriginUrl = (document.currentScript && document.currentScript.src) || '';
    buildTag = new URL(scriptOriginUrl).searchParams.get('v') || buildTag;
  } catch (_) {}
  const BASE_DIR = scriptOriginUrl ? new URL('.', scriptOriginUrl).href : '/kct/';
  const assetUrl = (rel) => BASE_DIR + rel + (rel.includes('?') ? '&' : '?') + 'v=' + encodeURIComponent(buildTag);

  // Single default built-in theme (exclusively the 4K Dark Moon Prism Flute artwork)
  const BUILTIN_THEMES = [
    {
      id: 'default-flute',
      name: '暗月棱镜 · 长笛',
      kind: 'image',
      storage: 'builtin',
      file: 'themes/default-flute.webp',
      thumb: 'themes/default-flute-thumb.jpg',
      anchorX: 0.34,
      anchorY: 0.48
    }
  ];

  const PALETTES = {
    prism: {
      label: '暗月棱镜',
      dark: { bg: [10, 14, 28], side: [8, 12, 24], bubble: [50, 68, 124], comp: [15, 22, 44] },
      light: { bg: [248, 250, 255], side: [240, 244, 255], bubble: [210, 224, 255], comp: [255, 255, 255] }
    },
    abyss: {
      label: '深海冰蓝',
      dark: { bg: [8, 20, 36], side: [7, 17, 30], bubble: [26, 82, 118], comp: [12, 28, 48] },
      light: { bg: [243, 249, 255], side: [232, 244, 255], bubble: [196, 230, 255], comp: [255, 255, 255] }
    },
    mist: {
      label: '雾夜灰紫',
      dark: { bg: [18, 20, 34], side: [15, 17, 29], bubble: [70, 68, 114], comp: [26, 28, 46] },
      light: { bg: [246, 246, 252], side: [238, 239, 248], bubble: [216, 218, 244], comp: [255, 255, 255] }
    },
    pure: { label: '仅换壁纸' }
  };

  const SWATCHES = ['#8ab4ff', '#5fd0ff', '#b996ff', '#f2a4cc'];
  const FIT_MODES = ['adaptive', 'cover', 'contain'];
  const MOTION_MODES = ['dynamic', 'static'];

  const SHORT_CODES = {
    'FLUTE': { themeId: 'default-flute', palette: 'prism', accent: '#8ab4ff', scrim: 28, blur: 0, opacity: 56, fitMode: 'adaptive' },
    'FLUTE-ABYSS': { themeId: 'default-flute', palette: 'abyss', accent: '#5fd0ff', scrim: 26, blur: 0, opacity: 54, fitMode: 'adaptive' },
    'FLUTE-MIST': { themeId: 'default-flute', palette: 'mist', accent: '#b996ff', scrim: 30, blur: 0, opacity: 58, fitMode: 'adaptive' },
    'FLUTE-PURE': { themeId: 'default-flute', palette: 'pure', scrim: 22, blur: 0, opacity: 56, fitMode: 'adaptive' }
  };

  const DEFAULTS = {
    enabled: true,
    themeId: 'default-flute',
    motionMode: 'dynamic',
    muted: true,
    volume: 35,
    palette: 'prism',
    accent: '#8ab4ff',
    scrim: 28,
    blur: 0,
    opacity: 56,
    fitMode: 'adaptive',
    focusX: 50,
    focusY: 50,
    zoom: 100,
    glint: true,
    pauseHidden: true,
    pauseBlurred: false,
    launcherManual: false,
    launcherPos: null,
    drawerPos: null
  };

  const clamp = (val, lo, hi, fallback) => {
    const n = Number(val);
    return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
  };
  const isHex = (s) => typeof s === 'string' && /^#[0-9a-fA-F]{3,6}$/.test(s.trim());
  const isSafeHttp = (s) => {
    if (typeof s !== 'string' || !s.trim()) return false;
    try {
      const u = new URL(s.trim());
      return u.protocol === 'https:' || u.protocol === 'http:';
    } catch (_) {
      return false;
    }
  };
  const rgbaArr = (rgb, a) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
  const hexAlpha = (hex, a) => {
    const clean = String(hex).replace('#', '');
    const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
    const n = parseInt(full, 16);
    if (Number.isNaN(n)) return `rgba(138,180,255,${a})`;
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  };
  const safeCall = (fn) => { try { return fn(); } catch (_) { return undefined; } };

  let library = [];
  let state = { ...DEFAULTS };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      if (Array.isArray(saved.library)) library = saved.library.filter(x => x && x.id && x.name);
      const prefs = { ...saved };
      delete prefs.library;
      state = { ...DEFAULTS, ...prefs };
      if (!PALETTES[state.palette]) state.palette = 'prism';
      if (!FIT_MODES.includes(state.fitMode)) state.fitMode = 'adaptive';
      if (!MOTION_MODES.includes(state.motionMode)) state.motionMode = 'dynamic';
      state.volume = clamp(state.volume, 0, 100, 35);
      state.scrim = clamp(state.scrim, 0, 95, 28);
      state.blur = clamp(state.blur, 0, 20, 0);
      state.opacity = clamp(state.opacity, 20, 100, 56);
      state.focusX = clamp(state.focusX, 0, 100, 50);
      state.focusY = clamp(state.focusY, 0, 100, 50);
      state.zoom = clamp(state.zoom, 100, 135, 100);
      state.muted = typeof state.muted === 'boolean' ? state.muted : true;
    }
  } catch (_) {}

  const persist = () => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, library })); } catch (_) {}
  };

  // ---------- IndexedDB helper ----------
  const openStore = () => new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error('IndexedDB unavailable'));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('DB open failed'));
  });
  const dbExec = async (mode, fn) => {
    const db = await openStore();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, mode);
      const req = fn(tx.objectStore(DB_STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => { try { db.close(); } catch (_) {} };
    });
  };
  const dbPut = (rec) => dbExec('readwrite', (s) => s.put(rec));
  const dbGet = (id) => dbExec('readonly', (s) => s.get(id));
  const dbDel = (id) => dbExec('readwrite', (s) => s.delete(id));

  // ---------- Pure-JS ZIP Reader (STORE + DEFLATE) & Writer (STORE) ----------
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();
  const crc32 = (bytes) => {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };

  const inflateRaw = async (compressed) => {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('当前环境不支持 DEFLATE 解压，请使用无压缩 .ktp 包');
    }
    const ds = new DecompressionStream('deflate-raw');
    const stream = new Blob([compressed]).stream().pipeThrough(ds);
    const ab = await new Response(stream).arrayBuffer();
    return new Uint8Array(ab);
  };

  const safeZipName = (raw) => {
    const norm = String(raw || '').replace(/\\/g, '/').replace(/^\/+/, '');
    if (!norm || norm.includes('\0')) return null;
    const parts = norm.split('/').filter(Boolean);
    if (parts.some(p => p === '..' || p === '.')) return null;
    return parts.join('/');
  };

  // Zero-RAM streaming ZIP reader via File.slice() (STORE = zero-copy Blob slice, DEFLATE = DecompressionStream)
  const unzipPack = async (file) => {
    const fileSize = file.size;
    const tailStart = Math.max(0, fileSize - 65557);
    const tailBuf = await file.slice(tailStart, fileSize).arrayBuffer();
    const tailBytes = new Uint8Array(tailBuf);
    const tailView = new DataView(tailBuf);

    let eocdRel = -1;
    for (let i = tailBytes.length - 22; i >= 0; i--) {
      if (tailView.getUint32(i, true) === 0x06054b50) { eocdRel = i; break; }
    }
    if (eocdRel < 0) throw new Error('不是有效的 .ktp / .zip 压缩包');

    const totalEntries = tailView.getUint16(eocdRel + 10, true);
    const cdSize = tailView.getUint32(eocdRel + 12, true);
    const cdOffset = tailView.getUint32(eocdRel + 16, true);
    if (cdOffset + cdSize > fileSize) throw new Error('压缩包目录结构已损坏');

    const cdBuf = await file.slice(cdOffset, cdOffset + cdSize).arrayBuffer();
    const cdBytes = new Uint8Array(cdBuf);
    const cdView = new DataView(cdBuf);
    const decoder = new TextDecoder('utf-8');
    const files = new Map();

    let ptr = 0;
    for (let idx = 0; idx < totalEntries; idx++) {
      if (ptr + 46 > cdBytes.length || cdView.getUint32(ptr, true) !== 0x02014b50) break;
      const method = cdView.getUint16(ptr + 10, true);
      const compSize = cdView.getUint32(ptr + 20, true);
      const nameLen = cdView.getUint16(ptr + 28, true);
      const extraLen = cdView.getUint16(ptr + 30, true);
      const commentLen = cdView.getUint16(ptr + 32, true);
      const localOff = cdView.getUint32(ptr + 42, true);
      const rawName = decoder.decode(cdBytes.subarray(ptr + 46, ptr + 46 + nameLen));
      ptr += 46 + nameLen + extraLen + commentLen;

      if (rawName.endsWith('/') || rawName.startsWith('__MACOSX/') || rawName.endsWith('/.DS_Store') || rawName === '.DS_Store') continue;
      const cleanName = safeZipName(rawName);
      if (!cleanName) continue;
      if (localOff + 30 > fileSize) continue;

      const lfhBuf = await file.slice(localOff, localOff + 30).arrayBuffer();
      const lfhView = new DataView(lfhBuf);
      if (lfhView.getUint32(0, true) !== 0x04034b50) continue;

      const lNameLen = lfhView.getUint16(26, true);
      const lExtraLen = lfhView.getUint16(28, true);
      const dataStart = localOff + 30 + lNameLen + lExtraLen;
      if (dataStart + compSize > fileSize) continue;

      const mime = guessMime(cleanName);
      if (method === 0) {
        files.set(cleanName, { blob: file.slice(dataStart, dataStart + compSize, mime), size: compSize });
      } else if (method === 8) {
        const compBuf = await file.slice(dataStart, dataStart + compSize).arrayBuffer();
        const inflated = await inflateRaw(new Uint8Array(compBuf));
        files.set(cleanName, { blob: new Blob([inflated], { type: mime }), size: inflated.length });
      }
    }
    return files;
  };

  const buildKtpZip = (entries) => {
    const encoder = new TextEncoder();
    const localChunks = [];
    const centralChunks = [];
    let offset = 0;

    for (const entry of entries) {
      const nameBytes = encoder.encode(entry.name);
      const data = entry.data instanceof Uint8Array ? entry.data : new Uint8Array(entry.data);
      const sum = crc32(data);

      const lfh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lfh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true); // UTF-8
      lv.setUint16(8, 0, true);      // STORE
      lv.setUint32(14, sum, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lfh.set(nameBytes, 30);

      localChunks.push(lfh, data);

      const cdh = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(cdh.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint32(16, sum, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint32(42, offset, true);
      cdh.set(nameBytes, 46);
      centralChunks.push(cdh);

      offset += lfh.length + data.length;
    }

    const cdSize = centralChunks.reduce((acc, c) => acc + c.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);

    return new Blob([...localChunks, ...centralChunks, eocd], { type: 'application/octet-stream' });
  };

  const guessMime = (name) => {
    const ext = (String(name).split('.').pop() || '').toLowerCase();
    const map = {
      mp4: 'video/mp4',
      webm: 'video/webm',
      webp: 'image/webp',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif'
    };
    return map[ext] || 'application/octet-stream';
  };
  const isVideoFile = (name) => /\.(mp4|webm)$/i.test(name);
  const isImageFile = (name) => /\.(webp|jpe?g|png|gif|avif)$/i.test(name);

  // ---------- Share code codec (KCT1:<base64url>) ----------
  const b64uEnc = (str) => {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const b64uDec = (raw) => {
    let s = String(raw).replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    const bin = atob(s);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  };

  const findTheme = (id) => {
    const b = BUILTIN_THEMES.find(t => t.id === id);
    if (b) return { ...b, custom: false };
    if (typeof id === 'string' && id.startsWith('pack:')) {
      const pid = id.slice(5);
      const found = library.find(x => x.id === pid);
      if (found) return { ...found, custom: true, storage: found.storage || (found.url ? 'remote' : 'idb') };
    }
    return null;
  };

  const exportShareCode = () => {
    const item = findTheme(state.themeId) || BUILTIN_THEMES[0];
    const obj = {
      pal: state.palette,
      ac: state.accent,
      sc: Math.round(state.scrim),
      bl: Math.round(state.blur),
      op: Math.round(state.opacity),
      fm: state.fitMode,
      mm: state.motionMode,
      fx: Math.round(state.focusX),
      fy: Math.round(state.focusY),
      zm: Math.round(state.zoom)
    };
    if (!item.custom) {
      obj.id = item.id;
      obj.n = item.name;
    } else if (item.storage === 'remote' && isSafeHttp(item.url)) {
      obj.n = item.name;
      obj.k = item.kind;
      obj.u = item.url;
      if (isSafeHttp(item.posterUrl)) obj.p = item.posterUrl;
    } else {
      obj.id = BUILTIN_THEMES[0].id;
      obj.n = '配色预设';
    }
    return 'KCT1:' + b64uEnc(JSON.stringify(obj));
  };

  // ---------- DOM references & runtime state ----------
  let stage, videoEl, imgEl, scrimEl, canvasEl, launcherEl, drawerEl, statusEl, tokenStyleEl, fileInput;
  let activeObjUrl = null;
  let loadSeq = 0;
  let videoReady = false;
  let videoTimer = null;
  let drawerOpen = false;
  let launcherDrag = null;
  let ctx2d = null;
  let glintRaf = null;
  let lastGlintTs = 0;
  let layoutRaf = null;
  let blurred = false;
  let mediaRatio = 16 / 9;
  let ro = null;
  let obsSide = null;
  let obsComp = null;
  const specks = [];

  const setStatus = (msg) => { try { if (statusEl) statusEl.textContent = msg || ''; } catch (_) {} };
  const releaseObjUrl = () => {
    if (activeObjUrl) {
      try { URL.revokeObjectURL(activeObjUrl); } catch (_) {}
      activeObjUrl = null;
    }
  };

  const lightMq = safeCall(() => window.matchMedia('(prefers-color-scheme: light)')) || null;
  const reducedMq = safeCall(() => window.matchMedia('(prefers-reduced-motion: reduce)')) || null;
  const isLight = () => {
    const attr = document.documentElement.getAttribute('data-color-scheme');
    if (attr === 'light') return true;
    if (attr === 'dark') return false;
    return !!(lightMq && lightMq.matches);
  };

  // ---------- Audio & Playback ----------
  const syncAudio = () => {
    if (!videoEl) return;
    const vol = clamp(state.volume, 0, 100, 35);
    const shouldMute = !!state.muted || vol <= 0 || state.motionMode === 'static';
    try {
      videoEl.volume = vol / 100;
      videoEl.muted = shouldMute;
      if (shouldMute) videoEl.setAttribute('muted', '');
      else videoEl.removeAttribute('muted');
    } catch (_) {}
  };

  const shouldSuspend = () => {
    if (!state.enabled || state.motionMode === 'static') return true;
    if (state.pauseHidden && document.hidden) return true;
    if (state.pauseBlurred && blurred) return true;
    return false;
  };

  const playSafe = () => {
    if (!videoEl || shouldSuspend()) return;
    syncAudio();
    try {
      const pr = videoEl.play();
      if (pr && typeof pr.catch === 'function') {
        pr.catch(() => {
          if (!state.muted && state.volume > 0) {
            try {
              videoEl.muted = true;
              videoEl.setAttribute('muted', '');
              videoEl.play().catch(() => {});
              setStatus('系统限制自动发声：点击面板「静音/开声」按钮即可打开声音。');
            } catch (_) {}
          }
        });
      }
    } catch (_) {}
  };

  const syncPlayback = () => {
    if (videoEl) {
      if (shouldSuspend()) {
        try { videoEl.pause(); videoEl.muted = true; } catch (_) {}
      } else if (videoReady && videoEl.src) {
        playSafe();
      }
    }
    syncGlint();
  };

  const showImage = (url) => {
    if (!imgEl) return;
    if (videoEl) {
      videoEl.classList.remove('kct-show');
      try { videoEl.pause(); videoEl.muted = true; } catch (_) {}
    }
    if (!url) {
      imgEl.classList.remove('kct-show');
      return;
    }
    imgEl.src = url;
    imgEl.classList.add('kct-show');
  };

  const showVideo = (url, posterUrl, seq) => {
    if (!videoEl || seq !== loadSeq) return;
    if (videoTimer) { clearTimeout(videoTimer); videoTimer = null; }
    videoReady = false;
    imgEl.classList.remove('kct-show');
    videoEl.poster = posterUrl || '';
    videoEl.src = url;
    videoEl.loop = true;
    videoEl.playsInline = true;
    videoEl.preload = 'auto';
    syncAudio();
    videoEl.load();

    videoEl.onloadedmetadata = () => {
      if (seq !== loadSeq) return;
      if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
        mediaRatio = videoEl.videoWidth / videoEl.videoHeight;
        scheduleLayout();
      }
    };
    videoEl.onloadeddata = () => {
      if (seq !== loadSeq) return;
      videoReady = true;
      if (videoTimer) { clearTimeout(videoTimer); videoTimer = null; }
      if (state.motionMode === 'static') {
        try { videoEl.pause(); } catch (_) {}
        return;
      }
      videoEl.classList.add('kct-show');
      imgEl.classList.remove('kct-show');
      if (!shouldSuspend()) playSafe();
    };
    videoEl.onerror = () => {
      if (seq !== loadSeq) return;
      videoReady = false;
      if (posterUrl) {
        showImage(posterUrl);
        setStatus('视频无法播放，已自动切换为静态封面。');
      } else {
        setStatus('视频加载失败，请确认格式为 mp4 / webm。');
      }
    };
    videoTimer = setTimeout(() => {
      if (seq !== loadSeq || videoReady) return;
      if (posterUrl) showImage(posterUrl);
    }, 15000);
  };

  const captureVideoStills = (blobOrUrl) => new Promise((resolve) => {
    let done = false;
    let tmpUrl = null;
    const isBlob = blobOrUrl instanceof Blob;
    const v = document.createElement('video');
    const finish = (out) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try { v.pause(); v.removeAttribute('src'); v.load(); } catch (_) {}
      if (tmpUrl) { try { URL.revokeObjectURL(tmpUrl); } catch (_) {} }
      resolve(out || { thumbDataUrl: '', posterDataUrl: '' });
    };
    const timer = setTimeout(() => finish(), 6500);
    try {
      tmpUrl = isBlob ? URL.createObjectURL(blobOrUrl) : null;
      v.muted = true;
      v.playsInline = true;
      v.preload = 'metadata';
      v.src = isBlob ? tmpUrl : blobOrUrl;
      const snap = (maxW, q) => {
        if (!v.videoWidth || !v.videoHeight) return '';
        const sc = Math.min(1, maxW / v.videoWidth);
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(v.videoWidth * sc));
        c.height = Math.max(1, Math.round(v.videoHeight * sc));
        c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
        return c.toDataURL('image/jpeg', q);
      };
      const doDraw = () => {
        try { finish({ thumbDataUrl: snap(420, 0.78), posterDataUrl: snap(1920, 0.86) }); }
        catch (_) { finish(); }
      };
      v.onloadeddata = () => {
        try {
          const seekTo = (v.duration && Number.isFinite(v.duration)) ? Math.min(0.6, v.duration * 0.1) : 0;
          if (seekTo > 0.05) v.currentTime = seekTo;
          else doDraw();
        } catch (_) { doDraw(); }
      };
      v.onseeked = doDraw;
      v.onerror = () => finish();
    } catch (_) { finish(); }
  });

  const makeImageThumb = (blob) => new Promise((resolve) => {
    let url = null;
    try {
      url = URL.createObjectURL(blob);
      const im = new Image();
      im.onload = () => {
        try {
          const maxW = 480;
          const sc = Math.min(1, maxW / (im.naturalWidth || maxW));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round((im.naturalWidth || 480) * sc));
          c.height = Math.max(1, Math.round((im.naturalHeight || 270) * sc));
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          const out = c.toDataURL('image/jpeg', 0.8);
          URL.revokeObjectURL(url);
          resolve(out);
        } catch (_) {
          URL.revokeObjectURL(url);
          resolve('');
        }
      };
      im.onerror = () => { URL.revokeObjectURL(url); resolve(''); };
      im.src = url;
    } catch (_) {
      if (url) { try { URL.revokeObjectURL(url); } catch (_) {} }
      resolve('');
    }
  });

  const blobToDataUrl = (blob) => new Promise((resolve) => {
    try {
      const r = new FileReader();
      r.onload = () => resolve(typeof r.result === 'string' ? r.result : '');
      r.onerror = () => resolve('');
      r.readAsDataURL(blob);
    } catch (_) { resolve(''); }
  });

  // ---------- Apply active theme ----------
  const applyActiveTheme = async () => {
    if (!state.enabled) return;
    const seq = ++loadSeq;
    const item = findTheme(state.themeId) || BUILTIN_THEMES[0];
    if (videoTimer) { clearTimeout(videoTimer); videoTimer = null; }
    const wantStatic = state.motionMode === 'static';

    try {
      if (!item.custom) {
        releaseObjUrl();
        videoReady = false;
        if (item.kind === 'video' && !wantStatic) {
          const res = await fetch(assetUrl(item.file));
          if (!res.ok) throw new Error('fetch ' + res.status);
          let buf = await res.arrayBuffer();
          if (seq !== loadSeq) { buf = null; return; }
          const typed = new Blob([buf], { type: guessMime(item.file) });
          buf = null;
          activeObjUrl = URL.createObjectURL(typed);
          showVideo(activeObjUrl, assetUrl(item.thumb), seq);
        } else {
          showImage(assetUrl(item.file));
        }
      } else if (item.storage === 'remote') {
        releaseObjUrl();
        if (!isSafeHttp(item.url)) {
          state.themeId = BUILTIN_THEMES[0].id;
          persist();
          return applyActiveTheme();
        }
        if (item.kind === 'image') {
          showImage(item.url);
        } else if (wantStatic) {
          if (isSafeHttp(item.posterUrl)) showImage(item.posterUrl);
          else {
            showImage('');
            setStatus('该外链视频未附带静态封面，切换为「动态视频」即可播放。');
          }
        } else {
          if (isSafeHttp(item.posterUrl)) showImage(item.posterUrl);
          showVideo(item.url, isSafeHttp(item.posterUrl) ? item.posterUrl : '', seq);
        }
      } else {
        let rec = null;
        try { rec = await dbGet(item.id); } catch (_) {}
        if (seq !== loadSeq) return;
        if (!rec || !rec.blob) {
          setStatus('未找到该主题资源，已回退到默认壁纸。');
          state.themeId = BUILTIN_THEMES[0].id;
          persist();
          return applyActiveTheme();
        }
        if (item.kind === 'image') {
          releaseObjUrl();
          activeObjUrl = URL.createObjectURL(rec.blob);
          showImage(activeObjUrl);
        } else if (wantStatic) {
          if (rec.posterDataUrl || rec.thumbDataUrl) {
            showImage(rec.posterDataUrl || rec.thumbDataUrl);
          } else {
            const stills = await captureVideoStills(rec.blob);
            if (seq !== loadSeq) return;
            if (stills.posterDataUrl || stills.thumbDataUrl) {
              rec.thumbDataUrl = rec.thumbDataUrl || stills.thumbDataUrl;
              rec.posterDataUrl = stills.posterDataUrl || stills.thumbDataUrl;
              try { await dbPut(rec); } catch (_) {}
              showImage(rec.posterDataUrl);
            } else {
              releaseObjUrl();
              activeObjUrl = URL.createObjectURL(rec.blob);
              showVideo(activeObjUrl, '', seq);
            }
          }
        } else {
          releaseObjUrl();
          activeObjUrl = URL.createObjectURL(rec.blob);
          showVideo(activeObjUrl, rec.posterDataUrl || rec.thumbDataUrl || '', seq);
        }
      }
      scheduleLayout();
    } catch (_) {
      if (seq !== loadSeq) return;
      showImage(assetUrl(BUILTIN_THEMES[0].file));
      setStatus('主题加载失败，已回退到默认壁纸。');
    }
  };

  // ---------- Styling & adaptive layout ----------
  const sidebarWidth = () => {
    try {
      const side = document.querySelector('#app .side');
      if (!side) return 0;
      const r = side.getBoundingClientRect();
      return (r.width > 20 && r.height > 20) ? r.width : 0;
    } catch (_) { return 0; }
  };

  const applyLayout = () => {
    if (!stage) return;
    const ww = window.innerWidth || 1920;
    const wh = window.innerHeight || 1080;
    const item = findTheme(state.themeId) || BUILTIN_THEMES[0];
    const R = (mediaRatio > 0.2 && mediaRatio < 6) ? mediaRatio : (16 / 9);
    const ax = item.anchorX !== undefined ? item.anchorX : 0.34;
    const ay = item.anchorY !== undefined ? item.anchorY : 0.5;

    const blurCss = state.blur > 0 ? `blur(${Number(state.blur).toFixed(1)}px)` : 'none';
    const blurScale = state.blur > 0 ? 1.05 : 1;
    const userZoom = clamp(state.zoom, 100, 135, 100) / 100;
    const scaleVal = state.fitMode === 'contain' ? blurScale : Math.max(blurScale, userZoom);

    let fit = 'cover';
    let opX = clamp(state.focusX, 0, 100, 50);
    let opY = clamp(state.focusY, 0, 100, 50);

    if (state.fitMode === 'contain') {
      fit = 'contain';
      opX = 50;
      opY = 50;
    } else if (state.fitMode === 'adaptive') {
      fit = 'cover';
      opX = 50;
      opY = ay * 100;
      const wideThreshold = R * 0.94;
      if (ww / wh < wideThreshold) {
        const sw = wh * R;
        const overflow = Math.max(1, sw - ww);
        const sideW = sidebarWidth();
        const tx = Math.max(ww * 0.42, Math.min(ww * 0.68, sideW + (ww - sideW) * 0.42));
        const pTarget = Math.max(0, Math.min(1, (ax * sw - tx) / overflow));
        const span = Math.max(0.05, wideThreshold - 1.0);
        const blend = Math.max(0, Math.min(1, (wideThreshold - ww / wh) / span));
        opX = (0.5 + (pTarget - 0.5) * blend) * 100;
      }
    }

    stage.style.setProperty('--kct-blur', blurCss);
    stage.style.setProperty('--kct-scale', scaleVal.toFixed(3));
    stage.style.setProperty('--kct-fit', fit);
    stage.style.setProperty('--kct-op-x', opX.toFixed(2) + '%');
    stage.style.setProperty('--kct-op-y', opY.toFixed(2) + '%');
  };

  const scheduleLayout = (alsoLauncher = false) => {
    if (layoutRaf) return;
    layoutRaf = requestAnimationFrame(() => {
      layoutRaf = null;
      safeCall(applyLayout);
      if (alsoLauncher || !state.launcherManual) safeCall(positionLauncher);
    });
  };

  const varsBlock = (p, op, accent, light) => `
  --color-bg: ${rgbaArr(p.bg, op)};
  --color-sidebar-bg: ${rgbaArr(p.side, op)};
  --color-sidebar-tint: ${rgbaArr(p.side, op)};
  --color-user-bubble-bg: ${rgbaArr(p.bubble, Math.min(0.96, op + 0.12))};
  --color-composer-bg: ${rgbaArr(p.comp, Math.min(0.97, op + 0.06))};
  --color-accent: ${accent};
  --color-accent-hover: ${hexAlpha(accent, light ? 0.88 : 0.85)};
  --color-accent-soft: ${hexAlpha(accent, light ? 0.2 : 0.18)};`;

  const applyThemeTokens = () => {
    if (!tokenStyleEl) return;
    const html = document.documentElement;
    if (!state.enabled) {
      if (videoEl) { try { videoEl.pause(); videoEl.muted = true; } catch (_) {} }
      html.removeAttribute('data-kct-active');
      tokenStyleEl.textContent = '';
      if (launcherEl) launcherEl.classList.add('kct-paused');
      return;
    }
    html.setAttribute('data-kct-active', '1');
    if (launcherEl) launcherEl.classList.remove('kct-paused');
    applyLayout();

    if (state.palette !== 'pure' && PALETTES[state.palette]) {
      const p = PALETTES[state.palette];
      const op = Math.max(0.2, Math.min(1, state.opacity / 100));
      const ac = isHex(state.accent) ? state.accent : SWATCHES[0];
      const d = varsBlock(p.dark, op, ac, false);
      const l = varsBlock(p.light, op, ac, true);
      tokenStyleEl.textContent =
        `html[data-kct-active="1"], html[data-kct-active="1"][data-color-scheme="dark"] {${d}\n}\n` +
        `html[data-kct-active="1"][data-color-scheme="light"] {${l}\n}\n` +
        `@media (prefers-color-scheme: light) {\n  html[data-kct-active="1"][data-color-scheme="system"] {${l}\n  }\n}\n` +
        `@media (prefers-color-scheme: dark) {\n  html[data-kct-active="1"][data-color-scheme="system"] {${d}\n  }\n}`;
    } else {
      tokenStyleEl.textContent = '';
    }
    updateScrim();
  };

  const updateScrim = () => {
    if (!scrimEl) return;
    scrimEl.style.setProperty('--kct-scrim-alpha', (clamp(state.scrim, 0, 95, 28) / 100).toFixed(3));
    scrimEl.style.setProperty('--kct-scrim-rgb', isLight() ? '240,244,255' : '8,11,24');
  };

  // ---------- Ambient starlight canvas (30fps capped) ----------
  const sizeCanvas = () => {
    if (!canvasEl || !ctx2d) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvasEl.width = Math.max(1, Math.floor(window.innerWidth * dpr));
    canvasEl.height = Math.max(1, Math.floor(window.innerHeight * dpr));
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const glintEnabled = () => {
    if (!state.enabled || !state.glint || shouldSuspend()) return false;
    if (reducedMq && reducedMq.matches && !state.forceGlint) return false;
    return true;
  };
  const drawGlint = (ts) => {
    if (!ctx2d || !canvasEl) return;
    if (!glintEnabled()) {
      glintRaf = null;
      ctx2d.clearRect(0, 0, window.innerWidth, window.innerHeight);
      return;
    }
    glintRaf = requestAnimationFrame(drawGlint);
    if (ts - lastGlintTs < GLINT_FRAME_MS) return;
    lastGlintTs = ts;
    const w = window.innerWidth, h = window.innerHeight, t = ts / 1000;
    ctx2d.clearRect(0, 0, w, h);
    for (let i = 0; i < specks.length; i++) {
      const s = specks[i];
      const y = ((s.y - t * s.v) % (h + 40) + (h + 40)) % (h + 40) - 20;
      const x = s.x + Math.sin(t * 0.55 + s.p) * 12;
      const a = 0.16 + 0.24 * (0.5 + 0.5 * Math.sin(t * 1.3 + s.p));
      ctx2d.beginPath();
      ctx2d.arc(x, y, s.r, 0, Math.PI * 2);
      ctx2d.fillStyle = `rgba(202, 224, 255, ${a.toFixed(3)})`;
      ctx2d.fill();
    }
  };
  const syncGlint = () => {
    if (!canvasEl) return;
    if (!ctx2d) ctx2d = canvasEl.getContext('2d');
    sizeCanvas();
    if (glintEnabled()) {
      if (!glintRaf) { lastGlintTs = 0; glintRaf = requestAnimationFrame(drawGlint); }
    } else if (glintRaf) {
      cancelAnimationFrame(glintRaf);
      glintRaf = null;
      ctx2d.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  };

  // ---------- Drag-and-drop Theme Pack (.ktp / .zip) & Media Importer ----------
  const applyPresetObject = (p) => {
    if (!p || typeof p !== 'object') return;
    if (p.palette && PALETTES[p.palette]) state.palette = p.palette;
    if (p.pal && PALETTES[p.pal]) state.palette = p.pal;
    if (isHex(p.accent)) state.accent = p.accent;
    if (isHex(p.ac)) state.accent = p.ac;
    if (p.scrim !== undefined) state.scrim = clamp(p.scrim, 0, 95, state.scrim);
    if (p.sc !== undefined) state.scrim = clamp(p.sc, 0, 95, state.scrim);
    if (p.blur !== undefined) state.blur = clamp(p.blur, 0, 20, state.blur);
    if (p.bl !== undefined) state.blur = clamp(p.bl, 0, 20, state.blur);
    if (p.opacity !== undefined) state.opacity = clamp(p.opacity, 20, 100, state.opacity);
    if (p.op !== undefined) state.opacity = clamp(p.op, 20, 100, state.opacity);
    if (p.fitMode && FIT_MODES.includes(p.fitMode)) state.fitMode = p.fitMode;
    if (p.fm && FIT_MODES.includes(p.fm)) state.fitMode = p.fm;
    if (p.motionMode && MOTION_MODES.includes(p.motionMode)) state.motionMode = p.motionMode;
    if (p.mm && MOTION_MODES.includes(p.mm)) state.motionMode = p.mm;
    if (p.focusX !== undefined) state.focusX = clamp(p.focusX, 0, 100, state.focusX);
    if (p.fx !== undefined) state.focusX = clamp(p.fx, 0, 100, state.focusX);
    if (p.focusY !== undefined) state.focusY = clamp(p.focusY, 0, 100, state.focusY);
    if (p.fy !== undefined) state.focusY = clamp(p.fy, 0, 100, state.focusY);
    if (p.zoom !== undefined) state.zoom = clamp(p.zoom, 100, 135, state.zoom);
    if (p.zm !== undefined) state.zoom = clamp(p.zm, 100, 135, state.zoom);
  };

  const importZipPack = async (file) => {
    setStatus(`正在解包资源包「${file.name}」…`);
    const files = await unzipPack(file);
    if (files.size === 0) throw new Error('压缩包为空');

    // Look for theme.json (either at root or inside a single top-level folder)
    let manifestPath = null;
    let manifestPrefix = '';
    for (const key of files.keys()) {
      if (key === 'theme.json' || key.endsWith('/theme.json')) {
        manifestPath = key;
        manifestPrefix = key.slice(0, key.length - 'theme.json'.length);
        break;
      }
    }

    let manifest = null;
    if (manifestPath) {
      try {
        manifest = JSON.parse(await files.get(manifestPath).blob.text());
      } catch (_) {
        manifest = null;
      }
    }

    const pickByRel = (rel) => {
      if (!rel || typeof rel !== 'string') return null;
      const clean = safeZipName(rel);
      if (!clean) return null;
      if (files.has(manifestPrefix + clean)) {
        const ent = files.get(manifestPrefix + clean);
        return { path: manifestPrefix + clean, blob: ent.blob, size: ent.size };
      }
      if (files.has(clean)) {
        const ent = files.get(clean);
        return { path: clean, blob: ent.blob, size: ent.size };
      }
      return null;
    };

    let mediaEntry = null;
    let posterEntry = null;
    let thumbEntry = null;

    if (manifest && manifest.media) mediaEntry = pickByRel(manifest.media);
    if (manifest && manifest.poster) posterEntry = pickByRel(manifest.poster);
    if (manifest && manifest.thumb) thumbEntry = pickByRel(manifest.thumb);

    // Fallback auto-discovery for plain .zip wallpaper packs without theme.json
    if (!mediaEntry) {
      const videos = [];
      const images = [];
      for (const [k, ent] of files.entries()) {
        if (isVideoFile(k)) videos.push({ path: k, blob: ent.blob, size: ent.size });
        else if (isImageFile(k)) images.push({ path: k, blob: ent.blob, size: ent.size });
      }
      videos.sort((a, b) => b.size - a.size);
      images.sort((a, b) => b.size - a.size);
      if (videos.length > 0) {
        mediaEntry = videos[0];
        if (!posterEntry && images.length > 0) posterEntry = images[0];
        if (!thumbEntry && images.length > 0) thumbEntry = images[images.length - 1];
      } else if (images.length > 0) {
        mediaEntry = images[0];
        if (!thumbEntry && images.length > 1) thumbEntry = images[images.length - 1];
      }
    }

    if (!mediaEntry) {
      throw new Error('资源包内未找到支持的视频（mp4/webm）或图片（webp/jpg/png/gif）');
    }

    const kind = (manifest && (manifest.kind === 'video' || manifest.kind === 'image'))
      ? manifest.kind
      : (isVideoFile(mediaEntry.path) ? 'video' : 'image');

    const baseName = file.name.replace(/\.(ktp|zip)$/i, '');
    const themeName = String((manifest && manifest.name) || baseName || '导入主题').slice(0, 22);
    const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const mime = guessMime(mediaEntry.path);
    const blob = mediaEntry.blob.type === mime ? mediaEntry.blob : mediaEntry.blob.slice(0, mediaEntry.size, mime);

    let thumbDataUrl = '';
    let posterDataUrl = '';
    if (thumbEntry) thumbDataUrl = await blobToDataUrl(thumbEntry.blob);
    if (posterEntry) posterDataUrl = await blobToDataUrl(posterEntry.blob);

    if (kind === 'video' && (!thumbDataUrl || !posterDataUrl)) {
      const stills = await captureVideoStills(blob);
      if (!thumbDataUrl) thumbDataUrl = stills.thumbDataUrl;
      if (!posterDataUrl) posterDataUrl = stills.posterDataUrl;
    } else if (kind === 'image' && !thumbDataUrl) {
      thumbDataUrl = await makeImageThumb(blob);
    }

    const entry = {
      id,
      name: themeName,
      kind,
      storage: 'idb',
      anchorX: manifest && Number.isFinite(Number(manifest.anchorX)) ? clamp(manifest.anchorX, 0, 1, 0.5) : 0.5,
      anchorY: manifest && Number.isFinite(Number(manifest.anchorY)) ? clamp(manifest.anchorY, 0, 1, 0.5) : 0.5
    };

    await dbPut({ id, name: themeName, kind, blob, thumbDataUrl, posterDataUrl, mime, createdAt: Date.now() });
    library.push(entry);
    state.themeId = 'pack:' + id;
    if (manifest && manifest.preset) applyPresetObject(manifest.preset);
    if (manifest && manifest.motionMode && MOTION_MODES.includes(manifest.motionMode)) state.motionMode = manifest.motionMode;
    state.enabled = true;
    persist();
    applyThemeTokens();
    await applyActiveTheme();
    if (drawerOpen) renderDrawer();
    setStatus(`资源包「${themeName}」已导入并应用！`);
  };

  const importRawMedia = async (file) => {
    const kind = (file.type.startsWith('video/') || isVideoFile(file.name)) ? 'video' : 'image';
    if (kind === 'video' && !isVideoFile(file.name) && !/video\/(mp4|webm)/i.test(file.type)) {
      throw new Error('仅支持 mp4 / webm 视频文件');
    }
    const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const name = file.name.replace(/\.[^.]+$/, '').slice(0, 20) || '自定义壁纸';
    setStatus(`正在导入「${name}」…`);
    let thumbDataUrl = '';
    let posterDataUrl = '';
    if (kind === 'video') {
      const stills = await captureVideoStills(file);
      thumbDataUrl = stills.thumbDataUrl;
      posterDataUrl = stills.posterDataUrl;
    } else {
      thumbDataUrl = await makeImageThumb(file);
    }
    await dbPut({ id, name, kind, blob: file, thumbDataUrl, posterDataUrl, mime: file.type || guessMime(file.name), createdAt: Date.now() });
    library.push({ id, name, kind, storage: 'idb', anchorX: 0.5, anchorY: 0.5 });
    state.themeId = 'pack:' + id;
    state.enabled = true;
    persist();
    applyThemeTokens();
    await applyActiveTheme();
    if (drawerOpen) renderDrawer();
    setStatus(`已导入「${name}」（支持动静切换、音量与 .ktp 导出）。`);
  };

  const importFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    let lastErr = null;
    for (const f of files) {
      try {
        if (/\.(ktp|zip)$/i.test(f.name)) {
          await importZipPack(f);
        } else if (f.type.startsWith('video/') || f.type.startsWith('image/') || isVideoFile(f.name) || isImageFile(f.name)) {
          await importRawMedia(f);
        } else {
          lastErr = new Error(`暂不支持的文件类型：${f.name}`);
        }
      } catch (err) {
        lastErr = err;
      }
    }
    if (lastErr) setStatus(lastErr.message || '导入失败，请确认文件格式。');
  };

  // ---------- Export current theme as drag-and-drop .ktp pack ----------
  const exportCurrentKtpPack = async () => {
    const item = findTheme(state.themeId) || BUILTIN_THEMES[0];
    setStatus('正在打包 .ktp 主题资源包…');
    try {
      let mediaBytes = null;
      let mediaExt = 'webp';
      let posterBytes = null;
      let thumbBytes = null;

      if (!item.custom) {
        const res = await fetch(assetUrl(item.file));
        if (!res.ok) throw new Error('读取内置壁纸失败');
        mediaBytes = new Uint8Array(await res.arrayBuffer());
        mediaExt = (item.file.split('.').pop() || 'webp').toLowerCase();
        if (item.thumb) {
          const tr = await fetch(assetUrl(item.thumb));
          if (tr.ok) thumbBytes = new Uint8Array(await tr.arrayBuffer());
        }
      } else if (item.storage === 'remote') {
        setStatus('云端外链主题无法直接打包，请改用「复制口令」分享。');
        return;
      } else {
        const rec = await dbGet(item.id);
        if (!rec || !rec.blob) throw new Error('未找到本地媒体文件');
        mediaBytes = new Uint8Array(await rec.blob.arrayBuffer());
        mediaExt = (rec.mime && rec.mime.includes('webm')) ? 'webm'
          : (rec.mime && rec.mime.includes('mp4')) ? 'mp4'
          : (rec.mime && rec.mime.includes('png')) ? 'png'
          : (rec.mime && rec.mime.includes('jpeg')) ? 'jpg'
          : (rec.mime && rec.mime.includes('gif')) ? 'gif'
          : (item.kind === 'video' ? 'mp4' : 'webp');
        if (rec.posterDataUrl && rec.posterDataUrl.startsWith('data:')) {
          posterBytes = new Uint8Array(await (await fetch(rec.posterDataUrl)).arrayBuffer());
        }
        if (rec.thumbDataUrl && rec.thumbDataUrl.startsWith('data:')) {
          thumbBytes = new Uint8Array(await (await fetch(rec.thumbDataUrl)).arrayBuffer());
        }
      }

      const mediaFile = `wallpaper.${mediaExt}`;
      const manifest = {
        format: 'kct-pack-v1',
        name: item.name,
        kind: item.kind,
        media: mediaFile,
        anchorX: item.anchorX !== undefined ? item.anchorX : 0.5,
        anchorY: item.anchorY !== undefined ? item.anchorY : 0.5,
        motionMode: state.motionMode,
        preset: {
          palette: state.palette,
          accent: state.accent,
          scrim: Math.round(state.scrim),
          blur: Math.round(state.blur),
          opacity: Math.round(state.opacity),
          fitMode: state.fitMode,
          focusX: Math.round(state.focusX),
          focusY: Math.round(state.focusY),
          zoom: Math.round(state.zoom)
        }
      };

      const entries = [
        { name: mediaFile, data: mediaBytes }
      ];
      if (posterBytes) {
        manifest.poster = 'poster.jpg';
        entries.push({ name: 'poster.jpg', data: posterBytes });
      }
      if (thumbBytes) {
        manifest.thumb = 'thumb.jpg';
        entries.push({ name: 'thumb.jpg', data: thumbBytes });
      }
      entries.unshift({ name: 'theme.json', data: new TextEncoder().encode(JSON.stringify(manifest, null, 2)) });

      const zipBlob = buildKtpZip(entries);
      const dlUrl = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      const safeFile = item.name.replace(/[^\w\u4e00-\u9fa5-]+/g, '_').slice(0, 32) || 'theme';
      a.href = dlUrl;
      a.download = `${safeFile}.ktp`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => { try { URL.revokeObjectURL(dlUrl); } catch (_) {} }, 5000);
      setStatus(`已导出「${safeFile}.ktp」，拖入任意 Kimi Code 主题工坊即可安装！`);
    } catch (err) {
      setStatus(`导出失败：${err.message || '未知错误'}`);
    }
  };

  // ---------- Share code / short code / remote URL import ----------
  const applyCodeOrUrl = async (rawInput, cacheLocally = false) => {
    const raw = String(rawInput || '').trim();
    if (!raw) {
      setStatus('请输入 KCT1:... 口令、短口令（如 FLUTE）或 http(s) 直链。');
      return false;
    }

    const upper = raw.toUpperCase();
    if (SHORT_CODES[upper]) {
      const p = SHORT_CODES[upper];
      if (p.themeId) state.themeId = p.themeId;
      applyPresetObject(p);
      state.enabled = true;
      persist();
      applyThemeTokens();
      await applyActiveTheme();
      if (drawerOpen) renderDrawer();
      setStatus(`已应用预设口令「${upper}」。`);
      return true;
    }

    if (raw.startsWith('KCT1:')) {
      let obj = null;
      try { obj = JSON.parse(b64uDec(raw.slice(5))); } catch (_) { obj = null; }
      if (!obj || typeof obj !== 'object') {
        setStatus('主题代码格式无效，请检查是否完整复制。');
        return false;
      }
      applyPresetObject(obj);
      if (obj.id && BUILTIN_THEMES.some(t => t.id === obj.id)) {
        state.themeId = obj.id;
      } else if (isSafeHttp(obj.u)) {
        const kind = (obj.k === 'image' || isImageFile(obj.u.split('?')[0])) ? 'image' : 'video';
        await registerRemote(String(obj.n || '口令主题').slice(0, 20), kind, obj.u, isSafeHttp(obj.p) ? obj.p : '', cacheLocally);
      }
      state.enabled = true;
      persist();
      applyThemeTokens();
      await applyActiveTheme();
      if (drawerOpen) renderDrawer();
      setStatus('已应用主题代码！');
      return true;
    }

    if (isSafeHttp(raw)) {
      const clean = raw.split('?')[0].split('#')[0];
      const kind = isImageFile(clean) ? 'image' : 'video';
      let name = '链接壁纸';
      try {
        const seg = decodeURIComponent(new URL(raw).pathname.split('/').pop() || '');
        if (seg) name = seg.replace(/\.[^.]+$/, '').slice(0, 18) || name;
      } catch (_) {}
      const cached = await registerRemote(name, kind, raw, '', cacheLocally);
      state.enabled = true;
      persist();
      applyThemeTokens();
      await applyActiveTheme();
      if (drawerOpen) renderDrawer();
      setStatus(cacheLocally ? (cached ? '已下载缓存到本地。' : '目标链接不支持离线缓存，已切换为流式直连。') : '已添加云端直链壁纸（零本地存储占用）。');
      return true;
    }

    setStatus('无法识别：请输入 KCT1:...、短口令或 http(s) 直链，也可直接拖入 .ktp/.zip 资源包。');
    return false;
  };

  const registerRemote = async (name, kind, url, posterUrl, cacheLocally) => {
    const id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);
    if (cacheLocally) {
      try {
        setStatus('正在下载缓存到本地…');
        const res = await fetch(url);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const blob = await res.blob();
        let thumbDataUrl = '';
        let posterDataUrl = '';
        if (kind === 'video') {
          const st = await captureVideoStills(blob);
          thumbDataUrl = st.thumbDataUrl;
          posterDataUrl = st.posterDataUrl;
        } else {
          thumbDataUrl = await makeImageThumb(blob);
        }
        await dbPut({ id, name, kind, blob, thumbDataUrl, posterDataUrl, mime: blob.type || guessMime(url), createdAt: Date.now() });
        library.push({ id, name, kind, storage: 'idb' });
        state.themeId = 'pack:' + id;
        return true;
      } catch (_) {}
    }
    const existing = library.find(x => x.storage === 'remote' && x.url === url);
    if (existing) {
      state.themeId = 'pack:' + existing.id;
      return false;
    }
    library.push({ id, name, kind, storage: 'remote', url, posterUrl: posterUrl || '' });
    state.themeId = 'pack:' + id;
    return false;
  };

  // ---------- UI Construction ----------
  const prismIcon = `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 2.5L21 19.5H3L12 2.5Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M12 2.5V19.5M7.5 11L16.5 11" stroke="#a6c8ff" stroke-width="1.2" opacity="0.8"/>
  </svg>`;

  const h = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };

  const makeToggle = (on, cb) => {
    const b = h('button', 'kct-toggle' + (on ? ' kct-on' : ''));
    b.type = 'button';
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const next = !b.classList.contains('kct-on');
      b.classList.toggle('kct-on', next);
      safeCall(() => cb(next));
    });
    return b;
  };

  const renderGrid = () => {
    const grid = document.getElementById('kct-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const items = [
      ...BUILTIN_THEMES.map(t => ({ ...t, custom: false })),
      ...library.map(t => ({ ...t, custom: true, storage: t.storage || (t.url ? 'remote' : 'idb') }))
    ];
    for (const item of items) {
      const fullId = item.custom ? ('pack:' + item.id) : item.id;
      const card = h('div', 'kct-card' + (state.themeId === fullId ? ' kct-selected' : ''));
      const img = h('img', 'kct-thumb');
      img.loading = 'lazy';
      img.alt = '';

      if (!item.custom) {
        img.src = assetUrl(item.thumb || item.file);
        card.appendChild(img);
      } else if (item.storage === 'remote') {
        if (item.kind === 'image' && isSafeHttp(item.url)) {
          img.src = item.url;
          card.appendChild(img);
        } else if (isSafeHttp(item.posterUrl)) {
          img.src = item.posterUrl;
          card.appendChild(img);
        } else {
          card.appendChild(h('div', 'kct-thumb-fallback', '☁'));
        }
      } else {
        const fb = h('div', 'kct-thumb-fallback', item.kind === 'video' ? '▶' : '✦');
        card.appendChild(fb);
        dbGet(item.id).then(rec => {
          if (!rec || !card.isConnected) return;
          if (rec.thumbDataUrl) {
            img.src = rec.thumbDataUrl;
            fb.replaceWith(img);
          } else if (item.kind === 'image' && rec.blob) {
            const u = URL.createObjectURL(rec.blob);
            img.src = u;
            fb.replaceWith(img);
            setTimeout(() => { try { URL.revokeObjectURL(u); } catch (_) {} }, 5000);
          }
        }).catch(() => {});
      }

      const tag = item.storage === 'remote'
        ? (item.kind === 'video' ? '云端·动态' : '云端·静态')
        : (item.kind === 'video' ? '动态' : '静态');
      card.appendChild(h('div', 'kct-badge', tag));
      card.appendChild(h('div', 'kct-card-title', item.name));

      if (item.custom) {
        const rm = h('button', 'kct-remove', '×');
        rm.type = 'button';
        rm.title = '移除此主题';
        rm.addEventListener('click', async (e) => {
          e.stopPropagation();
          if (item.storage !== 'remote') {
            try { await dbDel(item.id); } catch (_) {}
          }
          library = library.filter(x => x.id !== item.id);
          if (state.themeId === fullId) state.themeId = BUILTIN_THEMES[0].id;
          persist();
          applyActiveTheme();
          renderGrid();
        });
        card.appendChild(rm);
      }

      card.addEventListener('click', () => {
        state.themeId = fullId;
        state.enabled = true;
        persist();
        applyThemeTokens();
        applyActiveTheme();
        renderGrid();
      });
      grid.appendChild(card);
    }
  };

  const renderDrawer = () => {
    if (!drawerEl) return;
    drawerEl.innerHTML = '';

    // Header (draggable)
    const header = h('div', 'kct-header');
    const titleBox = h('div');
    titleBox.appendChild(h('div', 'kct-brand', 'Kimi Code 主题工坊'));
    titleBox.appendChild(h('div', 'kct-sub', `v${VERSION} · 拖标题移动 · ${HOTKEY_HINT} 呼出`));
    header.appendChild(titleBox);

    const actions = h('div', 'kct-header-actions');
    actions.addEventListener('pointerdown', (e) => e.stopPropagation());
    actions.appendChild(makeToggle(state.enabled, (on) => {
      state.enabled = on;
      persist();
      applyThemeTokens();
      if (on) {
        if (state.motionMode === 'dynamic' && videoReady && videoEl && videoEl.src) {
          videoEl.classList.add('kct-show');
          imgEl.classList.remove('kct-show');
          playSafe();
        } else {
          applyActiveTheme();
        }
      }
      syncGlint();
    }));
    const closeBtn = h('button', 'kct-close', '×');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', () => toggleDrawer(false));
    actions.appendChild(closeBtn);
    header.appendChild(actions);
    drawerEl.appendChild(header);

    let drag = null;
    header.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const r = drawerEl.getBoundingClientRect();
      drag = { sx: e.clientX, sy: e.clientY, x: r.left, y: r.top };
      drawerEl.style.right = 'auto';
      drawerEl.style.bottom = 'auto';
      drawerEl.style.left = r.left + 'px';
      drawerEl.style.top = r.top + 'px';
      try { header.setPointerCapture(e.pointerId); } catch (_) {}
    });
    header.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const nx = Math.max(8, Math.min(window.innerWidth - 380, drag.x + e.clientX - drag.sx));
      const ny = Math.max(8, Math.min(window.innerHeight - 64, drag.y + e.clientY - drag.sy));
      drawerEl.style.left = nx + 'px';
      drawerEl.style.top = ny + 'px';
    });
    const endDrag = (e) => {
      if (!drag) return;
      drag = null;
      try { header.releasePointerCapture(e.pointerId); } catch (_) {}
      const r = drawerEl.getBoundingClientRect();
      state.drawerPos = { x: r.left, y: r.top };
      persist();
    };
    header.addEventListener('pointerup', endDrag);
    header.addEventListener('pointercancel', endDrag);

    // Drag-and-drop Theme Pack Zone
    const dropzone = h('div', 'kct-dropzone');
    dropzone.appendChild(h('div', 'kct-drop-title', '＋ 拖入主题资源包（.ktp / .zip）'));
    dropzone.appendChild(h('div', 'kct-drop-hint', '支持完整主题包、普通视频/图片压缩包，或直接点击选择文件'));
    dropzone.addEventListener('click', () => {
      fileInput.accept = '.ktp,.zip,video/mp4,video/webm,image/webp,image/png,image/jpeg,image/gif';
      fileInput.click();
    });
    const bindDropTarget = (elTarget, cls) => {
      elTarget.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
        elTarget.classList.add(cls);
      });
      elTarget.addEventListener('dragleave', (e) => {
        if (!elTarget.contains(e.relatedTarget)) elTarget.classList.remove(cls);
      });
      elTarget.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        elTarget.classList.remove(cls);
        dropzone.classList.remove('kct-dragover');
        drawerEl.classList.remove('kct-drawer-drop');
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          importFiles(e.dataTransfer.files).catch(() => {});
        }
      });
    };
    bindDropTarget(dropzone, 'kct-dragover');
    bindDropTarget(drawerEl, 'kct-drawer-drop');
    drawerEl.appendChild(dropzone);

    // Theme library grid
    drawerEl.appendChild(h('div', 'kct-label', '主题库'));
    const grid = h('div', 'kct-grid');
    grid.id = 'kct-grid';
    drawerEl.appendChild(grid);
    renderGrid();

    // Quick import/export actions
    const ioRow = h('div', 'kct-row');
    const bExportPack = h('button', 'kct-btn kct-primary', '导出当前为 .ktp 资源包');
    bExportPack.type = 'button';
    bExportPack.addEventListener('click', () => { exportCurrentKtpPack().catch(() => {}); });
    const bPickMedia = h('button', 'kct-btn', '选择本地媒体');
    bPickMedia.type = 'button';
    bPickMedia.addEventListener('click', () => {
      fileInput.accept = '.ktp,.zip,video/mp4,video/webm,image/webp,image/png,image/jpeg,image/gif';
      fileInput.click();
    });
    ioRow.appendChild(bExportPack);
    ioRow.appendChild(bPickMedia);
    drawerEl.appendChild(ioRow);

    // Display mode (dynamic / static)
    drawerEl.appendChild(h('div', 'kct-label', '显示模式（静态极致省电）'));
    const modePills = h('div', 'kct-pills');
    [['dynamic', '动态视频'], ['static', '静态壁纸']].forEach(([k, label]) => {
      const p = h('button', 'kct-pill' + (state.motionMode === k ? ' kct-selected' : ''), label);
      p.type = 'button';
      p.addEventListener('click', () => {
        state.motionMode = k;
        persist();
        modePills.querySelectorAll('.kct-pill').forEach(n => n.classList.remove('kct-selected'));
        p.classList.add('kct-selected');
        if (state.enabled) applyActiveTheme();
        syncPlayback();
      });
      modePills.appendChild(p);
    });
    drawerEl.appendChild(modePills);

    // Audio control
    drawerEl.appendChild(h('div', 'kct-label', '声音控制（仅动态视频生效）'));
    const audioRow = h('div', 'kct-audio-row');
    const muteBtn = h('button', 'kct-mute');
    muteBtn.type = 'button';
    const volRange = document.createElement('input');
    volRange.type = 'range';
    volRange.min = '0';
    volRange.max = '100';
    volRange.step = '1';
    volRange.value = String(Math.round(state.volume));
    const volNum = h('span', 'kct-num');
    const paintAudio = () => {
      const isM = !!state.muted || state.volume <= 0;
      muteBtn.classList.toggle('kct-muted', isM);
      muteBtn.textContent = isM ? '🔇 已静音' : '🔊 声音开';
      volNum.textContent = isM ? '0%' : Math.round(state.volume) + '%';
    };
    muteBtn.addEventListener('click', () => {
      if (state.muted || state.volume <= 0) {
        state.muted = false;
        if (state.volume <= 0) { state.volume = 35; volRange.value = '35'; }
      } else {
        state.muted = true;
      }
      persist();
      paintAudio();
      syncAudio();
      if (!state.muted && state.enabled && state.motionMode === 'dynamic' && videoReady) playSafe();
    });
    volRange.addEventListener('input', () => {
      const v = clamp(volRange.value, 0, 100, 0);
      state.volume = v;
      state.muted = v <= 0;
      persist();
      paintAudio();
      syncAudio();
      if (!state.muted && state.enabled && state.motionMode === 'dynamic' && videoReady && videoEl && videoEl.paused) playSafe();
    });
    paintAudio();
    audioRow.appendChild(muteBtn);
    audioRow.appendChild(volRange);
    audioRow.appendChild(volNum);
    drawerEl.appendChild(audioRow);

    // Share code / streaming URL
    drawerEl.appendChild(h('div', 'kct-label', '口令 / 直链导入（省内存）'));
    const codeBox = h('div', 'kct-box');
    const codeInput = h('input', 'kct-input');
    codeInput.type = 'text';
    codeInput.placeholder = 'KCT1:... 代码 / 短口令（FLUTE 等）/ 视频或图片直链';
    codeInput.spellcheck = false;
    const cacheLbl = h('label', 'kct-check');
    const cacheCb = document.createElement('input');
    cacheCb.type = 'checkbox';
    cacheCb.checked = false;
    cacheLbl.appendChild(cacheCb);
    cacheLbl.appendChild(h('span', '', '尝试缓存到本地（默认流式直连更省内存）'));
    const codeBtns = h('div', 'kct-row');
    codeBtns.style.marginTop = '2px';
    const bApply = h('button', 'kct-btn kct-primary', '应用');
    bApply.type = 'button';
    bApply.addEventListener('click', () => { applyCodeOrUrl(codeInput.value, cacheCb.checked).catch(() => {}); });
    codeInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); applyCodeOrUrl(codeInput.value, cacheCb.checked).catch(() => {}); }
    });
    const bCopy = h('button', 'kct-btn', '复制口令');
    bCopy.type = 'button';
    bCopy.addEventListener('click', async () => {
      const code = exportShareCode();
      codeInput.value = code;
      try {
        await navigator.clipboard.writeText(code);
        setStatus('已复制 KCT1 口令，粘贴即可一键应用相同配置。');
      } catch (_) {
        try { codeInput.select(); document.execCommand('copy'); } catch (_) {}
        setStatus('口令已填入输入框，按 ⌘C / Ctrl+C 复制即可。');
      }
    });
    codeBtns.appendChild(bApply);
    codeBtns.appendChild(bCopy);
    codeBox.appendChild(codeInput);
    codeBox.appendChild(cacheLbl);
    codeBox.appendChild(codeBtns);
    drawerEl.appendChild(codeBox);

    // Palette presets
    drawerEl.appendChild(h('div', 'kct-label', '界面配色'));
    const palPills = h('div', 'kct-pills');
    Object.keys(PALETTES).forEach((k) => {
      const p = h('button', 'kct-pill' + (state.palette === k ? ' kct-selected' : ''), PALETTES[k].label);
      p.type = 'button';
      p.dataset.pal = k;
      p.addEventListener('click', () => {
        state.palette = k;
        persist();
        applyThemeTokens();
        palPills.querySelectorAll('.kct-pill').forEach(n => n.classList.toggle('kct-selected', n.dataset.pal === k));
      });
      palPills.appendChild(p);
    });
    drawerEl.appendChild(palPills);

    // Accent swatches
    const swLabel = h('div', 'kct-label', '强调色');
    const swRow = h('div', 'kct-swatches');
    SWATCHES.forEach((hex) => {
      const sw = h('button', 'kct-swatch' + (state.accent === hex ? ' kct-selected' : ''));
      sw.type = 'button';
      sw.style.background = hex;
      sw.title = hex;
      sw.addEventListener('click', () => {
        state.accent = hex;
        persist();
        applyThemeTokens();
        swRow.querySelectorAll('.kct-swatch').forEach(n => n.classList.remove('kct-selected'));
        sw.classList.add('kct-selected');
      });
      swRow.appendChild(sw);
    });
    swLabel.appendChild(swRow);
    drawerEl.appendChild(swLabel);

    const makeSlider = (parent, label, lo, hi, val, fmt, onChange) => {
      const wrap = h('div', 'kct-slider-row');
      const top = h('div', 'kct-slider-top');
      const num = h('span', 'kct-num', fmt(val));
      top.appendChild(h('span', '', label));
      top.appendChild(num);
      const inp = document.createElement('input');
      inp.type = 'range';
      inp.min = String(lo);
      inp.max = String(hi);
      inp.step = '1';
      inp.value = String(val);
      inp.addEventListener('input', () => {
        const v = Number(inp.value);
        num.textContent = fmt(v);
        safeCall(() => onChange(v));
        persist();
      });
      wrap.appendChild(top);
      wrap.appendChild(inp);
      parent.appendChild(wrap);
      return { inp, num };
    };

    drawerEl.appendChild(h('div', 'kct-label', '画面调节'));
    makeSlider(drawerEl, '背景压暗遮罩', 0, 95, Math.round(state.scrim), v => v + '%', v => { state.scrim = v; updateScrim(); });
    makeSlider(drawerEl, '背景模糊半径', 0, 20, Math.round(state.blur), v => (v === 0 ? '关闭' : v + ' px'), v => { state.blur = v; applyThemeTokens(); });
    makeSlider(drawerEl, '面板背景浓度', 20, 100, Math.round(state.opacity), v => v + '%', v => { state.opacity = v; applyThemeTokens(); });

    // Multi-direction framing
    drawerEl.appendChild(h('div', 'kct-label', '构图与多方向适配'));
    const fitPills = h('div', 'kct-pills');
    const framingBox = h('div', 'kct-box');
    framingBox.style.marginTop = '8px';
    const syncFramingVis = () => { framingBox.style.display = state.fitMode === 'cover' ? 'flex' : 'none'; };
    [['adaptive', '智能自适应'], ['cover', '自由对焦铺满'], ['contain', '完整展示']].forEach(([k, label]) => {
      const p = h('button', 'kct-pill' + (state.fitMode === k ? ' kct-selected' : ''), label);
      p.type = 'button';
      p.addEventListener('click', () => {
        state.fitMode = k;
        persist();
        syncFramingVis();
        applyThemeTokens();
        fitPills.querySelectorAll('.kct-pill').forEach(n => n.classList.remove('kct-selected'));
        p.classList.add('kct-selected');
      });
      fitPills.appendChild(p);
    });
    drawerEl.appendChild(fitPills);

    const fx = makeSlider(framingBox, '水平对焦', 0, 100, Math.round(state.focusX), v => v + '%', v => { state.focusX = v; applyLayout(); });
    const fy = makeSlider(framingBox, '垂直对焦', 0, 100, Math.round(state.focusY), v => v + '%', v => { state.focusY = v; applyLayout(); });
    const zm = makeSlider(framingBox, '画面缩放', 100, 135, Math.round(state.zoom), v => v + '%', v => { state.zoom = v; applyLayout(); });
    const dirRow = h('div', 'kct-dir-pills');
    [['居左', 18, 50], ['居中', 50, 50], ['居右', 82, 50], ['偏上', 50, 22], ['偏下', 50, 78]].forEach(([lbl, x, y]) => {
      const b = h('button', 'kct-pill', lbl);
      b.type = 'button';
      b.addEventListener('click', () => {
        state.focusX = x; state.focusY = y;
        fx.inp.value = String(x); fx.num.textContent = x + '%';
        fy.inp.value = String(y); fy.num.textContent = y + '%';
        persist();
        applyLayout();
      });
      dirRow.appendChild(b);
    });
    const rstZ = h('button', 'kct-pill', '还原缩放');
    rstZ.type = 'button';
    rstZ.addEventListener('click', () => {
      state.zoom = 100;
      zm.inp.value = '100'; zm.num.textContent = '100%';
      persist();
      applyLayout();
    });
    dirRow.appendChild(rstZ);
    framingBox.appendChild(dirRow);
    syncFramingVis();
    drawerEl.appendChild(framingBox);

    // Power & effects switches
    const swList = h('div', 'kct-switch-list');
    const addSw = (label, val, cb) => {
      const row = h('div', 'kct-switch-row');
      row.appendChild(h('span', '', label));
      row.appendChild(makeToggle(val, cb));
      swList.appendChild(row);
    };
    addSw('微光粒子漂浮层（30fps 省电）', state.glint, (on) => {
      state.glint = on; state.forceGlint = on; persist(); syncGlint();
    });
    addSw('窗口隐藏时暂停视频与声音', state.pauseHidden, (on) => {
      state.pauseHidden = on; persist(); syncPlayback();
    });
    addSw('窗口失焦时暂停视频与声音', state.pauseBlurred, (on) => {
      state.pauseBlurred = on; persist(); syncPlayback();
    });
    drawerEl.appendChild(swList);

    const rstRow = h('div', 'kct-row');
    const bReset = h('button', 'kct-btn', '重置按钮与面板位置');
    bReset.type = 'button';
    bReset.addEventListener('click', () => {
      state.launcherManual = false;
      state.launcherPos = null;
      state.drawerPos = null;
      persist();
      positionLauncher();
      toggleDrawer(true);
    });
    rstRow.appendChild(bReset);
    drawerEl.appendChild(rstRow);

    statusEl = h('div', 'kct-status');
    drawerEl.appendChild(statusEl);
    drawerEl.appendChild(h('div', 'kct-footnote', `零后端 · 不改主程序 · 支持直接拖入 .ktp / .zip 资源包或视频图片。快捷键 ${HOTKEY_HINT} 呼出面板，Esc 关闭。`));
  };

  // ---------- Positioning & observers ----------
  const findComposer = () =>
    document.querySelector('.chat-dock .composer-card') ||
    document.querySelector('.composer-card') ||
    document.querySelector('.chat-dock');

  const positionLauncher = () => {
    if (!launcherEl || (launcherDrag && launcherDrag.moved)) return;
    const bw = launcherEl.offsetWidth || 88;
    if (state.launcherManual && state.launcherPos) {
      launcherEl.style.right = 'auto';
      launcherEl.style.bottom = 'auto';
      launcherEl.style.left = Math.max(4, Math.min(window.innerWidth - bw - 4, state.launcherPos.x)) + 'px';
      launcherEl.style.top = Math.max(4, Math.min(window.innerHeight - 36, state.launcherPos.y)) + 'px';
      return;
    }
    const comp = findComposer();
    if (comp) {
      const r = comp.getBoundingClientRect();
      if (r.width > 100 && r.bottom > 0 && r.top < window.innerHeight) {
        launcherEl.style.right = 'auto';
        launcherEl.style.bottom = 'auto';
        launcherEl.style.left = Math.round(Math.max(8, Math.min(window.innerWidth - bw - 8, r.right - bw - 4))) + 'px';
        launcherEl.style.top = Math.round(Math.max(8, r.top - 35)) + 'px';
        return;
      }
    }
    launcherEl.style.right = 'auto';
    launcherEl.style.bottom = 'auto';
    launcherEl.style.left = Math.round(Math.min(window.innerWidth - bw - 12, window.innerWidth * 0.62)) + 'px';
    launcherEl.style.top = Math.round(window.innerHeight - 170) + 'px';
  };

  function toggleDrawer(force) {
    drawerOpen = typeof force === 'boolean' ? force : !drawerOpen;
    if (!drawerEl) return;
    if (drawerOpen) {
      renderDrawer();
      drawerEl.classList.add('kct-open');
      drawerEl.style.right = 'auto';
      drawerEl.style.bottom = 'auto';
      if (state.drawerPos) {
        drawerEl.style.left = Math.max(8, Math.min(window.innerWidth - 380, state.drawerPos.x)) + 'px';
        drawerEl.style.top = Math.max(8, Math.min(window.innerHeight - 80, state.drawerPos.y)) + 'px';
      } else {
        const ph = drawerEl.offsetHeight || 720;
        const pw = drawerEl.offsetWidth || 368;
        const fr = launcherEl.getBoundingClientRect();
        const comp = findComposer();
        const rightEdge = comp ? comp.getBoundingClientRect().right : fr.right;
        const topRef = comp ? comp.getBoundingClientRect().top : fr.bottom;
        const px = Math.max(12, Math.min(window.innerWidth - pw - 12, rightEdge - pw - 8));
        let py = topRef - ph - 14;
        if (py < 8) py = Math.max(8, Math.min(window.innerHeight - ph - 8, fr.bottom + 8));
        drawerEl.style.left = Math.round(px) + 'px';
        drawerEl.style.top = Math.round(py) + 'px';
      }
    } else {
      drawerEl.classList.remove('kct-open');
    }
  }

  const bindObservers = () => {
    if (typeof ResizeObserver === 'undefined') return;
    if (!ro) {
      ro = new ResizeObserver(() => scheduleLayout(true));
      ro.observe(document.documentElement);
    }
    const side = document.querySelector('#app .side');
    if (side && side !== obsSide) {
      try { if (obsSide) ro.unobserve(obsSide); } catch (_) {}
      obsSide = side;
      ro.observe(side);
    }
    const comp = findComposer();
    if (comp && comp !== obsComp) {
      try { if (obsComp) ro.unobserve(obsComp); } catch (_) {}
      obsComp = comp;
      ro.observe(comp);
      scheduleLayout(true);
    }
  };

  const watchDom = () => {
    bindObservers();
    const root = document.getElementById('app');
    if (root && typeof MutationObserver !== 'undefined') {
      let queued = false;
      const mo = new MutationObserver(() => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
          queued = false;
          safeCall(() => {
            if (!obsComp || !obsComp.isConnected || !obsSide || !obsSide.isConnected) {
              bindObservers();
              scheduleLayout(true);
            }
          });
        });
      });
      mo.observe(root, { childList: true, subtree: true });
    }
  };

  // ---------- Boot ----------
  const boot = () => {
    if (!document.body) { setTimeout(boot, 60); return; }
    if (document.getElementById('kct-stage')) return;

    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = assetUrl('theme-studio.css');
    document.head.appendChild(css);

    tokenStyleEl = document.createElement('style');
    tokenStyleEl.id = 'kct-tokens';
    document.head.appendChild(tokenStyleEl);

    stage = h('div');
    stage.id = 'kct-stage';

    videoEl = document.createElement('video');
    videoEl.className = 'kct-layer';
    videoEl.muted = true;
    videoEl.loop = true;
    videoEl.setAttribute('playsinline', '');
    videoEl.setAttribute('muted', '');
    videoEl.disablePictureInPicture = true;
    videoEl.disableRemotePlayback = true;

    imgEl = document.createElement('img');
    imgEl.className = 'kct-layer';
    imgEl.alt = '';
    imgEl.addEventListener('load', () => {
      if (imgEl.naturalWidth > 0 && imgEl.naturalHeight > 0 && !videoEl.classList.contains('kct-show')) {
        mediaRatio = imgEl.naturalWidth / imgEl.naturalHeight;
        scheduleLayout();
      }
    });

    scrimEl = h('div');
    scrimEl.id = 'kct-scrim';
    canvasEl = document.createElement('canvas');
    canvasEl.id = 'kct-glint';

    stage.appendChild(videoEl);
    stage.appendChild(imgEl);
    stage.appendChild(scrimEl);
    stage.appendChild(canvasEl);
    document.body.appendChild(stage);

    launcherEl = h('div', state.enabled ? '' : 'kct-paused');
    launcherEl.id = 'kct-launcher';
    launcherEl.title = `Kimi Code 主题工坊（点击或 ${HOTKEY_HINT} 打开，拖动调整位置）`;
    launcherEl.innerHTML = prismIcon + '<span class="kct-launcher-label">主题</span>';
    document.body.appendChild(launcherEl);
    positionLauncher();

    launcherEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const r = launcherEl.getBoundingClientRect();
      launcherDrag = { sx: e.clientX, sy: e.clientY, x: r.left, y: r.top, moved: false };
      try { launcherEl.setPointerCapture(e.pointerId); } catch (_) {}
    });
    launcherEl.addEventListener('pointermove', (e) => {
      if (!launcherDrag) return;
      const dx = e.clientX - launcherDrag.sx, dy = e.clientY - launcherDrag.sy;
      if (!launcherDrag.moved && Math.hypot(dx, dy) > 5) {
        launcherDrag.moved = true;
        launcherEl.classList.add('kct-dragging');
      }
      if (launcherDrag.moved) {
        launcherEl.style.right = 'auto';
        launcherEl.style.bottom = 'auto';
        launcherEl.style.left = Math.max(4, Math.min(window.innerWidth - 46, launcherDrag.x + dx)) + 'px';
        launcherEl.style.top = Math.max(4, Math.min(window.innerHeight - 36, launcherDrag.y + dy)) + 'px';
      }
    });
    const endLauncher = (e) => {
      if (!launcherDrag) return;
      const moved = launcherDrag.moved;
      launcherDrag = null;
      launcherEl.classList.remove('kct-dragging');
      try { launcherEl.releasePointerCapture(e.pointerId); } catch (_) {}
      if (moved) {
        const r = launcherEl.getBoundingClientRect();
        state.launcherPos = { x: r.left, y: r.top };
        state.launcherManual = true;
        persist();
      } else {
        toggleDrawer();
      }
    };
    launcherEl.addEventListener('pointerup', endLauncher);
    launcherEl.addEventListener('pointercancel', () => { launcherDrag = null; launcherEl.classList.remove('kct-dragging'); });

    drawerEl = h('div');
    drawerEl.id = 'kct-drawer';
    document.body.appendChild(drawerEl);

    fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.multiple = true;
    fileInput.style.display = 'none';
    fileInput.addEventListener('change', () => {
      if (fileInput.files && fileInput.files.length > 0) importFiles(fileInput.files).catch(() => {});
      fileInput.value = '';
    });
    document.body.appendChild(fileInput);

    window.addEventListener('resize', () => { safeCall(sizeCanvas); safeCall(updateScrim); scheduleLayout(true); }, { passive: true });
    window.addEventListener('blur', () => { blurred = true; if (state.pauseBlurred) safeCall(syncPlayback); });
    window.addEventListener('focus', () => { blurred = false; if (state.pauseBlurred) safeCall(syncPlayback); });
    document.addEventListener('visibilitychange', () => safeCall(syncPlayback));

    document.addEventListener('pointerdown', (e) => {
      if (!drawerOpen) return;
      if (drawerEl.contains(e.target) || launcherEl.contains(e.target)) return;
      toggleDrawer(false);
    }, true);

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawerOpen && !e.altKey && !e.ctrlKey && !e.metaKey) {
        toggleDrawer(false);
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && (e.code === 'KeyK' || e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        toggleDrawer();
      }
    });

    try {
      const mo = new MutationObserver(() => safeCall(updateScrim));
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-color-scheme'] });
    } catch (_) {}
    if (lightMq) {
      const fn = () => safeCall(updateScrim);
      if (typeof lightMq.addEventListener === 'function') lightMq.addEventListener('change', fn);
      else if (typeof lightMq.addListener === 'function') lightMq.addListener(fn);
    }
    if (reducedMq) {
      const fn = () => safeCall(syncGlint);
      if (typeof reducedMq.addEventListener === 'function') reducedMq.addEventListener('change', fn);
      else if (typeof reducedMq.addListener === 'function') reducedMq.addListener(fn);
    }

    applyThemeTokens();
    if (state.enabled) applyActiveTheme();
    watchDom();

    ctx2d = canvasEl.getContext('2d');
    for (let i = 0; i < 24; i++) {
      specks.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: 1 + Math.random() * 1.8,
        v: 4 + Math.random() * 11,
        p: Math.random() * Math.PI * 2
      });
    }
    syncGlint();

    window.__kctStudio = {
      version: VERSION,
      platform: IS_MAC ? 'macos' : 'other',
      getState: () => ({ ...state }),
      toggle: toggleDrawer,
      exportCode: exportShareCode,
      importCode: applyCodeOrUrl,
      importFiles,
      exportPack: exportCurrentKtpPack
    };
  };

  try {
    boot();
  } catch (err) {
    try { console.error('[kct] boot failed', err); } catch (_) {}
    try {
      document.documentElement.removeAttribute('data-kct-active');
      const node = document.getElementById('kct-tokens');
      if (node) node.remove();
    } catch (_) {}
  }
})();
