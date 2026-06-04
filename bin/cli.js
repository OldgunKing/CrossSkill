#!/usr/bin/env node

/**
 * CrossSkill CLI
 *
 * Usage:
 *   crossskill                    # start server (default)
 *   crossskill --port 8080
 *   crossskill --config ~/my-skills/config.json
 *   crossskill --setup            # force re-run setup wizard
 *   crossskill --build            # build frontend then start
 *   crossskill --version
 */

const path = require('path');

// Ensure we're running from the project root
process.chdir(path.resolve(__dirname, '..'));

const args = process.argv.slice(2);

// ── Version ───────────────────────────────────────────────────────────────
if (args.includes('--version') || args.includes('-v')) {
  const pkg = require('../package.json');
  console.log(`crossskill v${pkg.version}`);
  process.exit(0);
}

// ── Setup only ────────────────────────────────────────────────────────────
if (args.includes('--setup')) {
  (async () => {
    const setup = require('../server/setup');
    await setup.run();
    process.exit(0);
  })().catch(err => {
    console.error('Setup failed:', err.message);
    process.exit(1);
  });
  return;
}

// ── Build frontend ────────────────────────────────────────────────────────
if (args.includes('--build') || args.includes('--rebuild')) {
  const { execSync } = require('child_process');
  console.log('Building frontend...');
  execSync('npm run build', { stdio: 'inherit', cwd: path.resolve(__dirname, '..') });
  if (args.includes('--build')) {
    process.exit(0);
  }
}

// ── Start server ──────────────────────────────────────────────────────────
require('../server/index');
