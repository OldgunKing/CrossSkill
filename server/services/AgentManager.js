const fs = require('fs-extra');
const path = require('path');
const config = require('../config').loadSync();
const { logOperation } = require('../utils/auditLogger');
const { NotFoundError, ValidationError } = require('../utils/errors');
const { ensureManagedPath, validateAgentId } = require('../utils/pathSafety');

class AgentManager {
  /**
   * 获取所有Agent列表
   * @returns {Promise<Array>} - Agent列表
   */
  static async getAllAgents() {
    const agents = [];
    
    for (const agent of config.knownAgents) {
      ensureManagedPath(agent.skillsPath, `Agent '${agent.id}' skills path`);
      const exists = await fs.pathExists(agent.skillsPath);
      const skillCount = exists ? (await fs.readdir(agent.skillsPath)).length : 0;
      
      agents.push({
        id: agent.id,
        name: agent.name,
        skillsPath: agent.skillsPath,
        originalPath: agent.originalPath || null,
        isShared: agent.isShared || false,
        exists: exists,
        skillCount: skillCount
      });
    }
    
    return agents;
  }

  /**
   * 获取单个Agent详情
   * @param {string} agentId - Agent ID
   * @returns {Promise<object|null>} - Agent详情
   */
  static async getAgent(agentId) {
    validateAgentId(agentId);
    const agent = config.knownAgents.find(a => a.id === agentId);
    
    if (!agent) {
      return null;
    }
    
    ensureManagedPath(agent.skillsPath, `Agent '${agent.id}' skills path`);
    const exists = await fs.pathExists(agent.skillsPath);
    const skills = exists ? await fs.readdir(agent.skillsPath) : [];
    
    return {
      ...agent,
      exists: exists,
      skills: skills
    };
  }

  /**
   * 添加新Agent
   * @param {object} agentData - Agent数据
   * @returns {Promise<object>} - 添加的Agent
   */
  static async addAgent(agentData) {
    const { id, name, originalPath } = agentData;
    
    // 验证必填字段
    if (!id || !name || !originalPath) {
      throw new ValidationError('Missing required fields: id, name, originalPath');
    }
    validateAgentId(id);
    
    // 检查ID是否已存在
    if (config.knownAgents.find(a => a.id === id)) {
      throw new ValidationError(`Agent with id '${id}' already exists`);
    }
    
    // 本地路径在配置的 skillsBasePath 下，避免写死个人机器路径。
    const skillsPath = ensureManagedPath(path.join(config.skillsBasePath, id), 'New agent skills path');
    
    // 创建本地目录
    await fs.ensureDir(skillsPath);
    
    // 如果原始路径存在，移动内容到本地目录，然后创建软链接
    if (await fs.pathExists(originalPath)) {
      // 检查原始路径是否已经是软链接
      const stat = await fs.lstat(originalPath);
      
      if (!stat.isSymbolicLink()) {
        // 原始路径是真实目录
        // 1. 移动所有内容到本地目录
        const entries = await fs.readdir(originalPath);
        for (const entry of entries) {
          const srcPath = path.join(originalPath, entry);
          const destPath = path.join(skillsPath, entry);
          
          // 移动文件/目录到本地
          if (!await fs.pathExists(destPath)) {
            await fs.move(srcPath, destPath);
          }
        }
        
        // 2. 删除原始目录（现在应该是空的）
        await fs.remove(originalPath);
        
        // 3. 创建软链接从原始路径指向本地目录
        await fs.symlink(skillsPath, originalPath, 'junction');
      } else {
        // 原始路径已经是软链接
        // 获取软链接指向的目标
        const linkTarget = await fs.readlink(originalPath);
        
        // 如果指向的不是本地目录，需要更新
        if (linkTarget !== skillsPath) {
          // 移动旧目标的内容到本地目录
          if (await fs.pathExists(linkTarget)) {
            const entries = await fs.readdir(linkTarget);
            for (const entry of entries) {
              const srcPath = path.join(linkTarget, entry);
              const destPath = path.join(skillsPath, entry);
              if (!await fs.pathExists(destPath)) {
                await fs.move(srcPath, destPath);
              }
            }
            // 删除旧目标
            await fs.remove(linkTarget);
          }
          
          // 更新软链接指向本地目录
          await fs.unlink(originalPath);
          await fs.symlink(skillsPath, originalPath, 'junction');
        }
      }
    } else {
      // 原始路径不存在，创建它并链接到本地目录
      // 确保父目录存在
      const parentDir = path.dirname(originalPath);
      await fs.ensureDir(parentDir);
      
      // 创建软链接从原始路径指向本地目录
      await fs.symlink(skillsPath, originalPath, 'junction');
    }
    
    // 添加到配置
    const newAgent = { 
      id, 
      name, 
      skillsPath,
      originalPath 
    };
    config.knownAgents.push(newAgent);
    
    // 保存配置
    await this.saveConfig();
    await logOperation({
      operation: 'add-agent',
      agentId: id,
      success: true,
      skillsPath,
      originalPath
    });
    
    return newAgent;
  }

