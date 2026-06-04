import { useState, useEffect, useCallback } from 'react';
import { Skill, Agent, Change } from '../types';
import * as api from '../api/skills';

interface UseSkillsReturn {
  skills: Skill[];
  agents: Agent[];
  loading: boolean;
  error: string | null;
  setError: (error: string | null) => void;
  changes: Change[];
  addChange: (change: Change) => void;
  removeChange: (change: Change) => void;
  clearChanges: () => void;
  applyChanges: () => Promise<void>;
  refreshData: () => Promise<void>;
  addAgent: (agentData: { id: string; name: string; originalPath: string }) => Promise<void>;
  updateAgent: (agentId: string, updates: Partial<Agent>) => Promise<void>;
  deleteAgent: (agentId: string, deleteDirectory?: boolean) => Promise<void>;
  scanForAgents: () => Promise<Agent[]>;
}

export function useSkills(): UseSkillsReturn {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [changes, setChanges] = useState<Change[]>([]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [skillsData, agentsData] = await Promise.all([
        api.fetchSkills(),
        api.fetchAgents()
      ]);
      
      setSkills(skillsData);
      setAgents(agentsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const addChange = useCallback((change: Change) => {
    setChanges(prev => {
      // 检查是否已存在相同的变更
      const exists = prev.some(c => 
        c.skillId === change.skillId && 
        c.agentId === change.agentId && 
        c.action === change.action
      );
      
      if (exists) {
        return prev;
      }
      
      return [...prev, change];
    });
  }, []);

  const removeChange = useCallback((change: Change) => {
    setChanges(prev => prev.filter(c => 
      !(c.skillId === change.skillId && 
        c.agentId === change.agentId && 
        c.action === change.action)
    ));
  }, []);

  const clearChanges = useCallback(() => {
    setChanges([]);
  }, []);

  const applyChanges = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      await api.applyChanges(changes);
      
      // 清空变更列表
      setChanges([]);
      
      // 重新获取数据
      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply changes');
    } finally {
      setLoading(false);
    }
  }, [changes, fetchData]);

  const refreshData = useCallback(async () => {
    await fetchData();
  }, [fetchData]);

  const addAgent = useCallback(async (agentData: { id: string; name: string; originalPath: string }) => {
    try {
      setLoading(true);
      setError(null);
      
      await api.addAgent(agentData);
      
      // 重新获取数据
      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add agent');
    } finally {
      setLoading(false);
    }
  }, [fetchData]);

  const updateAgent = useCallback(async (agentId: string, updates: Partial<Agent>) => {
    try {
      setLoading(true);
      setError(null);
      
      await api.updateAgent(agentId, updates);
      
      // 重新获取数据
      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update agent');
    } finally {
      setLoading(false);
    }
  }, [fetchData]);

  const deleteAgent = useCallback(async (agentId: string, deleteDirectory: boolean = false) => {
    try {
      setLoading(true);
      setError(null);
      
      await api.deleteAgent(agentId, deleteDirectory);
      
      // 重新获取数据
      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete agent');
    } finally {
      setLoading(false);
    }
  }, [fetchData]);

  const scanForAgents = useCallback(async () => {
    try {
      const discoveredAgents = await api.scanForAgents();
      return discoveredAgents;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to scan for agents');
      return [];
    }
  }, []);

  return {
    skills,
    agents,
    loading,
    error,
    setError,
    changes,
    addChange,
    removeChange,
    clearChanges,
    applyChanges,
    refreshData,
    addAgent,
    updateAgent,
    deleteAgent,
    scanForAgents
  };
}
