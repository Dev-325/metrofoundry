import React from 'react';
import { Volume2, VolumeX, Settings2, OctagonAlert, CheckCircle2, AlertTriangle, Loader2, Boxes } from 'lucide-react';
import { AGENT_META, type AgentId, type AgentLiveStatus, type RunPhase } from '../types';

interface TopHudProps {
  phase: RunPhase;
  isRunning: boolean;
  isDemoRun: boolean;
  agents: Record<AgentId, AgentLiveStatus>;
  sfxEnabled: boolean;
  onToggleSfx: () => void;
  apiConfigured: boolean;
  modelName?: string;
  onOpenApiConfig: () => void;
  onKillSwitch: () => void;
  killBusy: boolean;
}

const PHASE_STEPS: { id: RunPhase; label: string; num: string }[] = [
  { id: 'research', label: 'Research', num: '1' },
  { id: 'debate', label: 'Debate', num: '2' },
  { id: 'approval', label: 'Approvals', num: '3' },
  { id: 'pitch', label: '6-Slide Pitch', num: '4' },
];

function getStepStatus(stepId: RunPhase, current: RunPhase): 'done' | 'active' | 'pending' | 'killed' {
  const order: RunPhase[] = ['research', 'debate', 'approval', 'pitch'];
  if (current === 'completed') return 'done';
  if (current === 'stopped_by_ceo') return 'killed';
  if (current === 'idle' || current === 'error') return 'pending';
  const curIdx = order.indexOf(current);
  const stepIdx = order.indexOf(stepId);
  if (stepIdx < curIdx) return 'done';
  if (stepIdx === curIdx) return 'active';
  return 'pending';
}

function agentPillLabel(info: AgentLiveStatus): { text: string; cls: string; icon: React.ReactNode } {
  switch (info.state) {
    case 'researching':
      return { text: 'Researching', cls: 'text-sky-300 border-sky-500/40 bg-sky-500/10', icon: <Loader2 className="h-3 w-3 animate-spin" /> };
    case 'speaking':
    case 'debating':
      return { text: 'Debating', cls: 'text-amber-300 border-amber-500/40 bg-amber-500/10', icon: <Loader2 className="h-3 w-3 animate-spin" /> };
    case 'approved':
      return { text: 'Approved', cls: 'text-emerald-300 border-emerald-500/50 bg-emerald-500/15', icon: <CheckCircle2 className="h-3 w-3" /> };
    case 'needs_revision':
      return { text: 'Revision', cls: 'text-rose-300 border-rose-500/50 bg-rose-500/15', icon: <AlertTriangle className="h-3 w-3" /> };
    case 'killed':
      return { text: 'Halted', cls: 'text-red-300 border-red-500/70 bg-red-950/80', icon: <OctagonAlert className="h-3 w-3" /> };
    default:
      return { text: 'Ready', cls: 'text-slate-400 border-slate-700 bg-slate-900/70', icon: null };
  }
}

