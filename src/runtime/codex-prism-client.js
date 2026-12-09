// Codex Prism Browser Runtime & Shadow-DOM Optical Studio (GPL-3.0-only)
// Derived & adapted on 2026-12-08 from Obsidian Prism by RMvdesi (https://github.com/RMvdesi/obsidian-prism).
// Pure DOM API construction (Trusted-Types safe), 0fps idle sleep on settled water vial/ripple, full teardown support.
// 2026-12-08: Dock the context vial in the Codex composer, with a usage popover and pointer-reactive rim.
// 2026-12-08: Show remaining context in the composer and draw the full-size vial inside usage details.

(function (G) {
  'use strict';
  if (!G || typeof document === 'undefined') return;

  const HOST_ID = 'codex-prism-host';
  const STYLE_ID = 'codex-prism-style';
  const MASCOT_STAGE_ID = 'codex-prism-mascot-stage';
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const I18N = {
    'zh-CN': {
      title: 'Codex Prism 光学工作台',
      subtitle: '黑曜棱镜 · 浅水涟漪 · 平滑光标 · 像素萌宠',
      context: '上下文水瓶',
      cached: '缓存命中',
      remaining: '剩余上下文',
      left: '剩余',
      used: '已用 / 上限',
      reset: '重置',
      quotaRemaining: '可用配额',
      quotaUnavailable: '暂无配额数据',
      quota5h: '5h 配额',
      quota7d: '7d 配额',
      noTelemetry: '等待会话遥测...',
      streaming: '推理流式传输中',
      palette: '光学调色板',
      lightPreset: '日间晶体预设',
      themeOverride: '明暗模式',
      accentTone: '棱镜强调色',
      motionLevel: '弹簧动效档位',
      opticalGlass: '光学毛玻璃与高光',
      backgroundEffects: '背景动效',
      rippleMode: '背景样式',
      rippleScope: '背景显示位置',
      smoothCaret: '平滑打字光标',
      mascot: '像素吉祥物剧场',
      cornerStyle: '圆角几何',
      vialModule: '浅水遥测水瓶',
      streamFeather: '消息丝绒入场',
      language: '面板语言',
      sloshBtn: '激起水花',
      theaterBtn: '萌宠剧场',
      stackBtn: '叠叠乐',
      resetBtn: '恢复默认',
      creditsLead: '基于',
      creditsSuffix: '移植 · GPL-3.0-only · 非官方独立项目',
      opts: {
        obsidian: '黑曜', warm: '暖碳', host: '原生',
        crystal: '冰晶', alabaster: '雪花石',
        auto: '跟随', dark: '深色', light: '浅色',
        cobalt: '钴蓝', iris: '鸢尾', amber: '琥珀', mono: '钛灰', follow: '原生',
        ultra: '极境', standard: '标准', subtle: '克制', off: '关闭',
        on: '开启', compact: '紧凑', glow: '仅天幕', home: '仅首页', all: '首页和聊天',
        quad: '四宠', 'quad-minis': '四宠+蟹群', crab: '双宠', minis: '双宠+蟹群', dragon: '小龙',
        sharp: '锐利', balanced: '均衡', soft: '柔和',
        'zh-CN': '中文', en: 'EN',
      },
    },
    en: {
      title: 'Codex Prism Optical Studio',
      subtitle: 'Optical UI · Water Ripple · Caret · Mascots',
      context: 'Context Vial',
      cached: 'Cached',
      remaining: 'Context remaining',
      left: 'Left',
      used: 'Used / limit',
      reset: 'Reset',
      quotaRemaining: 'Quota remaining',
      quotaUnavailable: 'Quota data unavailable',
      quota5h: '5h Quota',
      quota7d: '7d Quota',
      noTelemetry: 'Waiting for session telemetry...',
      streaming: 'Streaming active turn',
      palette: 'Optical Palette',
      lightPreset: 'Daylight Crystal',
      themeOverride: 'Appearance Mode',
      accentTone: 'Prism Accent',
      motionLevel: 'Spring Motion Tier',
      opticalGlass: 'Optical Glass & Rim',
      backgroundEffects: 'Background effects',
      rippleMode: 'Background style',
      rippleScope: 'Show background on',
      smoothCaret: 'Smooth Typing Caret',
      mascot: 'Pixel Mascots',
      cornerStyle: 'Corner Geometry',
      vialModule: 'Shallow-Water Vial',
      streamFeather: 'Velvet Turn Entry',
      language: 'Language',
      sloshBtn: 'Slosh Vial',
      theaterBtn: 'Pet Duet',
      stackBtn: 'Totem Stack',
      resetBtn: 'Reset',
      creditsLead: 'Adapted from',
      creditsSuffix: '· GPL-3.0-only · Unofficial port',
      opts: {
        obsidian: 'Obsidian', warm: 'Warm', host: 'Host',
        crystal: 'Crystal', alabaster: 'Alabaster',
        auto: 'Auto', dark: 'Dark', light: 'Light',
        cobalt: 'Cobalt', iris: 'Iris', amber: 'Amber', mono: 'Mono', follow: 'Host',
        ultra: 'Ultra', standard: 'Standard', subtle: 'Subtle', off: 'Off',
        on: 'On', compact: 'Compact', glow: 'Glow', home: 'Home only', all: 'Home and chats',
        quad: 'Quad', 'quad-minis': 'Quad+Minis', crab: 'Dual', minis: 'Dual+Minis', dragon: 'Dragon',
        sharp: 'Sharp', balanced: 'Balanced', soft: 'Soft',
        'zh-CN': '中文', en: 'EN',
      },
    },
  };

  const HUD_CSS = `
    :host {
      all: initial;
      position: fixed;
      z-index: 2147483000;
      top: 92px;
      right: 16px;
      font-family: Inter, "Segoe UI Variable", "PingFang SC", "Microsoft YaHei UI", system-ui, sans-serif;
      color: var(--p-fg, #f2f4f9);
      user-select: none;
      pointer-events: none;
    }
    :host([data-docked]) {
      position: static;
      flex: 0 0 auto;
      margin-inline-end: 6px;
    }
    .wrap {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 0;
      pointer-events: none;
    }
    .capsule {
      pointer-events: auto;
      display: flex;
      align-items: center;
      gap: 6px;
      height: 28px;
    }
    .vial-box {
      display: flex;
      align-items: center;
      gap: 7px;
      height: 28px;
      padding: 0 8px;
      border: 1px solid var(--p-bd);
      border-radius: 999px;
      background: var(--p-btn);
      color: var(--p-fg);
      cursor: pointer;
      font-family: inherit;
    }
    .vial-box:hover { background: var(--p-btn-h); }
    .inline-cache {
      border-inline-start: 1px solid var(--p-bd);
      padding-inline-start: 7px;
      color: var(--p-sub);
      font-size: 10px;
      white-space: nowrap;
    }
    canvas.vial-cv {
      display: block;
      width: 96px;
      height: 220px;
      cursor: grab;
    }
    .capsule[data-mode="compact"] .inline-cache,
    :host([data-narrow]) .inline-cache { display: none; }
    .capsule[data-mode="off"] .vial-box,
    :host(:not([data-docked])) .vial-box { display: none; }
    .badge {
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--p-acc, #5b9bff);
      display: flex;
      align-items: center;
      gap: 5px;
    }
    .dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--p-acc, #5b9bff);
      box-shadow: 0 0 8px var(--p-acc, #5b9bff);
    }
    .dot[data-stream="1"] {
      background: #34d399;
      box-shadow: 0 0 10px #34d399;
      animation: pulse 1.1s ease-in-out infinite;
    }
    @keyframes pulse { 50% { transform: scale(1.38); opacity: 0.65; } }
    .tok-main {
      font-size: 11px;
      font-weight: 650;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.01em;
      color: var(--p-fg, #f2f4f9);
      white-space: nowrap;
    }
    .sub-row {
      font-size: 11px;
      color: var(--p-sub, rgba(226, 232, 245, 0.66));
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .quotas { display: grid; gap: 8px; }
    .q-row {
      display: grid;
      grid-template-columns: auto 1fr auto;
      align-items: center;
      gap: 3px 7px;
      font-size: 11px;
      color: var(--p-sub, rgba(226, 232, 245, 0.66));
      font-variant-numeric: tabular-nums;
    }
    .q-pct { color: var(--p-fg); font-weight: 630; }
    .q-reset { grid-column: 1 / -1; font-size: 10px; }
    .q-bar {
      flex: 1;
      height: 4px;
      border-radius: 999px;
      background: var(--p-track, rgba(255, 255, 255, 0.1));
      overflow: hidden;
    }
    .q-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, var(--p-acc, #5b9bff), var(--p-iris, #a58af8));
      transition: width 0.35s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .icon-btn {
      pointer-events: auto;
      appearance: none;
      border: 1px solid transparent;
      background: var(--p-btn, rgba(255, 255, 255, 0.06));
      color: var(--p-fg, #f2f4f9);
      width: 26px;
      height: 26px;
      border-radius: 999px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      padding: 0;
      transition: background 0.15s ease, transform 0.15s cubic-bezier(0.22, 1.22, 0.36, 1), border-color 0.15s ease;
    }
    .icon-btn:hover {
      background: var(--p-btn-h, rgba(255, 255, 255, 0.14));
      border-color: var(--p-bd, rgba(214, 228, 255, 0.22));
    }
    .icon-btn:active { transform: scale(0.92); }
    .drawer {
      pointer-events: auto;
      position: fixed;
      inset: auto;
      margin: 0;
      box-sizing: border-box;
      width: min(326px, calc(100vw - 16px));
      overflow-y: auto;
      padding: 14px;
      border-radius: 20px;
      background: var(--p-bg-solid, rgba(14, 17, 25, 0.94));
      border: 1px solid var(--p-bd, rgba(214, 228, 255, 0.18));
      box-shadow:
        inset 0 1px 0 var(--p-spec, rgba(255, 255, 255, 0.14)),
        0 24px 56px -14px rgba(0, 0, 0, 0.68),
        0 4px 14px -4px rgba(0, 0, 0, 0.35);
      backdrop-filter: blur(26px) saturate(1.35);
      display: none;
      flex-direction: column;
      gap: 10px;
    }
    .drawer:popover-open { display: flex; }
    .usage {
      width: min(356px, calc(100vw - 16px));
      color: var(--p-fg);
      gap: 12px;
    }
    .usage-grid {
      display: grid;
      grid-template-columns: 100px minmax(0, 1fr);
      gap: 14px;
      align-items: center;
    }
    .vial-stage {
      display: grid;
      place-items: center;
      border-radius: 12px;
      border: 1px solid var(--p-bd-soft);
      background: radial-gradient(ellipse at 48% 65%, var(--p-seg-act), transparent 72%), var(--p-track);
    }
    .context-metrics { display: grid; gap: 8px; min-width: 0; margin: 0; }
    .context-metrics dt { color: var(--p-sub); font-size: 11px; }
    .context-metrics dd { margin: 0; font-size: 12px; font-variant-numeric: tabular-nums; }
    .context-metrics .context-left { color: var(--p-acc); font-size: 23px; font-weight: 650; }
    .context-bar { display: flex; height: 5px; border-radius: 99px; background: var(--p-track); overflow: hidden; }
    .context-bar span:first-child { background: var(--p-acc); }
    .context-bar span:last-child { background: var(--p-iris); }
    .usage-quotas { padding-top: 8px; border-top: 1px solid var(--p-bd-soft); }
    .usage [hidden], .vial-box [hidden] { display: none; }
    .drawer::-webkit-scrollbar { width: 5px; }
    .drawer::-webkit-scrollbar-thumb { background: var(--p-bd, rgba(255,255,255,0.2)); border-radius: 99px; }
    .d-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 8px;
      border-bottom: 1px solid var(--p-bd-soft, rgba(214, 228, 255, 0.09));
    }
    .d-title { font-size: 13px; font-weight: 650; }
    .d-sub { font-size: 10.5px; color: var(--p-sub, rgba(226, 232, 245, 0.62)); margin-top: 2px; }
    .background-switch {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 7px 9px;
      border: 1px solid var(--p-bd-soft);
      border-radius: 10px;
      background: var(--p-btn);
      color: var(--p-fg);
      font: inherit;
      font-size: 12px;
      cursor: pointer;
    }
    .background-switch:hover { background: var(--p-btn-h); }
    .switch-track {
      display: flex;
      align-items: center;
      box-sizing: border-box;
      width: 30px;
      height: 17px;
      padding: 2px;
      border: 1px solid var(--p-bd);
      border-radius: 99px;
      background: var(--p-track);
    }
    .switch-track::after {
      content: "";
      width: 11px;
      height: 11px;
      border-radius: 50%;
      background: var(--p-fg);
    }
    .background-switch[aria-checked="true"] .switch-track {
      justify-content: flex-end;
      background: var(--p-seg-act);
    }
    .sec { display: flex; flex-direction: column; gap: 4px; }
    .sec-lbl { font-size: 11px; font-weight: 550; color: var(--p-sub, rgba(226, 232, 245, 0.72)); }
    .seg {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      padding: 3px;
      border-radius: 11px;
      background: var(--p-track, rgba(255, 255, 255, 0.055));
    }
    .seg-btn {
      flex: 1 1 auto;
      min-width: 44px;
      appearance: none;
      border: 0;
      border-radius: 8px;
      padding: 5px 6px;
      font-size: 11px;
      font-weight: 550;
      font-family: inherit;
      color: var(--p-sub, rgba(226, 232, 245, 0.74));
      background: transparent;
      cursor: pointer;
      transition: background 0.14s ease, color 0.14s ease, transform 0.14s cubic-bezier(0.22, 1.22, 0.36, 1);
    }
    .seg-btn:hover { color: var(--p-fg, #fff); }
    .seg-btn[aria-pressed="true"] {
      background: var(--p-seg-act, rgba(91, 155, 255, 0.22));
      color: var(--p-fg, #fff);
      box-shadow: inset 0 1px 0 var(--p-spec, rgba(255,255,255,0.14)), 0 1px 3px rgba(0,0,0,0.2);
    }
    .act-row { display: flex; flex-wrap: wrap; gap: 6px; padding-top: 4px; }
    .act-btn {
      flex: 1 1 68px;
      appearance: none;
      border: 1px solid var(--p-bd-soft, rgba(214, 228, 255, 0.12));
      background: var(--p-btn, rgba(255, 255, 255, 0.06));
      color: var(--p-fg, #f2f4f9);
      border-radius: 10px;
      padding: 6px 7px;
      font-size: 11px;
      font-weight: 550;
      font-family: inherit;
      cursor: pointer;
      transition: background 0.15s ease, transform 0.14s ease;
    }
    .act-btn:hover { background: var(--p-btn-h, rgba(255, 255, 255, 0.13)); }
    .act-btn:active { transform: scale(0.96); }
    button:focus-visible {
      outline: 2px solid var(--p-acc, #5b9bff);
      outline-offset: 2px;
    }
    .credits {
      font-size: 10px;
      line-height: 1.45;
      color: var(--p-sub, rgba(226, 232, 245, 0.52));
      padding-top: 8px;
      border-top: 1px solid var(--p-bd-soft, rgba(214, 228, 255, 0.08));
    }
  `;

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function mkPrismSvg() {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('fill', 'none');
    const poly = document.createElementNS(SVG_NS, 'polygon');
    poly.setAttribute('points', '10,2.2 17.6,15.8 2.4,15.8');
    poly.setAttribute('stroke', 'currentColor');
    poly.setAttribute('stroke-width', '1.65');
    poly.setAttribute('stroke-linejoin', 'round');
    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('x1', '10');
    line.setAttribute('y1', '2.4');
    line.setAttribute('x2', '12.9');
    line.setAttribute('y2', '15.8');
    line.setAttribute('stroke', 'currentColor');
    line.setAttribute('stroke-width', '1.2');
    line.setAttribute('stroke-opacity', '0.65');
    svg.appendChild(poly);
    svg.appendChild(line);
    return svg;
  }

  function fmtTokens(n) {
    const v = Number(n) || 0;
    if (v >= 1e6) return (v / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M';
    if (v >= 1e3) return (v / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return String(Math.round(v));
  }

  // Note: pre-existing instance teardown runs in bundle bootstrap prior to style mounting.

  let cfg = Object.assign({
    language: 'auto',
    palette: 'obsidian',
    lightPreset: 'crystal',
    themeOverride: 'auto',
    accentTone: 'cobalt',
    cornerStyle: 'balanced',
    opticalGlass: 'on',
    motionLevel: 'ultra',
    streamFeather: 'on',
    vialModule: 'on',
    rippleMode: 'on',
    rippleScope: 'home',
    smoothCaret: 'on',
    mascot: 'quad',
    performanceMode: 'balanced',
  }, G.__CODEX_PRISM_INIT_CONFIG__ || {});
  let lastRippleMode = cfg.rippleMode === 'off' ? 'on' : cfg.rippleMode;

  let telemetry = Object.assign({
    available: false,
    streaming: false,
    contextTokens: 0,
    cachedTokens: 0,
    outputTokens: 0,
    contextWindow: 272000,
    usagePct: 0,
    fillRatio: 0.12,
    critical: false,
    primaryUsedPct: null,
    secondaryUsedPct: null,
    planType: null,
    modelName: null,
  }, G.__CODEX_PRISM_INIT_TELEMETRY__ || {});

  let destroyed = false;
  const themeRoot = document.documentElement;
  let hostTheme = themeRoot.getAttribute('data-theme');
  let themeForced = false;
  const systemTheme = G.matchMedia?.('(prefers-color-scheme: dark)');
  let drawerOpen = false;
  let composerRoot = null;
  let composerControls = null;
  let projectHome = false;
  let rimFrame = 0;
  let rafId = 0;
  let lastFrameMs = 0;
  let vialInstance = null;
  let motionBinding = null;
  let rippleCtl = null;
  let caretCtl = null;
  let typingBridge = null;
  let mascotHostEl = null;
  let mascotStage = null;
  let mascotAnchorRo = null;
  let observedMascotAnchor = null;
  let mascotLayoutTimer = 0;
  let prevActiveRowRect = null;
  let prevActiveRowId = null;
  const seenTurns = new WeakSet();

  function resolveLang() {
    if (cfg.language === 'zh-CN' || cfg.language === 'en') return cfg.language;
    const hl = (document.documentElement.getAttribute('lang') || navigator.language || '').toLowerCase();
    return hl.startsWith('zh') ? 'zh-CN' : 'en';
  }

  function isEffectiveDark() {
    if (cfg.themeOverride === 'dark') return true;
    if (cfg.themeOverride === 'light') return false;
    const dt = document.documentElement.getAttribute('data-theme');
    if (dt === 'dark') return true;
    if (dt === 'light') return false;
    return Boolean(systemTheme?.matches);
  }

  function syncHostTheme(override) {
    if (themeObserver.takeRecords().length) hostTheme = themeRoot.getAttribute('data-theme');
    if (override || themeForced) {
      const theme = override || hostTheme;
      if (theme === null) themeRoot.removeAttribute('data-theme');
      else if (themeRoot.getAttribute('data-theme') !== theme) themeRoot.setAttribute('data-theme', theme);
      // Only this observer ignores Prism's own write. Host observers still receive it.
      themeObserver.takeRecords();
    }
    themeForced = Boolean(override);
  }

  function refreshTheme() {
    syncHostTheme(cfg.themeOverride === 'auto' ? null : cfg.themeOverride);
    themeRoot.setAttribute('data-cx-prism-theme', isEffectiveDark() ? 'dark' : 'light');
    syncHudThemeVars();
    rippleCtl?.wake();
    wakeVial();
  }

  const themeObserver = new MutationObserver(() => {
    hostTheme = themeRoot.getAttribute('data-theme');
    refreshTheme();
  });

  function resolveMascotSpec(val) {
    if (val === 'off') return 'off';
    if (val === 'dragon') return 'r:d1';
    return val || 'quad';
  }

  function resolveCampFromModel(name) {
    const s = String(name || '').toLowerCase();
    if (s.includes('claude')) return 'claude';
    if (s.includes('gemini')) return 'gemini';
    if (s.includes('deepseek')) return 'deepseek';
    return 'gpt';
  }

  function syncRootAttributes() {
    if (destroyed) return;
    const root = document.documentElement;
    root.setAttribute('data-cx-prism', '1');
    root.setAttribute('data-cx-prism-palette', cfg.palette);
    root.setAttribute('data-cx-prism-light', cfg.lightPreset);
    root.setAttribute('data-cx-prism-accent', cfg.accentTone);
    root.setAttribute('data-cx-prism-corners', cfg.cornerStyle);
    root.setAttribute('data-cx-prism-glass', cfg.opticalGlass);
    root.setAttribute('data-cx-prism-motion', cfg.motionLevel);
    root.setAttribute('data-cx-prism-feather', cfg.streamFeather);
    root.setAttribute('data-cx-prism-perf-mode', cfg.performanceMode);
  }

  // ---------------- 1. SHADOW-DOM VIAL HUD & STUDIO DRAWER ----------------
  const hostEl = el('div');
  hostEl.id = HOST_ID;
  hostEl.setAttribute('data-cx-prism-ignore', '1');
  const shadow = hostEl.attachShadow({ mode: 'open' });
  const hudStyle = el('style', '', HUD_CSS);
  const wrap = el('div', 'wrap');

  const capsule = el('div', 'capsule');
  const vialBox = el('button', 'vial-box');
  vialBox.type = 'button';
  vialBox.setAttribute('aria-controls', 'prism-usage');
  vialBox.setAttribute('aria-expanded', 'false');
  const vialCanvas = el('canvas', 'vial-cv');
  vialCanvas.setAttribute('aria-hidden', 'true');

  const badge = el('div', 'badge');
  const statusDot = el('span', 'dot');
  const badgeText = el('span', '', 'PRISM');
  badge.appendChild(statusDot);
  badge.appendChild(badgeText);

  const studioBtn = el('button', 'icon-btn');
  studioBtn.type = 'button';
  studioBtn.appendChild(mkPrismSvg());
  const tokMain = el('span', 'tok-main', '—');
  const inlineCache = el('span', 'inline-cache');
  vialBox.append(tokMain, inlineCache);
  const usageStatus = el('div', 'sub-row');
  const quotasBox = el('div', 'quotas');

  function mkQuotaBar() {
    const row = el('div', 'q-row');
    const lbl = el('span', 'q-lbl', '');
    const bar = el('div', 'q-bar');
    const fill = el('div', 'q-fill');
    fill.style.width = '0%';
    bar.appendChild(fill);
    const pct = el('span', 'q-pct');
    const reset = el('span', 'q-reset');
    row.append(lbl, bar, pct, reset);
    return { row, lbl, fill, pct, reset };
  }
  const q5h = mkQuotaBar();
  const q7d = mkQuotaBar();
  quotasBox.appendChild(q5h.row);
  quotasBox.appendChild(q7d.row);

  capsule.appendChild(vialBox);
  capsule.appendChild(studioBtn);

  const usage = el('div', 'drawer usage');
  usage.id = 'prism-usage';
  usage.setAttribute('popover', 'manual');
  usage.setAttribute('tabindex', '-1');
  usage.setAttribute('role', 'region');
  const usageHeader = el('div', 'd-head');
  const usageTitle = el('div', 'd-title');
  usageHeader.append(usageTitle, badge);
  const usageGrid = el('div', 'usage-grid');
  const vialStage = el('div', 'vial-stage');
  vialStage.appendChild(vialCanvas);
  const contextMetrics = el('dl', 'context-metrics');
  const remainingLabel = el('dt');
  const remainingValue = el('dd', 'context-left');
  const usedLabel = el('dt');
  const usedValue = el('dd');
  const cacheLabel = el('dt');
  const cacheValue = el('dd');
  const contextBar = el('dd', 'context-bar');
  contextBar.setAttribute('aria-hidden', 'true');
  const usedCachedSegment = el('span');
  const usedUncachedSegment = el('span');
  contextBar.append(usedCachedSegment, usedUncachedSegment);
  contextMetrics.append(remainingLabel, remainingValue, usedLabel, usedValue, contextBar, cacheLabel, cacheValue);
  usageGrid.append(vialStage, contextMetrics);
  const quotaSummary = el('div', 'usage-quotas quotas');
  const quotaTitle = el('div', 'd-title');
  const quotaUnavailable = el('div', 'sub-row');
  quotaSummary.append(quotaTitle, quotasBox, quotaUnavailable);
  usage.append(usageHeader, usageGrid, usageStatus, quotaSummary);

  const drawer = el('div', 'drawer');
  const settingButtons = [];
  const backgroundSwitch = el('button', 'background-switch');
  backgroundSwitch.type = 'button';
  backgroundSwitch.setAttribute('role', 'switch');
  const backgroundSwitchLabel = el('span');
  const backgroundSwitchTrack = el('span', 'switch-track');
  backgroundSwitchTrack.setAttribute('aria-hidden', 'true');
  backgroundSwitch.append(backgroundSwitchLabel, backgroundSwitchTrack);
  backgroundSwitch.addEventListener('click', () => {
    applyConfigPatch({ rippleMode: cfg.rippleMode === 'off' ? lastRippleMode : 'off' });
  });
  drawer.id = 'prism-studio';
  drawer.setAttribute('popover', 'manual');
  studioBtn.setAttribute('aria-controls', drawer.id);
  studioBtn.setAttribute('aria-expanded', 'false');
  wrap.appendChild(capsule);
  wrap.appendChild(drawer);
  wrap.appendChild(usage);
  shadow.appendChild(hudStyle);
  shadow.appendChild(wrap);
  (document.body || document.documentElement).appendChild(hostEl);

  function syncHudThemeVars() {
    const dark = isEffectiveDark();
    const accMap = {
      cobalt: dark ? '#5b9bff' : '#2563eb',
      iris: dark ? '#a58af8' : '#7c3aed',
      amber: dark ? '#e59352' : '#c25934',
      mono: dark ? '#cbd5e1' : '#334155',
      follow: dark ? '#5b9bff' : '#2563eb',
    };
    const acc = accMap[cfg.accentTone] || accMap.cobalt;
    const s = hostEl.style;
    s.setProperty('--p-acc', acc);
    s.setProperty('--p-iris', dark ? '#a58af8' : '#6366f1');
    if (dark) {
      const warm = cfg.palette === 'warm';
      s.setProperty('--p-fg', warm ? '#f3efe8' : '#f2f4f9');
      s.setProperty('--p-sub', warm ? 'rgba(232,225,213,0.68)' : 'rgba(220,228,245,0.68)');
      s.setProperty('--p-bg-solid', warm ? 'rgba(22,20,17,0.95)' : 'rgba(13,16,24,0.95)');
      s.setProperty('--p-bd', warm ? 'rgba(245,235,220,0.16)' : 'rgba(214,228,255,0.16)');
      s.setProperty('--p-bd-soft', 'rgba(255,255,255,0.09)');
      s.setProperty('--p-spec', 'rgba(255,255,255,0.13)');
      s.setProperty('--p-track', 'rgba(255,255,255,0.065)');
      s.setProperty('--p-btn', 'rgba(255,255,255,0.065)');
      s.setProperty('--p-btn-h', 'rgba(255,255,255,0.14)');
      s.setProperty('--p-seg-act', `color-mix(in srgb, ${acc} 26%, rgba(255,255,255,0.08))`);
    } else {
      const alab = cfg.lightPreset === 'alabaster';
      s.setProperty('--p-fg', alab ? '#1c1814' : '#0f172a');
      s.setProperty('--p-sub', alab ? 'rgba(63,56,48,0.72)' : 'rgba(51,65,85,0.72)');
      s.setProperty('--p-bg-solid', alab ? 'rgba(253,250,244,0.96)' : 'rgba(250,252,255,0.96)');
      s.setProperty('--p-bd', alab ? 'rgba(42,32,20,0.15)' : 'rgba(15,23,42,0.14)');
      s.setProperty('--p-bd-soft', 'rgba(15,23,42,0.08)');
      s.setProperty('--p-spec', 'rgba(255,255,255,0.95)');
      s.setProperty('--p-track', 'rgba(15,23,42,0.055)');
      s.setProperty('--p-btn', 'rgba(15,23,42,0.05)');
      s.setProperty('--p-btn-h', 'rgba(15,23,42,0.11)');
      s.setProperty('--p-seg-act', `color-mix(in srgb, ${acc} 16%, #ffffff)`);
    }
  }

  function renderTelemetryHud() {
    const language = resolveLang();
    const tr = I18N[language];
    capsule.setAttribute('data-mode', cfg.vialModule);
    if (cfg.vialModule === 'off' && usage.matches(':popover-open')) toggleUsage(false);
    studioBtn.title = tr.title + ' (Alt+P)';
    studioBtn.setAttribute('aria-label', tr.title);
    usageTitle.textContent = tr.context;
    usage.setAttribute('aria-label', tr.context);
    remainingLabel.textContent = tr.remaining;
    usedLabel.textContent = tr.used;
    cacheLabel.textContent = tr.cached;
    quotaTitle.textContent = tr.quotaRemaining;
    quotaUnavailable.textContent = tr.quotaUnavailable;

    statusDot.setAttribute('data-stream', telemetry.streaming ? '1' : '0');
    badgeText.textContent = telemetry.modelName
      ? String(telemetry.modelName).slice(0, 14)
      : 'PRISM';

    const limit = telemetry.contextWindow;
    const hasContext = telemetry.available && Number.isFinite(limit) && limit > 0 && Number.isFinite(telemetry.contextTokens);
    const used = hasContext ? Math.max(0, telemetry.contextTokens) : 0;
    const remaining = hasContext ? Math.max(0, limit - used) : 0;
    const cached = Math.max(0, Math.min(used, Number(telemetry.cachedTokens) || 0));
    const hitRate = used > 0 ? Math.round(100 * cached / used) : null;
    const isCached = hitRate !== null;
    const remainingText = hasContext ? fmtTokens(remaining) : '—';
    tokMain.textContent = `${tr.left} ${remainingText}`;
    inlineCache.hidden = !isCached;
    inlineCache.textContent = isCached ? `${tr.cached} ${hitRate}%` : '';
    remainingValue.textContent = hasContext
      ? `${remainingText} · ${Math.floor(100 * remaining / limit)}%`
      : '—';
    usedValue.textContent = hasContext ? `${fmtTokens(used)} / ${fmtTokens(limit)}` : '—';
    cacheValue.textContent = isCached ? `${fmtTokens(cached)} · ${hitRate}%` : '—';
    usedCachedSegment.style.width = `${hasContext ? Math.min(100, 100 * cached / limit) : 0}%`;
    usedUncachedSegment.style.width = `${hasContext ? Math.max(0, 100 * (Math.min(used, limit) - cached) / limit) : 0}%`;
    usageStatus.textContent = !hasContext ? tr.noTelemetry : telemetry.streaming ? tr.streaming : '';
    usageStatus.hidden = !usageStatus.textContent;
    vialBox.title = `${tr.remaining} ${remainingText}${isCached ? ` · ${inlineCache.textContent}` : ''}`;
    vialBox.setAttribute('aria-label', vialBox.title);

    const quotas = [
      [q5h, tr.quota5h, telemetry.primaryUsedPct, telemetry.primaryResetsAt],
      [q7d, tr.quota7d, telemetry.secondaryUsedPct, telemetry.secondaryResetsAt],
    ];
    quotaUnavailable.hidden = quotas.some(([, , percent]) => Number.isFinite(percent));
    quotasBox.hidden = !quotaUnavailable.hidden;
    for (const [bar, label, percent, resetAt] of quotas) {
      const available = Number.isFinite(percent);
      bar.row.style.display = available ? '' : 'none';
      if (!available) continue;
      const headroom = Math.max(0, Math.min(100, 100 - percent));
      bar.lbl.textContent = label;
      bar.fill.style.width = `${headroom}%`;
      bar.pct.textContent = `${Math.floor(headroom)}%`;
      const reset = Number.isFinite(resetAt) && resetAt > 0 ? new Date(resetAt * 1000) : null;
      bar.reset.textContent = reset && Number.isFinite(reset.getTime())
        ? `${tr.reset} ${reset.toLocaleString(language, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`
        : '';
      bar.reset.hidden = !bar.reset.textContent;
    }
  }

  // ---------------- 2. SHALLOW-WATER RIPPLE & HORIZON GLOW ----------------
  if (G.__cxRippleHost && typeof G.__cxRippleHost.createCodexRippleController === 'function') {
    rippleCtl = G.__cxRippleHost.createCodexRippleController({
      getMode: () => cfg.rippleScope === 'home' && !projectHome ? 'off' : cfg.rippleMode,
      getSurface: () => composerRoot?.closest('main'),
      isDark: isEffectiveDark,
      getAccent: () => cfg.accentTone,
      getPalette: () => cfg.palette,
      getLightPreset: () => cfg.lightPreset,
      isMotionOff: () => cfg.motionLevel === 'off',
      isStreaming: () => Boolean(telemetry.streaming),
    });
  }

  // ---------------- 3. PIXEL MASCOT RIG ----------------
  function findMascotPerchTarget() {
    const vh = G.innerHeight || 720;
    // 1. Active ProseMirror / Composer card
    const comp = document.querySelector('main [class*="ComposerLayoutRoot"]');
    if (comp) {
      const r = comp.getBoundingClientRect();
      if (r.width > 180 && r.height > 28 && r.top > 120 && r.top < vh) return { el: comp, rect: r };
    }
    // 2. Scan bottom shrink-0 footer containers inside main (e.g. composer wrapper or locked-thread banner card)
    const footers = document.querySelectorAll('main .shrink-0');
    for (let i = footers.length - 1; i >= 0; i--) {
      const f = footers[i];
      const r0 = f.getBoundingClientRect();
      if (r0.width < 200 || r0.height < 32 || r0.top < vh * 0.45 || r0.top >= vh) continue;
      const innerCard = f.querySelector('div[class*="rounded"], div[class*="border"]') || f;
      const r = innerCard.getBoundingClientRect();
      if (r.width > 180 && r.height >= 32 && r.top < vh) return { el: innerCard, rect: r };
      return { el: f, rect: r0 };
    }
    // 3. Fallback: bottom strip of main conversation timeline clamped to viewport
    const tl = document.querySelector('[data-app-action-timeline-scroll]') || document.querySelector('main');
    if (tl) {
      const r = tl.getBoundingClientRect();
      if (r.width > 220 && r.height > 180) {
        const bottomY = Math.min(vh - 14, r.bottom - 14);
        return {
          el: tl,
          rect: { left: r.left + 28, width: Math.max(240, r.width - 56), top: bottomY },
        };
      }
    }
    return null;
  }

  function hasVisibleOverlappingMenu(stageTop, stageBottom) {
    const candidates = document.querySelectorAll('[data-native-menu-surface], [role="menu"], [role="dialog"]');
    for (const m of candidates) {
      const b = m.getBoundingClientRect();
      if (b.width < 12 || b.height < 12) continue;
      const cs = getComputedStyle(m);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
      if (b.bottom > stageTop && b.top < stageBottom + 40) return true;
    }
    return false;
  }

  function syncMascotStageGeometry() {
    if (destroyed || !mascotHostEl || cfg.mascot === 'off') return;
    const target = findMascotPerchTarget();
    if (!target) {
      mascotHostEl.style.display = 'none';
      return;
    }
    if (typeof ResizeObserver === 'function' && target.el && target.el !== observedMascotAnchor) {
      if (!mascotAnchorRo) {
        mascotAnchorRo = new ResizeObserver(() => syncMascotStageGeometry());
      } else if (observedMascotAnchor) {
        try { mascotAnchorRo.unobserve(observedMascotAnchor); } catch {}
      }
      observedMascotAnchor = target.el;
      try { mascotAnchorRo.observe(target.el); } catch {}
    }

    const vh = G.innerHeight || 720;
    const r = target.rect;
    const left = Math.round(r.left + 8);
    const width = Math.round(Math.max(200, r.width - 16));
    const top = Math.round(Math.max(48, Math.min(vh - 88, r.top - 75)));

    Object.assign(mascotHostEl.style, {
      position: 'fixed',
      display: 'block',
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`,
      height: '84px',
    });

    const hasOpenPopup = hasVisibleOverlappingMenu(top, top + 84);
    if (mascotStage) {
      mascotStage.setState({
        yieldMode: hasOpenPopup ? 'peek' : 'none',
      });
    }
  }

  function syncMascotLifecycle() {
    const spec = resolveMascotSpec(cfg.mascot);
    if (spec === 'off' || destroyed || !G.__cxDualMascotRig?.mountDualMascotStage) {
      if (mascotStage) { try { mascotStage.dispose(); } catch {} mascotStage = null; }
      if (mascotAnchorRo) { try { mascotAnchorRo.disconnect(); } catch {} mascotAnchorRo = null; observedMascotAnchor = null; }
      if (mascotHostEl) { mascotHostEl.remove(); mascotHostEl = null; }
      return;
    }
    if (!mascotHostEl || !mascotHostEl.isConnected) {
      mascotHostEl = el('div', 'cx-prism-mascot-stage');
      mascotHostEl.id = MASCOT_STAGE_ID;
      mascotHostEl.setAttribute('data-cx-prism-ignore', '1');
      (document.body || document.documentElement).appendChild(mascotHostEl);
    }
    syncMascotStageGeometry();
    const camp = resolveCampFromModel(telemetry.modelName);
    const reduced = cfg.motionLevel === 'off';
    if (!mascotStage) {
      mascotStage = G.__cxDualMascotRig.mountDualMascotStage(mascotHostEl, {
        mascot: spec,
        camp,
        streaming: Boolean(telemetry.streaming),
        reducedMotion: reduced,
      });
    } else {
      mascotStage.setState({
        mascot: spec,
        camp,
        streaming: Boolean(telemetry.streaming),
        reducedMotion: reduced,
      });
    }
  }

  // ---------------- 4. SMOOTH TYPING CARET & MASCOT TYPING BRIDGE ----------------
  const caretListeners = [];
  function bindCaretEvents() {
    if (!G.__cxSmoothCaret) return;
    caretCtl = G.__cxSmoothCaret.createSmoothCaretController({
      isDestroyed: () => destroyed,
      isEnabled: () => cfg.smoothCaret === 'on' && cfg.motionLevel !== 'off',
      setAttrIfChanged(node, k, v) {
        if (node && node.getAttribute(k) !== v) node.setAttribute(k, v);
      },
      runGuardedMut(fn) { fn(); },
    });

    typingBridge = G.__cxSmoothCaret.createTypingShedBridge({
      isDestroyed: () => destroyed,
      motionReduced: () => cfg.motionLevel === 'off',
      ceSel: '[contenteditable="true"], [contenteditable="plaintext-only"]',
      shellSel: '[class*="ComposerLayoutRoot"], main',
      onUserType(tail) {
        if (!mascotStage) return;
        mascotStage.onUserType?.(tail);
        const ed = document.activeElement;
        const full = ed && ed.isContentEditable ? String(ed.textContent || '').trim() : '';
        if (/^\/(?:plan|goal|boost|teamwork|swarm|browser|compact|schedule|grill-me|learn)\b/i.test(full)) {
          const cmd = full.split(/\s+/)[0].slice(1);
          mascotStage.notify?.('slash-cmd', { cmd });
        }
      },
    });

    const reg = (target, ev, fn, opts) => {
      target.addEventListener(ev, fn, opts);
      caretListeners.push(() => target.removeEventListener(ev, fn, opts));
    };
    const PO = { passive: true, capture: true };
    reg(document, 'selectionchange', () => { caretCtl?.invalidateSelection(); caretCtl?.queue(false); }, { passive: true });
    reg(document, 'input', (e) => { caretCtl?.queue(true); typingBridge?.queue(e, e.target); syncMascotStageGeometry(); }, PO);
    reg(document, 'keydown', () => caretCtl?.queue(true), PO);
    reg(document, 'keyup', () => caretCtl?.queue(false), PO);
    reg(document, 'compositionupdate', (e) => { caretCtl?.queue(true); typingBridge?.queue(e, e.target); }, PO);
    reg(document, 'compositionend', (e) => { caretCtl?.queue(true); typingBridge?.queue(e, e.target); }, PO);
    reg(document, 'focusin', () => caretCtl?.queue(false, false, true), PO);
    reg(document, 'focusout', () => caretCtl?.queue(false, false, true), PO);
    reg(document, 'pointerup', (e) => {
      caretCtl?.queue(false);
      // Let mascots glance toward water clicks in main thread
      if (mascotStage && mascotHostEl && e.target?.closest?.('main') && !e.target?.closest?.('button, a, [contenteditable="true"]')) {
        const sr = mascotHostEl.getBoundingClientRect();
        if (sr.width > 0) mascotStage.notify?.('ripple', { x: e.clientX - sr.left });
      }
    }, PO);
  }
  bindCaretEvents();

  function sendRpc(payload) {
    if (typeof G.__codexPrismRpc === 'function') {
      try { G.__codexPrismRpc(JSON.stringify(payload)); } catch {}
    }
  }

  function applyConfigPatch(patch, broadcast = true) {
    const previousLanguage = resolveLang();
    cfg = Object.assign({}, cfg, patch);
    if (cfg.rippleMode !== 'off') lastRippleMode = cfg.rippleMode;
    syncRootAttributes();
    refreshTheme();
    renderTelemetryHud();
    if (cfg.smoothCaret !== 'on' || cfg.motionLevel === 'off') caretCtl?.teardown();
    else caretCtl?.queue(false, false, true);
    rippleCtl?.sync();
    syncMascotLifecycle();
    if (drawerOpen) {
      if (previousLanguage !== resolveLang()) rebuildDrawer();
      else syncStudioOptions();
    }
    if (previousLanguage !== resolveLang()) renderProjectOverview();
    wakeVial();
    if (broadcast) sendRpc({ action: 'updateConfig', patch });
  }

  function syncStudioOptions() {
    backgroundSwitch.setAttribute('aria-checked', String(cfg.rippleMode !== 'off'));
    for (const { button, key, value } of settingButtons) {
      button.setAttribute('aria-pressed', String(cfg[key] === value));
    }
  }

  function rebuildDrawer() {
    const tr = I18N[resolveLang()];
    const children = [];
    const previousFocus = settingButtons.find(({ button }) => button === shadow.activeElement);
    const previousScroll = drawer.scrollTop;
    settingButtons.length = 0;

    const head = el('div', 'd-head');
    const hLeft = el('div');
    hLeft.appendChild(el('div', 'd-title', tr.title));
    hLeft.appendChild(el('div', 'd-sub', tr.subtitle));
    const closeBtn = el('button', 'icon-btn', '×');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', resolveLang() === 'zh-CN' ? '关闭设置' : 'Close settings');
    closeBtn.style.fontSize = '15px';
    closeBtn.addEventListener('click', () => toggleDrawer(false));
    head.appendChild(hLeft);
    head.appendChild(closeBtn);
    backgroundSwitchLabel.textContent = tr.backgroundEffects;
    children.push(head, backgroundSwitch);

    const groups = [
      ['palette', tr.palette, ['obsidian', 'warm', 'host']],
      ['lightPreset', tr.lightPreset, ['crystal', 'alabaster']],
      ['themeOverride', tr.themeOverride, ['auto', 'dark', 'light']],
      ['accentTone', tr.accentTone, ['cobalt', 'iris', 'amber', 'mono', 'follow']],
      ['rippleMode', tr.rippleMode, ['on', 'subtle', 'glow']],
      ['rippleScope', tr.rippleScope, ['home', 'all']],
      ['mascot', tr.mascot, ['quad', 'quad-minis', 'crab', 'dragon', 'off']],
      ['smoothCaret', tr.smoothCaret, ['on', 'off']],
      ['motionLevel', tr.motionLevel, ['ultra', 'standard', 'subtle', 'off']],
      ['opticalGlass', tr.opticalGlass, ['on', 'subtle', 'off']],
      ['cornerStyle', tr.cornerStyle, ['sharp', 'balanced', 'soft']],
      ['vialModule', tr.vialModule, ['on', 'compact', 'off']],
      ['streamFeather', tr.streamFeather, ['on', 'off']],
      ['language', tr.language, ['auto', 'zh-CN', 'en']],
    ];

    for (const [key, label, values] of groups) {
      const sec = el('div', 'sec');
      sec.appendChild(el('div', 'sec-lbl', label));
      const seg = el('div', 'seg');
      seg.setAttribute('role', 'group');
      seg.setAttribute('aria-label', label);
      for (const val of values) {
        const b = el('button', 'seg-btn', tr.opts[val] || val);
        b.type = 'button';
        settingButtons.push({ button: b, key, value: val });
        b.addEventListener('click', () => {
          applyConfigPatch({ [key]: val }, true);
          if (b.isConnected && G.__cxMotionEngine && cfg.motionLevel !== 'off') {
            G.__cxMotionEngine.spring(b, [{ transform: 'scale(0.93)' }, { transform: 'scale(1)' }], { preset: 'snappy' });
          }
        });
        seg.appendChild(b);
      }
      sec.appendChild(seg);
      children.push(sec);
    }

    const actRow = el('div', 'act-row');
    const sloshB = el('button', 'act-btn', tr.sloshBtn);
    sloshB.type = 'button';
    sloshB.addEventListener('click', () => {
      if (cfg.vialModule !== 'off') toggleUsage(true);
      if (vialInstance) { vialInstance.agitate(2.2); vialInstance.spawnDroplet(); wakeVial(); }
      rippleCtl?.pulse(1.35);
    });
    const theaterB = el('button', 'act-btn', tr.theaterBtn);
    theaterB.type = 'button';
    theaterB.addEventListener('click', () => {
      mascotStage?.triggerDemo?.('theater');
    });
    const stackB = el('button', 'act-btn', tr.stackBtn);
    stackB.type = 'button';
    stackB.addEventListener('click', () => {
      mascotStage?.triggerDemo?.('stack');
    });
    const resetB = el('button', 'act-btn', tr.resetBtn);
    resetB.type = 'button';
    resetB.addEventListener('click', () => {
      applyConfigPatch({
        language: 'auto', palette: 'obsidian', lightPreset: 'crystal', themeOverride: 'auto',
        accentTone: 'cobalt', cornerStyle: 'balanced', opticalGlass: 'on', motionLevel: 'ultra',
        streamFeather: 'on', vialModule: 'on', rippleMode: 'on', rippleScope: 'home', smoothCaret: 'on', mascot: 'quad',
      }, true);
    });
    actRow.appendChild(sloshB);
    actRow.appendChild(theaterB);
    actRow.appendChild(stackB);
    actRow.appendChild(resetB);
    children.push(actRow);

    const credits = el('div', 'credits', `${tr.creditsLead} `);
    const upstream = el('a', '', 'RMvdesi / Obsidian Prism');
    upstream.href = 'https://github.com/RMvdesi/obsidian-prism';
    upstream.target = '_blank';
    upstream.rel = 'noopener noreferrer';
    credits.append(upstream, ` ${tr.creditsSuffix}`);
    children.push(credits);
    drawer.replaceChildren(...children);
    syncStudioOptions();
    drawer.scrollTop = previousScroll;
    if (previousFocus) {
      const nextFocus = settingButtons.find(({ key, value }) =>
        key === previousFocus.key && value === previousFocus.value);
      nextFocus?.button.focus({ preventScroll: true });
    }
  }

  function toggleDrawer(force) {
    const next = typeof force === 'boolean' ? force : !drawerOpen;
    if (drawerOpen === next) return;
    drawerOpen = next;
    drawer.setAttribute('data-open', drawerOpen ? '1' : '0');
    studioBtn.setAttribute('aria-expanded', String(drawerOpen));
    if (drawerOpen) {
      toggleUsage(false);
      rebuildDrawer();
      positionPopup(drawer);
      drawer.showPopover();
      drawer.querySelector('button').focus({ preventScroll: true });
      mascotStage?.notify?.('vial-opened');
      if (G.__cxMotionEngine && cfg.motionLevel !== 'off') {
        G.__cxMotionEngine.spring(
          drawer,
          [
            { opacity: 0, transform: 'translate3d(0, -8px, 0) scale(0.96)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
          ],
          { preset: 'snappy' }
        );
      }
    } else {
      drawer.hidePopover();
      studioBtn.focus({ preventScroll: true });
    }
  }

  studioBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleDrawer(); });
  vialBox.addEventListener('click', () => {
    toggleUsage(!usage.matches(':popover-open'));
  });

  function positionPopup(popup) {
    const anchor = capsule.getBoundingClientRect();
    const above = anchor.top > G.innerHeight - anchor.bottom;
    const width = Math.min(popup === usage ? 356 : 326, G.innerWidth - 16);
    popup.style.right = `${Math.max(8, Math.min(G.innerWidth - width - 8, G.innerWidth - anchor.right))}px`;
    popup.style.top = above ? 'auto' : `${anchor.bottom + 8}px`;
    popup.style.bottom = above ? `${G.innerHeight - anchor.top + 8}px` : 'auto';
    popup.style.maxHeight = `${Math.max(32, (above ? anchor.top : G.innerHeight - anchor.bottom) - 16)}px`;
  }

  function toggleUsage(open) {
    if (open === usage.matches(':popover-open')) return;
    vialBox.setAttribute('aria-expanded', String(open));
    if (open) {
      toggleDrawer(false);
      positionPopup(usage);
      usage.showPopover();
      usage.focus({ preventScroll: true });
      mountVial();
      vialInstance?.agitate(1.25);
      wakeVial();
    } else {
      usage.hidePopover();
      if (rafId) G.cancelAnimationFrame(rafId);
      rafId = lastFrameMs = 0;
    }
  }

  const rim = el('div', 'cx-prism-composer-rim');
  rim.setAttribute('aria-hidden', 'true');
  rim.setAttribute('data-cx-prism-ignore', '1');
  const onComposerLeave = () => {
    if (rimFrame) G.cancelAnimationFrame(rimFrame);
    rimFrame = 0;
    rim.removeAttribute('data-pointer');
  };
  const onComposerMove = (event) => {
    if (cfg.opticalGlass === 'off' || cfg.motionLevel === 'off' || event.pointerType === 'touch') return;
    if (rimFrame) G.cancelAnimationFrame(rimFrame);
    rimFrame = G.requestAnimationFrame(() => {
      rimFrame = 0;
      const rect = composerRoot?.getBoundingClientRect();
      if (!rect) return;
      rim.style.setProperty('--rim-x', `${event.clientX - rect.left}px`);
      rim.style.setProperty('--rim-y', `${event.clientY - rect.top}px`);
      rim.setAttribute('data-pointer', '');
    });
  };

  const composerResize = new ResizeObserver(([entry]) => {
    if (entry.target !== composerRoot) return;
    hostEl.toggleAttribute('data-narrow', entry.contentRect.width < 580);
    if (drawerOpen) positionPopup(drawer);
    if (usage.matches(':popover-open')) positionPopup(usage);
  });

  function setComposerRoot(next) {
    if (composerRoot === next) return;
    onComposerLeave();
    if (composerRoot) {
      composerRoot.removeAttribute('data-cx-prism-composer');
      composerRoot.removeEventListener('pointermove', onComposerMove);
      composerRoot.removeEventListener('pointerleave', onComposerLeave);
      composerResize.unobserve(composerRoot);
      rim.remove();
    }
    composerRoot = next;
    if (!next) return;
    next.setAttribute('data-cx-prism-composer', '');
    next.appendChild(rim);
    next.addEventListener('pointermove', onComposerMove, { passive: true });
    next.addEventListener('pointerleave', onComposerLeave, { passive: true });
    composerResize.observe(next);
  }

  const overview = el('section', 'cx-prism-project-overview');
  overview.setAttribute('data-cx-prism-ignore', '1');
  const overviewToolbar = el('div', 'cx-prism-overview-toolbar');
  const overviewProject = el('select');
  const overviewRange = el('select');
  const overviewBody = el('div', 'cx-prism-overview-body');
  const overviewTooltip = el('div', 'cx-prism-overview-tooltip');
  overviewTooltip.id = 'cx-prism-overview-day';
  overviewTooltip.setAttribute('popover', 'manual');
  overviewTooltip.setAttribute('role', 'tooltip');
  const views = ['overview', 'models', 'quotas'];
  let overviewView = 'overview';
  let overviewSignature = '';
  const overviewTabs = new Map(views.map((view) => {
    const button = el('button');
    button.type = 'button';
    button.addEventListener('click', () => {
      overviewView = view;
      renderProjectOverview();
    });
    return [view, button];
  }));
  overviewToolbar.append(...overviewTabs.values(), overviewProject, overviewRange);
  overview.append(overviewToolbar, overviewBody, overviewTooltip);
  overviewProject.addEventListener('change', () => renderProjectOverview());
  overviewRange.addEventListener('change', () => renderProjectOverview());

  function overviewDate(offset = 0) {
    const date = new Date();
    date.setDate(date.getDate() - offset);
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
      .map((part) => String(part).padStart(2, '0')).join('-');
  }

  const modelColors = ['#528dff', '#8584f8', '#ff7186', '#11bee3', '#23cdbc', '#f5a728', '#39cf97'];
  const overviewCounters = ['sessions', 'messages', 'tokens', 'input', 'cached'];
  const percentage = (part, total) => total > 0 ? `${(100 * part / total).toFixed(1)}%` : '—';

  function addModelMetrics(target, model, usage) {
    const detailed = typeof usage === 'object';
    const row = target.get(model) || { tokens: 0, input: 0, output: 0, cached: 0, detailed: true };
    row.tokens += detailed ? usage.tokens : usage;
    row.input += detailed ? usage.input : 0;
    row.output += detailed ? usage.output : 0;
    row.cached += detailed ? usage.cached : 0;
    row.detailed &&= detailed;
    target.set(model, row);
  }

  function hideOverviewTooltip() {
    if (overviewTooltip.matches(':popover-open')) overviewTooltip.hidePopover();
  }

  function dayPoint(className, day, data, text, lang, includeModels = false) {
    const point = el('button', className);
    point.type = 'button';
    point.tabIndex = -1;
    const date = new Date(`${day}T12:00:00`).toLocaleDateString(lang, { dateStyle: 'medium' });
    const detail = [
      `${text.tokens} ${(data?.tokens || 0).toLocaleString(lang)}`,
      `${text.messages} ${(data?.messages || 0).toLocaleString(lang)}`,
      `${text.cached} ${percentage(data?.cached || 0, data?.input || 0)}`,
    ];
    if (includeModels) {
      const top = [...data.models].sort(([, a], [, b]) => b.tokens - a.tokens).slice(0, 4);
      for (const [model, usage] of top) detail.push(`${model || text.unknownModel} · ${fmtTokens(usage.tokens)}`);
    }
    point.setAttribute('aria-label', `${date}, ${detail.join(', ')}`);
    function show() {
      overviewTooltip.replaceChildren(el('strong', '', date), ...detail.map((line) => el('div', '', line)));
      if (!overviewTooltip.matches(':popover-open')) overviewTooltip.showPopover();
      const anchor = point.getBoundingClientRect();
      const rect = overviewTooltip.getBoundingClientRect();
      const left = Math.max(8, Math.min(G.innerWidth - rect.width - 8, anchor.left + anchor.width / 2 - rect.width / 2));
      const top = anchor.top - rect.height - 6;
      overviewTooltip.style.left = `${left}px`;
      overviewTooltip.style.top = `${top >= 8 ? top : Math.min(G.innerHeight - rect.height - 8, anchor.bottom + 6)}px`;
    }
    point.addEventListener('pointerenter', show);
    point.addEventListener('pointerleave', hideOverviewTooltip);
    point.addEventListener('focus', show);
    point.addEventListener('blur', hideOverviewTooltip);
    return point;
  }

  function enableDayNavigation(container, points, stride) {
    if (!points.length) return;
    points.at(-1).tabIndex = 0;
    container.addEventListener('focusin', (event) => {
      if (!points.includes(event.target)) return;
      for (const point of points) point.tabIndex = point === event.target ? 0 : -1;
    });
    container.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        hideOverviewTooltip();
        return;
      }
      const index = points.indexOf(event.target);
      const offset = { ArrowLeft: -stride, ArrowRight: stride, ArrowUp: -1, ArrowDown: 1 }[event.key];
      if (index < 0 || offset === undefined) return;
      event.preventDefault();
      points[Math.max(0, Math.min(points.length - 1, index + offset))].focus();
    });
  }

  function renderModelUsage(daily, ranked, totals, text, lang) {
    const days = [...daily].filter(([, day]) => day.tokens > 0).sort(([a], [b]) => a.localeCompare(b));
    if (!days.length) {
      overviewBody.appendChild(el('p', 'cx-prism-overview-note', text.missing));
      return;
    }
    const models = new Map(ranked.map(([model], i) => [model, model ? modelColors[i % modelColors.length] : '#9299ab']));
    const peak = days.reduce((highest, [, day]) => Math.max(highest, day.tokens), 1);
    const unit = 10 ** Math.floor(Math.log10(peak)) / 2;
    const max = Math.ceil(peak / unit) * unit;
    const chart = el('div', 'cx-prism-model-chart');
    const axis = el('div', 'cx-prism-model-axis');
    axis.setAttribute('aria-hidden', 'true');
    for (let tick = 4; tick >= 0; tick--) axis.appendChild(el('span', '', fmtTokens(max * tick / 4)));
    const scroll = el('div', 'cx-prism-model-scroll');
    scroll.addEventListener('scroll', hideOverviewTooltip, { passive: true });
    const track = el('div', 'cx-prism-model-track');
    track.style.setProperty('--model-days', days.length);
    track.setAttribute('role', 'group');
    track.setAttribute('aria-label', text.dailyTokens);
    const points = [];
    for (const [day, data] of days) {
      const point = dayPoint('cx-prism-model-day', day, data, text, lang, true);
      const stack = el('span', 'cx-prism-model-stack');
      for (const [model, color] of models) {
        const tokens = data.models.get(model)?.tokens;
        if (!tokens) continue;
        const slice = el('span');
        slice.style.height = `${100 * tokens / max}%`;
        slice.style.backgroundColor = color;
        stack.appendChild(slice);
      }
      const label = new Date(`${day}T12:00:00`).toLocaleDateString(lang, { month: 'short', day: 'numeric' });
      point.append(stack, el('span', 'cx-prism-model-date', label));
      points.push(point);
    }
    track.append(...points);
    enableDayNavigation(track, points, 1);
    const line = el('canvas', 'cx-prism-model-trend');
    line.setAttribute('aria-hidden', 'true');
    line.width = Math.min(4096, Math.max(576, days.length * 72));
    line.height = 256;
    const ctx = line.getContext('2d');
    if (ctx) {
      const xStep = line.width / days.length;
      const coords = days.map(([, day], i) => [(i + 0.5) * xStep, line.height - 2 - day.tokens / max * (line.height - 4)]);
      ctx.strokeStyle = modelColors[0];
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(...coords[0]);
      for (let i = 1; i < coords.length; i++) {
        const [x0, y0] = coords[i - 1], [x, y] = coords[i];
        ctx.bezierCurveTo(x0 + xStep * 0.45, y0, x - xStep * 0.45, y, x, y);
      }
      ctx.stroke();
      ctx.fillStyle = ctx.strokeStyle;
      for (const [x, y] of coords) {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    track.appendChild(line);
    scroll.appendChild(track);
    chart.append(axis, scroll);

    const table = el('table', 'cx-prism-model-table');
    const heading = table.createTHead().insertRow();
    for (const label of [text.models, text.input, text.output, text.cached, text.share]) {
      const cell = el('th', '', label);
      cell.scope = 'col';
      heading.appendChild(cell);
    }
    const body = table.createTBody();
    for (const [model, data] of ranked) {
      const row = body.insertRow();
      const label = row.insertCell();
      const tag = el('span', 'cx-prism-model-name', model || text.unknownModel);
      const swatch = el('span', 'cx-prism-model-swatch');
      swatch.style.backgroundColor = models.get(model);
      tag.title = tag.textContent;
      label.append(swatch, tag);
      row.insertCell().textContent = data.detailed ? fmtTokens(data.input) : '—';
      row.insertCell().textContent = data.detailed ? fmtTokens(data.output) : '—';
      row.insertCell().textContent = data.detailed ? percentage(data.cached, data.input) : '—';
      row.insertCell().textContent = percentage(data.tokens, totals.tokens);
    }
    overviewBody.append(chart, table, el('p', 'cx-prism-overview-note', text.footer));
    scroll.scrollLeft = scroll.scrollWidth;
  }

  function renderProjectOverview() {
    if (!overview.isConnected) return;
    const lang = resolveLang();
    const zh = lang === 'zh-CN';
    const text = zh ? {
      overview: '概览', models: '模型', quotas: '模型配额', projects: '全部项目', other: '无项目',
      period: '时间范围', all: '全部', month: '30 天', week: '7 天', waiting: '正在载入本地会话统计…',
      missing: '没有本地记录', sessions: '新聊天数', messages: '消息数', tokens: 'Token 总量',
      active: '活跃天数', cached: '缓存命中率', model: '最常用模型', history: '最近活动',
      less: '用量低', more: '用量高',
      input: '输入', output: '输出', share: '占比', dailyTokens: '每日模型 Token 用量', unknownModel: '未知模型',
      footer: '仅统计此设备的本地会话记录',
    } : {
      overview: 'Overview', models: 'Models', quotas: 'Quotas', projects: 'All projects', other: 'No project',
      period: 'Date range', all: 'All time', month: '30 days', week: '7 days', waiting: 'Loading local session statistics…',
      missing: 'No local records', sessions: 'New chats', messages: 'Messages', tokens: 'Total tokens',
      active: 'Active days', cached: 'Cache hit rate', model: 'Top model', history: 'Recent activity',
      less: 'Less usage', more: 'More usage',
      input: 'Input', output: 'Output', share: 'Share', dailyTokens: 'Daily model token usage', unknownModel: 'Unknown model',
      footer: 'Based on session records stored on this device',
    };
    const projects = telemetry.projects;
    const projectId = overviewProject.value;
    const range = overviewRange.value;
    const today = overviewDate();
    const source = overviewView === 'quotas'
      ? [telemetry.primaryUsedPct, telemetry.secondaryUsedPct, telemetry.modelName]
      : projects;
    const signature = JSON.stringify([lang, overviewView, projectId, range, today, source]);
    if (signature === overviewSignature) return;
    overviewSignature = signature;
    hideOverviewTooltip();
    overview.setAttribute('aria-label', text.overview);
    for (const [view, button] of overviewTabs) {
      button.textContent = text[view];
      button.setAttribute('aria-pressed', String(overviewView === view));
    }
    overviewProject.setAttribute('aria-label', text.projects);
    overviewRange.setAttribute('aria-label', text.period);
    function setOptions(select, entries, value) {
      const options = entries.map(([key, label]) => {
        const option = el('option', '', label);
        option.value = key;
        return option;
      });
      select.replaceChildren(...options);
      select.value = entries.some(([key]) => key === value) ? value : entries[0][0];
    }
    setOptions(overviewProject, [['', text.projects], ...(projects || []).map((project) => [project.id, project.label || text.other])], projectId);
    setOptions(overviewRange, [['', text.all], ['30', text.month], ['7', text.week]], range);
    overviewProject.hidden = overviewRange.hidden = overviewView === 'quotas';
    overviewBody.replaceChildren();

    const cards = el('div', 'cx-prism-overview-cards');
    const addCard = (label, value) => {
      const card = el('div', 'cx-prism-overview-card');
      const content = el('strong', '', value);
      content.title = value;
      card.append(el('span', '', label), content);
      cards.appendChild(card);
    };
    if (overviewView === 'quotas') {
      const headroom = (used) => Number.isFinite(used) ? `${Math.max(0, Math.min(100, Math.floor(100 - used)))}%` : '—';
      const tr = I18N[lang];
      addCard(tr.quota5h, headroom(telemetry.primaryUsedPct));
      addCard(tr.quota7d, headroom(telemetry.secondaryUsedPct));
      overviewBody.appendChild(cards);
      return;
    }
    if (!Array.isArray(projects)) {
      overviewBody.appendChild(el('p', 'cx-prism-overview-note', text.waiting));
      return;
    }
    const cutoff = overviewRange.value ? overviewDate(Number(overviewRange.value) - 1) : '';
    const daily = new Map();
    const models = new Map();
    const totals = { sessions: 0, messages: 0, tokens: 0, input: 0, cached: 0 };
    for (const project of projects) {
      if (overviewProject.value && project.id !== overviewProject.value) continue;
      for (const [day, row] of Object.entries(project.days)) {
        if (cutoff && day < cutoff) continue;
        const data = daily.get(day) || { sessions: 0, messages: 0, tokens: 0, input: 0, cached: 0, models: new Map() };
        daily.set(day, data);
        for (const key of overviewCounters) {
          totals[key] += row[key];
          data[key] += row[key];
        }
        let modelled = 0;
        for (const [model, usage] of Object.entries(row.models)) {
          addModelMetrics(models, model, usage);
          addModelMetrics(data.models, model, usage);
          modelled += typeof usage === 'object' ? usage.tokens : usage;
        }
        // An older daemon reports token totals without a slice for unknown models.
        if (row.tokens > modelled) {
          addModelMetrics(models, '', row.tokens - modelled);
          addModelMetrics(data.models, '', row.tokens - modelled);
        }
      }
    }
    const ranked = [...models.entries()].sort((a, b) => b[1].tokens - a[1].tokens);
    if (overviewView === 'models') {
      renderModelUsage(daily, ranked, totals, text, lang);
      return;
    }
    addCard(text.sessions, totals.sessions.toLocaleString(lang));
    addCard(text.messages, totals.messages.toLocaleString(lang));
    addCard(text.tokens, fmtTokens(totals.tokens));
    addCard(text.active, String([...daily.values()].filter((day) => day.tokens || day.messages).length));
    addCard(text.cached, totals.input ? `${(100 * totals.cached / totals.input).toFixed(1)}%` : '—');
    addCard(text.model, ranked.find(([model]) => model)?.[0] || '—');
    const heatmap = el('div', 'cx-prism-overview-heatmap');
    heatmap.setAttribute('role', 'group');
    heatmap.setAttribute('aria-label', text.history);
    const cells = [];
    const heatmapStart = overviewDate(139);
    let heatmapMin = Infinity;
    let heatmapMax = 0;
    for (const [day, data] of daily) {
      if (day < heatmapStart || day > today || !data.tokens) continue;
      heatmapMin = Math.min(heatmapMin, data.tokens);
      heatmapMax = Math.max(heatmapMax, data.tokens);
    }
    const heatmapSpread = heatmapMax > heatmapMin ? Math.log(heatmapMax / heatmapMin) : 0;
    for (let offset = 139; offset >= 0; offset--) {
      const day = overviewDate(offset);
      const data = daily.get(day);
      const activity = data?.tokens || 0;
      const cell = dayPoint('cx-prism-overview-day', day, data, text, lang);
      if (activity > 0) {
        const fraction = heatmapSpread > 0 ? Math.log(activity / heatmapMin) / heatmapSpread : 1;
        cell.style.setProperty('--cx-prism-day-strength', `${(20 + 80 * fraction).toFixed(2)}%`);
      }
      cells.push(cell);
    }
    heatmap.append(...cells);
    enableDayNavigation(heatmap, cells, 7);
    const legend = el('div', 'cx-prism-heatmap-legend');
    legend.appendChild(el('span', '', text.less));
    for (const lightness of [0, 25, 50, 75, 100]) {
      const swatch = el('span', 'cx-prism-heatmap-swatch');
      swatch.setAttribute('aria-hidden', 'true');
      swatch.style.setProperty('--cx-prism-day-strength', `${lightness}%`);
      legend.appendChild(swatch);
    }
    legend.appendChild(el('span', '', text.more));
    overviewBody.append(cards, heatmap, legend, el('p', 'cx-prism-overview-note', text.footer));
  }

  function syncComposer() {
    const editors = document.querySelectorAll('[class*="ComposerLayoutRoot"] .ProseMirror[contenteditable="true"]');
    const editor = [...editors].find((candidate) => candidate === document.activeElement && candidate.getClientRects().length)
      || [...editors].find((candidate) => candidate.getClientRects().length && !candidate.closest('[inert], [aria-hidden="true"]'));
    const next = editor?.closest('[class*="ComposerLayoutRoot"]') || null;
    setComposerRoot(next);
    const pane = next?.closest('main');
    projectHome = Boolean(pane && ![...pane.querySelectorAll('[data-app-action-timeline-scroll]')].some((node) => node.getClientRects().length));
    if (projectHome) {
      if (overview.nextElementSibling !== next) next.before(overview);
      renderProjectOverview();
    } else if (overview.isConnected) {
      hideOverviewTooltip();
      overview.remove();
    }
    const submit = next?.querySelector('[class*="ComposerLayoutFooter"] button:is([type="submit"], .bg-composer-primary)');
    const controls = submit?.closest('[class~="ms-auto"]');
    const dock = controls?.closest('[class*="ComposerLayoutRoot"]') === next ? controls : null;
    if (composerControls === dock && hostEl.isConnected && (!dock || hostEl.parentElement === dock)) return;
    if (drawerOpen) toggleDrawer(false);
    toggleUsage(false);
    composerControls = dock;
    hostEl.toggleAttribute('data-docked', Boolean(dock));
    if (dock) dock.prepend(hostEl);
    else (document.body || document.documentElement).appendChild(hostEl);
    wakeVial();
  }

  const onKeyDown = (e) => {
    if (e.defaultPrevented || e.isComposing) return;
    if (e.key === 'Escape' && e.target === hostEl && (drawerOpen || usage.matches(':popover-open'))) {
      e.preventDefault();
      if (drawerOpen) toggleDrawer(false);
      else {
        toggleUsage(false);
        vialBox.focus({ preventScroll: true });
      }
      return;
    }
    if (e.altKey && !e.ctrlKey && !e.metaKey && String(e.key).toLowerCase() === 'p') {
      e.preventDefault();
      toggleDrawer();
    }
  };
  const onOutsidePointer = (e) => {
    if (e.target === hostEl) return;
    if (drawerOpen) toggleDrawer(false);
    toggleUsage(false);
  };
  const onWinResize = () => {
    syncComposer();
    syncMascotStageGeometry();
    if (drawerOpen) positionPopup(drawer);
    if (usage.matches(':popover-open')) positionPopup(usage);
  };
  document.addEventListener('pointerdown', onOutsidePointer, true);
  G.addEventListener('keydown', onKeyDown);
  G.addEventListener('resize', onWinResize, { passive: true });

  // Mount Shallow-Water Vial
  function stepVialLoop(now) {
    rafId = 0;
    if (destroyed || !vialInstance || !usage.matches(':popover-open')) return;
    const dt = lastFrameMs > 0 ? Math.min(0.05, (now - lastFrameMs) / 1000) : 0.016;
    lastFrameMs = now;
    vialInstance.step(dt);
    if (!vialInstance.isSettled()) {
      rafId = G.requestAnimationFrame(stepVialLoop);
    } else {
      lastFrameMs = 0;
    }
  }

  function wakeVial() {
    if (destroyed || !vialInstance || !usage.matches(':popover-open')) return;
    if (!rafId) rafId = G.requestAnimationFrame(stepVialLoop);
  }

  function mountVial() {
    if (vialInstance || !G.__cxVialCore?.mountPhysicalWaterVial) return;
    vialInstance = G.__cxVialCore.mountPhysicalWaterVial(vialCanvas, {
      onWake: wakeVial,
      getState: () => ({
        isDark: isEffectiveDark(),
        lightPreset: cfg.lightPreset,
        palette: cfg.palette,
        accentTone: cfg.accentTone,
        motion: cfg.motionLevel,
        fill: telemetry.fillRatio || 0.12,
        maxTokens: telemetry.contextWindow || 272000,
        critical: Boolean(telemetry.critical),
        streaming: Boolean(telemetry.streaming),
        ratios: [
          0.12,
          Math.max(0.1, (telemetry.cachedTokens || 0) / Math.max(1, telemetry.contextWindow || 272000)),
          Math.max(0.06, ((telemetry.contextTokens || 0) - (telemetry.cachedTokens || 0)) / Math.max(1, telemetry.contextWindow || 272000)),
        ],
      }),
    });
  }

  if (G.__cxMotionEngine && typeof G.__cxMotionEngine.bindMicroInteractions === 'function') {
    motionBinding = G.__cxMotionEngine.bindMicroInteractions(document);
  }

  function checkSidebarGlide() {
    if (!G.__cxMotionEngine || cfg.motionLevel === 'off') return;
    const active = document.querySelector(
      '[data-app-action-sidebar-thread-selected="true"], [data-app-action-sidebar-thread-active="true"]'
    );
    if (!active) return;
    const tid = active.getAttribute('data-app-action-sidebar-thread-id') || active.textContent?.slice(0, 32) || '';
    const rect = active.getBoundingClientRect();
    if (prevActiveRowId && prevActiveRowId !== tid && prevActiveRowRect && rect.width > 0) {
      G.__cxMotionEngine.spring(
        active,
        [{ transform: 'translate3d(-4px, 0, 0) scale(0.985)' }, { transform: 'translate3d(0, 0, 0) scale(1)' }],
        { preset: 'indicator' }
      );
      rippleCtl?.pulse(0.75);
      setTimeout(syncMascotStageGeometry, 80);
    }
    prevActiveRowId = tid;
    prevActiveRowRect = rect;
  }

  function tagNewTurns(root) {
    if (!root || !root.querySelectorAll) return;
    const turns = root.querySelectorAll('[data-conversation-role], [data-history-message-id]');
    for (const node of turns) {
      if (seenTurns.has(node)) continue;
      seenTurns.add(node);
      if (cfg.streamFeather === 'on' && cfg.motionLevel !== 'off') {
        node.setAttribute('data-cx-prism-turn-enter', '1');
        setTimeout(() => node.removeAttribute('data-cx-prism-turn-enter'), 420);
      }
      rippleCtl?.pulse(0.85);
    }
  }

  for (const n of document.querySelectorAll('[data-conversation-role], [data-history-message-id]')) {
    seenTurns.add(n);
  }

  const domObserver = new MutationObserver((records) => {
    if (destroyed) return;
    let sidebarTouched = false;
    let layoutTouched = false;
    for (const rec of records) {
      if (rec.type === 'attributes') sidebarTouched = true;
      if (rec.addedNodes && rec.addedNodes.length) {
        for (const n of rec.addedNodes) {
          if (n && n.nodeType === 1 && !n.hasAttribute('data-cx-prism-ignore')) {
            tagNewTurns(n);
            layoutTouched = true;
          }
        }
      }
    }
    if (sidebarTouched) checkSidebarGlide();
    if ((layoutTouched || !hostEl.isConnected || (composerRoot && !composerRoot.isConnected)) && !mascotLayoutTimer) {
      mascotLayoutTimer = setTimeout(() => {
        mascotLayoutTimer = 0;
        syncComposer();
        rippleCtl?.sync();
        syncMascotStageGeometry();
        caretCtl?.bumpMetricsEpoch();
      }, 90);
    }
  });

  domObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-app-action-sidebar-thread-selected', 'data-app-action-sidebar-thread-active'],
    subtree: true,
    childList: true,
  });

  // Initial sync
  themeObserver.observe(themeRoot, { attributes: true, attributeFilter: ['data-theme'] });
  systemTheme?.addEventListener('change', refreshTheme);
  syncRootAttributes();
  refreshTheme();
  renderTelemetryHud();
  syncComposer();
  rippleCtl?.sync();
  syncMascotLifecycle();
  caretCtl?.queue(false, false, true);
  wakeVial();

  G.__codexPrism = {
    version: '0.2.0',
    getConfig: () => Object.assign({}, cfg),
    getTelemetry: () => Object.assign({}, telemetry),
    updateConfig(nextCfg) {
      applyConfigPatch(nextCfg || {}, false);
      return true;
    },
    updateTelemetry(nextTel) {
      if (!nextTel || typeof nextTel !== 'object') return false;
      const prevFill = telemetry.fillRatio;
      const prevTok = telemetry.contextTokens;
      const wasStreaming = Boolean(telemetry.streaming);
      telemetry = Object.assign({}, telemetry, nextTel);
      renderTelemetryHud();
      renderProjectOverview();
      if (vialInstance && usage.matches(':popover-open')) {
        if (Math.abs((telemetry.fillRatio || 0) - (prevFill || 0)) > 0.003) {
          vialInstance.agitate(1.35);
        } else if (telemetry.contextTokens > prevTok && prevTok > 0) {
          vialInstance.spawnDroplet();
        }
        wakeVial();
      }
      if (mascotStage) {
        mascotStage.setState({
          camp: resolveCampFromModel(telemetry.modelName),
          streaming: Boolean(telemetry.streaming),
        });
        if (wasStreaming && !telemetry.streaming) {
          mascotStage.notify?.('streamDone', { error: false });
          rippleCtl?.pulse(1.2);
        }
        if (telemetry.critical) mascotStage.notify?.('vial-high');
      }
      if (telemetry.streaming) rippleCtl?.wake();
      return true;
    },
    openStudio() { toggleDrawer(true); },
    triggerMascotDemo(kind = 'theater') { mascotStage?.triggerDemo?.(kind); },
    pulseRipple(strength = 1.2) { rippleCtl?.pulse(strength); },
    getDebugState() {
      return {
        version: '0.2.0',
        mounted: !destroyed && Boolean(document.getElementById(HOST_ID)),
        styleMounted: Boolean(document.getElementById(STYLE_ID)),
        effectiveDark: isEffectiveDark(),
        config: Object.assign({}, cfg),
        telemetry: Object.assign({}, telemetry),
        vial: vialInstance ? vialInstance.getDebugState() : null,
        ripple: rippleCtl ? rippleCtl.getDebugState() : null,
        mascot: mascotStage ? mascotStage.getLayoutSnapshot() : null,
        smoothCaretEnabled: cfg.smoothCaret === 'on',
      };
    },
    teardown() {
      if (destroyed) return true;
      destroyed = true;
      if (rafId) { G.cancelAnimationFrame(rafId); rafId = 0; }
      if (mascotLayoutTimer) { clearTimeout(mascotLayoutTimer); mascotLayoutTimer = 0; }
      G.removeEventListener('keydown', onKeyDown);
      G.removeEventListener('resize', onWinResize);
      document.removeEventListener('pointerdown', onOutsidePointer, true);
      setComposerRoot(null);
      composerResize.disconnect();
      overview.remove();
      for (const off of caretListeners) { try { off(); } catch {} }
      caretListeners.length = 0;
      try { domObserver.disconnect(); } catch {}
      systemTheme?.removeEventListener('change', refreshTheme);
      syncHostTheme(null);
      themeObserver.disconnect();
      try { motionBinding?.unbind?.(); } catch {}
      try { caretCtl?.teardown?.(); } catch {}
      try { typingBridge?.dispose?.(); } catch {}
      try { rippleCtl?.dispose?.(); } catch {}
      try { mascotStage?.dispose?.(); } catch {}
      try { G.__cxDualMascotRig?.dispose?.(document); } catch {}
      try { mascotAnchorRo?.disconnect?.(); } catch {}
      try { vialInstance?.dispose?.(); } catch {}
      vialInstance = rippleCtl = caretCtl = typingBridge = mascotStage = mascotAnchorRo = observedMascotAnchor = null;

      const root = document.documentElement;
      for (const attr of [
        'data-cx-prism', 'data-cx-prism-theme', 'data-cx-prism-palette', 'data-cx-prism-light', 'data-cx-prism-accent',
        'data-cx-prism-corners', 'data-cx-prism-glass', 'data-cx-prism-motion',
        'data-cx-prism-feather', 'data-cx-prism-perf-mode', 'data-cx-prism-mascot-drag',
      ]) {
        root.removeAttribute(attr);
      }
      document.getElementById(STYLE_ID)?.remove();
      document.getElementById(HOST_ID)?.remove();
      document.getElementById(MASCOT_STAGE_ID)?.remove();
      document.getElementById('ag-prism-habitat-light-css')?.remove();
      delete G.__codexPrism;
      return true;
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
