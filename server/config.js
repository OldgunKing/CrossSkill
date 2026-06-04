/**
 * CrossSkill - Config Module
 *
 * Config resolution order:
 *   1. CLI --config <path>
 *   2. CONFIG_PATH env var
 *   3. <appdir>/config.json   (local dev / repo default)
 *   4. %USERPROFILE%\.config\crossskill\config.json  (user-level global)
 *
 * Paths in config.json support %USERPROFILE% and %APPDATA% expansion.
 * On first run, if no config exists, setup.js is triggered.
 */

const fs = require('fs-extra');
const path = require('path');

// ── Resolve app directory (where THIS file lives) ──────────────────────────
const APP_DIR = path.resolve(__dirname);

// ── Known candidate config paths ───────────────────────────────────────────
function getCandidatePaths() {
  const userProfile = process.env.USERPROFILE || '';
  const appData = process.env.APPDATA || path.join(userProfile, 'AppData', 'Roaming');

  return [
    // 0: injected via CLI --config (filled later)
    null,
    // 1: CONFIG_PATH env var
    process.env.CONFIG_PATH || null,
    // 2: local dev default
    path.join(APP_DIR, 'config.json'),
    // 3: user-level global
    path.join(userProfile, '.config', 'crossskill', 'config.json'),
    // 4: legacy (appdata)
    path.join(appData, 'crossskill', 'config.json'),
  ].filter(Boolean);
}

// ── Expand %USERPROFILE% / %APPDATA% in path strings ───────────────────────
function expandPath(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/%USERPROFILE%/gi, process.env.USERPROFILE || '')
    .replace(/%APPDATA%/gi, process.env.APPDATA || '')
    .replace(/%LOCALAPPDATA%/gi, process.env.LOCALAPPDATA || '');
}

// ── Config cache ────────────────────────────────────────────────────────────
let _cachedConfig = null;
let _cachedPath = null;

/**
 * Load config, optionally with a CLI override path.
 * Returns { config, configPath }.
 * Populates the internal cache so loadSync() can return it later.
 */
async function load(cliConfigPath) {
  const candidates = getCandidatePaths();

  // Inject CLI override at index 0
  if (cliConfigPath) {
    candidates.unshift(path.resolve(cliConfigPath));
  }

  // Try each candidate in order
  for (const candidate of candidates) {
    if (!candidate) continue;
    if (await fs.pathExists(candidate)) {
      const raw = await fs.readJson(candidate);
      const config = expandConfigPaths(raw);
      _cachedConfig = config;
      _cachedPath = candidate;
      return { config, configPath: candidate };
    }
  }

  // ── First run — no config found anywhere ─────────────────────────────────
  const setup = require('./setup');
  const createdPath = await setup.run();
  const raw = await fs.readJson(createdPath);
  const config = expandConfigPaths(raw);
  _cachedConfig = config;
  _cachedPath = createdPath;
  return { config, configPath: createdPath };
}

/**
 * Synchronous variant — returns cached config if available,
 * otherwise resolves from disk or returns minimal defaults.
 */
function loadSync() {
  if (_cachedConfig) return _cachedConfig;

  const candidates = getCandidatePaths();
  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      if (fs.existsSync(candidate)) {
        const raw = fs.readJsonSync(candidate);
        _cachedConfig = expandConfigPaths(raw);
        _cachedPath = candidate;
        return _cachedConfig;
      }
    } catch (_) { /* skip unreadable */ }
  }

  // Absolute fallback — return minimal defaults
  _cachedConfig = getDefaultConfig();
  return _cachedConfig;
}

function getDefaultConfig() {
  const userProfile = process.env.USERPROFILE || '';
  const basePath = path.join(userProfile, 'skills_house');
  return {
    skillsBasePath: basePath,
    sharedPath: path.join(basePath, 'shared'),
    knownAgents: [
      { id: 'shared', name: 'Shared (Source)', skillsPath: path.join(basePath, 'shared'), isShared: true }
    ]
  };
}

/**
 * Expand %VAR% in every path-valued field in the config tree.
 */
function expandConfigPaths(raw) {
  const out = JSON.parse(JSON.stringify(raw)); // deep clone

  function walk(obj) {
    if (!obj || typeof obj !== 'object') return;
    for (const key of Object.keys(obj)) {
      if (key.endsWith('Path') && typeof obj[key] === 'string') {
        obj[key] = expandPath(obj[key]);
      } else {
        walk(obj[key]);
      }
    }
  }

  walk(out);
  return out;
}

module.exports = { load, loadSync, expandPath, APP_DIR };
