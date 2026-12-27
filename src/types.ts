export type AgentId = 'vex' | 'arjun' | 'rohan';

export type AgentVisualState =
  | 'idle'
  | 'researching'
  | 'speaking'
  | 'debating'
  | 'approved'
  | 'needs_revision'
  | 'killed';

export type RunPhase =
  | 'idle'
  | 'research'
  | 'debate'
  | 'approval'
  | 'pitch'
  | 'completed'
  | 'stopped_by_ceo'
  | 'error';

export interface ApiConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

export interface ResearchLogEntry {
  id: string;
  agentId: AgentId;
  timestamp: string;
  type: 'search' | 'scrape' | 'blocked' | 'brief';
  query?: string;
  url?: string;
  domain?: string;
  title?: string;
  summary: string;
  results?: SearchResult[];
  status?: 'ok' | 'blocked_login_or_paywall' | 'error';
  keyFacts?: string[];
}

export interface DebateMessage {
  id: string;
  agentId: AgentId | 'ceo' | 'system';
  phase: 'research' | 'debate' | 'revision' | 'approval' | 'pitch' | 'system';
  round?: number;
  timestamp: string;
  headline: string;
  body: string;
  blipText?: string;
  citations?: string[];
  reasoning?: string;
  challengeTarget?: AgentId;
  vote?: 'APPROVED' | 'NEEDS_REVISION';
}

export interface AgentVote {
  agentId: AgentId;
  vote: 'APPROVED' | 'NEEDS_REVISION';
  rationale: string;
  blocker?: string;
  round: number;
}

export interface PitchSlide {
  slideNumber: number;
  title: string;
  subtitle: string;
  tag: string;
  accentColor: string;
  bullets: string[];
  metrics?: { label: string; value: string; note?: string; isEstimate?: boolean }[];
  table?: { headers: string[]; rows: string[][] };
  funnel?: { stage: string; volume: string; conversion?: string; note?: string }[];
  timeline?: { period: string; focus: string; milestones: string[] }[];
  risks?: { risk: string; severity: 'High' | 'Medium' | 'Low'; mitigation: string }[];
  callout?: { label: string; text: string };
  readinessScore?: { score: number; verdict: string; rationale: string };
  citations: string[];
}

export interface PitchDeck {
  title: string;
  tagline: string;
  metroFocus: string[];
  generatedAt: string;
  isDemo?: boolean;
  slides: PitchSlide[];
}

export interface AgentLiveStatus {
  state: AgentVisualState;
  blipText: string;
  punchline: string;
  vote?: AgentVote;
}

export type SSEEvent =
  | { type: 'run_started'; runId: string; isDemo: boolean; idea: string; metros: string[]; timestamp: string }
  | { type: 'phase'; phase: RunPhase; label: string; detail?: string; timestamp: string }
  | {
      type: 'agent_state';
      agentId: AgentId;
      state: AgentVisualState;
      blipText: string;
      punchline: string;
      timestamp: string;
    }
  | { type: 'research'; entry: ResearchLogEntry }
  | { type: 'message'; message: DebateMessage }
  | { type: 'vote'; vote: AgentVote }
  | { type: 'deck'; deck: PitchDeck }
  | { type: 'status'; status: 'running' | 'completed' | 'stopped_by_ceo' | 'error'; message: string; timestamp: string }
  | { type: 'error'; message: string; timestamp: string }
  | { type: 'done'; status: 'completed' | 'stopped_by_ceo' | 'error'; timestamp: string };

export const INDIA_METROS = [
  'Delhi NCR',
  'Mumbai',
  'Bengaluru',
  'Hyderabad',
  'Chennai',
  'Kolkata',
  'Pune',
  'Ahmedabad',
] as const;

export const AGENT_META: Record<
  AgentId,
  {
    name: string;
    role: string;
    shortRole: string;
    hex: string;
    badgeBg: string;
    badgeBorder: string;
    textColor: string;
    bubbleBg: string;
    idleBlips: string[];
  }
> = {
  vex: {
    name: 'VEX',
    role: 'Chief Marketing Officer',
    shortRole: 'CMO • Trend & Brand',
    hex: '#ff4d7d',
    badgeBg: 'bg-rose-500/15',
    badgeBorder: 'border-rose-400/50',
    textColor: 'text-rose-300',
    bubbleBg: '#ff4d7d',
    idleBlips: ['🔥 TREND!', '📣 HOOK?', '⚡ VIRAL!'],
  },
  arjun: {
    name: 'ARJUN',
    role: 'Ops & Strategy Partner (BCG)',
    shortRole: 'BCG Ops • Unit Econ',
    hex: '#10b981',
    badgeBg: 'bg-emerald-500/15',
    badgeBorder: 'border-emerald-400/50',
    textColor: 'text-emerald-300',
    bubbleBg: '#10b981',
    idleBlips: ['📊 MECE', '₹ MARGIN?', '⚠️ RISK!'],
  },
  rohan: {
    name: 'ROHAN',
    role: 'Head of Sales & Lead Gen',
    shortRole: 'Sales • Closer',
    hex: '#f59e0b',
    badgeBg: 'bg-amber-500/15',
    badgeBorder: 'border-amber-400/50',
    textColor: 'text-amber-300',
    bubbleBg: '#f59e0b',
    idleBlips: ['💰 CLOSE!', '🎯 FUNNEL', '🤝 DEAL!'],
  },
};
