import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TopHud } from './components/TopHud';
import { VoxelWarRoom } from './components/VoxelWarRoom';
import { RightConsole } from './components/RightConsole';
import { ApiConfigModal } from './components/ApiConfigModal';
import { synthVoices } from './audio/synthVoices';
import { clearApiConfig, loadApiConfig, saveApiConfig } from './utils/storage';
import {
  INDIA_METROS,
  type AgentId,
  type AgentLiveStatus,
  type ApiConfig,
  type DebateMessage,
  type PitchDeck,
  type ResearchLogEntry,
  type RunPhase,
  type SSEEvent,
} from './types';

function makeIdleAgents(): Record<AgentId, AgentLiveStatus> {
  return {
    vex: { state: 'idle', blipText: '🔥 READY', punchline: 'Scanning trends...' },
    arjun: { state: 'idle', blipText: '📊 READY', punchline: 'Checking math...' },
    rohan: { state: 'idle', blipText: '💰 READY', punchline: 'Mapping channels...' },
  };
}

export default function App() {
  const [apiConfig, setApiConfig] = useState<ApiConfig | null>(null);
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [isFirstLaunch, setIsFirstLaunch] = useState(false);

  const [idea, setIdea] = useState('');
  const [selectedMetros, setSelectedMetros] = useState<string[]>([...INDIA_METROS]);

  const [runId, setRunId] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isDemoRun, setIsDemoRun] = useState(false);
  const [killBusy, setKillBusy] = useState(false);
  const [killFlashKey, setKillFlashKey] = useState(0);

  const [phase, setPhase] = useState<RunPhase>('idle');
  const [phaseLabel, setPhaseLabel] = useState('');
  const [phaseDetail, setPhaseDetail] = useState('');

  const [agents, setAgents] = useState<Record<AgentId, AgentLiveStatus>>(makeIdleAgents);
  const [messages, setMessages] = useState<DebateMessage[]>([]);
  const [researchLog, setResearchLog] = useState<ResearchLogEntry[]>([]);
  const [deck, setDeck] = useState<PitchDeck | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [selectedAgent, setSelectedAgent] = useState<AgentId | null>(null);
  const [activeTab, setActiveTab] = useState<'debate' | 'research' | 'deck'>('debate');
  const [sfxEnabled, setSfxEnabled] = useState(true);

  const sseRef = useRef<EventSource | null>(null);

  // Load saved API config from localStorage; auto-open modal on first launch
  useEffect(() => {
    const saved = loadApiConfig();
    if (saved) {
      setApiConfig(saved);
    } else {
      setIsFirstLaunch(true);
      setApiModalOpen(true);
    }
  }, []);

  // Cleanup SSE on unmount
  useEffect(() => {
    return () => {
      sseRef.current?.close();
    };
  }, []);

  const handleToggleSfx = () => {
    setSfxEnabled((prev) => {
      const next = !prev;
      synthVoices.setEnabled(next);
      return next;
    });
  };

  const handleToggleMetro = (metro: string) => {
    setSelectedMetros((prev) => {
      if (prev.includes(metro)) {
        const next = prev.filter((m) => m !== metro);
        return next.length === 0 ? [metro] : next;
      }
      return [...prev, metro];
    });
  };

  const closeStream = useCallback(() => {
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }
  }, []);

  const startRun = useCallback(
    async (demo: boolean) => {
      const trimmedIdea =
        idea.trim() ||
        (demo ? 'Protein-rich cold brew cans for Indian tech parks at ₹149–₹199' : '');
      if (!trimmedIdea) {
        setErrorBanner('Enter a startup idea before launching.');
        return;
      }
      if (!idea.trim() && demo) {
        setIdea(trimmedIdea);
      }

      if (!demo && (!apiConfig?.baseUrl || !apiConfig?.model)) {
        setApiModalOpen(true);
        return;
      }

      synthVoices.unlock();
      closeStream();
      setErrorBanner(null);
      setMessages([]);
      setResearchLog([]);
      setDeck(null);
      setAgents(makeIdleAgents());
      setPhase('research');
      setPhaseLabel('Launching War Room…');
      setPhaseDetail(demo ? 'Starting Demo Mode simulation' : 'Connecting to LLM & public web sandbox');
      setIsDemoRun(demo);
      setIsRunning(true);
      setKillBusy(false);
      setActiveTab('debate');

      try {
        const res = await fetch('/api/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            idea: trimmedIdea,
            metros: selectedMetros,
            demo,
            config: demo ? undefined : apiConfig,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.runId) {
          throw new Error(data.error || 'Failed to start war-room run.');
        }

        const newRunId = String(data.runId);
        setRunId(newRunId);

        const es = new EventSource(`/api/run/${encodeURIComponent(newRunId)}/stream`);
        sseRef.current = es;

        es.onmessage = (evt) => {
          try {
            const event = JSON.parse(evt.data) as SSEEvent;
            switch (event.type) {
              case 'phase':
                setPhase(event.phase);
                setPhaseLabel(event.label);
                setPhaseDetail(event.detail || '');
                break;

              case 'agent_state':
                setAgents((prev) => ({
                  ...prev,
                  [event.agentId]: {
                    ...prev[event.agentId],
                    state: event.state,
                    blipText: event.blipText,
                    punchline: event.punchline,
                  },
                }));
                if (event.state === 'speaking' || event.state === 'debating') {
                  synthVoices.playAgentChatter(event.agentId, event.state === 'debating' ? 'alert' : 'normal');
                } else if (event.state === 'researching') {
                  synthVoices.playAgentChatter(event.agentId, 'soft');
                } else if (event.state === 'approved') {
                  synthVoices.playApproval();
                }
                break;

              case 'research':
                setResearchLog((prev) => [...prev, event.entry]);
                break;

              case 'message':
                setMessages((prev) => [...prev, event.message]);
                break;

              case 'vote':
                setAgents((prev) => ({
                  ...prev,
                  [event.vote.agentId]: {
                    ...prev[event.vote.agentId],
                    vote: event.vote,
                  },
                }));
                break;

              case 'deck':
                setDeck(event.deck);
                setActiveTab('deck');
                synthVoices.playApproval();
                break;

              case 'error':
                setErrorBanner(event.message);
                break;

              case 'done':
                setIsRunning(false);
                setKillBusy(false);
                closeStream();
                break;
            }
          } catch {
            // ignore malformed event
          }
        };

        es.onerror = () => {
          // If server closed cleanly after done, isRunning is already false
          if (sseRef.current === es) {
            closeStream();
            setIsRunning(false);
            setKillBusy(false);
          }
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to launch war room.';
        setErrorBanner(msg);
        setPhase('error');
        setPhaseLabel('Launch Failed');
        setPhaseDetail(msg);
        setIsRunning(false);
      }
    },
    [idea, apiConfig, selectedMetros, closeStream]
  );

  const handleKillSwitch = async () => {
    if (!runId || !isRunning || killBusy) return;
    setKillBusy(true);
    setKillFlashKey((k) => k + 1);
    synthVoices.playKillSwitch();

    try {
      await fetch(`/api/run/${encodeURIComponent(runId)}/kill`, { method: 'POST' });
    } catch {
      // Fallback local abort visual
    } finally {
      closeStream();
      setIsRunning(false);
      setKillBusy(false);
      setPhase('stopped_by_ceo');
      setPhaseLabel('STOPPED BY CEO');
      setPhaseDetail('All active LLM calls & web scrapes aborted. Partial logs preserved.');
      setAgents({
        vex: { state: 'killed', blipText: 'HALTED', punchline: '[HALTED BY CEO]' },
        arjun: { state: 'killed', blipText: 'HALTED', punchline: '[HALTED BY CEO]' },
        rohan: { state: 'killed', blipText: 'HALTED', punchline: '[HALTED BY CEO]' },
      });
    }
  };

  const handleSendDirective = async (text: string) => {
    if (!runId || !isRunning) return;
    try {
      await fetch(`/api/run/${encodeURIComponent(runId)}/directive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#090e19] text-slate-100">
      <TopHud
        phase={phase}
        isRunning={isRunning}
        isDemoRun={isDemoRun}
        agents={agents}
        sfxEnabled={sfxEnabled}
        onToggleSfx={handleToggleSfx}
        apiConfigured={Boolean(apiConfig?.baseUrl && apiConfig?.model)}
        modelName={apiConfig?.model}
        onOpenApiConfig={() => {
          setIsFirstLaunch(false);
          setApiModalOpen(true);
        }}
        onKillSwitch={handleKillSwitch}
        killBusy={killBusy}
      />

      {/* Main Split Workspace (~62% Voxel Room / ~38% Console) */}
      <main className="grid min-h-0 flex-1 grid-cols-1 gap-3 p-3 md:grid-cols-[minmax(0,58fr)_minmax(0,42fr)] lg:grid-cols-[minmax(0,62fr)_minmax(0,38fr)]">
        <section className="no-print min-h-[340px] md:min-h-0">
          <VoxelWarRoom
            agents={agents}
            phase={phase}
            selectedAgent={selectedAgent}
            onSelectAgent={setSelectedAgent}
            killFlashKey={killFlashKey}
            activeMetros={selectedMetros}
          />
        </section>

        <section className="min-h-0">
          <RightConsole
            idea={idea}
            onIdeaChange={setIdea}
            selectedMetros={selectedMetros}
            onToggleMetro={handleToggleMetro}
            onSelectAllMetros={() => setSelectedMetros([...INDIA_METROS])}
            isRunning={isRunning}
            phase={phase}
            phaseLabel={phaseLabel}
            phaseDetail={phaseDetail}
            apiConfigured={Boolean(apiConfig?.baseUrl && apiConfig?.model)}
            onLaunchLive={() => startRun(false)}
            onLaunchDemo={() => startRun(true)}
            onOpenApiConfig={() => {
              setIsFirstLaunch(false);
              setApiModalOpen(true);
            }}
            onSendDirective={handleSendDirective}
            messages={messages}
            researchLog={researchLog}
            deck={deck}
            selectedAgentFilter={selectedAgent}
            onClearAgentFilter={() => setSelectedAgent(null)}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            errorBanner={errorBanner}
          />
        </section>
      </main>

      <ApiConfigModal
        open={apiModalOpen}
        initialConfig={apiConfig}
        isFirstLaunch={isFirstLaunch}
        onClose={() => setApiModalOpen(false)}
        onSave={(cfg) => {
          saveApiConfig(cfg);
          setApiConfig(cfg);
          setIsFirstLaunch(false);
        }}
        onClear={() => {
          clearApiConfig();
          setApiConfig(null);
        }}
        onEnterDemoMode={() => {
          setIsFirstLaunch(false);
        }}
      />
    </div>
  );
}
