import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');

const pkg = require('../package.json');
const exampleCfg = require('../config.example.json');
const { SCHEMA, getDefaultConfig, sanitizeConfig } = require('../src/config/schema.cjs');
const { writeConfigAtomic, readConfig } = require('../src/config/store.cjs');
const { assertAllowedCdpMethod, isEligibleCodexTarget } = require('../src/cdp/transport.cjs');
const {
  getCandidateUserDataDirs,
  getNativeWindowsAliasUserDataDir,
  buildLaunchCommand,
} = require('../src/cdp/discovery.cjs');
const { parseRolloutTelemetryText } = require('../src/telemetry/codex-rollout-reader.cjs');
const { summarizeRollout } = require('../src/telemetry/project-overview.cjs');
const { RUNTIME_SCRIPT_ORDER } = require('../src/daemon/bundle.cjs');
const motionEngine = require('../src/runtime/motion-engine.js');
const vialCore = require('../src/runtime/vial-core.js');
const rippleCore = require('../src/runtime/ripple-core.js');
const smoothCaret = require('../src/runtime/smooth-caret.js');
const dualMascotRig = require('../src/runtime/dual-mascot-rig.js');

test('Architecture Fitness: zero runtime npm dependencies & GPL-3.0 metadata', () => {
  assert.equal(pkg.license, 'GPL-3.0-only');
  assert.equal(pkg.dependencies, undefined);
  assert.ok(fs.existsSync(path.join(ROOT, 'LICENSE')));
  assert.ok(fs.existsSync(path.join(ROOT, 'NOTICE')));
  assert.ok(fs.existsSync(path.join(ROOT, 'THIRD_PARTY_NOTICES.md')));
});

test('Project overview treats cumulative token snapshots as deltas and omits non-chat messages', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-overview-'));
  const file = path.join(dir, 'rollout-fixture.jsonl');
  const timestamp = new Date(2026, 10, 28, 12).toISOString();
  const tokenCount = (total, input, cached) => ({
    type: 'event_msg',
    payload: { type: 'token_count', info: { total_token_usage: {
      total_tokens: total, input_tokens: input, output_tokens: total - input, cached_input_tokens: cached,
    } } },
  });
  const records = [
    { type: 'session_meta', payload: { id: 'sample', cwd: 'C:/code/sample' } },
    { type: 'turn_context', payload: { model: 'sample-model' } },
    { type: 'response_item', payload: { type: 'message', role: 'developer' } },
    { type: 'response_item', payload: { type: 'message', role: 'user' } },
    tokenCount(120, 100, 25),
    tokenCount(120, 100, 25),
    { type: 'turn_context', payload: { model: 'second-model' } },
    { type: 'response_item', payload: { type: 'message', role: 'assistant' } },
    tokenCount(180, 140, 35),
  ];
  try {
    fs.writeFileSync(file, records.map((record) => JSON.stringify({ timestamp, ...record })).join('\n'));
    const data = await summarizeRollout(file);
    const day = data.days.get('2026-11-28');
    assert.equal(data.project.label, 'sample');
    assert.equal(day.sessions, 1);
    assert.equal(day.messages, 2);
    assert.equal(day.tokens, 180);
    assert.equal(day.input, 140);
    assert.equal(day.cached, 35);
    assert.deepEqual(day.models['sample-model'], { tokens: 120, input: 100, output: 20, cached: 25 });
    assert.deepEqual(day.models['second-model'], { tokens: 60, input: 40, output: 20, cached: 10 });
  } finally {
    fs.unlinkSync(file);
    fs.rmdirSync(dir);
  }
});

