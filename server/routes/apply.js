const express = require('express');
const router = express.Router();
const SymlinkManager = require('../services/SymlinkManager');
const { ValidationError, sendError } = require('../utils/errors');

// POST /api/apply - 应用变更（创建或删除软链接）
router.post('/', async (req, res) => {
  try {
    const { changes } = req.body;

    if (!changes || !Array.isArray(changes)) {
      throw new ValidationError('Missing required field: changes (array)');
    }

    const results = await SymlinkManager.applyChanges(changes);
    
    res.json({ 
      success: true, 
      data: results 
    });
  } catch (error) {
    sendError(res, error);
  }
});

// POST /api/apply/preview - 预览变更，不修改文件系统
router.post('/preview', async (req, res) => {
  try {
    const { changes } = req.body;

    if (!changes || !Array.isArray(changes)) {
      throw new ValidationError('Missing required field: changes (array)');
    }

    const preview = await SymlinkManager.previewChanges(changes);
    res.json({ success: true, data: preview });
  } catch (error) {
    sendError(res, error);
  }
});

// POST /api/apply/link - 链接技能到Agent
router.post('/link', async (req, res) => {
  try {
    const { skillName, targetAgentId } = req.body;

    if (!skillName || !targetAgentId) {
      throw new ValidationError('Missing required fields: skillName, targetAgentId');
    }

    const result = await SymlinkManager.linkSkillToAgent(skillName, targetAgentId);
    
    res.json({ success: true, data: result });
  } catch (error) {
    sendError(res, error);
  }
});

// POST /api/apply/unlink - 取消技能与Agent的链接
router.post('/unlink', async (req, res) => {
  try {
    const { skillName, agentId } = req.body;

    if (!skillName || !agentId) {
      throw new ValidationError('Missing required fields: skillName, agentId');
    }

    const result = await SymlinkManager.unlinkSkillFromAgent(skillName, agentId);
    
    res.json({ success: true, data: result });
  } catch (error) {
    sendError(res, error);
  }
});

// GET /api/apply/status/:skillName - 获取技能的链接状态
router.get('/status/:skillName', async (req, res) => {
  try {
    const status = await SymlinkManager.getSkillLinkStatus(req.params.skillName);
    res.json({ success: true, data: status });
  } catch (error) {
    sendError(res, error);
  }
});

module.exports = router;
