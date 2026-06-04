const fs = require('fs-extra');
const path = require('path');
const config = require('../config').loadSync();
const { logOperation } = require('../utils/auditLogger');
const { NotFoundError, ValidationError } = require('../utils/errors');
const {
  ensureManagedPath,
  skillPathsForAgent,
  validateAgentId,
  validateSkillName
} = require('../utils/pathSafety');

class SymlinkManager {
  static getSharedAgent() {
    return config.knownAgents.find(a => a.isShared);
  }

  static getAgent(agentId) {
    validateAgentId(agentId);
    const agent = config.knownAgents.find(a => a.id === agentId);
    if (!agent) {
      throw new NotFoundError(`Agent '${agentId}' not found`);
    }
    ensureManagedPath(agent.skillsPath, `Agent '${agentId}' skills path`);
    return agent;
  }

  static async isSymlink(pathToCheck) {
    try {
      if (!await fs.pathExists(pathToCheck)) {
        return false;
      }
      const stat = await fs.lstat(pathToCheck);
      return stat.isSymbolicLink();
    } catch (error) {
      return false;
    }
  }

  static async getSymlinkTarget(symlinkPath) {
    try {
      if (!await this.isSymlink(symlinkPath)) {
        return null;
      }
      return await fs.readlink(symlinkPath);
    } catch (error) {
      return null;
    }
  }

  static async findSkillInShared(skillName) {
    const sharedAgent = this.getSharedAgent();
    if (!sharedAgent) {
      throw new ValidationError('Shared agent not configured');
    }

    const { directoryPath, filePath } = skillPathsForAgent(sharedAgent, skillName);

    if (await fs.pathExists(directoryPath)) {
      return { path: directoryPath, type: 'directory' };
    }
    if (await fs.pathExists(filePath)) {
      return { path: filePath, type: 'file' };
    }

    return null;
  }

  static async findOriginalSkill(skillName) {
    for (const agent of config.knownAgents) {
      if (agent.isShared) continue;

      const { directoryPath, filePath } = skillPathsForAgent(agent, skillName);
      const candidates = [
        { path: directoryPath, type: 'directory' },
        { path: filePath, type: 'file' }
      ];

      for (const candidate of candidates) {
        if (!await fs.pathExists(candidate.path)) continue;

        const isLink = await this.isSymlink(candidate.path);
        if (!isLink) {
          return { ...candidate, agentId: agent.id, isSymlink: false };
        }

        const target = await this.getSymlinkTarget(candidate.path);
        if (target && await fs.pathExists(target)) {
          const safeTarget = ensureManagedPath(target, 'Symlink target');
          return { ...candidate, path: safeTarget, agentId: agent.id, isSymlink: true };
        }
      }
    }

    return null;
  }

  static async buildEnsureSkillInSharedPlan(skillName) {
    validateSkillName(skillName);

    const sharedSkill = await this.findSkillInShared(skillName);
    if (sharedSkill) {
      return {
        sharedPath: sharedSkill.path,
        type: sharedSkill.type,
        steps: [
          {
            action: 'noop',
            reason: 'Skill already exists in shared',
            path: sharedSkill.path
          }
        ]
      };
    }

    const sharedAgent = this.getSharedAgent();
    const originalSkill = await this.findOriginalSkill(skillName);
    if (!originalSkill) {
      throw new NotFoundError(`Skill '${skillName}' not found in any agent`);
    }

    const destination = originalSkill.type === 'file'
      ? skillPathsForAgent(sharedAgent, skillName).filePath
      : skillPathsForAgent(sharedAgent, skillName).directoryPath;

    return {
      sharedPath: destination,
      type: originalSkill.type,
      steps: [
        {
          action: 'move',
          reason: 'Move original skill into shared storage',
          source: originalSkill.path,
          target: destination,
          sourceAgentId: originalSkill.agentId
        }
      ]
    };
  }

  static async ensureSkillInShared(skillName) {
    const plan = await this.buildEnsureSkillInSharedPlan(skillName);

    for (const step of plan.steps) {
      if (step.action === 'move') {
        await fs.move(step.source, step.target, { overwrite: false });
      }
    }

    return plan.sharedPath;
  }

