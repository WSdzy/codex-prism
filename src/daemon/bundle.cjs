'use strict';

// Content-hashed runtime payload compiler & delta expression builders (L3 module).
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { serializeJsonForEval } = require('../config/store.cjs');

const RUNTIME_DIR = path.resolve(__dirname, '..', 'runtime');

const RUNTIME_SCRIPT_ORDER = Object.freeze([
  'motion-engine.js',
  'vial-core.js',
  'ripple-core.js',
  'ripple-host.js',
  'smooth-caret.js',
  'dual-mascot-rig.js',
  'codex-prism-client.js',
]);

function sha256(str) {
  return crypto.createHash('sha256').update(str, 'utf8').digest('hex').slice(0, 16);
}

function loadRuntimeAssets() {
  const css = fs.readFileSync(path.join(RUNTIME_DIR, 'style.css'), 'utf8');
  const scripts = RUNTIME_SCRIPT_ORDER.map((name) =>
    fs.readFileSync(path.join(RUNTIME_DIR, name), 'utf8')
  );
  const hash = sha256([css, ...scripts].join('\n/*---*/\n'));
  return { css, scripts, hash };
}

function buildFullMountExpression(assets, config, telemetry) {
  const cssJson = serializeJsonForEval(assets.css);
  const cfgJson = serializeJsonForEval(config);
  const telJson = serializeJsonForEval(telemetry);
  const hashJson = serializeJsonForEval(assets.hash);

  return `(() => {
    if (globalThis.__codexPrism && typeof globalThis.__codexPrism.teardown === 'function') {
      try { globalThis.__codexPrism.teardown(); } catch {}
    }
    globalThis.__CODEX_PRISM_INIT_CONFIG__ = ${cfgJson};
    globalThis.__CODEX_PRISM_INIT_TELEMETRY__ = ${telJson};
    let st = document.getElementById('codex-prism-style');
    if (!st) {
      st = document.createElement('style');
      st.id = 'codex-prism-style';
      (document.head || document.documentElement).appendChild(st);
    }
    const nextCss = ${cssJson};
    if (st.textContent !== nextCss) st.textContent = nextCss;
    ${assets.scripts.join('\n;\n')}
    globalThis.__codexPrismBundleHash = ${hashJson};
    return globalThis.__codexPrism ? globalThis.__codexPrism.getDebugState() : null;
  })()`;
}

function buildHealthCheckExpression(expectedHash) {
  return `(() => Boolean(
    globalThis.__codexPrism &&
    globalThis.__codexPrismBundleHash === ${serializeJsonForEval(expectedHash)} &&
    document.getElementById('codex-prism-style') &&
    document.getElementById('codex-prism-host')
  ))()`;
}

function buildConfigDeltaExpression(config) {
  return `(() => globalThis.__codexPrism?.updateConfig?.(${serializeJsonForEval(config)}) || false)()`;
}

function buildTelemetryDeltaExpression(telemetry) {
  return `(() => globalThis.__codexPrism?.updateTelemetry?.(${serializeJsonForEval(telemetry)}) || false)()`;
}

function buildTeardownExpression() {
  return `(() => {
    const ok = globalThis.__codexPrism?.teardown ? globalThis.__codexPrism.teardown() : false;
    document.getElementById('codex-prism-style')?.remove();
    document.getElementById('codex-prism-host')?.remove();
    document.getElementById('codex-prism-mascot-stage')?.remove();
    document.getElementById('ag-prism-habitat-light-css')?.remove();
    document.querySelectorAll('.cx-prism-ripple-stage, .cx-prism-smooth-caret').forEach((n) => n.remove());
    delete globalThis.__codexPrismBundleHash;
    return Boolean(ok);
  })()`;
}

module.exports = {
  RUNTIME_DIR,
  RUNTIME_SCRIPT_ORDER,
  sha256,
  loadRuntimeAssets,
  buildFullMountExpression,
  buildHealthCheckExpression,
  buildConfigDeltaExpression,
  buildTelemetryDeltaExpression,
  buildTeardownExpression,
};