test('CSS & Runtime Hygiene: pure ASCII style.css, 0 :has(, balanced brackets, 0 innerHTML across all 7 runtime scripts', () => {
  const css = fs.readFileSync(path.join(ROOT, 'src', 'runtime', 'style.css'), 'utf8');
  assert.equal(/[^\x00-\x7F]/.test(css), false, 'style.css must be 100% ASCII');
  assert.equal(css.includes(':has('), false, 'style.css must not use :has(');
  let braces = 0;
  for (const ch of css) {
    if (ch === '{') braces++;
    else if (ch === '}') braces--;
    assert.ok(braces >= 0, 'Unbalanced closing brace in style.css');
  }
  assert.equal(braces, 0, 'Unbalanced braces in style.css');

  for (const rel of RUNTIME_SCRIPT_ORDER) {
    const js = fs.readFileSync(path.join(ROOT, 'src', 'runtime', rel), 'utf8');
    assert.equal(
      /\b(?:innerHTML|outerHTML|insertAdjacentHTML)\b/.test(js),
      false,
      `${rel} must have 0 innerHTML/outerHTML writes`
    );
  }
});

test('Config SSOT: config.example.json aligns 100% with schema defaults & atomic store works', () => {
  assert.deepEqual(exampleCfg, getDefaultConfig());
  assert.deepEqual(Object.keys(exampleCfg).sort(), Object.keys(SCHEMA).sort());

  const sanitized = sanitizeConfig({
    palette: 'invalid',
    pollIntervalMs: 50,
    accentTone: 'iris',
    rippleMode: 'subtle',
    mascot: 'quad-minis',
    smoothCaret: 'on',
  });
  assert.equal(sanitized.palette, 'obsidian');
  assert.equal(sanitized.pollIntervalMs, 500);
  assert.equal(sanitized.accentTone, 'iris');
  assert.equal(sanitized.rippleMode, 'subtle');
  assert.equal(sanitized.mascot, 'quad-minis');
  assert.equal(sanitized.smoothCaret, 'on');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'codex-prism-test-'));
  const cfgFile = path.join(tmpDir, 'config.json');
  try {
    writeConfigAtomic({ palette: 'warm', mascot: 'dragon' }, cfgFile);
    const loaded = readConfig(cfgFile);
    assert.equal(loaded.palette, 'warm');
    assert.equal(loaded.mascot, 'dragon');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Security Red-Team: CDP domain allowlist & Codex target filter', () => {
  assert.doesNotThrow(() => assertAllowedCdpMethod('Runtime.evaluate'));
  assert.doesNotThrow(() => assertAllowedCdpMethod('Runtime.addBinding'));
  assert.doesNotThrow(() => assertAllowedCdpMethod('Page.captureScreenshot'));
  assert.doesNotThrow(() => assertAllowedCdpMethod('Browser.close'));
  assert.throws(() => assertAllowedCdpMethod('Network.enable'));
  assert.throws(() => assertAllowedCdpMethod('Fetch.enable'));
  assert.throws(() => assertAllowedCdpMethod('Debugger.enable'));
  assert.throws(() => assertAllowedCdpMethod('Input.dispatchKeyEvent'));

  assert.equal(
    isEligibleCodexTarget({
      type: 'page',
      url: 'app://-/index.html',
      webSocketDebuggerUrl: 'ws://127.0.0.1:1234/devtools/page/1',
    }),
    true
  );
  assert.equal(
    isEligibleCodexTarget({
      type: 'webview',
      url: 'https://chatgpt.com/api/auth/session',
      webSocketDebuggerUrl: 'ws://127.0.0.1:1234/devtools/page/2',
    }),
    false
  );
});