  static async previewLinkSkillToAgent(skillName, targetAgentId) {
    validateSkillName(skillName);
    const targetAgent = this.getAgent(targetAgentId);
    const ensurePlan = await this.buildEnsureSkillInSharedPlan(skillName);

    const targetPath = ensurePlan.type === 'file'
      ? skillPathsForAgent(targetAgent, skillName).filePath
      : skillPathsForAgent(targetAgent, skillName).directoryPath;

    const steps = [...ensurePlan.steps];

    // If skill was moved from an original agent, add a symlink step to re-link it
    const moveStep = ensurePlan.steps.find(s => s.action === 'move');
    if (moveStep && moveStep.sourceAgentId) {
      const sourceAgent = config.knownAgents.find(a => a.id === moveStep.sourceAgentId);
      if (sourceAgent) {
        const sourcePath = ensurePlan.type === 'file'
          ? skillPathsForAgent(sourceAgent, skillName).filePath
          : skillPathsForAgent(sourceAgent, skillName).directoryPath;

        const alreadyLinked = await fs.pathExists(sourcePath) && await this.isSymlink(sourcePath);
        if (!alreadyLinked) {
          // Ensure parent directory exists
          await fs.ensureDir(path.dirname(sourcePath));
          steps.push({
            action: 'symlink',
            reason: `Re-link original agent '${moveStep.sourceAgentId}'`,
            source: ensurePlan.sharedPath,
            target: sourcePath,
            linkType: ensurePlan.type === 'directory' ? 'junction' : 'file'
          });
        }
      }
    }

    if (await fs.pathExists(targetPath)) {
      if (await this.isSymlink(targetPath)) {
        steps.push({
          action: 'noop',
          reason: `Skill already linked to agent '${targetAgentId}'`,
          path: targetPath
        });
      } else {
        steps.push({
          action: 'conflict',
          reason: `Skill exists in agent '${targetAgentId}' as an original`,
          path: targetPath
        });
      }
    } else {
      steps.push({
        action: 'symlink',
        reason: `Link skill to agent '${targetAgentId}'`,
        source: ensurePlan.sharedPath,
        target: targetPath,
        linkType: ensurePlan.type === 'directory' ? 'junction' : 'file'
      });
    }

    return {
      change: { skillId: skillName, agentId: targetAgentId, action: 'link' },
      valid: !steps.some(step => step.action === 'conflict'),
      steps
    };
  }

  static async previewUnlinkSkillFromAgent(skillName, agentId) {
    validateSkillName(skillName);
    const agent = this.getAgent(agentId);
    const { directoryPath, filePath } = skillPathsForAgent(agent, skillName);

    let targetPath = null;
    if (await fs.pathExists(directoryPath)) {
      targetPath = directoryPath;
    } else if (await fs.pathExists(filePath)) {
      targetPath = filePath;
    }

    if (!targetPath) {
      return {
        change: { skillId: skillName, agentId, action: 'unlink' },
        valid: false,
        steps: [
          {
            action: 'missing',
            reason: `Skill '${skillName}' not found in agent '${agentId}'`
          }
        ]
      };
    }

    if (!await this.isSymlink(targetPath)) {
      return {
        change: { skillId: skillName, agentId, action: 'unlink' },
        valid: false,
        steps: [
          {
            action: 'conflict',
            reason: `Refusing to delete original skill '${skillName}' from agent '${agentId}'`,
            path: targetPath
          }
        ]
      };
    }

    return {
      change: { skillId: skillName, agentId, action: 'unlink' },
      valid: true,
      steps: [
        {
          action: 'unlink',
          reason: `Remove symlink from agent '${agentId}'`,
          path: targetPath
        }
      ]
    };
  }

  static async previewChanges(changes) {
    if (!Array.isArray(changes)) {
      throw new ValidationError('Missing required field: changes (array)');
    }

    const results = [];

    for (const change of changes) {
      try {
        if (change.action === 'link') {
          results.push(await this.previewLinkSkillToAgent(change.skillId, change.agentId));
        } else if (change.action === 'unlink') {
          results.push(await this.previewUnlinkSkillFromAgent(change.skillId, change.agentId));
        } else {
          results.push({
            change,
            valid: false,
            steps: [{ action: 'invalid', reason: `Unsupported action '${change.action}'` }]
          });
        }
      } catch (error) {
        results.push({
          change,
          valid: false,
          steps: [{ action: 'error', reason: error.message }]
        });
      }
    }

    return {
      valid: results.every(result => result.valid),
      changes: results
    };
  }