export const TopHud: React.FC<TopHudProps> = ({
  phase,
  isRunning,
  isDemoRun,
  agents,
  sfxEnabled,
  onToggleSfx,
  apiConfigured,
  modelName,
  onOpenApiConfig,
  onKillSwitch,
  killBusy,
}) => {
  return (
    <header className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-[#0c1322]/95 px-3 py-1.5 backdrop-blur-md lg:flex-nowrap">
      {/* Brand Title */}
      <div className="flex shrink-0 items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-amber-400/60 bg-gradient-to-br from-rose-500 via-amber-500 to-emerald-500 shadow-voxel-sm">
          <Boxes className="h-4 w-4 text-slate-950" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="whitespace-nowrap font-pixel text-xs font-bold tracking-wider text-white sm:text-sm">
              METROFOUNDRY
            </h1>
            {isDemoRun && (
              <span className="whitespace-nowrap rounded border border-amber-400/50 bg-amber-500/15 px-1.5 py-0.5 font-pixel text-[9px] text-amber-300">
                DEMO
              </span>
            )}
          </div>
          <p className="hidden whitespace-nowrap text-[10px] leading-tight text-slate-400 sm:block">
            3-Agent War Room • India Metros
          </p>
        </div>
      </div>

      {/* Phase Stepper */}
      <div className="hidden shrink-0 items-center gap-0.5 rounded-lg border border-slate-800 bg-slate-950/70 px-1.5 py-1 lg:flex">
        {PHASE_STEPS.map((s, idx) => {
          const status = getStepStatus(s.id, phase);
          return (
            <React.Fragment key={s.id}>
              <div
                className={`flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10px] font-semibold transition xl:px-2 xl:text-[11px] ${
                  status === 'active'
                    ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/50'
                    : status === 'done'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : status === 'killed'
                        ? 'bg-red-500/10 text-red-400/80'
                        : 'text-slate-500'
                }`}
              >
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded font-pixel text-[9px] ${
                    status === 'done'
                      ? 'bg-emerald-500 text-slate-950'
                      : status === 'active'
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {s.num}
                </span>
                <span>{s.label}</span>
              </div>
              {idx < PHASE_STEPS.length - 1 && (
                <span className="px-0.5 text-[9px] text-slate-700">▸</span>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Agent Approval Pills + Controls */}
      <div className="flex shrink-0 items-center gap-1.5">
        <div className="hidden items-center gap-1 2xl:flex">
          {(['vex', 'arjun', 'rohan'] as AgentId[]).map((id) => {
            const meta = AGENT_META[id];
            const pill = agentPillLabel(agents[id]);
            return (
              <div
                key={id}
                className={`flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-1 text-[10px] font-medium ${pill.cls}`}
              >
                <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: meta.hex }} />
                <span className="font-pixel text-[9px] text-slate-100">{meta.name}</span>
                {pill.icon}
                <span>{pill.text}</span>
              </div>
            );
          })}
        </div>

        {/* Chunky Tactile Kill Switch */}
        <button
          onClick={onKillSwitch}
          disabled={!isRunning || killBusy}
          title={isRunning ? 'Abort all LLM calls & web scrapes immediately' : 'Kill Switch arms automatically when a run is active'}
          className={`voxel-btn flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border-2 px-2.5 py-1.5 font-pixel text-[10px] font-bold tracking-wider uppercase transition ${
            isRunning
              ? 'border-red-300 bg-gradient-to-b from-red-500 to-red-700 text-white shadow-voxel-red hover:from-red-400 hover:to-red-600 animate-pulse'
              : phase === 'stopped_by_ceo'
                ? 'border-red-500/70 bg-red-950/80 text-red-300 cursor-not-allowed'
                : 'border-slate-700 bg-slate-900/90 text-slate-500 cursor-not-allowed'
          }`}
        >
          <OctagonAlert className="h-3.5 w-3.5" />
          <span>{killBusy ? 'HALTING…' : phase === 'stopped_by_ceo' ? 'STOPPED' : 'KILL SWITCH'}</span>
        </button>

        {/* Web Audio SFX Toggle */}
        <button
          onClick={onToggleSfx}
          title={sfxEnabled ? 'Mute retro synth voice blips' : 'Unmute retro synth voice blips'}
          className={`voxel-btn flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-1.5 text-[11px] font-semibold ${
            sfxEnabled
              ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
              : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
          }`}
        >
          {sfxEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          <span className="hidden sm:inline">{sfxEnabled ? 'SFX' : 'Mute'}</span>
        </button>

        {/* API Config Button */}
        <button
          onClick={onOpenApiConfig}
          className="voxel-btn flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 shadow-voxel-sm hover:border-slate-500"
        >
          <span
            className={`h-2 w-2 rounded-full ${
              apiConfigured ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-red-400 shadow-[0_0_8px_#f87171]'
            }`}
          />
          <Settings2 className="h-3.5 w-3.5 text-slate-300" />
          <span className="hidden md:inline">
            {apiConfigured ? (modelName ? modelName.slice(0, 14) : 'API Ready') : 'API Config'}
          </span>
        </button>
      </div>
    </header>
  );
};
