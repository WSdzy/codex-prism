'use strict';

// Atomic config persistence with fail-closed validation (L0 module).
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { getDefaultConfig, sanitizeConfig } = require('./schema.cjs');

const DEFAULT_CONFIG_PATH = path.resolve(__dirname, '..', '..', 'config.json');

function readConfig(configPath = DEFAULT_CONFIG_PATH) {
  if (!fs.existsSync(configPath)) return getDefaultConfig();
  const rawText = fs.readFileSync(configPath, 'utf8');
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    throw new Error(`Invalid JSON in ${configPath}: ${err.message}`);
  }
  return sanitizeConfig(parsed);
}

function writeConfigAtomic(patchOrFull, configPath = DEFAULT_CONFIG_PATH) {
  const base = fs.existsSync(configPath) ? readConfig(configPath) : getDefaultConfig();
  const merged = sanitizeConfig({ ...base, ...(patchOrFull || {}) });
  const dir = path.dirname(configPath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = path.join(
    dir,
    `.config.json.tmp-${process.pid}-${crypto.randomBytes(4).toString('hex')}`
  );
  const payload = JSON.stringify(merged, null, 2) + '\n';
  fs.writeFileSync(tmpPath, payload, { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, configPath);
  return merged;
}

function serializeJsonForEval(value) {
  return JSON.stringify(value)
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
    .replace(/<\//g, '<\\/');
}

module.exports = {
  DEFAULT_CONFIG_PATH,
  readConfig,
  writeConfigAtomic,
  serializeJsonForEval,
};
