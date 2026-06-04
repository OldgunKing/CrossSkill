import React, { useState } from 'react';
import { useSkills } from './hooks/useSkills';
import { SkillCard } from './components/SkillCard';
import { AgentDropdown } from './components/AgentDropdown';
import { AddAgentModal } from './components/AddAgentModal';
import { AgentManager } from './components/AgentManager';
import { ChangePreview } from './components/ChangePreview';

export function App() {
  const {
    skills,
    agents,
    loading,
    error,
    setError,
    changes,
    addChange,
    removeChange,
    applyChanges,
    refreshData,
    addAgent,
    updateAgent,
    deleteAgent,
    scanForAgents
  } = useSkills();

  const [showAddAgentModal, setShowAddAgentModal] = useState(false);
  const [showAgentManager, setShowAgentManager] = useState(false);
  const [showChangePreview, setShowChangePreview] = useState(false);
  const [selectedAgents, setSelectedAgents] = useState<string[]>([]);

  const handleAgentToggle = (skillId: string, agentId: string, action: 'link' | 'unlink') => {
    const skill = skills.find(item => item.id === skillId);
    const currentLinked = Boolean(skill?.linkedAgents?.[agentId]?.exists);

    if ((action === 'link') === currentLinked) {
      removeChange({
        skillId,
        agentId,
        action: action === 'link' ? 'unlink' : 'link'
      });
      return;
    }

    addChange({ skillId, agentId, action });
  };

  const handleApplyChanges = async () => {
    await applyChanges();
    setShowChangePreview(false);
  };

  const handleAddAgent = async (agentData: { id: string; name: string; originalPath: string }) => {
    await addAgent(agentData);
  };

  const handleDeleteAgent = async (agentId: string) => {
    if (window.confirm(`Are you sure you want to delete agent "${agentId}"?`)) {
      await deleteAgent(agentId);
    }
  };

  const filteredSkills = selectedAgents.length > 0
    ? skills.filter(skill => selectedAgents.includes(skill.agent))
    : skills;

  return (
    <div className="app">
      <header className="app-header">
        <h1>CrossSkill</h1>
        <div className="header-actions">
          <button 
            className="manage-agents-button"
            onClick={() => setShowAgentManager(true)}
          >
            Manage Agents
          </button>
          <button 
            className="add-agent-button"
            onClick={() => setShowAddAgentModal(true)}
          >
            + Add Agent
          </button>
          
          {changes.length > 0 && (
            <button 
              className="preview-button"
              onClick={() => setShowChangePreview(true)}
            >
              Preview Changes ({changes.length})
            </button>
          )}
          
          <button 
            className="refresh-button"
            onClick={refreshData}
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>
      </header>

      <main className="app-main">
        {error && (
          <div className="error-banner">
            <span>{error}</span>
            <button onClick={() => window.location.reload()}>Retry</button>
          </div>
        )}

        <div className="filters">
          <div className="agent-filter">
            <label>Filter by Agent:</label>
            <AgentDropdown
              agents={agents}
              selectedAgents={selectedAgents}
              onAgentToggle={(agentId) => {
                setSelectedAgents(prev => 
                  prev.includes(agentId)
                    ? prev.filter(id => id !== agentId)
                    : [...prev, agentId]
                );
              }}
              placeholder="All Agents"
            />
          </div>
          
          <div className="skills-count">
            {filteredSkills.length} skill(s) found
          </div>
        </div>

        <div className="skills-grid">
          {loading && skills.length === 0 ? (
            <div className="loading">Loading skills...</div>
          ) : filteredSkills.length === 0 ? (
            <div className="no-skills">No skills found</div>
          ) : (
            filteredSkills.map(skill => (
              <SkillCard
                key={`${skill.agent}-${skill.id}`}
                skill={skill}
                agents={agents}
                changes={changes}
                onAgentToggle={handleAgentToggle}
              />
            ))
          )}
        </div>
      </main>

      <AddAgentModal
        isOpen={showAddAgentModal}
        onClose={() => setShowAddAgentModal(false)}
        onAdd={handleAddAgent}
        onScan={scanForAgents}
      />

      <AgentManager
        isOpen={showAgentManager}
        onClose={() => setShowAgentManager(false)}
        agents={agents}
        onUpdate={updateAgent}
        onDelete={deleteAgent}
      />

      <ChangePreview
        isOpen={showChangePreview}
        onClose={() => setShowChangePreview(false)}
        onApply={handleApplyChanges}
        changes={changes}
        skills={skills}
        agents={agents}
        loading={loading}
      />
    </div>
  );
}
