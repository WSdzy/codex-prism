'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { createInterface } = require('node:readline');
const { getCodexSessionsDir } = require('./codex-rollout-reader.cjs');

const REFRESH_MS = 60_000;

function localDay(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0')).join('-');
}

function projectOf(cwd) {
  if (typeof cwd !== 'string' || !cwd.trim()) return { id: 'unassigned', label: '' };
  const normalized = cwd.replace(/\\/g, '/').replace(/\/+$/, '');
  const key = process.platform === 'win32' ? normalized.toLowerCase() : normalized;
  return {
    id: createHash('sha256').update(key).digest('hex').slice(0, 16),
    label: path.posix.basename(normalized) || normalized,
  };
}

function counters() {
  return { sessions: 0, messages: 0, tokens: 0, input: 0, cached: 0, models: Object.create(null) };
}

function addModelUsage(models, model, { tokens, input, output, cached }) {
  const usage = models[model] ||= { tokens: 0, input: 0, output: 0, cached: 0 };
  usage.tokens += tokens;
  usage.input += input;
  usage.output += output;
  usage.cached += cached;
}

const count = (value) => Number.isFinite(value) && value > 0 ? value : 0;

async function summarizeRollout(file) {
  const stream = fs.createReadStream(file, { encoding: 'utf8' });
  const lines = createInterface({ input: stream, crlfDelay: Infinity });
  const days = new Map();
  let session = null;
  let project = projectOf(null);
  let model = '';
  let previous = null;
  let began = false;
  for await (const line of lines) {
    const type = /"type"\s*:\s*"([^"]+)"/.exec(line.slice(0, 180))?.[1];
    if (type !== 'session_meta' && type !== 'turn_context'
      && !(type === 'response_item' && /"type"\s*:\s*"message"/.test(line.slice(0, 260)))
      && !(type === 'event_msg' && /"type"\s*:\s*"token_count"/.test(line.slice(0, 260)))) continue;
    let row;
    try { row = JSON.parse(line); } catch { continue; }
    const payload = row.payload;
    if (!payload) continue;
    if (type === 'session_meta') {
      // A fork can include its parent's metadata and history. Count its own records.
      if (session && payload.id !== session) {
        days.clear();
        previous = null;
        model = '';
        began = false;
      }
      session = payload.id || session;
      project = projectOf(payload.cwd);
      continue;
    }
    const day = localDay(row.timestamp);
    if (!day) continue;
    if (type === 'turn_context') {
      model = typeof payload.model === 'string' ? payload.model : '';
      continue;
    }
    const isMessage = type === 'response_item' && (payload.role === 'user' || payload.role === 'assistant');
    const totals = type === 'event_msg' ? payload.info?.total_token_usage : null;
    if (!isMessage && !totals) continue;
    const stats = days.get(day) || counters();
    days.set(day, stats);
    if (!began) {
      stats.sessions = 1;
      began = true;
    }
    if (isMessage) stats.messages++;
    if (!totals) continue;

    const current = [
      count(totals.total_tokens), count(totals.input_tokens),
      count(totals.output_tokens), count(totals.cached_input_tokens),
    ];
    const base = previous && current[0] >= previous[0] ? previous : [0, 0, 0, 0];
    const [tokens, input, output, cacheDelta] = current.map((value, i) => Math.max(0, value - base[i]));
    const cached = Math.min(cacheDelta, input);
    previous = current;
    stats.tokens += tokens;
    stats.input += input;
    stats.cached += cached;
    if (tokens > 0) addModelUsage(stats.models, model, { tokens, input, output, cached });
  }
  return { session: session || file, project, days };
}

async function listRollouts(dir) {
  try {
    const entries = await fs.promises.readdir(dir, { recursive: true, withFileTypes: true });
    return entries.filter((entry) => entry.isFile() && /^rollout-.*\.jsonl$/i.test(entry.name))
      .map((entry) => path.join(entry.parentPath, entry.name));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

function createProjectOverview(sessionsDir = getCodexSessionsDir()) {
  let cache = new Map();
  let snapshot = null;
  let nextRefresh = 0;

  async function refresh() {
    if (Date.now() < nextRefresh) return;
    nextRefresh = Infinity;
    try {
      const paths = (await Promise.all([
        listRollouts(sessionsDir),
        listRollouts(path.join(path.dirname(sessionsDir), 'archived_sessions')),
      ])).flat();
      const nextCache = new Map();
      const sessions = new Map();
      for (const file of paths) {
        try {
          const stat = await fs.promises.stat(file);
          const cached = cache.get(file);
          const entry = cached?.mtime === stat.mtimeMs && cached?.size === stat.size
            ? cached
            : { mtime: stat.mtimeMs, size: stat.size, data: await summarizeRollout(file) };
          nextCache.set(file, entry);
          if ((sessions.get(entry.data.session)?.mtime ?? -1) < entry.mtime) sessions.set(entry.data.session, entry);
        } catch (error) {
          if (error.code !== 'ENOENT') throw error;
        }
      }
      const projects = new Map();
      for (const { data } of sessions.values()) {
        if (!data.days.size) continue;
        const { id, label } = data.project;
        const project = projects.get(id) || { id, label, days: Object.create(null) };
        projects.set(id, project);
        for (const [day, stats] of data.days) {
          const total = project.days[day] ||= counters();
          for (const name of ['sessions', 'messages', 'tokens', 'input', 'cached']) total[name] += stats[name];
          for (const [model, usage] of Object.entries(stats.models)) addModelUsage(total.models, model, usage);
        }
      }
      cache = nextCache;
      snapshot = [...projects.values()].sort((a, b) => a.label.localeCompare(b.label));
    } finally {
      nextRefresh = Date.now() + REFRESH_MS;
    }
  }

  return { refresh, getSnapshot: () => snapshot };
}

module.exports = { createProjectOverview, summarizeRollout };
