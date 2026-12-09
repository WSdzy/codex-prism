// Codex Prism — Interactive Shallow-Water Ripple & Horizon Glow Stage Controller (GPL-3.0-only)
// Drives `ripple-core.js` (`createWaveField`, `createGlyphField`, `mountBrandHorizonGlow`) on Codex `main`.
// Pure DOM API, dynamic calm-zone masking over prose/composer, and 0fps idle sleep when settled.

(function (G) {
  'use strict';
  if (!G || typeof document === 'undefined') return;

  function createCodexRippleController(opts = {}) {
    const getCore = () => G.__cxRippleCore || G.__agCsRippleCore || null;
    let stageEl = null;
    let glowCv = null;
    let fieldCv = null;
    let glowInst = null;
    let waves = null;
    let field = null;
    let rootMain = null;
    let ro = null;
    let rafId = 0;
    let lastMs = 0;
    let lastActiveMs = 0;
    let ptr = { x: 0, y: 0, active: false, lastMoveMs: 0 };
    let cols = 0;
    let rows = 0;
    let disposed = false;

    const getMode = () => (typeof opts.getMode === 'function' ? opts.getMode() : 'on');
    const isDark = () => (typeof opts.isDark === 'function' ? Boolean(opts.isDark()) : true);
    const getAccent = () => (typeof opts.getAccent === 'function' ? opts.getAccent() : 'cobalt');
    const getPalette = () => (typeof opts.getPalette === 'function' ? opts.getPalette() : 'obsidian');
    const getLightPreset = () => (typeof opts.getLightPreset === 'function' ? opts.getLightPreset() : 'crystal');
    const isMotionOff = () => (typeof opts.isMotionOff === 'function' ? Boolean(opts.isMotionOff()) : false);
    const isStreaming = () => (typeof opts.isStreaming === 'function' ? Boolean(opts.isStreaming()) : false);

    function resolveSpectrum() {
      const acc = getAccent();
      if (acc === 'cobalt' || acc === 'iris' || acc === 'amber' || acc === 'mono') return acc;
      const pal = getPalette();
      if (pal === 'warm' || (!isDark() && getLightPreset() === 'alabaster')) return 'warm';
      return 'default';
    }

    function resolveRippleColors(dark, spec) {
      const ink = dark ? [142, 150, 168] : [96, 110, 134];
      const waveMapLight = {
        mono: [51, 65, 85],
        iris: [124, 58, 237],
        amber: [217, 119, 6],
        warm: [194, 89, 52],
        cobalt: [37, 99, 235],
        default: [37, 99, 235],
      };
      const waveMapDark = {
        mono: [203, 213, 225],
        iris: [186, 158, 255],
        amber: [246, 190, 96],
        warm: [232, 148, 110],
        cobalt: [132, 198, 255],
        default: [198, 214, 246],
      };
      const wave = dark ? (waveMapDark[spec] || waveMapDark.default) : (waveMapLight[spec] || waveMapLight.default);
      return { ink, wave };
    }

    function computeCalmZones(mainRect) {
      const zones = [];
      if (!rootMain || !mainRect || mainRect.width <= 0) return zones;
      // Calm the central prose reading column & bottom composer so text stays crisp
      const turns = rootMain.querySelectorAll('[data-conversation-role], [class*="ComposerLayoutRoot"]');
      if (turns.length > 0) {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        const sampleLimit = Math.min(turns.length, 10);
        for (let i = Math.max(0, turns.length - sampleLimit); i < turns.length; i++) {
          const r = turns[i].getBoundingClientRect();
          if (r.width > 40 && r.height > 16) {
            minX = Math.min(minX, r.left - mainRect.left);
            maxX = Math.max(maxX, r.right - mainRect.left);
            minY = Math.min(minY, r.top - mainRect.top);
            maxY = Math.max(maxY, r.bottom - mainRect.top);
          }
        }
        if (maxX > minX) {
          zones.push({
            x: Math.max(0, minX - 18),
            y: Math.max(0, minY - 16),
            w: Math.min(mainRect.width, maxX - minX + 36),
            h: Math.min(mainRect.height, Math.max(160, maxY - minY + 48)),
            alpha: 0.24,
            feather: 52,
          });
        }
      }
      return zones;
    }

    function isInteractiveTarget(t) {
      if (!t || !t.closest) return false;
      return Boolean(
        t.closest(
          'nav[role="navigation"], #codex-prism-host, .cx-prism-mascot-stage, [role="dialog"], [role="menu"], button, a, input, textarea, [contenteditable="true"]'
        )
      );
    }

    function onPointerMove(ev) {
      if (disposed || !rootMain || !waves || getMode() === 'off' || getMode() === 'glow' || isMotionOff()) return;
      if (document.hidden) return;
      const r = rootMain.getBoundingClientRect();
      const lx = ev.clientX - r.left;
      const ly = ev.clientY - r.top;
      if (lx < 0 || ly < 0 || lx > r.width || ly > r.height) {
        ptr.active = false;
        return;
      }
      const dx = lx - ptr.x;
      const dy = ly - ptr.y;
      const dist = Math.hypot(dx, dy);
      ptr.x = lx;
      ptr.y = ly;
      ptr.active = true;
      ptr.lastMoveMs = performance.now();
      if (dist >= 4) {
        const rc = getCore();
        const cw = rc?.RIPPLE?.cellWidth || 7;
        const ch = rc?.RIPPLE?.cellHeight || 15;
        const speedNorm = Math.min(1, dist / 42);
        waves.skimmer(lx / cw, ly / ch, speedNorm * (getMode() === 'subtle' ? 0.65 : 1));
        wake();
      }
    }

    function onPointerDown(ev) {
      if (disposed || !rootMain || !waves || getMode() === 'off' || getMode() === 'glow' || isMotionOff()) return;
      if (isInteractiveTarget(ev.target)) return;
      const r = rootMain.getBoundingClientRect();
      const lx = ev.clientX - r.left;
      const ly = ev.clientY - r.top;
      if (lx < 0 || ly < 0 || lx > r.width || ly > r.height) return;
      const rc = getCore();
      const cw = rc?.RIPPLE?.cellWidth || 7;
      const ch = rc?.RIPPLE?.cellHeight || 15;
      waves.disturb(lx / cw, ly / ch, {
        amplitudeScale: getMode() === 'subtle' ? 0.85 : 1.35,
        radiusScale: 1.25,
      });
      wake();
    }

    function rebuildField() {
      const rc = getCore();
      if (!rc || !rootMain || !stageEl) return;
      const mode = getMode();
      const r = rootMain.getBoundingClientRect();
      const w = Math.max(240, Math.round(r.width || window.innerWidth || 800));
      const h = Math.max(200, Math.round(r.height || window.innerHeight || 600));

      if (glowInst) {
        glowInst.resize(w, h);
      } else if (glowCv && typeof rc.mountBrandHorizonGlow === 'function') {
        glowCv.width = w;
        glowCv.height = h;
        glowInst = rc.mountBrandHorizonGlow(glowCv, { conv: true });
      }

      if (mode === 'glow' || mode === 'off') {
        if (field) { try { field.dispose(); } catch {} field = null; waves = null; }
        if (fieldCv) { fieldCv.width = fieldCv.height = 0; fieldCv.style.display = 'none'; }
        return;
      }

      if (fieldCv) fieldCv.style.display = 'block';
      const cw = rc.RIPPLE?.cellWidth || 7;
      const ch = rc.RIPPLE?.cellHeight || 15;
      const nextCols = Math.max(24, Math.ceil(w / cw));
      const nextRows = Math.max(16, Math.ceil(h / ch));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      if (!field || !waves) {
        cols = nextCols;
        rows = nextRows;
        fieldCv.width = Math.round(w * dpr);
        fieldCv.height = Math.round(h * dpr);
        fieldCv.style.width = `${w}px`;
        fieldCv.style.height = `${h}px`;
        waves = rc.createWaveField(cols, rows);
        field = rc.createGlyphField(fieldCv, cols, rows, waves, {
          calmZones: computeCalmZones(r),
        });
      } else if (nextCols !== cols || nextRows !== rows) {
        cols = nextCols;
        rows = nextRows;
        fieldCv.width = Math.round(w * dpr);
        fieldCv.height = Math.round(h * dpr);
        fieldCv.style.width = `${w}px`;
        fieldCv.style.height = `${h}px`;
        waves = rc.createWaveField(cols, rows);
        field.resize?.(cols, rows, waves, dpr);
        field.setCalmZones?.(computeCalmZones(r));
      }
    }

    function ensureMounted() {
      const mode = getMode();
      if (mode === 'off' || disposed) {
        unmount();
        return false;
      }
      const timeline = document.querySelector('[data-app-action-timeline-scroll]');
      const composer = document.querySelector('[class*="ComposerLayoutRoot"] .ProseMirror');
      const main = opts.getSurface?.() || timeline?.closest('main') || composer?.closest('main') || document.querySelector('main');
      const rc = getCore();
      if (!main || !rc) return false;

      if (rootMain !== main || !stageEl || !stageEl.isConnected) {
        unmount();
        rootMain = main;
        rootMain.setAttribute('data-cx-prism-ripple-host', '');
        stageEl = document.createElement('div');
        stageEl.className = 'cx-prism-ripple-stage';
        stageEl.setAttribute('aria-hidden', 'true');
        stageEl.setAttribute('data-cx-prism-ignore', '1');

        glowCv = document.createElement('canvas');
        glowCv.className = 'cx-prism-horizon-glow ag-cs-conv-glow';
        fieldCv = document.createElement('canvas');
        fieldCv.className = 'cx-prism-ripple-canvas';

        stageEl.appendChild(glowCv);
        stageEl.appendChild(fieldCv);
        rootMain.insertBefore(stageEl, rootMain.firstChild);

        rootMain.addEventListener('pointermove', onPointerMove, { passive: true });
        rootMain.addEventListener('pointerdown', onPointerDown, { passive: true });

        if (typeof ResizeObserver === 'function') {
          ro = new ResizeObserver(() => {
            if (!disposed && getMode() !== 'off') {
              rebuildField();
              wake();
            }
          });
          ro.observe(rootMain);
        }
      }
      stageEl.dataset.mode = mode;
      if (!glowInst || (mode === 'glow' ? field : !field)) rebuildField();
      return true;
    }

    function frame(now) {
      rafId = 0;
      if (disposed || getMode() === 'off' || document.hidden) return;
      const dt = lastMs > 0 ? Math.min(0.05, (now - lastMs) / 1000) : 0.016;
      lastMs = now;

      const dark = isDark();
      const spec = resolveSpectrum();
      const mode = getMode();
      const motionOff = isMotionOff();
      const streaming = isStreaming();
      const strScale = mode === 'subtle' ? 0.55 : 1;

      if (glowInst) {
        if (motionOff) {
          glowInst.drawStaticSnapshot(now, { dark, strength: strScale, spectrum: spec, conv: true });
        } else {
          glowInst.draw(now, {
            dark,
            strength: strScale,
            spectrum: spec,
            conv: true,
            speed: streaming ? 1.35 : 0.9,
            prism: dark ? 0.42 : 0.34,
          });
        }
      }

      let waveBusy = false;
      if (field && waves && mode !== 'glow') {
        if (streaming && !motionOff && Math.random() < 0.05) {
          field.triggerTideSwell?.();
        }
        if (!motionOff) waves.advance(dt);
        const colsRgb = resolveRippleColors(dark, spec);
        const ptrAge = now - ptr.lastMoveMs;
        const auraActive = ptr.active && ptrAge < 900 && !motionOff;
        const r = rootMain ? rootMain.getBoundingClientRect() : null;
        if (r && field.setCalmZones) field.setCalmZones(computeCalmZones(r));
        field.draw(
          now,
          {
            dark,
            ink: colsRgb.ink,
            wave: colsRgb.wave,
            spectrum: spec,
            alphaScale: mode === 'subtle' ? 0.5 : 0.84,
            prismStrength: mode === 'subtle' ? 0.58 : 0.92,
            ambientIntensity: mode === 'subtle' ? 0.62 : 0.92,
            aura: {
              x: ptr.x,
              y: ptr.y,
              radius: 210,
              strength: auraActive ? (1 - ptrAge / 900) * 0.85 : 0,
              active: auraActive,
            },
            auraPhase: now * 0.00055,
          },
          motionOff
        );
        waveBusy = Boolean(!motionOff && (waves.active?.() || field.busy?.() || auraActive));
      }

      if (waveBusy || streaming) lastActiveMs = now;
      const keepAlive = !motionOff && (waveBusy || streaming || now - lastActiveMs < 1400);
      if (keepAlive) {
        rafId = G.requestAnimationFrame(frame);
      } else {
        lastMs = 0;
      }
    }

    function wake() {
      if (disposed || getMode() === 'off') return;
      if (!ensureMounted()) return;
      lastActiveMs = performance.now();
      if (!rafId) rafId = G.requestAnimationFrame(frame);
    }

    function pulse(strength = 1.1) {
      if (disposed || getMode() === 'off') return;
      if (!ensureMounted()) return;
      if (field && !isMotionOff()) {
        if (strength >= 1.15) field.triggerLiftoffBurst?.(0.5, 0.58);
        else field.triggerTideSwell?.();
      }
      wake();
    }

    function unmount() {
      if (rafId) { G.cancelAnimationFrame(rafId); rafId = 0; }
      lastMs = 0;
      if (ro) { try { ro.disconnect(); } catch {} ro = null; }
      if (rootMain) {
        rootMain.removeAttribute('data-cx-prism-ripple-host');
        rootMain.removeEventListener('pointermove', onPointerMove);
        rootMain.removeEventListener('pointerdown', onPointerDown);
      }
      if (field) { try { field.dispose(); } catch {} field = null; }
      if (glowInst) { try { glowInst.dispose(); } catch {} glowInst = null; }
      waves = null;
      if (fieldCv) fieldCv.width = fieldCv.height = 0;
      if (glowCv) glowCv.width = glowCv.height = 0;
      if (stageEl) { stageEl.remove(); stageEl = null; }
      glowCv = fieldCv = rootMain = null;
    }

    return {
      sync() {
        if (getMode() === 'off') unmount();
        else wake();
      },
      wake,
      pulse,
      getDebugState() {
        return {
          mounted: Boolean(stageEl && stageEl.isConnected),
          mode: getMode(),
          sleeping: rafId === 0,
          grid: waves ? { cols, rows, active: Boolean(waves.active?.()) } : null,
          glowMode: glowInst ? glowInst.mode : 'none',
        };
      },
      dispose() {
        disposed = true;
        unmount();
      },
    };
  }

  G.__cxRippleHost = { createCodexRippleController };
  if (typeof module === 'object' && module.exports) {
    module.exports = G.__cxRippleHost;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