  /**
   * 更新Agent
   * @param {string} agentId - Agent ID
   * @param {object} updates - 更新数据
   * @returns {Promise<object>} - 更新后的Agent
   */
  static async updateAgent(agentId, updates) {
    validateAgentId(agentId);
    const agentIndex = config.knownAgents.findIndex(a => a.id === agentId);
    
    if (agentIndex === -1) {
      throw new NotFoundError(`Agent '${agentId}' not found`);
    }
    
    const agent = config.knownAgents[agentIndex];
    
    // 不允许修改 shared agent
    if (agent.isShared) {
      throw new ValidationError('Cannot modify shared agent');
    }
    
    // 更新字段
    if (updates.name) agent.name = updates.name;
    
    // 保存配置
    await this.saveConfig();
    await logOperation({
      operation: 'update-agent',
      agentId,
      success: true,
      updates
    });
    
    return agent;
  }

  /**
   * 删除Agent
   * @param {string} agentId - Agent ID
   * @param {boolean} deleteDirectory - 是否删除技能目录
   * @returns {Promise<boolean>} - 是否成功
   */
  static async deleteAgent(agentId, deleteDirectory = false) {
    validateAgentId(agentId);
    const agentIndex = config.knownAgents.findIndex(a => a.id === agentId);
    
    if (agentIndex === -1) {
      throw new NotFoundError(`Agent '${agentId}' not found`);
    }
    
    const agent = config.knownAgents[agentIndex];
    
    // 不允许删除 shared agent
    if (agent.isShared) {
      throw new ValidationError('Cannot delete shared agent');
    }
    
    // 如果需要，删除本地技能目录
    if (deleteDirectory && await fs.pathExists(agent.skillsPath)) {
      ensureManagedPath(agent.skillsPath, `Agent '${agentId}' skills path`);
      await fs.remove(agent.skillsPath);
    }
    
    // 从配置中移除
    config.knownAgents.splice(agentIndex, 1);
    
    // 保存配置
    await this.saveConfig();
    await logOperation({
      operation: 'delete-agent',
      agentId,
      success: true,
      deleteDirectory
    });
    
    return true;
  }

  /**
   * 保存配置到文件
   */
  static async saveConfig() {
    const configPath = path.join(__dirname, '../config.json');
    await fs.writeJson(configPath, config, { spaces: 2 });
  }

  /**
   * 扫描已知路径，自动发现Agent
   * @returns {Promise<Array>} - 发现的Agent列表
   */
  static async scanForAgents() {
    const userProfile = process.env.USERPROFILE || '';
    const knownPaths = [
      { name: 'OpenCode', path: path.join(userProfile, '.config', 'opencode', 'skills') },
      { name: 'Reasonix', path: path.join(userProfile, '.reasonix', 'skills') },
      { name: 'Oh My Pi', path: path.join(userProfile, '.omp', 'skills') }
    ];
    
    const discoveredAgents = [];
    
    for (const { name, path: skillsPath } of knownPaths) {
      if (await fs.pathExists(skillsPath)) {
        // 检查是否已经在配置中
        const exists = config.knownAgents.some(a => a.originalPath === skillsPath);
        
        if (!exists) {
          discoveredAgents.push({
            name: name,
            originalPath: skillsPath,
            exists: true
          });
        }
      }
    }
    
    return discoveredAgents;
  }
}

module.exports = AgentManager;
