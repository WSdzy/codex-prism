'use strict';

// Codex Prism CDP Attachment, RPC Binding & Self-Healing Daemon Service (L3 module).
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const { readConfig, writeConfigAtomic, DEFAULT_CONFIG_PATH } = require('../config/store.cjs');
const { CdpSession, listCodexPages } = require('../cdp/transport.cjs');
const {
  discoverActiveBridge,
  detectLockedCodexProfiles,
  detectLockedThreadWriterFiles,
  buildLaunchCommand,
} = require('../cdp/discovery.cjs');
const { readLatestCodexTelemetry } = require('../telemetry/codex-rollout-reader.cjs');
const { createProjectOverview } = require('../telemetry/project-overview.cjs');
const { buildLiveProbeExpression } = require('../compat/host-selectors.cjs');
const {
  sha256,
  loadRuntimeAssets,
  buildFullMountExpression,
  buildHealthCheckExpression,
  buildConfigDeltaExpression,
  buildTelemetryDeltaExpression,
  buildTeardownExpression,
} = require('./bundle.cjs');

const RPC_BINDING_NAME = '__codexPrismRpc';
const MAX_RPC_BYTES = 16384;

async function injectOnce(options = {}) {
  const bridge = await discoverActiveBridge(options);
  if (!bridge) {
    return {
      ok: false,
      reason: 'NO_BRIDGE',
      message:
        'Codex DevTools bridge not found. Launch Codex via `npm run launch` or `chatgpt-desktop.exe --remote-debugging-port=0`.',
    };
  }
  const pages = bridge.pages.length ? bridge.pages : await listCodexPages(bridge.port);
  if (!pages.length) {
    return { ok: false, reason: 'NO_ELIGIBLE_PAGE', port: bridge.port };
  }

  const assets = loadRuntimeAssets();
  const cfg = readConfig(options.configPath);
  const projectOverview = createProjectOverview(options.sessionsDir);
  await projectOverview.refresh().catch(() => {});
  const tel = { ...readLatestCodexTelemetry(options.sessionsDir), projects: projectOverview.getSnapshot() };
  const expr = buildFullMountExpression(assets, cfg, tel);

  const attached = [];
  for (const page of pages) {
    const session = await CdpSession.connect(page.webSocketDebuggerUrl);
    try {
      const state = await session.evaluate(expr);
      attached.push({ id: page.id, url: page.url, title: page.title, state });
    } finally {
      session.close();
    }
  }
  return { ok: true, port: bridge.port, bundleHash: assets.hash, attached, telemetry: tel };
}

async function removeOnce(options = {}) {
  const bridge = await discoverActiveBridge(options);
  if (!bridge) return { ok: false, reason: 'NO_BRIDGE' };
  const pages = bridge.pages.length ? bridge.pages : await listCodexPages(bridge.port);
  const expr = buildTeardownExpression();
  let removed = 0;
  for (const page of pages) {
    const session = await CdpSession.connect(page.webSocketDebuggerUrl);
    try {
      await session.evaluate(expr);
      removed++;
    } finally {
      session.close();
    }
  }
  return { ok: true, port: bridge.port, removed };
}

async function probeOnce(options = {}) {
  const bridge = await discoverActiveBridge(options);
  if (!bridge) return { ok: false, reason: 'NO_BRIDGE' };
  const pages = bridge.pages.length ? bridge.pages : await listCodexPages(bridge.port);
  if (!pages.length) return { ok: false, reason: 'NO_ELIGIBLE_PAGE', port: bridge.port };
  const session = await CdpSession.connect(pages[0].webSocketDebuggerUrl);
  try {
    const report = await session.evaluate(buildLiveProbeExpression());
    return { ok: report.brokenCritical === 0, port: bridge.port, report };
  } finally {
    session.close();
  }
}

