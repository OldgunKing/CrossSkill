import React, { useState } from 'react';
import { Agent } from '../types';

interface AddAgentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (agentData: { id: string; name: string; originalPath: string }) => Promise<void>;
  onScan: () => Promise<Agent[]>;
}

export function AddAgentModal({ isOpen, onClose, onAdd, onScan }: AddAgentModalProps) {
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    originalPath: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [discoveredAgents, setDiscoveredAgents] = useState<Agent[]>([]);
  const [showScanResults, setShowScanResults] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.id || !formData.name || !formData.originalPath) {
      setError('All fields are required');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await onAdd(formData);
      setFormData({ id: '', name: '', originalPath: '' });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add agent');
    } finally {
      setLoading(false);
    }
  };

  const handleScan = async () => {
    try {
      setLoading(true);
      const agents = await onScan();
      setDiscoveredAgents(agents);
      setShowScanResults(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to scan for agents');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectDiscovered = (agent: Agent) => {
    setFormData({
      id: agent.name.toLowerCase().replace(/\s+/g, '-'),
      name: agent.name,
      originalPath: agent.originalPath || ''
    });
    setShowScanResults(false);
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>Add New Agent</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        
        <div className="modal-body">
          {error && (
            <div className="error-message">{error}</div>
          )}
          
          <div className="scan-section">
            <button 
              className="scan-button"
              onClick={handleScan}
              disabled={loading}
            >
              {loading ? 'Scanning...' : 'Auto-detect Agents'}
            </button>
            
            {showScanResults && discoveredAgents.length > 0 && (
              <div className="scan-results">
                <h4>Discovered Agents:</h4>
                {discoveredAgents.map((agent, index) => (
                  <div 
                    key={index} 
                    className="discovered-agent"
                    onClick={() => handleSelectDiscovered(agent)}
                  >
                    <span className="agent-name">{agent.name}</span>
                    <span className="agent-path">{agent.originalPath}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="agent-id">Agent ID:</label>
              <input
                id="agent-id"
                type="text"
                value={formData.id}
                onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                placeholder="e.g., opencode, reasonix"
                required
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="agent-name">Display Name:</label>
              <input
                id="agent-name"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., OpenCode, Reasonix"
                required
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="original-path">Original Skills Path:</label>
              <input
                id="original-path"
                type="text"
                value={formData.originalPath}
                onChange={(e) => setFormData({ ...formData, originalPath: e.target.value })}
                placeholder="e.g., C:\Users\username\.config\opencode\skills"
                required
              />
              <small className="form-help">The path where the agent stores its skills. A local copy will be created in E:\skills_house\</small>
            </div>
            
            <div className="modal-actions">
              <button 
                type="button" 
                className="cancel-button"
                onClick={onClose}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="submit-button"
                disabled={loading}
              >
                {loading ? 'Adding...' : 'Add Agent'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
