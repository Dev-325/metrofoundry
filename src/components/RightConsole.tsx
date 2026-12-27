import React, { useEffect, useRef, useState } from 'react';
import {
  Rocket,
  Play,
  MessageSquare,
  Globe,
  Presentation,
  Send,
  Lock,
  ExternalLink,
  Search,
  ChevronDown,
  ChevronUp,
  Sparkles,
  MapPin,
  Crown,
} from 'lucide-react';
import {
  AGENT_META,
  INDIA_METROS,
  type AgentId,
  type DebateMessage,
  type PitchDeck,
  type ResearchLogEntry,
  type RunPhase,
} from '../types';
import { PitchDeckViewer } from './PitchDeckViewer';

interface RightConsoleProps {
  idea: string;
  onIdeaChange: (val: string) => void;
  selectedMetros: string[];
  onToggleMetro: (metro: string) => void;
  onSelectAllMetros: () => void;
  isRunning: boolean;
  phase: RunPhase;
  phaseLabel: string;
  phaseDetail: string;
  apiConfigured: boolean;
  onLaunchLive: () => void;
  onLaunchDemo: () => void;
  onOpenApiConfig: () => void;
  onSendDirective: (text: string) => void;
  messages: DebateMessage[];
  researchLog: ResearchLogEntry[];
  deck: PitchDeck | null;
  selectedAgentFilter: AgentId | null;
  onClearAgentFilter: () => void;
  activeTab: 'debate' | 'research' | 'deck';
  onTabChange: (tab: 'debate' | 'research' | 'deck') => void;
  errorBanner: string | null;
}

const SAMPLE_IDEAS = [
  'Protein-rich cold brew cans for Indian tech parks at ₹149–₹199',
  '15-minute doorstep laptop & phone battery swap for metro freelancers',
  'B2B WhatsApp AI receptionist for dental & skin clinics in Bengaluru',
];

