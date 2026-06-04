const express = require('express');
const router = express.Router();
const config = require('../config').loadSync();
const SkillScanner = require('../services/SkillScanner');
const { NotFoundError, sendError } = require('../utils/errors');

// GET /api/skills - 获取所有技能列表（去重）
router.get('/', async (req, res) => {
  try {
    const allSkills = await SkillScanner.scanAllAgents(config.knownAgents);
    
    // 收集所有唯一的 skill，使用 Map 去重
    const skillsMap = new Map();
    
    for (const [agentId, agentData] of Object.entries(allSkills)) {
      // 跳过 shared agent，避免重复
      if (agentData.agent.isShared) continue;
      
      for (const skill of agentData.skills) {
        const skillKey = skill.id;
        
        if (!skillsMap.has(skillKey)) {
          // 第一次出现，作为主记录
          skillsMap.set(skillKey, {
            ...skill,
            agent: agentId,
            agentName: agentData.agent.name,
            linkedAgents: skill.linkedAgents || {}
          });
        } else {
          // 已存在，合并 linkedAgents
          const existing = skillsMap.get(skillKey);
          existing.linkedAgents = {
            ...existing.linkedAgents,
            ...skill.linkedAgents
          };
        }
      }
    }
    
    // 也处理 shared agent 的 skill
    const sharedAgent = config.knownAgents.find(a => a.isShared);
    if (sharedAgent && allSkills[sharedAgent.id]) {
      for (const skill of allSkills[sharedAgent.id].skills) {
        const skillKey = skill.id;
        
        if (!skillsMap.has(skillKey)) {
          // 只在 shared 中存在的 skill
          skillsMap.set(skillKey, {
            ...skill,
            agent: sharedAgent.id,
            agentName: sharedAgent.name,
            linkedAgents: skill.linkedAgents || {}
          });
        }
      }
    }
    
    const skills = Array.from(skillsMap.values());
    res.json({ success: true, data: skills });
  } catch (error) {
    sendError(res, error);
  }
});

// GET /api/skills/:agent/:skill - 获取单个技能详情
router.get('/:agent/:skill', async (req, res) => {
  try {
    const { agent, skill } = req.params;
    const agentConfig = config.knownAgents.find(a => a.id === agent);

    if (!agentConfig) {
      throw new NotFoundError('Agent not found');
    }

    const skillPath = require('path').join(agentConfig.skillsPath, skill);
    if (!await require('fs-extra').pathExists(skillPath)) {
      throw new NotFoundError('Skill not found');
    }

    const skillDetails = await SkillScanner.getSkillDetails(skillPath);
    
    res.json({ 
      success: true, 
      data: {
        ...skillDetails,
        id: skill,
        agent: agent,
        agentName: agentConfig.name
      }
    });
  } catch (error) {
    sendError(res, error);
  }
});

module.exports = router;
