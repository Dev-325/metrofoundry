import crypto from 'node:crypto';
import { callLLM, extractJsonObject, isAbortError } from './llm.js';
import { AGENT_ORDER, AGENT_PROFILES } from './personas.js';
import { scrapePublicPage, webSearch } from './scraper.js';
import { buildDemoDeck, buildDemoTimeline } from './demoData.js';
import type {
  AgentId,
  AgentVisualState,
  AgentVote,
  ApiConfig,
  DebateMessage,
  PitchDeck,
  ResearchLogEntry,
  RunPhase,
  SSEEvent,
} from './types.js';

export interface ActiveRun {
  id: string;
  controller: AbortController;
  events: SSEEvent[];
  listeners: Set<(ev: SSEEvent) => void>;
  directives: string[];
  status: 'running' | 'completed' | 'stopped_by_ceo' | 'error';
  isDemo: boolean;
  createdAt: number;
}

const runs = new Map<string, ActiveRun>();

// Clean up old runs (> 1 hour)
setInterval(() => {
  const cutoff = Date.now() - 60 * 60 * 1000;
  for (const [id, run] of runs.entries()) {
    if (run.createdAt < cutoff && run.status !== 'running') {
      runs.delete(id);
    }
  }
}, 10 * 60 * 1000).unref();

function emit(run: ActiveRun, event: SSEEvent): void {
  run.events.push(event);
  for (const listener of run.listeners) {
    try {
      listener(event);
    } catch {
      // ignore closed listener
    }
  }
}

function nowIso(): string {
  return new Date().toISOString();
}

