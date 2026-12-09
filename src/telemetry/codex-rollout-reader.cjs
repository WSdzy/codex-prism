'use strict';

// Read-only tail telemetry reader for Codex `~/.codex/sessions/YYYY/MM/DD/rollout-*.jsonl`.
// Never opens SQLite databases; reads only the tail chunk of the latest JSONL session file.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const TAIL_READ_BYTES = 262144; // 256 KB tail window is more than enough for recent turn events
const DEFAULT_CONTEXT_WINDOW = 272000;

function getCodexSessionsDir(customDir) {
  if (customDir) return path.resolve(customDir);
  if (process.env.CODEX_HOME) return path.join(process.env.CODEX_HOME, 'sessions');
  return path.join(os.homedir(), '.codex', 'sessions');
}

function findLatestRolloutFile(sessionsDir = getCodexSessionsDir()) {
  if (!fs.existsSync(sessionsDir)) return null;
  let newestFile = null;
  let newestMtime = -1;

  const listDirsDesc = (dir) => {
    try {
      return fs
        .readdirSync(dir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort()
        .reverse();
    } catch {
      return [];
    }
  };

  // Walk newest year/month/day folders first so we inspect at most a handful of directories.
  let scannedDirs = 0;
  for (const yr of listDirsDesc(sessionsDir)) {
    const yDir = path.join(sessionsDir, yr);
    for (const mo of listDirsDesc(yDir)) {
      const mDir = path.join(yDir, mo);
      for (const dy of listDirsDesc(mDir)) {
        const dDir = path.join(mDir, dy);
        try {
          for (const ent of fs.readdirSync(dDir, { withFileTypes: true })) {
            if (!ent.isFile() || !ent.name.endsWith('.jsonl')) continue;
            const full = path.join(dDir, ent.name);
            const st = fs.statSync(full);
            if (st.mtimeMs > newestMtime) {
              newestMtime = st.mtimeMs;
              newestFile = full;
            }
          }
        } catch {}
        if (++scannedDirs >= 6 && newestFile) return { filePath: newestFile, mtimeMs: newestMtime };
      }
    }
  }
  return newestFile ? { filePath: newestFile, mtimeMs: newestMtime } : null;
}

function readTailText(filePath, maxBytes = TAIL_READ_BYTES) {
  const st = fs.statSync(filePath);
  const size = st.size;
  if (size <= 0) return '';
  const readLen = Math.min(size, maxBytes);
  const offset = size - readLen;
  const buf = Buffer.alloc(readLen);
  const fd = fs.openSync(filePath, 'r');
  try {
    fs.readSync(fd, buf, 0, readLen, offset);
  } finally {
    fs.closeSync(fd);
  }
  let text = buf.toString('utf8');
  if (offset > 0) {
    const nl = text.indexOf('\n');
    if (nl !== -1) text = text.slice(nl + 1);
  }
  return text;
}

function parseRolloutTelemetryText(jsonlTailText, meta = {}) {
  const lines = String(jsonlTailText || '')
    .split(/\r?\n/)
    .filter(Boolean);

  let latestTokenPayload = null;
  let latestTimestamp = null;
  let streaming = false;
  let modelName = null;

  for (const line of lines) {
    let rec;
    try {
      rec = JSON.parse(line);
    } catch {
      continue;
    }
    if (!rec || typeof rec !== 'object') continue;
    const p = rec.payload;
    if (rec.type === 'turn_context' && p && typeof p.model === 'string') {
      modelName = p.model;
    }
    if (rec.type === 'event_msg' && p && typeof p === 'object') {
      if (p.type === 'task_started') streaming = true;
      else if (p.type === 'task_complete' || p.type === 'turn_aborted') streaming = false;
      else if (p.type === 'token_count' && p.info) {
        latestTokenPayload = p;
        latestTimestamp = rec.timestamp || null;
      }
    }
  }

  if (!latestTokenPayload) {
    return {
      available: false,
      streaming: false,
      contextTokens: 0,
      cachedTokens: 0,
      outputTokens: 0,
      reasoningTokens: 0,
      contextWindow: DEFAULT_CONTEXT_WINDOW,
      fillRatio: 0.08,
      critical: false,
      planType: null,
      primaryUsedPct: null,
      primaryResetsAt: null,
      secondaryUsedPct: null,
      secondaryResetsAt: null,
      modelName,
      updatedAt: meta.mtimeMs || null,
    };
  }

  const info = latestTokenPayload.info || {};
  const last = info.last_token_usage || {};
  const total = info.total_token_usage || {};
  const rl = latestTokenPayload.rate_limits || {};

  const contextTokens = Math.max(0, Number(last.input_tokens) || 0);
  const cachedTokens = Math.max(0, Number(last.cached_input_tokens) || 0);
  const outputTokens = Math.max(0, Number(last.output_tokens) || 0);
  const reasoningTokens = Math.max(0, Number(last.reasoning_output_tokens) || 0);
  const contextWindow = Math.max(
    16000,
    Number(info.model_context_window) || DEFAULT_CONTEXT_WINDOW
  );
  const rawRatio = contextTokens / contextWindow;
  const fillRatio = Math.max(0.06, Math.min(0.96, rawRatio));

  const freshActivity = meta.mtimeMs ? Date.now() - meta.mtimeMs < 45000 : true;

  return {
    available: true,
    streaming: Boolean(streaming && freshActivity),
    contextTokens,
    cachedTokens,
    outputTokens,
    reasoningTokens,
    sessionTotalTokens: Math.max(0, Number(total.total_tokens) || 0),
    contextWindow,
    usagePct: Number((rawRatio * 100).toFixed(1)),
    fillRatio: Number(fillRatio.toFixed(4)),
    critical: rawRatio >= 0.8,
    planType: typeof rl.plan_type === 'string' ? rl.plan_type : null,
    primaryUsedPct: rl.primary && Number.isFinite(Number(rl.primary.used_percent))
      ? Number(rl.primary.used_percent)
      : null,
    primaryWindowMin: rl.primary ? Number(rl.primary.window_minutes) || 300 : 300,
    primaryResetsAt: rl.primary ? Number(rl.primary.resets_at) || null : null,
    secondaryUsedPct: rl.secondary && Number.isFinite(Number(rl.secondary.used_percent))
      ? Number(rl.secondary.used_percent)
      : null,
    secondaryWindowMin: rl.secondary ? Number(rl.secondary.window_minutes) || 10080 : 10080,
    secondaryResetsAt: rl.secondary ? Number(rl.secondary.resets_at) || null : null,
    modelName,
    timestamp: latestTimestamp,
    updatedAt: meta.mtimeMs || Date.now(),
  };
}

function readLatestCodexTelemetry(sessionsDir) {
  const latest = findLatestRolloutFile(sessionsDir);
  if (!latest) return parseRolloutTelemetryText('', {});
  const tail = readTailText(latest.filePath);
  return parseRolloutTelemetryText(tail, { mtimeMs: latest.mtimeMs });
}

module.exports = {
  DEFAULT_CONTEXT_WINDOW,
  getCodexSessionsDir,
  findLatestRolloutFile,
  parseRolloutTelemetryText,
  readLatestCodexTelemetry,
};
