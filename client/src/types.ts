export interface Skill {
  id: string;
  name: string;
  description: string;
  path: string;
  agent: string;
  agentName: string;
  hasSkillMd: boolean;
  files?: string[];
  linkedAgents?: Record<string, { exists: boolean; isSymlink: boolean; isOriginal?: boolean }>;
}

export interface Agent {
  id: string;
  name: string;
  skillsPath: string;
  originalPath?: string;
  isShared?: boolean;
  exists: boolean;
  skillCount: number;
  skills?: string[];
}

export interface Change {
  skillId: string;
  agentId: string;
  action: 'link' | 'unlink';
  sourceAgentId?: string;
  targetAgentId?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface SkillLinkStatus {
  exists: boolean;
  isSymlink: boolean;
  isOriginal?: boolean;
  target: string | null;
}
