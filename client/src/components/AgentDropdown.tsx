import React, { useState, useRef, useEffect } from 'react';
import { Agent } from '../types';

interface AgentDropdownProps {
  agents: Agent[];
  selectedAgents: string[];
  onAgentToggle: (agentId: string) => void;
  placeholder?: string;
}

export function AgentDropdown({ 
  agents, 
  selectedAgents, 
  onAgentToggle, 
  placeholder = "Select agents..." 
}: AgentDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const filteredAgents = agents.filter(agent =>
    agent.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectedAgentNames = agents
    .filter(agent => selectedAgents.includes(agent.id))
    .map(agent => agent.name)
    .join(', ');

  return (
    <div className="agent-dropdown" ref={dropdownRef}>
      <div 
        className="dropdown-header"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="selected-text">
          {selectedAgentNames || placeholder}
        </span>
        <span className={`dropdown-arrow ${isOpen ? 'open' : ''}`}>
          ▼
        </span>
      </div>
      
      {isOpen && (
        <div className="dropdown-menu">
          <input
            type="text"
            className="dropdown-search"
            placeholder="Search agents..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onClick={(e) => e.stopPropagation()}
          />
          
          <div className="dropdown-options">
            {filteredAgents.map(agent => (
              <label key={agent.id} className="dropdown-option">
                <input
                  type="checkbox"
                  checked={selectedAgents.includes(agent.id)}
                  onChange={() => onAgentToggle(agent.id)}
                  disabled={!agent.exists}
                />
                <span className="option-name">{agent.name}</span>
                <span className="option-count">
                  ({agent.skillCount} skills)
                </span>
                {!agent.exists && (
                  <span className="option-unavailable">⚠️</span>
                )}
              </label>
            ))}
            
            {filteredAgents.length === 0 && (
              <div className="no-results">No agents found</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
