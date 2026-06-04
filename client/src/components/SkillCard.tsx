import React from 'react';
import { Skill, Agent, Change } from '../types';

interface SkillCardProps {
  skill: Skill;
  agents: Agent[];
  changes: Change[];
  onAgentToggle: (skillId: string, agentId: string, action: 'link' | 'unlink') => void;
}

export function SkillCard({ skill, agents, changes, onAgentToggle }: SkillCardProps) {
  const getAgentStatus = (agentId: string) => {
    // 先检查是否有待处理的变更
    const change = changes.find(c => 
      c.skillId === skill.id && 
      c.agentId === agentId
    );
    
    if (change) {
      return change.action === 'link' ? 'linked' : 'unlinked';
    }
    
    // 检查 skill.linkedAgents 中的链接状态
    if (skill.linkedAgents && skill.linkedAgents[agentId]) {
      return skill.linkedAgents[agentId].exists ? 'linked' : 'unlinked';
    }
    
    // 回退到检查 skill.agent
    return skill.agent === agentId ? 'linked' : 'unlinked';
  };

  // 检查是否是原件（不是软链接）
  const isOriginal = (agentId: string) => {
    if (skill.linkedAgents && skill.linkedAgents[agentId]) {
      return skill.linkedAgents[agentId].exists && !skill.linkedAgents[agentId].isSymlink;
    }
    // 如果没有 linkedAgents 信息，检查是否是 skill 的原始 agent
    return skill.agent === agentId;
  };

  const handleAgentToggle = (agentId: string) => {
    const currentStatus = getAgentStatus(agentId);
    const newAction = currentStatus === 'linked' ? 'unlink' : 'link';
    
    // 如果是原件且尝试取消勾选，忽略操作
    if (newAction === 'unlink' && isOriginal(agentId)) {
      return;
    }
    
    onAgentToggle(skill.id, agentId, newAction);
  };

  return (
    <div className="skill-card">
      <div className="skill-header">
        <h3 className="skill-name">{skill.name}</h3>
        <span className="skill-agent">{skill.agentName}</span>
      </div>
      
      <p className="skill-description">
        {skill.description || 'No description available'}
      </p>
      
      <div className="skill-agents">
        <label className="agents-label">Available in:</label>
        <div className="agents-list">
          {agents.map(agent => (
            <label 
              key={agent.id} 
              className={`agent-checkbox ${isOriginal(agent.id) ? 'is-original' : ''}`}
            >
              <input
                type="checkbox"
                checked={getAgentStatus(agent.id) === 'linked'}
                onChange={() => handleAgentToggle(agent.id)}
                disabled={!agent.exists}
              />
              <span className="agent-name">{agent.name}</span>
              {isOriginal(agent.id) && getAgentStatus(agent.id) === 'linked' && (
                <span className="original-badge">原件</span>
              )}
              {!agent.exists && (
                <span className="agent-unavailable">(unavailable)</span>
              )}
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
