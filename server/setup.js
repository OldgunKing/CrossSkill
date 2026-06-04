/**
 * CrossSkill - First-Run Setup Wizard
 *
 * Auto-detects installed AI Agent tools, writes a config.json,
 * and creates the shared directory structure.
 */

const fs = require('fs-extra');
const path = require('path');
const readline = require('readline');
const configModule = require('./config');

const KNOWN_AGENTS = [
  {
    id: 'opencode',
    name: 'OpenCode',
    configDir: '.config\\opencode',
    originalPath: '%USERPROFILE%\\.config\\opencode\\skills'
  },
  {
    id: 'reasonix',
    name: 'Reasonix',
    configDir: '.reasonix',
    originalPath: '%USERPROFILE%\\.reasonix\\skills'
  },
  {
    id: 'omp',
    name: 'Oh My Pi',
    configDir: '.omp',
    originalPath: '%USERPROFILE%\\.omp\\skills'
  },
  {
    id: 'claude',
    name: 'Claude Code',
    configDir: '.claude',
    originalPath: '%USERPROFILE%\\.claude\\skills'
  },
  {
    id: 'qwen',
    name: 'Qwen',
    configDir: '.qwen',
    originalPath: '%USERPROFILE%\\.qwen\\skills'
  }
];

function createInterface() {
  return readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
}

function ask(rl, question) {
  return new Promise(resolve => {
    rl.question(question, answer => resolve(answer.trim()));
  });
}

/**
 * Scan for installed agents by checking if their original paths exist.
 */
function detectAgents() {
  const userProfile = process.env.USERPROFILE || '';
  const found = [];

  for (const agent of KNOWN_AGENTS) {
    const resolvedPath = configModule.expandPath(agent.originalPath);
    const exists = fs.existsSync(resolvedPath);
    found.push({
      id: agent.id,
      name: agent.name,
      configDir: agent.configDir,
      originalPath: agent.originalPath,
      resolvedPath,
      exists
    });
  }

  return found;
}

/**
 * Interactive setup wizard — prompts user for base path and agent selection.
 */
async function runInteractive() {
  const rl = createInterface();

  console.log('');
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║         CrossSkill - First Run Setup             ║');
  console.log('╚══════════════════════════════════════════════════╝');
  console.log('');

  // Detect agents
  const detected = detectAgents();
  const existing = detected.filter(a => a.exists);

  if (existing.length > 0) {
    console.log('Detected installed AI Agent tools:');
    for (const agent of existing) {
      console.log(`  • ${agent.name}  →  ${agent.resolvedPath}`);
    }
    console.log('');
  } else {
    console.log('No existing AI Agent tools detected.');
    console.log('You can add them manually later from the web UI.');
    console.log('');
  }

  // Base path
  const defaultBase = path.join(process.env.USERPROFILE || '', 'skills_house');
  const basePath = await ask(rl, `Skills base path [${defaultBase}]: `);

  const skillsBasePath = basePath || defaultBase;
  const sharedPath = path.join(skillsBasePath, 'shared');

  // Agent selection
  const agents = [];
  agents.push({
    id: 'shared',
    name: 'Shared (Source)',
    skillsPath: sharedPath,
    isShared: true
  });

  for (const agent of detected) {
    const resolvedSkillsPath = path.join(skillsBasePath, agent.id);
    const resolvedOriginalPath = configModule.expandPath(agent.originalPath);

    const answer = existing.includes(agent)
      ? 'y'  // auto-include detected agents
      : await ask(rl, `Add agent '${agent.name}' (${agent.id})? [y/N]: `);

    if (answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes') {
      agents.push({
        id: agent.id,
        name: agent.name,
        skillsPath: resolvedSkillsPath,
        originalPath: resolvedOriginalPath
      });
    }
  }

  // Write config
  const config = {
    skillsBasePath,
    sharedPath,
    knownAgents: agents
  };

  // Determine where to write
  const userProfile = process.env.USERPROFILE || '';
  const configDir = path.join(userProfile, '.config', 'crossskill');
  const configPath = path.join(configDir, 'config.json');

  await fs.ensureDir(configDir);
  await fs.writeJson(configPath, config, { spaces: 2 });

  // Create shared directory
  await fs.ensureDir(sharedPath);

  console.log('');
  console.log(`✓ Config written to: ${configPath}`);
  console.log(`✓ Shared directory:  ${sharedPath}`);
  console.log('');
  console.log('Setup complete! Starting CrossSkill...');
  console.log('');

  rl.close();
  return configPath;
}

/**
 * Non-interactive auto-setup — uses detected agents and defaults.
 */
async function runAuto() {
  const userProfile = process.env.USERPROFILE || '';
  const skillsBasePath = path.join(userProfile, 'skills_house');
  const sharedPath = path.join(skillsBasePath, 'shared');

  const detected = detectAgents();
  const agents = [
    { id: 'shared', name: 'Shared (Source)', skillsPath: sharedPath, isShared: true }
  ];

  for (const agent of detected) {
    if (agent.exists) {
      agents.push({
        id: agent.id,
        name: agent.name,
        skillsPath: path.join(skillsBasePath, agent.id),
        originalPath: configModule.expandPath(agent.originalPath)
      });
    }
  }

  const config = { skillsBasePath, sharedPath, knownAgents: agents };
  const configDir = path.join(userProfile, '.config', 'crossskill');
  const configPath = path.join(configDir, 'config.json');

  await fs.ensureDir(configDir);
  await fs.writeJson(configPath, config, { spaces: 2 });
  await fs.ensureDir(sharedPath);

  return configPath;
}

/**
 * Run setup. Interactive if TTY, auto otherwise.
 */
async function run() {
  const isInteractive = process.stdout.isTTY && !process.env.CI;

  if (isInteractive) {
    return runInteractive();
  }
  return runAuto();
}

module.exports = { run, runAuto, detectAgents };
