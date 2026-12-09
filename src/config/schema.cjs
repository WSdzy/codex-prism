'use strict';

// Single Source of Truth (SSOT) configuration schema for Codex Prism (L0 pure module).

const SCHEMA = Object.freeze({
  language: { type: 'enum', values: ['auto', 'zh-CN', 'en'], default: 'auto' },
  palette: { type: 'enum', values: ['obsidian', 'warm', 'host'], default: 'obsidian' },
  lightPreset: { type: 'enum', values: ['crystal', 'alabaster'], default: 'crystal' },
  themeOverride: { type: 'enum', values: ['auto', 'dark', 'light'], default: 'auto' },
  accentTone: { type: 'enum', values: ['cobalt', 'iris', 'amber', 'mono', 'follow'], default: 'cobalt' },
  cornerStyle: { type: 'enum', values: ['sharp', 'balanced', 'soft'], default: 'balanced' },
  opticalGlass: { type: 'enum', values: ['on', 'subtle', 'off'], default: 'on' },
  motionLevel: { type: 'enum', values: ['ultra', 'standard', 'subtle', 'off'], default: 'ultra' },
  streamFeather: { type: 'enum', values: ['on', 'off'], default: 'on' },
  vialModule: { type: 'enum', values: ['on', 'compact', 'off'], default: 'on' },
  rippleMode: { type: 'enum', values: ['on', 'subtle', 'glow', 'off'], default: 'on' },
  rippleScope: { type: 'enum', values: ['home', 'all'], default: 'home' },
  smoothCaret: { type: 'enum', values: ['on', 'off'], default: 'on' },
  mascot: {
    type: 'enum',
    values: ['quad', 'quad-minis', 'crab', 'minis', 'dragon', 'off'],
    default: 'quad',
  },
  performanceMode: { type: 'enum', values: ['performance', 'balanced', 'quality'], default: 'balanced' },
  pollIntervalMs: { type: 'int', min: 500, max: 15000, default: 2000 },
  configVersion: { type: 'int', min: 1, max: 1, default: 1 },
});

function getDefaultConfig() {
  const out = {};
  for (const [k, spec] of Object.entries(SCHEMA)) out[k] = spec.default;
  return out;
}

function sanitizeConfig(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const out = {};
  for (const [k, spec] of Object.entries(SCHEMA)) {
    const val = src[k];
    if (spec.type === 'enum') {
      out[k] = typeof val === 'string' && spec.values.includes(val) ? val : spec.default;
    } else if (spec.type === 'int') {
      const n = Number(val);
      out[k] = Number.isFinite(n)
        ? Math.min(spec.max, Math.max(spec.min, Math.round(n)))
        : spec.default;
    } else {
      out[k] = spec.default;
    }
  }
  return out;
}

module.exports = {
  SCHEMA,
  getDefaultConfig,
  sanitizeConfig,
};
