#!/usr/bin/env node
'use strict';

// Codex Prism CLI entrypoint (L4 module).
const { readConfig, DEFAULT_CONFIG_PATH } = require('../src/config/store.cjs');
const {
  discoverActiveBridge,
  findCodexExecutable,
  detectLockedCodexProfiles,
  detectLockedThreadWriterFiles,
} = require('../src/cdp/discovery.cjs');
const { readLatestCodexTelemetry } = require('../src/telemetry/codex-rollout-reader.cjs');
const {
  injectOnce,
  removeOnce,
  probeOnce,
  launchCodexWithBridge,
  startDaemon,
} = require('../src/daemon/service.cjs');

function parseArgs(argv) {
  const opts = {
    cmd: 'daemon',
    isolatedProfile: false,
    autoLaunch: true,
    restartConflicting: true,
    wakeOnStart: true,
    userDataDir: null,
    port: null,
  };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--isolated') opts.isolatedProfile = true;
    else if (a === '--no-launch') opts.autoLaunch = false;
    else if (a === '--no-restart-conflict') opts.restartConflicting = false;
    else if (a === '--no-wake') opts.wakeOnStart = false;
    else if (a === '--user-data-dir' && argv[i + 1]) opts.userDataDir = argv[++i];
    else if (a.startsWith('--user-data-dir=')) opts.userDataDir = a.slice(16);
    else if (a === '--port' && argv[i + 1]) opts.port = Number(argv[++i]);
    else if (a.startsWith('--port=')) opts.port = Number(a.slice(7));
    else if (!a.startsWith('-')) positional.push(a);
  }
  if (positional[0]) opts.cmd = positional[0];
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  if (opts.cmd === 'status') {
    const bridge = await discoverActiveBridge(opts);
    const tel = readLatestCodexTelemetry();
    const cfg = readConfig();
    console.log(
      JSON.stringify(
        {
          codexExecutable: findCodexExecutable(),
          configPath: DEFAULT_CONFIG_PATH,
          bridgeConnected: Boolean(bridge),
          lockedProfiles: detectLockedCodexProfiles(opts.userDataDir),
          lockedThreadFiles: detectLockedThreadWriterFiles(),
          bridge: bridge
            ? {
                port: bridge.port,
                userDataDir: bridge.userDataDir,
                browser: bridge.version?.Browser,
                eligiblePages: bridge.pages.map((p) => ({ url: p.url, title: p.title })),
              }
            : null,
          latestTelemetry: tel,
          config: cfg,
        },
        null,
        2
      )
    );
    return;
  }

  if (opts.cmd === 'inject') {
    const res = await injectOnce(opts);
    console.log(JSON.stringify(res, null, 2));
    if (!res.ok) process.exitCode = 1;
    return;
  }

  if (opts.cmd === 'remove') {
    const res = await removeOnce(opts);
    console.log(JSON.stringify(res, null, 2));
    if (!res.ok) process.exitCode = 1;
    return;
  }

  if (opts.cmd === 'probe') {
    const res = await probeOnce(opts);
    console.log(JSON.stringify(res, null, 2));
    if (!res.ok) process.exitCode = 1;
    return;
  }

  if (opts.cmd === 'launch') {
    console.log('[codex-prism] Launching Codex Desktop with --remote-debugging-port=0 ...');
    const launched = await launchCodexWithBridge(opts);
    console.log(JSON.stringify(launched, null, 2));
    if (!launched.ok) {
      process.exitCode = 1;
      return;
    }
    const injected = await injectOnce({ userDataDir: launched.userDataDir, port: launched.bridge?.port });
    console.log('[codex-prism] Initial injection:', JSON.stringify(injected, null, 2));
    return;
  }

  if (opts.cmd === 'daemon' || opts.cmd === 'watch') {
    const handle = startDaemon(opts);
    const shutdown = () => {
      handle.stop();
      process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
    return;
  }

  console.error(`Unknown command: ${opts.cmd}. Expected: daemon | inject | remove | launch | status | probe`);
  process.exitCode = 1;
}

main().catch((err) => {
  console.error('[codex-prism] Fatal:', err && err.stack ? err.stack : err);
  process.exitCode = 1;
});
