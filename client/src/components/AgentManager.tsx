import React, { useState } from 'react';
import { Agent } from '../types';

interface AgentManagerProps {
  isOpen: boolean;
  onClose: () => void;
  agents: Agent[];
  onUpdate: (agentId: string, updates: Partial<Agent>) => Promise<void>;
  onDelete: (agentId: string, deleteDirectory: boolean) => Promise<void>;
}

export function AgentManager({ isOpen, onClose, agents, onUpdate, onDelete }: AgentManagerProps) {
  const [editingAgent, setEditingAgent] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleStartEdit = (agent: Agent) => {
    setEditingAgent(agent.id);
    setEditName(agent.name);
    setError(null);
  };

  const handleCancelEdit = () => {
    setEditingAgent(null);
    setEditName('');
    setError(null);
  };

  const handleSaveEdit = async (agentId: string) => {
    if (!editName.trim()) {
      setError('Agent name cannot be empty');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await onUpdate(agentId, { name: editName.trim() });
      setEditingAgent(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update agent');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (agentId: string, agentName: string) => {
    if (!window.confirm(`Are you sure you want to delete agent "${agentName}"?\n\nNote: This will NOT delete the skills directory, only remove the agent from the list.`)) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await onDelete(agentId, false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete agent');
    } finally {
      setLoading(false);
    }
  };

  // 过滤掉 shared agent
  const manageableAgents = agents.filter(a => !a.isShared);

  return (
    <div className="modal-overlay">
      <div className="modal-content agent-manager-modal">
        <div className="modal-header">
          <h2>Manage Agents</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        
        <div className="modal-body">
          {error && (
            <div className="error-message">{error}</div>
          )}
          
          <div className="agents-list-manager">
            {manageableAgents.length === 0 ? (
              <div className="no-agents">No agents to manage</div>
            ) : (
              manageableAgents.map(agent => (
                <div key={agent.id} className="agent-item">
                  {editingAgent === agent.id ? (
                    <div className="agent-edit-form">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="Agent name"
                        disabled={loading}
                      />
                      <div className="edit-actions">
                        <button 
                          className="save-button"
                          onClick={() => handleSaveEdit(agent.id)}
                          disabled={loading}
                        >
                          {loading ? 'Saving...' : 'Save'}
                        </button>
                        <button 
                          className="cancel-button"
                          onClick={handleCancelEdit}
                          disabled={loading}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="agent-info">
                      <div className="agent-details">
                        <span className="agent-name">{agent.name}</span>
                        <span className="agent-id">({agent.id})</span>
                        <span className="agent-count">{agent.skillCount} skills</span>
                        {!agent.exists && (
                          <span className="agent-missing">⚠️ Directory missing</span>
                        )}
                      </div>
                      <div className="agent-actions">
                        <button 
                          className="edit-button"
                          onClick={() => handleStartEdit(agent)}
                          disabled={loading}
                        >
                          Edit
                        </button>
                        <button 
                          className="delete-button"
                          onClick={() => handleDelete(agent.id, agent.name)}
                          disabled={loading}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                  {agent.originalPath && (
                    <div className="agent-path">
                      <span className="path-label">Original:</span>
                      <span className="path-value">{agent.originalPath}</span>
                    </div>
                  )}
                  <div className="agent-path">
                    <span className="path-label">Local:</span>
                    <span className="path-value">{agent.skillsPath}</span>
                  </div>
                </div>
              ))
            )}
          </div>
          
          <div className="modal-actions">
            <button className="close-button" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
