import { useState, useCallback } from 'react';
import type { FullAnalysis } from '@/types/analysis';

export type AgentName =
  | 'fetcher' | 'parser' | 'citationMapper' | 'fieldAnalyzer'
  | 'gapHunter' | 'githubGrounder' | 'noveltyScorer'
  | 'difficultyModeler' | 'buildPlanner' | 'repoSpecifier' | 'synthesizer';

export const AGENT_LABELS: Record<AgentName, string> = {
  fetcher: 'Fetcher',
  parser: 'Parser',
  citationMapper: 'Citation Mapper',
  fieldAnalyzer: 'Field Analyzer',
  gapHunter: 'Gap Hunter',
  githubGrounder: 'GitHub Grounder',
  noveltyScorer: 'Novelty Scorer',
  difficultyModeler: 'Difficulty Modeler',
  buildPlanner: 'Build Planner',
  repoSpecifier: 'Repo Specifier',
  synthesizer: 'Synthesizer',
};

export const AGENT_ORDER: AgentName[] = [
  'fetcher', 'parser', 'citationMapper', 'fieldAnalyzer',
  'gapHunter', 'githubGrounder', 'noveltyScorer',
  'difficultyModeler', 'buildPlanner', 'repoSpecifier', 'synthesizer',
];

export type AgentStatus = 'pending' | 'running' | 'done' | 'error' | 'skipped';

export interface AgentState {
  status: AgentStatus;
  result?: any;
  error?: string;
}

export interface AnalysisState {
  agents: Record<AgentName, AgentState>;
  isStreaming: boolean;
  fullAnalysis?: FullAnalysis;
  fatalError?: string;
}

const initialAgents = (): Record<AgentName, AgentState> => {
  const agents: any = {};
  AGENT_ORDER.forEach(name => { agents[name] = { status: 'pending' }; });
  return agents;
};

export function useAnalysisStream() {
  const [state, setState] = useState<AnalysisState>({
    agents: initialAgents(),
    isStreaming: false,
  });

  const startAnalysis = useCallback(async (paper: any, mode: 'fast' | 'deep' = 'fast') => {
    const agents = initialAgents();
    const skippedInFast: AgentName[] = [
      'citationMapper', 'fieldAnalyzer', 'githubGrounder', 
      'noveltyScorer', 'difficultyModeler', 'repoSpecifier'
    ];

    if (mode === 'fast') {
      skippedInFast.forEach(name => {
        agents[name] = { status: 'skipped' };
      });
    }

    setState({ agents, isStreaming: true });

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paper, mode, url: paper.paperId }),
      });

      if (!response.ok) throw new Error('Analysis request failed');

      const reader = response.body?.getReader();
      const decoder = new TextEncoder();
      if (!reader) throw new Error('ReadableStream not supported');

      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += new TextDecoder().decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const chunk = JSON.parse(line);
            
            switch (chunk.event) {
              case 'agent_start':
                setState(prev => ({
                  ...prev,
                  agents: {
                    ...prev.agents,
                    [chunk.agent]: { status: 'running' },
                  },
                }));
                break;

              case 'agent_done':
                setState(prev => ({
                  ...prev,
                  agents: {
                    ...prev.agents,
                    [chunk.agent]: { status: 'done', result: chunk.result },
                  },
                }));
                break;

              case 'agent_error':
                setState(prev => ({
                  ...prev,
                  agents: {
                    ...prev.agents,
                    [chunk.agent]: { status: 'error', error: chunk.error },
                  },
                }));
                break;

              case 'complete':
                setState(prev => ({
                  ...prev,
                  fullAnalysis: chunk.analysis,
                }));
                break;

              case 'fatal_error':
                setState(prev => ({
                  ...prev,
                  fatalError: chunk.error,
                }));
                break;
            }
          } catch (e) {
            console.error('Error parsing stream chunk:', e);
          }
        }
      }
    } catch (e: any) {
      setState(prev => ({ ...prev, fatalError: e.message }));
    } finally {
      setState(prev => ({ ...prev, isStreaming: false }));
    }
  }, []);

  const resetAnalysis = useCallback(() => {
    setState({ agents: initialAgents(), isStreaming: false });
  }, []);

  return { state, startAnalysis, resetAnalysis };
}
