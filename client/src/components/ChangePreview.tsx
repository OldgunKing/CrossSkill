import React, { useEffect, useState } from 'react';
import { Change, Skill, Agent } from '../types';
import * as api from '../api/skills';

interface ChangePreviewProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: () => Promise<void>;
  changes: Change[];
  skills: Skill[];
  agents: Agent[];
  loading: boolean;
}

export function ChangePreview({ 
  isOpen, 
  onClose, 
  onApply, 
  changes, 
  skills, 
  agents, 
  loading 
}: ChangePreviewProps) {
  const [preview, setPreview] = useState<any>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || changes.length === 0) {
      setPreview(null);
      setPreviewError(null);
      return;
    }

    let cancelled = false;
    setPreviewLoading(true);
    setPreviewError(null);

    api.previewChanges(changes)
      .then(data => {
        if (!cancelled) setPreview(data);
      })
      .catch(error => {
        if (!cancelled) setPreviewError(error instanceof Error ? error.message : 'Failed to preview changes');
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, changes]);

  if (!isOpen) return null;

  const getSkillName = (skillId: string) => {
    const skill = skills.find(s => s.id === skillId);
    return skill?.name || skillId;
  };

  const getAgentName = (agentId: string) => {
    const agent = agents.find(a => a.id === agentId);
    return agent?.name || agentId;
  };

  const handleApply = async () => {
    await onApply();
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content change-preview-modal">
        <div className="modal-header">
          <h2>Preview Changes</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        
        <div className="modal-body">
          {changes.length === 0 ? (
            <div className="no-changes">
              <p>No changes to apply.</p>
            </div>
          ) : (
            <>
              <div className="changes-summary">
                <p>{changes.length} change(s) will be applied:</p>
                {previewLoading && <p>Checking file operations...</p>}
                {previewError && <p className="preview-error">{previewError}</p>}
                {preview && !preview.valid && (
                  <p className="preview-error">Some changes are unsafe and will not be applied.</p>
                )}
              </div>
              
              <div className="changes-list">
                {changes.map((change, index) => (
                  <div key={index} className={`change-item ${change.action}`}>
                    <div className="change-icon">
                      {change.action === 'link' ? '🔗' : '🔓'}
                    </div>
                    
                    <div className="change-details">
                      <div className="change-skill">
                        <strong>{getSkillName(change.skillId)}</strong>
                      </div>
                      
                      <div className="change-action">
                        {change.action === 'link' ? (
                          <span>
                            Link to <strong>{getAgentName(change.agentId)}</strong>
                          </span>
                        ) : (
                          <span>
                            Unlink from <strong>{getAgentName(change.agentId)}</strong>
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <div className="change-status">
                      {change.action === 'link' ? 'Link' : 'Unlink'}
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="modal-actions">
                <button 
                  className="cancel-button"
                  onClick={onClose}
                  disabled={loading}
                >
                  Cancel
                </button>
                <button 
                  className="apply-button"
                  onClick={handleApply}
                  disabled={loading || previewLoading || (preview && !preview.valid)}
                >
                  {loading ? 'Applying...' : 'Apply Changes'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
