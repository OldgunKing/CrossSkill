const express = require('express');
const router = express.Router();
const AgentManager = require('../services/AgentManager');
const { NotFoundError, sendError } = require('../utils/errors');

// GET /api/agents - 获取所有agent列表
router.get('/', async (req, res) => {
  try {
    const agents = await AgentManager.getAllAgents();
    res.json({ success: true, data: agents });
  } catch (error) {
    sendError(res, error);
  }
});

// GET /api/agents/scan - 扫描已知路径，自动发现Agent
router.get('/scan', async (req, res) => {
  try {
    const discoveredAgents = await AgentManager.scanForAgents();
    res.json({ success: true, data: discoveredAgents });
  } catch (error) {
    sendError(res, error);
  }
});

// GET /api/agents/:id - 获取单个agent详情
router.get('/:id', async (req, res) => {
  try {
    const agent = await AgentManager.getAgent(req.params.id);
    if (!agent) {
      throw new NotFoundError('Agent not found');
    }
    res.json({ success: true, data: agent });
  } catch (error) {
    sendError(res, error);
  }
});

// POST /api/agents - 添加新agent
router.post('/', async (req, res) => {
  try {
    const { id, name, originalPath } = req.body;
    const newAgent = await AgentManager.addAgent({ id, name, originalPath });
    res.status(201).json({ success: true, data: newAgent });
  } catch (error) {
    sendError(res, error);
  }
});

// PUT /api/agents/:id - 更新agent
router.put('/:id', async (req, res) => {
  try {
    const updatedAgent = await AgentManager.updateAgent(req.params.id, req.body);
    res.json({ success: true, data: updatedAgent });
  } catch (error) {
    sendError(res, error);
  }
});

// DELETE /api/agents/:id - 删除agent
router.delete('/:id', async (req, res) => {
  try {
    const { deleteDirectory } = req.query;
    await AgentManager.deleteAgent(req.params.id, deleteDirectory === 'true');
    res.json({ success: true, message: 'Agent deleted successfully' });
  } catch (error) {
    sendError(res, error);
  }
});

module.exports = router;