async function terminateConflictingCodexInstances(options = {}) {
  const log = options.log || (() => {});
  if (process.platform === 'win32') {
    for (const img of ['ChatGPT.exe', 'codex.exe', 'codex-computer-use-swift.exe']) {
      try {
        execFileSync('taskkill.exe', ['/F', '/T', '/IM', img], { stdio: 'ignore' });
      } catch {}
    }
  }
  const deadline = Date.now() + Number(options.waitUnlockMs || 4500);
  while (Date.now() < deadline) {
    const lockedProfiles = detectLockedCodexProfiles(options.userDataDir);
    const lockedThreads = detectLockedThreadWriterFiles(options.codexHomeDir);
    if (lockedProfiles.length === 0 && lockedThreads.length === 0) {
      return true;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  log('Warning: some Codex lockfiles took longer than 4.5s to release.');
  return false;
}

async function wakeExistingCodexWindow(bridge, options = {}) {
  if (!bridge) return bridge;
  // 1. If the bridge is running on the native profile and may be hidden in the Windows system tray
  // (or currently has 0 open `app://-/` windows), trigger Chromium SingletonLock activation once.
  const dirLower = String(bridge.userDataDir || '').toLowerCase();
  const isNativeWebCodex = dirLower.endsWith(path.join('web', 'codex'));
  const needsTrayWake =
    options.triggerSingletonWake !== false &&
    process.platform === 'win32' &&
    !options.isolatedProfile &&
    !options.userDataDir &&
    isNativeWebCodex;

  if (needsTrayWake) {
    try {
      const wakeCmd = buildLaunchCommand({ ...options, enableBridge: false });
      const helper = spawn(wakeCmd.exe, wakeCmd.args, {
        detached: true,
        stdio: 'ignore',
        windowsHide: false,
      });
      helper.unref();
    } catch {}
  }

  // Wait briefly if no eligible page was open yet (e.g. tray restore opening main window)
  let pages = bridge.pages && bridge.pages.length ? bridge.pages : await listCodexPages(bridge.port).catch(() => []);
  if (!pages.length) {
    const deadline = Date.now() + 4000;
    while (Date.now() < deadline && !pages.length) {
      await new Promise((r) => setTimeout(r, 350));
      pages = await listCodexPages(bridge.port).catch(() => []);
    }
  }

  // 2. Ask Chromium via CDP to focus the main Codex renderer page.
  if (pages.length > 0) {
    try {
      const session = await CdpSession.connect(pages[0].webSocketDebuggerUrl);
      try {
        await session.send('Page.bringToFront').catch(() => {});
      } finally {
        session.close();
      }
    } catch {}
  }
  return { ...bridge, pages };
}

function isLegacyAliasSplitBridge(bridge, options = {}) {
  if (process.platform !== 'win32' || options.isolatedProfile || options.userDataDir || !bridge) {
    return false;
  }
  const dirLower = String(bridge.userDataDir || '').toLowerCase();
  return dirLower.endsWith(path.join('web', 'chatgpt-desktop'));
}

async function launchCodexWithBridge(options = {}) {
  const log = options.log || ((...a) => console.log('[codex-prism]', ...a));
  const lockedProfiles = detectLockedCodexProfiles(options.userDataDir);
  const existingBridge = await discoverActiveBridge({ userDataDir: options.userDataDir, port: options.port });

  // If a single healthy unified bridge already exists, wake & reuse it instead of spawning duplicates.
  if (
    existingBridge &&
    lockedProfiles.length <= 1 &&
    !isLegacyAliasSplitBridge(existingBridge, options)
  ) {
    const woken = await wakeExistingCodexWindow(existingBridge, options);
    return {
      ok: true,
      reusedExisting: true,
      pid: null,
      exe: null,
      userDataDir: woken.userDataDir || options.userDataDir || null,
      bridge: woken,
    };
  }

  // Otherwise, clean up any unbridged background/tray Codex instance, duplicate split-profile instance,
  // or orphaned `codex.exe` holding `~/.codex/thread-writer-locks/*.lock`.
  if (!options.isolatedProfile && options.restartConflicting !== false) {
    const lockedThreads = detectLockedThreadWriterFiles(options.codexHomeDir);
    if (
      lockedProfiles.length > 0 ||
      lockedThreads.length > 0 ||
      isLegacyAliasSplitBridge(existingBridge, options)
    ) {
      log(
        'Detected existing background/split Codex process holding profile or thread locks; restarting cleanly into unified single instance...'
      );
      await terminateConflictingCodexInstances({ ...options, log });
    }
  }

  const plan = buildLaunchCommand(options);
  if (plan.createHostDir) {
    fs.mkdirSync(plan.createHostDir, { recursive: true });
  }

  const child = spawn(plan.exe, plan.args, {
    detached: true,
    stdio: 'ignore',
    windowsHide: false,
  });
  child.unref();

  const waitMs = Number(options.waitMs || 25000);
  const deadline = Date.now() + waitMs;
  while (Date.now() < deadline) {
    const bridge = await discoverActiveBridge({ userDataDir: plan.discoveryUserDataDir });
    if (bridge && bridge.pages && bridge.pages.length > 0) {
      return {
        ok: true,
        reusedExisting: false,
        pid: child.pid,
        exe: plan.exe,
        userDataDir: bridge.userDataDir || plan.discoveryUserDataDir,
        bridge,
      };
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return {
    ok: false,
    pid: child.pid,
    exe: plan.exe,
    userDataDir: plan.discoveryUserDataDir,
    reason: 'BRIDGE_WAIT_TIMEOUT',
  };
}

function startDaemon(options = {}) {
  const configPath = options.configPath || DEFAULT_CONFIG_PATH;
  const pidFilePath = path.join(path.dirname(configPath), '.daemon.pid');
  const log = options.log || ((...a) => console.log('[codex-prism]', ...a));

  try {
    if (fs.existsSync(pidFilePath)) {
      const prevPid = Number(fs.readFileSync(pidFilePath, 'utf8').trim());
      if (Number.isInteger(prevPid) && prevPid > 0 && prevPid !== process.pid) {
        try {
          process.kill(prevPid);
          log(`Replaced previous codex-prism daemon (PID ${prevPid}).`);
        } catch {}
      }
    }
    fs.writeFileSync(pidFilePath, `${process.pid}\n`, 'utf8');
  } catch {}

  let running = true;
  let sessions = new Map(); // targetId -> { session, url, configHash, telHash, bundleHash }
  let lastAssets = loadRuntimeAssets();
  let lastConfig = readConfig(configPath);
  let lastConfigHash = sha256(JSON.stringify(lastConfig));
  const projectOverview = createProjectOverview(options.sessionsDir);
  let lastTel = { ...readLatestCodexTelemetry(options.sessionsDir), projects: projectOverview.getSnapshot() };
  let lastTelHash = sha256(JSON.stringify(lastTel));

  async function broadcastConfig(nextCfg) {
    lastConfig = nextCfg;
    lastConfigHash = sha256(JSON.stringify(nextCfg));
    const expr = buildConfigDeltaExpression(nextCfg);
    for (const entry of sessions.values()) {
      if (entry.session.closed) continue;
      entry.configHash = lastConfigHash;
      await entry.session.evaluate(expr).catch(() => {});
    }
  }

  async function attachPage(page) {
    const session = await CdpSession.connect(page.webSocketDebuggerUrl);
    const entry = {
      id: page.id,
      url: page.url,
      session,
      bundleHash: '',
      configHash: '',
      telHash: '',
    };
    session.onClose = () => {
      if (sessions.get(page.id) === entry) sessions.delete(page.id);
    };

    await session.send('Runtime.enable').catch(() => {});
    await session.send('Runtime.addBinding', { name: RPC_BINDING_NAME }).catch(() => {});
    session.on('Runtime.bindingCalled', (params) => {
      if (!params || params.name !== RPC_BINDING_NAME) return;
      const raw = params.payload;
      if (typeof raw !== 'string' || raw.length > MAX_RPC_BYTES) return;
      let msg;
      try {
        msg = JSON.parse(raw);
      } catch {
        return;
      }
      if (msg && msg.action === 'updateConfig' && msg.patch && typeof msg.patch === 'object') {
        try {
          const saved = writeConfigAtomic(msg.patch, configPath);
          broadcastConfig(saved).catch(() => {});
          log('Saved config update from Studio UI:', JSON.stringify(msg.patch));
        } catch (err) {
          log('Config save rejected:', err.message);
        }
      }
    });

    sessions.set(page.id, entry);
    await syncEntry(entry);
    log(`Attached to Codex renderer (${page.url}) [${lastAssets.hash}]`);
  }

  async function syncEntry(entry) {
    if (!entry || entry.session.closed) return;
    const healthy = await entry.session
      .evaluate(buildHealthCheckExpression(lastAssets.hash))
      .catch(() => false);

    if (!healthy) {
      await entry.session.evaluate(buildFullMountExpression(lastAssets, lastConfig, lastTel));
      entry.bundleHash = lastAssets.hash;
      entry.configHash = lastConfigHash;
      entry.telHash = lastTelHash;
      return;
    }
    if (entry.configHash !== lastConfigHash) {
      await entry.session.evaluate(buildConfigDeltaExpression(lastConfig));
      entry.configHash = lastConfigHash;
    }
    if (entry.telHash !== lastTelHash) {
      await entry.session.evaluate(buildTelemetryDeltaExpression(lastTel));
      entry.telHash = lastTelHash;
    }
  }

  let initialBootstrapDone = false;

  async function tick() {
    if (!running) return;
    try {
      lastAssets = loadRuntimeAssets();
      lastConfig = readConfig(configPath);
      lastConfigHash = sha256(JSON.stringify(lastConfig));
      projectOverview.refresh().catch((error) => log('Project overview:', error.message));
      lastTel = { ...readLatestCodexTelemetry(options.sessionsDir), projects: projectOverview.getSnapshot() };
      lastTelHash = sha256(JSON.stringify(lastTel));

      let bridge = await discoverActiveBridge(options);
      if (!initialBootstrapDone) {
        initialBootstrapDone = true;
        const lockedProfiles = detectLockedCodexProfiles(options.userDataDir);
        const splitConflict =
          !options.isolatedProfile &&
          options.restartConflicting !== false &&
          (lockedProfiles.length > 1 || isLegacyAliasSplitBridge(bridge, options));

        if (splitConflict && options.autoLaunch !== false) {
          log(
            `Detected ${lockedProfiles.length} active Codex profile lock(s) / legacy alias profile; consolidating into unified single instance...`
          );
          const launched = await launchCodexWithBridge({ ...options, log }).catch((e) => ({
            ok: false,
            reason: e.message,
          }));
          bridge = launched && launched.ok ? launched.bridge : null;
        } else if (!bridge && options.autoLaunch !== false) {
          log('No running Codex DevTools bridge detected; launching unified Codex Desktop ...');
          const launched = await launchCodexWithBridge({ ...options, log }).catch((e) => ({
            ok: false,
            reason: e.message,
          }));
          if (launched && launched.ok && launched.bridge) {
            bridge = launched.bridge;
            log(`Codex Desktop ready (port ${bridge.port}).`);
          } else {
            log('Auto-launch note:', launched?.reason || 'waiting for Codex bridge...');
          }
        } else if (bridge && options.wakeOnStart !== false) {
          // Bring hidden tray or background Codex window onto screen once when daemon starts.
          bridge = await wakeExistingCodexWindow(bridge, options);
        }
      }

      if (bridge) {
        const pages = bridge.pages.length ? bridge.pages : await listCodexPages(bridge.port);
        const liveIds = new Set(pages.map((p) => p.id));
        for (const [id, ent] of [...sessions.entries()]) {
          if (!liveIds.has(id) || ent.session.closed) {
            ent.session.close();
            sessions.delete(id);
          }
        }
        for (const p of pages) {
          const existing = sessions.get(p.id);
          if (!existing) await attachPage(p).catch((e) => log('Attach retry:', e.message));
          else await syncEntry(existing).catch(() => existing.session.close());
        }
      }
    } catch (err) {
      log('Tick warning:', err.message);
    }
    if (running) {
      const interval = Math.max(800, Number(lastConfig.pollIntervalMs) || 2000);
      timer = setTimeout(tick, interval);
    }
  }

  let timer = setTimeout(tick, 50);
  log('Daemon watching for Codex Desktop (`app://-/index.html`)...');

  return {
    stop() {
      running = false;
      clearTimeout(timer);
      for (const ent of sessions.values()) ent.session.close();
      sessions.clear();
      try {
        if (fs.existsSync(pidFilePath)) {
          const cur = Number(fs.readFileSync(pidFilePath, 'utf8').trim());
          if (cur === process.pid) fs.unlinkSync(pidFilePath);
        }
      } catch {}
    },
  };
}

module.exports = {
  RPC_BINDING_NAME,
  injectOnce,
  removeOnce,
  probeOnce,
  terminateConflictingCodexInstances,
  wakeExistingCodexWindow,
  launchCodexWithBridge,
  startDaemon,
};
