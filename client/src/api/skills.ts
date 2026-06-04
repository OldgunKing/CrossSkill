import { Skill, Agent, Change, ApiResponse } from '../types';

const API_BASE = '/api';

/**
 * 获取所有技能列表
 */
export async function fetchSkills(): Promise<Skill[]> {
  const response = await fetch(`${API_BASE}/skills`);
  const data: ApiResponse<Skill[]> = await response.json();
  
  if (!data.success) {
    throw new Error(data.error || 'Failed to fetch skills');
  }
  
  return data.data!;
}

/**
 * 获取单个技能详情
 */
export async function fetchSkillDetails(agentId: string, skillId: string): Promise<Skill> {
  const response = await fetch(`${API_BASE}/skills/${agentId}/${skillId}`);
  const data: ApiResponse<Skill> = await response.json();
  
  if (!data.success) {
    throw new Error(data.error || 'Failed to fetch skill details');
  }
  
  return data.data!;
}

/**
 * 获取所有Agent列表
 */
export async function fetchAgents(): Promise<Agent[]> {
  const response = await fetch(`${API_BASE}/agents`);
  const data: ApiResponse<Agent[]> = await response.json();
  
  if (!data.success) {
    throw new Error(data.error || 'Failed to fetch agents');
  }
  
  return data.data!;
}

/**
 * 获取单个Agent详情
 */
export async function fetchAgentDetails(agentId: string): Promise<Agent> {
  const response = await fetch(`${API_BASE}/agents/${agentId}`);
  const data: ApiResponse<Agent> = await response.json();
  
  if (!data.success) {
    throw new Error(data.error || 'Failed to fetch agent details');
  }
  
  return data.data!;
}

/**
 * 添加新Agent
 */
export async function addAgent(agentData: { id: string; name: string; originalPath: string }): Promise<Agent> {
  const response = await fetch(`${API_BASE}/agents`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(agentData),
  });
  const data: ApiResponse<Agent> = await response.json();
  
  if (!data.success) {
    throw new Error(data.error || 'Failed to add agent');
  }
  
  return data.data!;
}

/**
 * 更新Agent
 */
export async function updateAgent(agentId: string, updates: Partial<Agent>): Promise<Agent> {
  const response = await fetch(`${API_BASE}/agents/${agentId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(updates),
  });
  const data: ApiResponse<Agent> = await response.json();
  
  if (!data.success) {
    throw new Error(data.error || 'Failed to update agent');
  }
  
  return data.data!;
}

/**
 * 删除Agent
 */
export async function deleteAgent(agentId: string, deleteDirectory: boolean = false): Promise<void> {
  const response = await fetch(`${API_BASE}/agents/${agentId}?deleteDirectory=${deleteDirectory}`, {
    method: 'DELETE',
  });
  const data: ApiResponse<void> = await response.json();
  
  if (!data.success) {
    throw new Error(data.error || 'Failed to delete agent');
  }
}

/**
 * 扫描已知路径，自动发现Agent
 */
export async function scanForAgents(): Promise<Agent[]> {
  const response = await fetch(`${API_BASE}/agents/scan`);
  const data: ApiResponse<Agent[]> = await response.json();
  
  if (!data.success) {
    throw new Error(data.error || 'Failed to scan for agents');
  }
  
  return data.data!;
}

/**
 * 应用变更（创建或删除软链接）
 */
export async function applyChanges(changes: Change[]): Promise<any[]> {
  const response = await fetch(`${API_BASE}/apply`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ changes }),
  });
  const data: ApiResponse<any[]> = await response.json();
  
  if (!data.success) {
    throw new Error(data.error || 'Failed to apply changes');
  }
  
  return data.data!;
}

/**
 * 预览变更，不修改文件系统
 */
export async function previewChanges(changes: Change[]): Promise<any> {
  const response = await fetch(`${API_BASE}/apply/preview`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ changes }),
  });
  const data: ApiResponse<any> = await response.json();

  if (!data.success) {
    throw new Error(data.error || 'Failed to preview changes');
  }

  return data.data!;
}

/**
 * 链接技能到Agent
 */
export async function linkSkillToAgent(skillName: string, targetAgentId: string): Promise<any> {
  const response = await fetch(`${API_BASE}/apply/link`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ skillName, targetAgentId }),
  });
  const data: ApiResponse<any> = await response.json();
  
  if (!data.success) {
    throw new Error(data.error || 'Failed to link skill to agent');
  }
  
  return data.data!;
}

/**
 * 取消技能与Agent的链接
 */
export async function unlinkSkillFromAgent(skillName: string, agentId: string): Promise<any> {
  const response = await fetch(`${API_BASE}/apply/unlink`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ skillName, agentId }),
  });
  const data: ApiResponse<any> = await response.json();
  
  if (!data.success) {
    throw new Error(data.error || 'Failed to unlink skill from agent');
  }
  
  return data.data!;
}

/**
 * 获取技能的链接状态
 */
export async function getSkillLinkStatus(skillName: string): Promise<Record<string, any>> {
  const response = await fetch(`${API_BASE}/apply/status/${skillName}`);
  const data: ApiResponse<Record<string, any>> = await response.json();
  
  if (!data.success) {
    throw new Error(data.error || 'Failed to get skill link status');
  }
  
  return data.data!;
}