  static async linkSkillToAgent(skillName, targetAgentId) {
    const targetAgent = this.getAgent(targetAgentId);
    const plan = await this.previewLinkSkillToAgent(skillName, targetAgentId);

    if (!plan.valid) {
      throw new ValidationError(plan.steps.find(step => step.action === 'conflict')?.reason || 'Invalid link plan');
    }

    let result = {
      success: true,
      message: `Skill '${skillName}' already linked to agent '${targetAgentId}'`
    };

    for (const step of plan.steps) {
      if (step.action === 'move') {
        await fs.move(step.source, step.target, { overwrite: false });
        result.source = step.source;
      }

      if (step.action === 'symlink') {
        await fs.ensureDir(path.dirname(step.target));
        try {
          await fs.symlink(step.source, step.target, step.linkType);
        } catch (symlinkErr) {
          // Fallback: copy when symlink fails (no admin / no developer mode)
          console.warn(`Symlink failed (${symlinkErr.message}), falling back to copy.`);
          if (step.linkType === 'file') {
            await fs.copy(step.source, step.target);
          } else {
            await fs.copy(step.source, step.target);
          }
        }
        result = {
          success: true,
          message: `Skill '${skillName}' linked to agent '${targetAgentId}'`,
          source: step.source,
          target: step.target
        };
      }
    }

    await logOperation({
      operation: 'link',
      skillName,
      agentId: targetAgent.id,
      success: true,
      plan
    });

    return result;
  }

  static async unlinkSkillFromAgent(skillName, agentId) {
    const plan = await this.previewUnlinkSkillFromAgent(skillName, agentId);

    if (!plan.valid) {
      throw new ValidationError(plan.steps[0]?.reason || 'Invalid unlink plan');
    }

    for (const step of plan.steps) {
      if (step.action === 'unlink') {
        await fs.unlink(step.path);

        await logOperation({
          operation: 'unlink',
          skillName,
          agentId,
          success: true,
          plan
        });

        return {
          success: true,
          message: `Skill '${skillName}' unlinked from agent '${agentId}'`,
          path: step.path
        };
      }
    }

    return {
      success: true,
      message: `No link removed for skill '${skillName}' in agent '${agentId}'`
    };
  }

  static async getSkillLinkStatus(skillName) {
    validateSkillName(skillName);
    const status = {};

    for (const agent of config.knownAgents) {
      const { directoryPath, filePath } = skillPathsForAgent(agent, skillName);

      let exists = false;
      let isSymlink = false;
      let isOriginal = false;
      let target = null;

      if (await fs.pathExists(directoryPath)) {
        exists = true;
        isSymlink = await this.isSymlink(directoryPath);
        isOriginal = exists && !isSymlink && !agent.isShared;
        target = isSymlink ? await this.getSymlinkTarget(directoryPath) : null;
      } else if (await fs.pathExists(filePath)) {
        exists = true;
        isSymlink = await this.isSymlink(filePath);
        isOriginal = exists && !isSymlink && !agent.isShared;
        target = isSymlink ? await this.getSymlinkTarget(filePath) : null;
      }

      status[agent.id] = { exists, isSymlink, isOriginal, target };
    }

    return status;
  }

  static async applyChanges(changes) {
    const preview = await this.previewChanges(changes);
    if (!preview.valid) {
      return preview.changes.map(result => ({
        success: false,
        error: result.steps.find(step => step.action !== 'noop')?.reason || 'Invalid change',
        change: result.change,
        plan: result
      }));
    }

    const results = [];

    for (const change of changes) {
      try {
        let result;

        if (change.action === 'link') {
          result = await this.linkSkillToAgent(change.skillId, change.agentId);
        } else if (change.action === 'unlink') {
          result = await this.unlinkSkillFromAgent(change.skillId, change.agentId);
        }

        results.push({ ...result, change });
      } catch (error) {
        results.push({
          success: false,
          error: error.message,
          change
        });

        await logOperation({
          operation: change.action,
          skillName: change.skillId,
          agentId: change.agentId,
          success: false,
          error: error.message
        });
      }
    }

    return results;
  }
}

module.exports = SymlinkManager;