export const RightConsole: React.FC<RightConsoleProps> = ({
  idea,
  onIdeaChange,
  selectedMetros,
  onToggleMetro,
  onSelectAllMetros,
  isRunning,
  phase,
  phaseLabel,
  phaseDetail,
  apiConfigured,
  onLaunchLive,
  onLaunchDemo,
  onOpenApiConfig,
  onSendDirective,
  messages,
  researchLog,
  deck,
  selectedAgentFilter,
  onClearAgentFilter,
  activeTab,
  onTabChange,
  errorBanner,
}) => {
  const [directiveText, setDirectiveText] = useState('');
  const [showMetros, setShowMetros] = useState(false);
  const [expandedMsg, setExpandedMsg] = useState<Record<string, boolean>>({});
  const feedEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTab === 'debate') {
      feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, activeTab]);

  const filteredMessages = selectedAgentFilter
    ? messages.filter((m) => m.agentId === selectedAgentFilter || m.agentId === 'ceo' || m.agentId === 'system')
    : messages;

  const filteredResearch = selectedAgentFilter
    ? researchLog.filter((r) => r.agentId === selectedAgentFilter)
    : researchLog;

  const handleDirectiveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!directiveText.trim() || !isRunning) return;
    onSendDirective(directiveText.trim());
    setDirectiveText('');
  };

  return (
    <aside className="no-print flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-slate-800/90 bg-[#0d1424]">
      {/* CEO Idea Input Header */}
      <div className="border-b border-slate-800/90 bg-[#10182b] p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Crown className="h-3.5 w-3.5 text-amber-400" />
            <span className="font-pixel text-[10px] font-bold tracking-wider text-amber-300">
              CEO BRIEFING CONSOLE
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowMetros((s) => !s)}
            className="flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-slate-300 hover:border-sky-400/60"
          >
            <MapPin className="h-3 w-3 text-sky-400" />
            <span>
              {selectedMetros.length === INDIA_METROS.length
                ? 'All 8 Metros'
                : `${selectedMetros.length} Metro${selectedMetros.length === 1 ? '' : 's'}`}
            </span>
            {showMetros ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
        </div>

        {/* Collapsible Metro Selector */}
        {showMetros && (
          <div className="mt-2 rounded-lg border border-slate-800 bg-slate-950/80 p-2">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[10px] text-slate-400">Select target Tier-1 Indian metros:</span>
              <button
                type="button"
                onClick={onSelectAllMetros}
                className="text-[10px] font-semibold text-sky-400 hover:underline"
              >
                All 8
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {INDIA_METROS.map((m) => {
                const active = selectedMetros.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onToggleMetro(m)}
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-medium transition ${
                      active
                        ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                        : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <textarea
          rows={2}
          value={idea}
          onChange={(e) => onIdeaChange(e.target.value)}
          placeholder="Pitch your raw startup, product, or service idea for India's Tier-1 metros…"
          className="mt-2 w-full resize-none rounded-lg border border-slate-700/90 bg-slate-950/90 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400"
        />

        {/* Quick Idea Prompts */}
        {!idea.trim() && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {SAMPLE_IDEAS.map((sample, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onIdeaChange(sample)}
                className="truncate max-w-full rounded border border-slate-800 bg-slate-950/60 px-1.5 py-0.5 text-[10px] text-slate-400 hover:border-slate-600 hover:text-slate-200"
              >
                + {sample.slice(0, 40)}…
              </button>
            ))}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            disabled={isRunning || !idea.trim()}
            onClick={() => {
              if (!apiConfigured) {
                onOpenApiConfig();
              } else {
                onLaunchLive();
              }
            }}
            className="voxel-btn flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-400 bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 shadow-voxel-emerald hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Rocket className="h-3.5 w-3.5" />
            <span>{apiConfigured ? 'Launch War Room' : 'Connect API & Launch'}</span>
          </button>

          <button
            type="button"
            disabled={isRunning}
            onClick={onLaunchDemo}
            title="Run a simulated war-room session (no API key needed) to test voxel animations, Kill Switch & 6-slide deck"
            className="voxel-btn flex items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-500/15 px-2.5 py-2 text-xs font-semibold text-amber-200 shadow-voxel-sm hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Demo</span>
          </button>
        </div>

        {/* Live Phase Status Bar */}
        {phase !== 'idle' && (
          <div
            className={`mt-2 flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] ${
              phase === 'stopped_by_ceo'
                ? 'border-red-500/60 bg-red-950/60 text-red-200'
                : phase === 'error'
                  ? 'border-rose-500/60 bg-rose-950/60 text-rose-200'
                  : phase === 'completed'
                    ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-200'
                    : 'border-sky-500/40 bg-sky-950/40 text-sky-200'
            }`}
          >
            <div className="min-w-0">
              <div className="font-semibold truncate">{phaseLabel}</div>
              {phaseDetail && <div className="truncate text-[10px] opacity-80">{phaseDetail}</div>}
            </div>
          </div>
        )}

        {errorBanner && (
          <div className="mt-2 rounded-lg border border-red-500/50 bg-red-950/50 px-2.5 py-1.5 text-[11px] text-red-200">
            {errorBanner}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center border-b border-slate-800 bg-[#0b1120] px-2 pt-1.5">
        <button
          onClick={() => onTabChange('debate')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-t-lg border-b-2 px-2 py-2 text-[11px] font-semibold transition ${
            activeTab === 'debate'
              ? 'border-sky-400 bg-slate-900/80 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          <span>Live Debate</span>
          <span className="rounded bg-slate-800 px-1.5 text-[10px] text-slate-300">{messages.length}</span>
        </button>

        <button
          onClick={() => onTabChange('research')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-t-lg border-b-2 px-2 py-2 text-[11px] font-semibold transition ${
            activeTab === 'research'
              ? 'border-emerald-400 bg-slate-900/80 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Globe className="h-3.5 w-3.5" />
          <span>Research Log</span>
          <span className="rounded bg-slate-800 px-1.5 text-[10px] text-slate-300">{researchLog.length}</span>
        </button>

        <button
          onClick={() => onTabChange('deck')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-t-lg border-b-2 px-2 py-2 text-[11px] font-semibold transition ${
            activeTab === 'deck'
              ? 'border-amber-400 bg-slate-900/80 text-white'
              : deck
                ? 'border-transparent text-amber-300 hover:text-amber-200'
                : 'border-transparent text-slate-500'
          }`}
        >
          <Presentation className="h-3.5 w-3.5" />
          <span>6-Slide Deck</span>
          {deck && <span className="h-2 w-2 rounded-full bg-emerald-400" />}
        </button>
      </div>

      {/* Active Agent Filter Pill */}
      {selectedAgentFilter && activeTab !== 'deck' && (
        <div className="flex items-center justify-between border-b border-slate-800/80 bg-slate-900/70 px-3 py-1.5 text-[11px]">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: AGENT_META[selectedAgentFilter].hex }}
            />
            Filtering: <strong className="text-white">{AGENT_META[selectedAgentFilter].name}</strong> ({AGENT_META[selectedAgentFilter].role})
          </span>
          <button onClick={onClearAgentFilter} className="text-[10px] font-semibold text-sky-400 hover:underline">
            Show All
          </button>
        </div>
      )}

      {/* Tab Content */}
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {/* TAB 1: LIVE DEBATE */}
        {activeTab === 'debate' && (
          <div className="space-y-2.5">
            {filteredMessages.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-6 text-center">
                <Sparkles className="mb-2 h-6 w-6 text-slate-600" />
                <p className="text-xs font-semibold text-slate-300">War Room Standing By</p>
                <p className="mt-1 max-w-[260px] text-[11px] text-slate-500">
                  Enter an idea above and launch a live web-researched debate — or click <strong className="text-amber-300">Demo</strong> to preview all 3 voxel agents in action immediately.
                </p>
              </div>
            ) : (
              filteredMessages.map((msg) => {
                if (msg.agentId === 'ceo') {
                  return (
                    <div
                      key={msg.id}
                      className="rounded-xl border border-amber-400/50 bg-amber-950/35 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-1.5 font-pixel text-[9px] text-amber-300">
                        <Crown className="h-3 w-3" /> CEO DIRECTIVE
                      </div>
                      <p className="mt-1 font-medium text-amber-100">{msg.body}</p>
                    </div>
                  );
                }

                if (msg.agentId === 'system') {
                  return (
                    <div
                      key={msg.id}
                      className="rounded-xl border border-red-500/50 bg-red-950/45 px-3 py-2 text-xs text-red-100"
                    >
                      <div className="font-pixel text-[9px] text-red-300">{msg.headline}</div>
                      <p className="mt-1 text-[11px] opacity-90">{msg.body}</p>
                    </div>
                  );
                }

                const meta = AGENT_META[msg.agentId];
                const isExp = Boolean(expandedMsg[msg.id]);

                return (
                  <article
                    key={msg.id}
                    className={`rounded-xl border ${meta.badgeBorder} bg-slate-900/75 p-3 shadow-sm`}
                    style={{ borderLeftWidth: '4px', borderLeftColor: meta.hex }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="font-pixel text-[10px] font-bold"
                          style={{ color: meta.hex }}
                        >
                          {meta.name}
                        </span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-300">
                          {msg.phase}
                          {msg.round ? ` R${msg.round}` : ''}
                        </span>
                        {msg.blipText && (
                          <span className="text-[10px] text-slate-300">{msg.blipText}</span>
                        )}
                      </div>
                      {msg.vote && (
                        <span
                          className={`rounded px-1.5 py-0.5 font-pixel text-[9px] font-bold ${
                            msg.vote === 'APPROVED'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {msg.vote}
                        </span>
                      )}
                    </div>

                    <h4 className="mt-1.5 text-xs font-bold text-white">{msg.headline}</h4>
                    <p className="mt-1 whitespace-pre-wrap text-[12px] leading-relaxed text-slate-200">
                      {msg.body}
                    </p>

                    {/* Citations */}
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5 border-t border-slate-800/80 pt-2">
                        {msg.citations.map((u, idx) => {
                          let host = u;
                          try {
                            host = new URL(u).hostname.replace(/^www\./, '');
                          } catch {
                            // ignore
                          }
                          return (
                            <a
                              key={idx}
                              href={u}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-950/70 px-1.5 py-0.5 text-[10px] text-sky-300 hover:border-sky-400"
                            >
                              {host}
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          );
                        })}
                      </div>
                    )}

                    {/* Expandable reasoning */}
                    {msg.reasoning && (
                      <div className="mt-2">
                        <button
                          onClick={() =>
                            setExpandedMsg((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                          }
                          className="text-[10px] font-medium text-slate-400 hover:text-slate-200"
                        >
                          {isExp ? 'Hide reasoning ▲' : 'Show model reasoning ▼'}
                        </button>
                        {isExp && (
                          <pre className="mt-1 max-h-36 overflow-auto whitespace-pre-wrap rounded bg-slate-950 p-2 font-mono text-[10px] text-slate-400">
                            {msg.reasoning}
                          </pre>
                        )}
                      </div>
                    )}
                  </article>
                );
              })
            )}
            <div ref={feedEndRef} />
          </div>
        )}

        {/* TAB 2: WEB RESEARCH LOG */}
        {activeTab === 'research' && (
          <div className="space-y-2">
            {filteredResearch.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-6 text-center">
                <Globe className="mb-2 h-6 w-6 text-slate-600" />
                <p className="text-xs font-semibold text-slate-300">No Public Research Yet</p>
                <p className="mt-1 max-w-[260px] text-[11px] text-slate-500">
                  Live DuckDuckGo search queries, scraped public URLs, and skipped login-wall badges will stream here in real time.
                </p>
              </div>
            ) : (
              filteredResearch.map((entry) => {
                const meta = AGENT_META[entry.agentId];
                const isBlocked = entry.type === 'blocked' || entry.status === 'blocked_login_or_paywall';

                return (
                  <div
                    key={entry.id}
                    className={`rounded-xl border p-2.5 text-xs ${
                      isBlocked
                        ? 'border-amber-500/50 bg-amber-950/25'
                        : 'border-slate-800 bg-slate-900/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: meta.hex }} />
                        <span className="font-pixel text-[9px]" style={{ color: meta.hex }}>
                          {meta.name}
                        </span>
                        {isBlocked ? (
                          <span className="inline-flex items-center gap-1 rounded border border-amber-400/50 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                            <Lock className="h-2.5 w-2.5" /> Skipped login wall
                          </span>
                        ) : entry.type === 'search' ? (
                          <span className="inline-flex items-center gap-1 rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                            <Search className="h-2.5 w-2.5" /> Search
                          </span>
                        ) : (
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                            {entry.type === 'brief' ? 'Brief' : 'Scraped'}
                          </span>
                        )}
                      </div>
                      {entry.domain && (
                        <span className="truncate font-mono text-[10px] text-slate-400">{entry.domain}</span>
                      )}
                    </div>

                    {entry.query && (
                      <div className="mt-1.5 rounded bg-slate-950 px-2 py-1 font-mono text-[11px] text-sky-200">
                        &ldquo;{entry.query}&rdquo;
                      </div>
                    )}

                    {entry.url && (
                      <a
                        href={entry.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1.5 flex items-center gap-1 truncate text-[11px] text-sky-400 hover:underline"
                      >
                        <span className="truncate">{entry.title || entry.url}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    )}

                    <p className="mt-1 text-[11px] text-slate-300">{entry.summary}</p>

                    {entry.keyFacts && entry.keyFacts.length > 0 && (
                      <ul className="mt-1.5 space-y-0.5 border-t border-slate-800 pt-1.5 text-[10px] text-slate-400">
                        {entry.keyFacts.map((f, idx) => (
                          <li key={idx}>• {f}</li>
                        ))}
                      </ul>
                    )}

                    {entry.results && entry.results.length > 0 && (
                      <div className="mt-1.5 space-y-1 border-t border-slate-800 pt-1.5">
                        {entry.results.slice(0, 3).map((r, i) => (
                          <a
                            key={i}
                            href={r.url}
                            target="_blank"
                            rel="noreferrer"
                            className="block truncate text-[10px] text-slate-400 hover:text-sky-300"
                          >
                            → {r.title}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 3: 6-SLIDE PITCH DECK */}
        {activeTab === 'deck' &&
          (deck ? (
            <PitchDeckViewer deck={deck} />
          ) : (
            <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-6 text-center">
              <Presentation className="mb-2 h-6 w-6 text-slate-600" />
              <p className="text-xs font-semibold text-slate-300">Pitch Deck Locked</p>
              <p className="mt-1 max-w-[260px] text-[11px] text-slate-500">
                Complete Phase 4 (Consensus + Synthesis) to unlock the interactive 6-slide executive deck with PDF, Markdown, and JSON exports.
              </p>
            </div>
          ))}
      </div>

      {/* CEO Directive Bar (during active run) */}
      {isRunning && activeTab === 'debate' && (
        <form
          onSubmit={handleDirectiveSubmit}
          className="flex items-center gap-2 border-t border-slate-800 bg-[#0b1120] p-2.5"
        >
          <input
            type="text"
            value={directiveText}
            onChange={(e) => setDirectiveText(e.target.value)}
            placeholder="Send mid-run CEO Directive to steer next round…"
            className="flex-1 rounded-lg border border-amber-500/40 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!directiveText.trim()}
            className="voxel-btn flex items-center gap-1 rounded-lg border border-amber-400 bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" /> Steer
          </button>
        </form>
      )}
    </aside>
  );
};