test('Telemetry Reader: parses Codex rollout token_count & rate_limits accurately', () => {
  const sample = [
    JSON.stringify({ type: 'turn_context', payload: { model: 'gpt-5.4-codex' } }),
    JSON.stringify({ type: 'event_msg', payload: { type: 'task_started' } }),
    JSON.stringify({
      timestamp: '2026-12-08T03:00:00Z',
      type: 'event_msg',
      payload: {
        type: 'token_count',
        info: {
          last_token_usage: {
            input_tokens: 118750,
            cached_input_tokens: 95000,
            output_tokens: 420,
            reasoning_output_tokens: 120,
          },
          total_token_usage: { total_tokens: 520000 },
          model_context_window: 475000,
        },
        rate_limits: {
          plan_type: 'plus',
          primary: { used_percent: 12.0, window_minutes: 300, resets_at: 1796558229 },
          secondary: { used_percent: 28.0, window_minutes: 10080, resets_at: 1796894741 },
        },
      },
    }),
  ].join('\n');

  const tel = parseRolloutTelemetryText(sample, { mtimeMs: Date.now() });
  assert.equal(tel.available, true);
  assert.equal(tel.streaming, true);
  assert.equal(tel.modelName, 'gpt-5.4-codex');
  assert.equal(tel.contextTokens, 118750);
  assert.equal(tel.usagePct, 25);
});

test('Motion, Vial, Shallow-Water Ripple, Smooth Caret & Pixel Mascot Engines', () => {
  // 1. Motion engine
  const solved = motionEngine.springLinear('snappy');
  assert.ok(solved.easing.startsWith('linear('));

  // 2. Water vial physics
  const phys = vialCore.createWaterVialPhysics({ fill: 0.35, streaming: false });
  phys.injectSlosh(2.0);
  assert.ok(phys.getSnapshot().waveEnergy > 0);
  for (let i = 0; i < 400; i++) phys.step(1 / 60);
  assert.equal(phys.isSettled(), true);

  // 3. Shallow-water ripple PDE field
  const waves = rippleCore.createWaveField(60, 40);
  assert.equal(waves.active(), false);
  waves.disturb(30, 20, { amplitudeScale: 1.2, radiusScale: 1.1 });
  assert.equal(waves.active(), true);
  waves.advance(0.032);
  assert.ok(waves.height.some((v) => Math.abs(v) > 0.0001));

  // 4. Smooth caret subpixel snapping
  assert.equal(smoothCaret.snapDevicePx(12.34, 2), 12.5);

  // 5. Pixel mascot roster & sprite layer compiler
  const quad = dualMascotRig.parseMascotSpec('quad-minis');
  assert.deepEqual(quad, { c: 1, k: 1, d: 1, w: 1, minis: true });
  const dragonOnly = dualMascotRig.parseMascotSpec('r:d1');
  assert.deepEqual(dragonOnly, { c: 0, k: 0, d: 1, w: 0, minis: false });
  for (const species of ['clawd', 'cat', 'dragon', 'whale']) {
    const layers = dualMascotRig.buildClipLayers(species, 'idle', 4, {});
    assert.ok(Array.isArray(layers) && layers.length > 0, `layers for ${species}`);
  }
});

test('Single-Instance MSIX Profile Alignment: prioritizes web/Codex and aligns chatgpt-desktop.exe launch args', () => {
  const dirs = getCandidateUserDataDirs('C:\\Users\\demo\\AppData\\Roaming\\Codex');
  const webCodexIdx = dirs.findIndex((d) => d.endsWith(path.join('web', 'Codex')));
  const webAliasIdx = dirs.findIndex((d) => d.endsWith(path.join('web', 'chatgpt-desktop')));
  assert.ok(webCodexIdx >= 0, 'must include web/Codex candidate');
  assert.ok(webAliasIdx > webCodexIdx, 'web/Codex must be prioritized ahead of legacy web/chatgpt-desktop');

  if (process.platform === 'win32') {
    const plan = buildLaunchCommand({
      exePath: 'C:\\Users\\demo\\AppData\\Local\\Microsoft\\WindowsApps\\chatgpt-desktop.exe',
    });
    assert.deepEqual(plan.args, [
      `--user-data-dir=${getNativeWindowsAliasUserDataDir()}`,
      '--remote-debugging-port=0',
    ]);
    assert.equal(plan.createHostDir, null);
  }
});
