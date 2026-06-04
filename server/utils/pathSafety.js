const path = require('path');
const config = require('../config').loadSync();
const { ValidationError } = require('./errors');

function resolvePath(pathValue) {
  if (!pathValue || typeof pathValue !== 'string') {
    throw new ValidationError('Path must be a non-empty string');
  }
  return path.resolve(pathValue);
}

function ensureInside(basePath, targetPath, label = 'path') {
  const base = resolvePath(basePath);
  const target = resolvePath(targetPath);
  const relative = path.relative(base, target);

  if (relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative))) {
    return target;
  }

  throw new ValidationError(`${label} is outside the managed skills directory`);
}

function ensureManagedPath(targetPath, label = 'path') {
  return ensureInside(config.skillsBasePath, targetPath, label);
}

function validateSkillName(skillName) {
  if (!skillName || typeof skillName !== 'string') {
    throw new ValidationError('Skill name must be a non-empty string');
  }

  if (
    skillName === '.' ||
    skillName === '..' ||
    skillName.includes('\0') ||
    skillName.includes('/') ||
    skillName.includes('\\') ||
    path.isAbsolute(skillName)
  ) {
    throw new ValidationError(`Invalid skill name '${skillName}'`);
  }

  return skillName;
}

function validateAgentId(agentId) {
  if (!agentId || typeof agentId !== 'string') {
    throw new ValidationError('Agent id must be a non-empty string');
  }

  if (!/^[a-zA-Z0-9_-]+$/.test(agentId)) {
    throw new ValidationError('Agent id may only contain letters, numbers, underscores, and hyphens');
  }

  return agentId;
}

function skillPathsForAgent(agent, skillName) {
  validateSkillName(skillName);
  ensureManagedPath(agent.skillsPath, `Agent '${agent.id}' skills path`);

  return {
    directoryPath: ensureManagedPath(path.join(agent.skillsPath, skillName), 'Skill directory path'),
    filePath: ensureManagedPath(path.join(agent.skillsPath, `${skillName}.md`), 'Skill file path')
  };
}

module.exports = {
  ensureInside,
  ensureManagedPath,
  resolvePath,
  skillPathsForAgent,
  validateAgentId,
  validateSkillName
};