function uid(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted by CEO', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted by CEO', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

export function getRun(runId: string): ActiveRun | undefined {
  return runs.get(runId);
}

export function addDirective(runId: string, text: string): boolean {
  const run = runs.get(runId);
  if (!run || run.status !== 'running') return false;
  const cleaned = text.trim();
  if (!cleaned) return false;
  run.directives.push(cleaned);
  emit(run, {
    type: 'message',
    message: {
      id: uid('ceo'),
      agentId: 'ceo',
      phase: 'debate',
      timestamp: nowIso(),
      headline: 'CEO Directive Injected',
      body: cleaned,
    },
  });
  return true;
}

export function killRun(runId: string): boolean {
  const run = runs.get(runId);
  if (!run) return false;
  if (run.status !== 'running') return true;

  run.status = 'stopped_by_ceo';
  run.controller.abort(new Error('STOPPED_BY_CEO'));

  for (const agentId of AGENT_ORDER) {
    emit(run, {
      type: 'agent_state',
      agentId,
      state: 'killed',
      blipText: 'HALTED',
      punchline: '[HALTED BY CEO]',
      timestamp: nowIso(),
    });
  }

  emit(run, {
    type: 'phase',
    phase: 'stopped_by_ceo',
    label: 'STOPPED BY CEO',
    detail: 'Kill Switch triggered. Active LLM calls & web scrapes aborted. Partial logs preserved.',
    timestamp: nowIso(),
  });

  emit(run, {
    type: 'message',
    message: {
      id: uid('sys'),
      agentId: 'system',
      phase: 'system',
      timestamp: nowIso(),
      headline: 'Run Halted via CEO Kill Switch',
      body: 'All active LLM completions and public web scrapes were terminated immediately. Partial research logs and debate transcripts remain available.',
    },
  });

  emit(run, {
    type: 'status',
    status: 'stopped_by_ceo',
    message: 'STOPPED BY CEO',
    timestamp: nowIso(),
  });

  emit(run, {
    type: 'done',
    status: 'stopped_by_ceo',
    timestamp: nowIso(),
  });

  return true;
}

export function startWarRoomRun(params: {
  idea: string;
  metros: string[];
  config?: ApiConfig;
  isDemo: boolean;
}): ActiveRun {
  const id = uid('run');
  const controller = new AbortController();
  const run: ActiveRun = {
    id,
    controller,
    events: [],
    listeners: new Set(),
    directives: [],
    status: 'running',
    isDemo: params.isDemo,
    createdAt: Date.now(),
  };
  runs.set(id, run);

  emit(run, {
    type: 'run_started',
    runId: id,
    isDemo: params.isDemo,
    idea: params.idea,
    metros: params.metros,
    timestamp: nowIso(),
  });

  const runner = params.isDemo
    ? executeDemoRun(run, params.idea, params.metros)
    : executeLiveRun(run, params.idea, params.metros, params.config!);

  runner.catch((err) => {
    if (run.status === 'stopped_by_ceo' || controller.signal.aborted || isAbortError(err)) {
      if (run.status === 'running') {
        killRun(run.id);
      }
      return;
    }
    const message = err instanceof Error ? err.message : 'Unexpected orchestrator error';
    run.status = 'error';
    emit(run, {
      type: 'error',
      message,
      timestamp: nowIso(),
    });
    emit(run, {
      type: 'phase',
      phase: 'error',
      label: 'Run Error',
      detail: message,
      timestamp: nowIso(),
    });
    emit(run, {
      type: 'status',
      status: 'error',
      message,
      timestamp: nowIso(),
    });
    emit(run, {
      type: 'done',
      status: 'error',
      timestamp: nowIso(),
    });
  });

  return run;
}

async function executeDemoRun(run: ActiveRun, idea: string, metros: string[]): Promise<void> {
  const { signal } = run.controller;
  const timeline = buildDemoTimeline(idea, metros);

  for (const step of timeline) {
    await sleep(step.delayMs, signal);
    if (signal.aborted) return;

    if (step.phase && step.phaseLabel) {
      emit(run, {
        type: 'phase',
        phase: step.phase,
        label: step.phaseLabel,
        detail: step.phaseDetail,
        timestamp: nowIso(),
      });
    }

    if (step.agentState) {
      emit(run, {
        type: 'agent_state',
        agentId: step.agentState.agentId,
        state: step.agentState.state,
        blipText: step.agentState.blipText,
        punchline: step.agentState.punchline,
        timestamp: nowIso(),
      });
    }

    if (step.research) {
      emit(run, {
        type: 'research',
        entry: { ...step.research, timestamp: nowIso() },
      });
    }

    if (step.message) {
      const directiveNote =
        run.directives.length > 0 && step.message.phase === 'debate'
          ? `\n\n[Ack CEO Directive: "${run.directives[run.directives.length - 1]}"]`
          : '';
      emit(run, {
        type: 'message',
        message: { ...step.message, body: step.message.body + directiveNote, timestamp: nowIso() },
      });
    }

    if (step.vote) {
      emit(run, {
        type: 'vote',
        vote: step.vote,
      });
    }
  }

  if (signal.aborted) return;

  const deck = buildDemoDeck(idea, metros);
  emit(run, { type: 'deck', deck });
  emit(run, {
    type: 'phase',
    phase: 'completed',
    label: '6-Slide Pitch Deck Ready',
    detail: 'Demo simulation complete. Connect your API key for live web-grounded runs.',
    timestamp: nowIso(),
  });
  run.status = 'completed';
  emit(run, {
    type: 'status',
    status: 'completed',
    message: 'Demo war room completed — 6-slide deck unlocked!',
    timestamp: nowIso(),
  });
  emit(run, {
    type: 'done',
    status: 'completed',
    timestamp: nowIso(),
  });
}

function setAgentState(
  run: ActiveRun,
  agentId: AgentId,
  state: AgentVisualState,
  blipText: string,
  punchline: string
): void {
  emit(run, {
    type: 'agent_state',
    agentId,
    state,
    blipText,
    punchline,
    timestamp: nowIso(),
  });
}

function setPhase(run: ActiveRun, phase: RunPhase, label: string, detail?: string): void {
  emit(run, { type: 'phase', phase, label, detail, timestamp: nowIso() });
}

function consumeDirectivesContext(run: ActiveRun): string {
  if (run.directives.length === 0) return '';
  return `\nCEO DIRECTIVES (MUST ADDRESS DIRECTLY):\n${run.directives.map((d, i) => `${i + 1}. ${d}`).join('\n')}\n`;
}

async function runAgentResearch(
  run: ActiveRun,
  agentId: AgentId,
  idea: string,
  metros: string[],
  config: ApiConfig
): Promise<{ agentId: AgentId; brief: string; citations: string[] }> {
  const { signal } = run.controller;
  const profile = AGENT_PROFILES[agentId];
  const metroStr = metros.join(', ');

  setAgentState(run, agentId, 'researching', profile.blips[0], 'Drafting search queries...');

  const domainFocus =
    agentId === 'vex'
      ? 'Indian consumer trends, viral hooks, D2C/startup competitors, branding & Instagram/YouTube culture'
      : agentId === 'arjun'
        ? 'India metro operational costs, logistics/rent/salaries in INR, regulations (FSSAI/GST/compliance), competitor unit economics'
        : 'India B2B/B2C pricing in INR, distribution channels (Blinkit/Zepto/ONDC/MyGate/tech parks/IndiaMART), distributor margins & buyer hubs';

  const queryPrompt = `CEO Startup Idea: "${idea}"
Focus Indian Tier-1 Metros: ${metroStr}
Your domain: ${domainFocus}

Generate 2 to 3 sharp, concrete DuckDuckGo search queries targeting REAL public Indian metro market data, competitors, pricing, or regulations.
Respond STRICTLY as JSON:
{ "queries": ["query 1", "query 2"], "statusLine": "max 5 word live action" }`;

  let queries: string[] = [];
  try {
    const qRes = await callLLM(
      config,
      [
        { role: 'system', content: profile.systemPrompt },
        { role: 'user', content: queryPrompt },
      ],
      { signal, temperature: 0.3, maxTokens: 350 }
    );
    const parsed = extractJsonObject<{ queries?: string[]; statusLine?: string }>(qRes.content);
    queries = (parsed.queries || []).filter((q) => typeof q === 'string' && q.trim().length > 2).slice(0, 3);
    if (parsed.statusLine) {
      setAgentState(run, agentId, 'researching', profile.blips[0], parsed.statusLine.slice(0, 36));
    }
  } catch (err) {
    if (isAbortError(err) || signal.aborted) throw err;
    queries = [`${idea.slice(0, 45)} India ${metros[0] || 'metro'} market price competitors`];
  }

  if (queries.length === 0) {
    queries = [`${idea.slice(0, 45)} India ${metros[0] || 'metro'} ${agentId === 'arjun' ? 'cost regulations' : 'competitors pricing'}`];
  }

  const scrapedEvidence: string[] = [];
  const validCitations = new Set<string>();
  const seenUrls = new Set<string>();

  for (const query of queries) {
    if (signal.aborted) throw new DOMException('Aborted by CEO', 'AbortError');
    setAgentState(run, agentId, 'researching', '🔍 SEARCH', query.slice(0, 32));

    let results: Awaited<ReturnType<typeof webSearch>> = [];
    try {
      results = await webSearch(query, signal);
    } catch (err) {
      if (isAbortError(err) || signal.aborted) throw err;
      emit(run, {
        type: 'research',
        entry: {
          id: uid('res'),
          agentId,
          timestamp: nowIso(),
          type: 'search',
          query,
          status: 'error',
          summary: `Search failed: ${err instanceof Error ? err.message.slice(0, 100) : 'network error'}`,
        },
      });
      continue;
    }

    emit(run, {
      type: 'research',
      entry: {
        id: uid('res'),
        agentId,
        timestamp: nowIso(),
        type: 'search',
        query,
        results,
        status: 'ok',
        summary: `Found ${results.length} public search result${results.length === 1 ? '' : 's'}`,
      },
    });

    // Scrape top 1-2 unique URLs per query
    let scrapedForQuery = 0;
    for (const item of results) {
      if (scrapedForQuery >= 2 || scrapedEvidence.length >= 3) break;
      if (seenUrls.has(item.url)) continue;
      seenUrls.add(item.url);

      if (signal.aborted) throw new DOMException('Aborted by CEO', 'AbortError');
      const host = (() => {
        try {
          return new URL(item.url).hostname.replace(/^www\./, '');
        } catch {
          return 'page';
        }
      })();
      setAgentState(run, agentId, 'researching', '🌐 SCRAPE', `Reading ${host}...`);

      const scrape = await scrapePublicPage(item.url, signal);

      if (scrape.status === 'blocked_login_or_paywall') {
        emit(run, {
          type: 'research',
          entry: {
            id: uid('res'),
            agentId,
            timestamp: nowIso(),
            type: 'blocked',
            url: scrape.url,
            domain: scrape.domain,
            status: 'blocked_login_or_paywall',
            summary: scrape.reason || 'Skipped login or paywall gate',
          },
        });
        continue;
      }

      if (scrape.status === 'ok' && scrape.content) {
        scrapedForQuery++;
        validCitations.add(scrape.url);
        const excerpt = scrape.content.slice(0, 2600);
        scrapedEvidence.push(`SOURCE URL: ${scrape.url}\nTITLE: ${scrape.title || scrape.domain}\nCONTENT:\n${excerpt}`);
        emit(run, {
          type: 'research',
          entry: {
            id: uid('res'),
            agentId,
            timestamp: nowIso(),
            type: 'scrape',
            url: scrape.url,
            domain: scrape.domain,
            title: scrape.title,
            status: 'ok',
            summary: `Extracted ${scrape.charCount || excerpt.length} chars${scrape.usedFallback ? ' (via reader fallback)' : ''}`,
          },
        });
      }
    }

    // Add snippet context even if scrapes failed
    for (const item of results.slice(0, 2)) {
      if (!validCitations.has(item.url) && item.snippet) {
        validCitations.add(item.url);
        scrapedEvidence.push(`SEARCH SNIPPET URL: ${item.url}\nTITLE: ${item.title}\nSNIPPET: ${item.snippet}`);
      }
    }
  }

  setAgentState(run, agentId, 'speaking', profile.blips[1], 'Synthesizing brief...');

  const briefPrompt = `CEO Startup Idea: "${idea}"
Focus Indian Tier-1 Metros: ${metroStr}

Scraped Public Research Evidence (ONLY cite URLs from this list):
${scrapedEvidence.length > 0 ? scrapedEvidence.join('\n\n---\n\n').slice(0, 9500) : 'No full pages returned; clearly state data limits and label ALL numeric assumptions [Estimate].'}

Write your concise, zero-fluff Research Brief strictly as JSON:
{
  "headline": "sharp 6-9 word takeaway",
  "blipText": "short 2-word bubble e.g. 🔥 HOOK! or 📊 MECE",
  "body": "120-200 words grounded in real Indian metros, ₹ INR figures (tag assumed figures [Estimate] with math), actual competitors/platforms, and exact URLs cited inline",
  "keyFacts": ["fact 1", "fact 2", "fact 3"],
  "citations": ["only exact URLs used from above"]
}`;

  const briefRes = await callLLM(
    config,
    [
      { role: 'system', content: profile.systemPrompt },
      { role: 'user', content: briefPrompt },
    ],
    { signal, temperature: 0.45, maxTokens: 900 }
  );

  let headline = `${profile.name} Research Brief`;
  let blipText = profile.blips[0];
  let body = briefRes.content;
  let keyFacts: string[] = [];
  let citations = Array.from(validCitations).slice(0, 4);

  try {
    const parsed = extractJsonObject<{
      headline?: string;
      blipText?: string;
      body?: string;
      keyFacts?: string[];
      citations?: string[];
    }>(briefRes.content);
    if (parsed.headline) headline = parsed.headline;
    if (parsed.blipText) blipText = parsed.blipText;
    if (parsed.body) body = parsed.body;
    if (Array.isArray(parsed.keyFacts)) keyFacts = parsed.keyFacts.slice(0, 4);
    if (Array.isArray(parsed.citations)) {
      const allowed = parsed.citations.filter((u) => typeof u === 'string' && validCitations.has(u));
      if (allowed.length > 0) citations = allowed;
    }
  } catch {
    // Keep raw text safely
  }

  emit(run, {
    type: 'research',
    entry: {
      id: uid('res'),
      agentId,
      timestamp: nowIso(),
      type: 'brief',
      summary: headline,
      keyFacts,
      status: 'ok',
    },
  });

  emit(run, {
    type: 'message',
    message: {
      id: uid('msg'),
      agentId,
      phase: 'research',
      timestamp: nowIso(),
      headline,
      blipText,
      body,
      citations,
      reasoning: briefRes.reasoning,
    },
  });

  setAgentState(run, agentId, 'idle', blipText, 'Brief posted');

  return {
    agentId,
    brief: `### ${profile.name} (${profile.role})\n**${headline}**\n${body}\nCited URLs: ${citations.join(', ') || 'None'}`,
    citations,
  };
}

async function runDebateTurn(
  run: ActiveRun,
  agentId: AgentId,
  idea: string,
  metros: string[],
  briefsContext: string,
  transcript: string,
  round: number,
  phase: 'debate' | 'revision',
  config: ApiConfig,
  extraGoal?: string
): Promise<DebateMessage> {
  const { signal } = run.controller;
  const profile = AGENT_PROFILES[agentId];
  setAgentState(run, agentId, 'debating', profile.blips[round % profile.blips.length], round === 1 ? 'Stress-testing plan...' : 'Sharpening pitch...');

  const prompt = `CEO Startup Idea: "${idea}"
Focus Indian Tier-1 Metros: ${metros.join(', ')}
${consumeDirectivesContext(run)}
RESEARCH BRIEFS:
${briefsContext}

WAR-ROOM DEBATE SO FAR:
${transcript || '(You open the debate.)'}

${extraGoal ? `SPECIAL ROUND GOAL: ${extraGoal}` : `This is ${phase === 'revision' ? 'REVISION' : 'DEBATE'} Round ${round}. Directly address at least one peer by name (@VEX / @ARJUN / @ROHAN), challenge weak ₹ math, hype, CAC, compliance, or rollout speed, and tighten the plan with concrete Indian metro moves.`}

Respond STRICTLY as JSON:
{
  "headline": "punchy 5-9 word debate headline",
  "blipText": "short 2-word comic bubble e.g. ⚠️ RISK! or 💰 CLOSE!",
  "punchline": "max 5-word live thought for speech bubble",
  "challengeTarget": "vex" | "arjun" | "rohan" | null,
  "body": "100-170 words of sharp, direct, zero-fluff argument in ₹ INR. Tag estimates [Estimate] with math.",
  "citations": ["only real URLs from research briefs"]
}`;

  const res = await callLLM(
    config,
    [
      { role: 'system', content: profile.systemPrompt },
      { role: 'user', content: prompt },
    ],
    { signal, temperature: 0.6, maxTokens: 750 }
  );

  let headline = `${profile.name} — Round ${round}`;
  let blipText = profile.blips[0];
  let punchline = headline.slice(0, 32);
  let body = res.content;
  let challengeTarget: AgentId | undefined;
  let citations: string[] | undefined;

  try {
    const parsed = extractJsonObject<{
      headline?: string;
      blipText?: string;
      punchline?: string;
      challengeTarget?: AgentId | null;
      body?: string;
      citations?: string[];
    }>(res.content);
    if (parsed.headline) headline = parsed.headline;
    if (parsed.blipText) blipText = parsed.blipText;
    if (parsed.punchline) punchline = parsed.punchline.slice(0, 42);
    if (parsed.body) body = parsed.body;
    if (parsed.challengeTarget && AGENT_ORDER.includes(parsed.challengeTarget) && parsed.challengeTarget !== agentId) {
      challengeTarget = parsed.challengeTarget;
    }
    if (Array.isArray(parsed.citations)) {
      citations = parsed.citations.filter((u) => typeof u === 'string' && u.startsWith('http')).slice(0, 3);
    }
  } catch {
    // fallback raw
  }

  setAgentState(run, agentId, 'speaking', blipText, punchline);

  const msg: DebateMessage = {
    id: uid('msg'),
    agentId,
    phase,
    round,
    timestamp: nowIso(),
    headline,
    blipText,
    body,
    challengeTarget,
    citations,
    reasoning: res.reasoning,
  };
  emit(run, { type: 'message', message: msg });
  return msg;
}

async function runAgentVote(
  run: ActiveRun,
  agentId: AgentId,
  idea: string,
  metros: string[],
  fullContext: string,
  round: number,
  config: ApiConfig
): Promise<AgentVote> {
  const { signal } = run.controller;
  const profile = AGENT_PROFILES[agentId];
  setAgentState(run, agentId, 'speaking', '🗳️ VOTE?', 'Weighing final readiness...');

  const prompt = `CEO Startup Idea: "${idea}"
Focus Indian Tier-1 Metros: ${metros.join(', ')}
${consumeDirectivesContext(run)}
SUMMARY OF RESEARCH & DEBATE:
${fullContext.slice(0, 9000)}

Vote STRICTLY as JSON:
{
  "vote": "APPROVED" or "NEEDS_REVISION",
  "rationale": "1-2 crisp sentences explaining your verdict",
  "blocker": "if NEEDS_REVISION, exact single issue that must be fixed; else empty string"
}
${round >= 2 ? 'Note: This is a re-vote after revision. Only vote NEEDS_REVISION if there is a genuinely fatal blocker.' : 'Vote NEEDS_REVISION only if there is a concrete flaw in positioning, ₹ unit economics, or Week-1 distribution.'}`;

  const res = await callLLM(
    config,
    [
      { role: 'system', content: profile.systemPrompt },
      { role: 'user', content: prompt },
    ],
    { signal, temperature: 0.3, maxTokens: 320 }
  );

  let vote: 'APPROVED' | 'NEEDS_REVISION' = 'APPROVED';
  let rationale = 'Plan is sufficiently grounded in Tier-1 Indian metro execution.';
  let blocker = '';

  try {
    const parsed = extractJsonObject<{ vote?: string; rationale?: string; blocker?: string }>(res.content);
    if (parsed.vote === 'NEEDS_REVISION') vote = 'NEEDS_REVISION';
    if (parsed.rationale) rationale = parsed.rationale;
    if (parsed.blocker) blocker = parsed.blocker;
  } catch {
    if (/NEEDS_REVISION/i.test(res.content)) vote = 'NEEDS_REVISION';
  }

  const voteObj: AgentVote = {
    agentId,
    vote,
    rationale,
    blocker: vote === 'NEEDS_REVISION' ? blocker : undefined,
    round,
  };

  setAgentState(
    run,
    agentId,
    vote === 'APPROVED' ? 'approved' : 'needs_revision',
    vote === 'APPROVED' ? '✅ PASS' : '⚠️ FIX!',
    vote === 'APPROVED' ? 'Approved plan!' : (blocker || rationale).slice(0, 38)
  );

  emit(run, { type: 'vote', vote: voteObj });
  emit(run, {
    type: 'message',
    message: {
      id: uid('msg'),
      agentId,
      phase: 'approval',
      round,
      timestamp: nowIso(),
      headline: `${profile.name} Vote: ${vote === 'APPROVED' ? 'APPROVED ✅' : 'NEEDS REVISION ⚠️'}`,
      blipText: vote === 'APPROVED' ? '✅ PASS' : '⚠️ FIX!',
      body: blocker ? `${rationale}\n\nBlocker: ${blocker}` : rationale,
      vote,
    },
  });

  return voteObj;
}

async function synthesizePitchDeck(
  run: ActiveRun,
  idea: string,
  metros: string[],
  briefsContext: string,
  transcript: string,
  votesSummary: string,
  allCitations: string[],
  config: ApiConfig
): Promise<PitchDeck> {
  const { signal } = run.controller;

  const system = `You are the Executive Synthesizer at MetroFoundry. Produce a razor-sharp, zero-fluff 6-slide executive pitch deck strictly in valid JSON.
RULES:
- EXACTLY 6 slides (slideNumber 1 to 6).
- All currency in ₹ (INR), grounded in India's Tier-1 metro cities (${metros.join(', ')}).
- Tag EVERY estimated/assumed figure explicitly with [Estimate].
- Only include URLs present in the provided Allowed Citations list. NEVER invent URLs.
- No buzzwords. Concrete competitors, neighborhoods, platforms, unit economics, and 90-day milestones.`;

  const prompt = `CEO Startup Idea: "${idea}"
Focus Indian Metros: ${metros.join(', ')}
${consumeDirectivesContext(run)}

RESEARCH BRIEFS:
${briefsContext.slice(0, 5500)}

DEBATE TRANSCRIPT:
${transcript.slice(0, 6000)}

APPROVAL VOTES:
${votesSummary}

ALLOWED CITATIONS:
${allCitations.length > 0 ? allCitations.join('\n') : '(None scraped — keep citations empty [])'}

Return STRICTLY valid JSON matching this schema:
{
  "title": "Sharpened startup name/title (max 10 words)",
  "tagline": "One-line India metro positioning statement",
  "slides": [
    {
      "slideNumber": 1,
      "title": "Refined Concept & Indian Metro Opportunity",
      "subtitle": "...",
      "tag": "CONCEPT & FIT",
      "accentColor": "#ff4d7d",
      "bullets": ["3-4 crisp bullets"],
      "metrics": [{ "label": "...", "value": "...", "note": "...", "isEstimate": true }],
      "callout": { "label": "WHY NOW", "text": "..." },
      "citations": ["..."]
    },
    {
      "slideNumber": 2,
      "title": "Real Market & Competitor Reality",
      "subtitle": "...",
      "tag": "COMPETITION",
      "accentColor": "#38bdf8",
      "bullets": ["2-3 crisp bullets"],
      "table": { "headers": ["Competitor", "₹ Price", "Channel", "Gap"], "rows": [["..."]] },
      "citations": ["..."]
    },
    {
      "slideNumber": 3,
      "title": "Marketing & Trend-Driven GTM Playbook",
      "subtitle": "...",
      "tag": "CMO PLAYBOOK",
      "accentColor": "#ff4d7d",
      "bullets": ["3-4 crisp bullets incl. hooks & top 3 channels"],
      "metrics": [{ "label": "...", "value": "...", "note": "...", "isEstimate": true }],
      "citations": ["..."]
    },
    {
      "slideNumber": 4,
      "title": "BCG-Style Operations & Unit Economics",
      "subtitle": "...",
      "tag": "UNIT ECONOMICS",
      "accentColor": "#10b981",
      "bullets": ["3 crisp MECE/ops bullets"],
      "table": { "headers": ["Line Item", "Amount (₹)", "% / Basis", "Note"], "rows": [["..."]] },
      "citations": ["..."]
    },
    {
      "slideNumber": 5,
      "title": "Sales Engine, Distribution & Lead Funnel",
      "subtitle": "...",
      "tag": "SALES & FUNNEL",
      "accentColor": "#f59e0b",
      "bullets": ["3-4 crisp bullets on where to sell & pricing tiers"],
      "funnel": [{ "stage": "...", "volume": "...", "conversion": "...", "note": "..." }],
      "citations": ["..."]
    },
    {
      "slideNumber": 6,
      "title": "90-Day Metro Rollout Plan, Risks & Verdict",
      "subtitle": "...",
      "tag": "90-DAY PLAN",
      "accentColor": "#a855f7",
      "bullets": ["2 crisp bullets incl. starter budget split in ₹"],
      "timeline": [{ "period": "Days 1-30", "focus": "...", "milestones": ["..."] }],
      "risks": [{ "risk": "...", "severity": "High", "mitigation": "..." }],
      "readinessScore": { "score": 76, "verdict": "GO / CONDITIONAL GO / NO-GO", "rationale": "..." },
      "citations": ["..."]
    }
  ]
}`;

  const res = await callLLM(
    config,
    [
      { role: 'system', content: system },
      { role: 'user', content: prompt },
    ],
    { signal, temperature: 0.35, maxTokens: 3200, timeoutMs: 90000 }
  );

  const parsed = extractJsonObject<{ title?: string; tagline?: string; slides?: PitchDeck['slides'] }>(res.content);
  const allowedSet = new Set(allCitations);

  const slides = (parsed.slides || []).slice(0, 6).map((slide, idx) => ({
    ...slide,
    slideNumber: idx + 1,
    bullets: Array.isArray(slide.bullets) ? slide.bullets : [],
    citations: Array.isArray(slide.citations)
      ? slide.citations.filter((u) => typeof u === 'string' && (allowedSet.size === 0 ? false : allowedSet.has(u)))
      : [],
  }));

  if (slides.length === 0) {
    throw new Error('Synthesizer returned 0 slides.');
  }

  return {
    title: parsed.title || idea.slice(0, 64),
    tagline: parsed.tagline || `Tier-1 India Metro Launch Plan (${metros.join(', ')})`,
    metroFocus: metros,
    generatedAt: nowIso(),
    isDemo: false,
    slides,
  };
}

async function executeLiveRun(
  run: ActiveRun,
  idea: string,
  metros: string[],
  config: ApiConfig
): Promise<void> {
  const { signal } = run.controller;

  // PHASE 1: Independent Public Research (Parallel)
  setPhase(run, 'research', '1. Public Web Research', `Agents running parallel open-web research across ${metros.join(', ')}`);

  const researchResults = await Promise.all(
    AGENT_ORDER.map((agentId) => runAgentResearch(run, agentId, idea, metros, config))
  );

  if (signal.aborted) return;

  const briefsContext = researchResults.map((r) => r.brief).join('\n\n---\n\n');
  const allCitations = Array.from(new Set(researchResults.flatMap((r) => r.citations)));

  // PHASE 2: Multi-Round War-Room Debate (2 Rounds)
  setPhase(run, 'debate', '2. War-Room Debate', '2 rounds of cross-examination on positioning, ₹ math & sales channels');
  const transcriptLines: string[] = [];

  for (let round = 1; round <= 2; round++) {
    const order: AgentId[] = round === 1 ? ['vex', 'arjun', 'rohan'] : ['arjun', 'rohan', 'vex'];
    for (const agentId of order) {
      if (signal.aborted) return;
      const msg = await runDebateTurn(
        run,
        agentId,
        idea,
        metros,
        briefsContext,
        transcriptLines.join('\n\n'),
        round,
        'debate',
        config
      );
      transcriptLines.push(`[Round ${round} — ${AGENT_PROFILES[agentId].name}]: ${msg.headline}\n${msg.body}`);
    }
  }

  // PHASE 3: Cross-Agent Approval Gate (Max 2 Revision Loops)
  let revisionLoops = 0;
  let finalVotes: AgentVote[] = [];

  while (true) {
    if (signal.aborted) return;
    setPhase(
      run,
      'approval',
      '3. Cross-Agent Approval Gate',
      revisionLoops === 0 ? 'All 3 agents voting on launch readiness' : `Re-vote after revision loop ${revisionLoops}`
    );

    const voteContext = `${briefsContext}\n\n${transcriptLines.join('\n\n')}`;
    const votes = await Promise.all(
      AGENT_ORDER.map((agentId) => runAgentVote(run, agentId, idea, metros, voteContext, revisionLoops + 1, config))
    );
    finalVotes = votes;

    const blockers = votes.filter((v) => v.vote === 'NEEDS_REVISION');
    if (blockers.length === 0 || revisionLoops >= 2) {
      break;
    }

    revisionLoops++;
    const blockerText = blockers
      .map((b) => `${AGENT_PROFILES[b.agentId].name}: ${b.blocker || b.rationale}`)
      .join(' | ');
    setPhase(run, 'debate', `Revision Loop ${revisionLoops}`, `Resolving blockers: ${blockerText}`);

    for (const agentId of AGENT_ORDER) {
      if (signal.aborted) return;
      const revMsg = await runDebateTurn(
        run,
        agentId,
        idea,
        metros,
        briefsContext,
        transcriptLines.join('\n\n'),
        revisionLoops,
        'revision',
        config,
        `Resolve these exact approval blockers concisely: ${blockerText}`
      );
      transcriptLines.push(`[Revision ${revisionLoops} — ${AGENT_PROFILES[agentId].name}]: ${revMsg.headline}\n${revMsg.body}`);
    }
  }

  if (signal.aborted) return;

  // PHASE 4: Final 6-Slide Executive Pitch Deck
  setPhase(run, 'pitch', '4. Synthesizing 6-Slide Pitch Deck', 'Structuring final executive deck with INR economics & citations');
  for (const agentId of AGENT_ORDER) {
    setAgentState(run, agentId, 'speaking', '📑 DECK', 'Building 6-slide deck...');
  }

  const votesSummary = finalVotes
    .map((v) => `${AGENT_PROFILES[v.agentId].name}: ${v.vote} — ${v.rationale}`)
    .join('\n');

  const deck = await synthesizePitchDeck(
    run,
    idea,
    metros,
    briefsContext,
    transcriptLines.join('\n\n'),
    votesSummary,
    allCitations,
    config
  );

  if (signal.aborted) return;

  emit(run, { type: 'deck', deck });
  for (const agentId of AGENT_ORDER) {
    setAgentState(run, agentId, 'approved', '🚀 READY', 'Pitch deck live!');
  }

  run.status = 'completed';
  setPhase(run, 'completed', '6-Slide Pitch Deck Ready', 'Consensus reached & deck unlocked for PDF / Markdown export.');
  emit(run, {
    type: 'status',
    status: 'completed',
    message: 'War room complete — 6-slide pitch deck ready!',
    timestamp: nowIso(),
  });
  emit(run, {
    type: 'done',
    status: 'completed',
    timestamp: nowIso(),
  });
}
