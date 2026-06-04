const fs = require('fs-extra');
const path = require('path');

class SkillScanner {
  /**
   * 解析SKILL.md文件，提取frontmatter中的description
   * @param {string} skillPath - 技能目录路径
   * @returns {Promise<object>} - 解析后的技能数据
   */
  static async parseSkillMd(skillPath) {
    const skillMdPath = path.join(skillPath, 'SKILL.md');
    
    if (!await fs.pathExists(skillMdPath)) {
      return null;
    }

    try {
      const content = await fs.readFile(skillMdPath, 'utf-8');
      return this.extractFrontmatter(content);
    } catch (error) {
      console.error(`Error reading SKILL.md at ${skillMdPath}:`, error);
      return null;
    }
  }

  /**
   * 解析.md文件，提取frontmatter
   * @param {string} filePath - .md文件路径
   * @returns {Promise<object>} - 解析后的数据
   */
  static async parseMdFile(filePath) {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      return this.extractFrontmatter(content);
    } catch (error) {
      console.error(`Error reading md file at ${filePath}:`, error);
      return null;
    }
  }

  /**
   * 从SKILL.md内容中提取frontmatter
   * @param {string} content - SKILL.md文件内容
   * @returns {object} - 提取的frontmatter数据
   */
  static extractFrontmatter(content) {
    const frontmatterRegex = /^---\s*\n([\s\S]*?)\n---\s*\n/;
    const match = content.match(frontmatterRegex);

    if (!match) {
      return {};
    }

    const frontmatterStr = match[1];
    const result = {};

    // 简单的YAML解析（支持基本的key: value格式）
    const lines = frontmatterStr.split('\n');
    for (const line of lines) {
      const colonIndex = line.indexOf(':');
      if (colonIndex > 0) {
        const key = line.substring(0, colonIndex).trim();
        let value = line.substring(colonIndex + 1).trim();
        
        // 移除引号
        if ((value.startsWith('"') && value.endsWith('"')) || 
            (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1);
        }
        
        result[key] = value;
      }
    }

    return result;
  }

  /**
   * 检查路径是否为软链接
   * @param {string} pathToCheck - 要检查的路径
   * @returns {Promise<boolean>} - 是否为软链接
   */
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

  /**
   * 获取指定skill在所有agent中的链接状态
   * @param {string} skillName - 技能名称
   * @param {Array} knownAgents - 已知Agent配置列表
   * @returns {Promise<object>} - 链接状态 {agentId: {exists, isSymlink, isSource}}
   */
  static async getSkillLinkStatus(skillName, knownAgents) {
    const status = {};

    for (const agent of knownAgents) {
      const skillPath = path.join(agent.skillsPath, skillName);
      const exists = await fs.pathExists(skillPath);
      const isSymlink = exists ? await this.isSymlink(skillPath) : false;
      
      status[agent.id] = {
        exists: exists,
        isSymlink: isSymlink
      };
    }

    return status;
  }

  /**
   * 扫描指定Agent目录下的所有技能
   * @param {string} agentPath - Agent技能目录路径
   * @returns {Promise<Array>} - 技能列表
   */
  static async scanAgentSkills(agentPath) {
    const skills = [];

    if (!await fs.pathExists(agentPath)) {
      return skills;
    }

    try {
      const entries = await fs.readdir(agentPath);
      
      for (const entry of entries) {
        const entryPath = path.join(agentPath, entry);
        const stat = await fs.lstat(entryPath);
        
        if (stat.isDirectory()) {
          // 文件夹类型的 skill
          const skillData = await this.parseSkillMd(entryPath);
          
          skills.push({
            id: entry,
            name: skillData?.name || entry,
            description: skillData?.description || '',
            path: entryPath,
            type: 'directory',
            hasSkillMd: !!skillData
          });
        } else if (stat.isFile() && entry.endsWith('.md') && entry !== 'SKILL.md') {
          // .md 文件类型的 skill
          const skillData = await this.parseMdFile(entryPath);
          const skillId = entry.replace('.md', '');
          
          skills.push({
            id: skillId,
            name: skillData?.name || skillId,
            description: skillData?.description || '',
            path: entryPath,
            type: 'file',
            hasSkillMd: false
          });
        }
      }
    } catch (error) {
      console.error(`Error scanning agent skills at ${agentPath}:`, error);
    }

    return skills;
  }

  /**
   * 扫描所有已知Agent的技能，并返回每个skill在所有agent中的链接状态
   * @param {Array} knownAgents - 已知Agent配置列表
   * @returns {Promise<object>} - 按Agent分组的技能数据
   */
  static async scanAllAgents(knownAgents) {
    const result = {};
    const allSkillNames = new Set();

    // 第一遍：收集所有唯一的skill名称
    for (const agent of knownAgents) {
      const skills = await this.scanAgentSkills(agent.skillsPath);
      for (const skill of skills) {
        allSkillNames.add(skill.id);
      }
    }

    // 第二遍：为每个skill获取在所有agent中的链接状态
    const skillLinkStatuses = {};
    for (const skillName of allSkillNames) {
      skillLinkStatuses[skillName] = await this.getSkillLinkStatus(skillName, knownAgents);
    }

    // 第三遍：构建结果
    for (const agent of knownAgents) {
      const skills = await this.scanAgentSkills(agent.skillsPath);
      
      result[agent.id] = {
        agent: agent,
        skills: skills.map(skill => ({
          ...skill,
          linkedAgents: skillLinkStatuses[skill.id] || {}
        }))
      };
    }

    return result;
  }

  /**
   * 获取技能的详细信息
   * @param {string} skillPath - 技能目录路径
   * @returns {Promise<object>} - 技能详细信息
   */
  static async getSkillDetails(skillPath) {
    const skillData = await this.parseSkillMd(skillPath);
    const files = await fs.readdir(skillPath);
    
    return {
      ...skillData,
      files: files,
      path: skillPath
    };
  }
}

module.exports = SkillScanner;
