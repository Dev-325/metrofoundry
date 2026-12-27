import type { AgentId, DebateMessage, PitchDeck, ResearchLogEntry } from './types.js';

export interface DemoStep {
  delayMs: number;
  phase?: 'research' | 'debate' | 'approval' | 'pitch';
  phaseLabel?: string;
  phaseDetail?: string;
  agentState?: { agentId: AgentId; state: 'researching' | 'speaking' | 'debating' | 'approved' | 'needs_revision'; blipText: string; punchline: string };
  research?: ResearchLogEntry;
  message?: DebateMessage;
  vote?: { agentId: AgentId; vote: 'APPROVED' | 'NEEDS_REVISION'; rationale: string; blocker?: string; round: number };
}

export function buildDemoDeck(idea: string, metros: string[]): PitchDeck {
  const focus = metros.length > 0 ? metros : ['Bengaluru', 'Mumbai', 'Delhi NCR'];
  const pilot = focus.slice(0, 2).join(' + ');
  const shortIdea = idea.trim().slice(0, 68) || 'Chai-Free High-Protein Cold Brew Cans for Indian Tech Parks';

  return {
    title: shortIdea,
    tagline: `DEMO SIMULATION — Tier-1 India Metro Launch Blueprint (${pilot} first, expanding across ${focus.length} metros)`,
    metroFocus: focus,
    generatedAt: new Date().toISOString(),
    isDemo: true,
    slides: [
      {
        slideNumber: 1,
        title: 'Refined Concept & India Metro Opportunity',
        subtitle: `Sharpened positioning for ${pilot} before pan-metro expansion`,
        tag: 'CONCEPT & FIT',
        accentColor: '#ff4d7d',
        bullets: [
          `Refined pitch: Convert "${shortIdea}" into a repeatable, high-frequency metro habit anchored at ₹149–₹249 [Estimate] instead of a vague broad-market offering.`,
          `Primary ICP: 24–38 y/o salaried professionals in ${pilot} tech parks and dense residential clusters (Koramangala, Indiranagar, Hitech City, Andheri East, CyberHub).`,
          'Why Indian metros now: Quick-commerce 10-minute expectations + UPI autopay normalization + rising spend on convenient, transparent-label upgrades.',
          'Core wedge: Start with one hero SKU/tier sold through dense micro-markets to avoid burning marketing budget on unfocused pan-India awareness.',
        ],
        metrics: [
          { label: 'Pilot Metros', value: pilot, note: 'High density & fast feedback' },
          { label: 'Target AOV', value: '₹199', note: 'Single/combo entry [Estimate]', isEstimate: true },
          { label: '30-Day Target', value: '450 orders', note: '15 orders/day pilot [Estimate]', isEstimate: true },
          { label: 'Payback Window', value: '< 60 days', note: 'With repeat cohort [Estimate]', isEstimate: true },
        ],
        callout: {
          label: 'DEMO NOTICE',
          text: 'This is a simulated preview deck generated in Demo Mode. Connect your API Base URL, Key, and Model Name in API Config to run live web-researched debates.',
        },
        citations: ['https://www.npci.org.in/', 'https://blinkit.com/'],
      },
      {
        slideNumber: 2,
        title: 'Real Market & Competitor Reality',
        subtitle: 'Benchmarked metro players, ₹ price bands & clear white space',
        tag: 'COMPETITION',
        accentColor: '#38bdf8',
        bullets: [
          'Incumbents dominate broad brand recall on Amazon & modern trade, leaving hyper-local speed and freshness-first micro-bundles underserved.',
          'Quick-commerce listing fees and promo burn compress margins below ₹300 AOV unless bundles lift cart value [Estimate].',
          'Clear gap: Transparent unit pricing + WhatsApp reorder reminders + curated office/society starter packs.',
        ],
        table: {
          headers: ['Player Type', 'Typical ₹ Price', 'Primary Channel', 'Exploitable Gap'],
          rows: [
            ['National Incumbents', '₹220–₹380 [Estimate]', 'Modern Trade / Amazon', 'Slow feedback loop, generic positioning'],
            ['VC-Funded D2C Brands', '₹249–₹499 [Estimate]', 'Blinkit / Zepto / Meta Ads', 'High CAC, discount-heavy retention'],
            ['Unorganized Local', '₹60–₹130 [Estimate]', 'Neighborhood Kirana', 'Inconsistent quality & poor branding'],
            ['MetroFoundry Pilot', '₹199 / ₹549 bundle', 'WhatsApp + Tech Park + Q-Comm', 'Direct feedback + higher combo margin'],
          ],
        },
        citations: ['https://zepto.co.in/', 'https://blinkit.com/', 'https://ondc.org/'],
      },
      {
        slideNumber: 3,
        title: 'Marketing & Trend-Driven GTM Playbook',
        subtitle: 'High-signal Indian metro hooks & organic-first acquisition loops',
        tag: 'CMO PLAYBOOK',
        accentColor: '#ff4d7d',
        bullets: [
          'Positioning hook: Brutally transparent comparison Reels ("What ₹199 actually buys you in Bengaluru vs. big brands").',
          'Channel 1 — Creator seeding: 30 micro-creators (5k–25k followers) in target pincodes paid in product + ₹1,500–₹2,500 affiliate bonus [Estimate].',
          'Channel 2 — Hyper-local societies & tech parks: QR tasting stands driving straight to a WhatsApp catalog with first-order ₹50 instant off.',
          'Channel 3 — Retention loop: Day-7 WhatsApp nudge ("Reorder 4-pack with zero delivery fee") aiming for 30%+ repeat by Day 30 [Estimate].',
        ],
        metrics: [
          { label: 'Target Blended CAC', value: '₹145', note: 'Weighted organic+field [Estimate]', isEstimate: true },
          { label: 'Creator Seed Batch', value: '30 local', note: 'Micro-creators per pilot city', isEstimate: true },
          { label: 'First Hook Format', value: '15s Reels', note: 'Cost-breakdown & blind taste' },
          { label: 'Day-30 Repeat Goal', value: '28–35%', note: 'Via WhatsApp reorder [Estimate]', isEstimate: true },
        ],
        citations: ['https://business.whatsapp.com/'],
      },
      {
        slideNumber: 4,
        title: 'BCG-Style Operations & Unit Economics',
        subtitle: 'MECE cost stack & fulfillment reality in Indian Tier-1 metros',
        tag: 'UNIT ECONOMICS',
        accentColor: '#10b981',
        bullets: [
          'MECE Operating Model: (1) Contract/lean batch production → (2) Single metro dark-store/hub → (3) Last-mile via Porter/Shadowfax/Swiggy Genie or B2B crate drops.',
          'Regulatory checklist: GST registration, FSSAI (if F&B), Shops & Establishments, and clean packaging/MRP labeling before Q-commerce onboarding.',
          'Key bottleneck: Single-unit delivery burns ₹45–₹65/order [Estimate]; enforcing a ₹499 minimum pack or B2B drop protects contribution margin.',
        ],
        table: {
          headers: ['Line Item (per ₹549 3-Pack)', 'Amount (₹)', '% of Rev', 'Source / Basis'],
          rows: [
            ['Selling Price (incl. GST net base)', '₹549', '100%', '[Estimate] Pilot combo'],
            ['COGS + Packaging', '-₹195', '35.5%', '[Estimate] Contract run'],
            ['Fulfillment / Last-Mile / Pick-Pack', '-₹72', '13.1%', '[Estimate] Hyperlocal drop'],
            ['Payment Gateway / WhatsApp / Misc', '-₹18', '3.3%', '[Estimate] ~2% UPI/PG + msg'],
            ['Contribution Margin (pre-CAC)', '₹264', '48.1%', '[Estimate] 549 - 285 = ₹264'],
          ],
        },
        citations: ['https://foscos.fssai.gov.in/', 'https://www.gst.gov.in/'],
      },
      {
        slideNumber: 5,
        title: 'Sales Engine, Distribution & Lead Funnel',
        subtitle: 'Where customers actually pay from Week 1 onward',
        tag: 'SALES & FUNNEL',
        accentColor: '#f59e0b',
        bullets: [
          'Track A (B2C Cashflow): Gated apartment weekend pop-ups (MyGate/NoBrokerHood activations) + WhatsApp UPI link checkout.',
          'Track B (B2B Anchor): 20 corporate tech park pantries / coworking desks (WeWork, Awfis, IndiQube) on weekly standing invoices.',
          'Pricing psychology: Single trial at ₹199 (low friction) → 3-Pack Hero at ₹549 (best margin) → Monthly Pass at ₹1,899 (cash upfront).',
          'Hold off on Blinkit/Zepto until Month 3 when velocity hits 30+ orders/day per hub so listing fees & ad-spend do not drain working capital.',
        ],
        funnel: [
          { stage: '1. Local Touchpoints', volume: '5,000 / mo', conversion: '—', note: 'Reels + Park QR + Society stalls [Estimate]' },
          { stage: '2. WhatsApp / Lead Opt-in', volume: '750 leads', conversion: '15%', note: 'Instant trial voucher [Estimate]' },
          { stage: '3. First Paid Order', volume: '225 orders', conversion: '30%', note: '₹199 trial or ₹549 pack [Estimate]' },
          { stage: '4. Repeat / B2B Retainer', volume: '78 accounts', conversion: '35%', note: 'Month-2 recurring core [Estimate]' },
        ],
        citations: ['https://www.mygate.com/', 'https://ondc.org/'],
      },
      {
        slideNumber: 6,
        title: '90-Day Metro Rollout, Risks & Verdict',
        subtitle: 'Lean starter budget split, top risks & executive Go/No-Go',
        tag: '90-DAY PLAN',
        accentColor: '#a855f7',
        bullets: [
          'Starter 90-Day Pilot Budget: ₹3.5L total [Estimate] — Inventory/Build ₹1.3L (37%) | Field Activations & Creators ₹1.0L (29%) | Fulfillment & Compliance ₹0.6L (17%) | Buffer ₹0.6L (17%).',
          'Expand to Metro #3 & #4 ONLY after Pilot hits ≥25% contribution margin post-CAC and ≥30% Day-30 repeat.',
        ],
        timeline: [
          {
            period: 'Days 1–30',
            focus: `Validate in ${pilot.split(' + ')[0]}`,
            milestones: ['Lock compliance & hero SKU', 'Run 4 society/tech-park pop-ups', 'Hit first 150 paid orders'],
          },
          {
            period: 'Days 31–60',
            focus: 'Repeat & B2B Lock-in',
            milestones: ['Onboard 10 coworking/office accounts', 'Seed 30 micro-creators', 'Drop blended CAC below ₹150'],
          },
          {
            period: 'Days 61–90',
            focus: 'Scale Second Metro',
            milestones: ['Replicate playbook in Metro #2', 'Evaluate Q-Commerce dark-store entry', 'Target ₹4.5L+ monthly run-rate'],
          },
        ],
        risks: [
          {
            risk: 'Q-Commerce ad burn & low AOV squeeze',
            severity: 'High',
            mitigation: 'Lead with bundles (₹549+) & delay Blinkit/Zepto until Month 3 velocity proof.',
          },
          {
            risk: 'Slow corporate procurement cycles',
            severity: 'Medium',
            mitigation: 'Target startup offices (25–150 seats) using direct admin UPI/card billing.',
          },
          {
            risk: 'Quality drift across metro hubs',
            severity: 'Low',
            mitigation: 'Single-hub QA checklist before replicating to a second city.',
          },
        ],
        readinessScore: {
          score: 78,
          verdict: 'CONDITIONAL GO (PILOT)',
          rationale: 'Strong metro wedge if single-unit delivery drag is solved via ₹549+ bundles. Run live AI mode with real web citations to validate exact category competitors.',
        },
        citations: ['https://www.startupindia.gov.in/', 'https://www.gst.gov.in/'],
      },
    ],
  };
}

export function buildDemoTimeline(idea: string, metros: string[]): DemoStep[] {
  const focus = metros.length > 0 ? metros : ['Bengaluru', 'Mumbai', 'Delhi NCR'];
  const pilot = focus.slice(0, 2).join(' + ');
  const now = () => new Date().toISOString();

  return [
    {
      delayMs: 300,
      phase: 'research',
      phaseLabel: '1. Public Web Research',
      phaseDetail: `Simulated Demo Mode: agents researching ${focus.join(', ')} public market signals`,
    },
    {
      delayMs: 700,
      agentState: { agentId: 'vex', state: 'researching', blipText: '🔍 TREND?', punchline: 'Scanning India metro Reels...' },
      research: {
        id: 'demo-r1',
        agentId: 'vex',
        timestamp: now(),
        type: 'search',
        query: `${idea.slice(0, 40)} India metro trends competitors 2025`,
        summary: 'Demo search executed for consumer trends & creator hooks across Tier-1 Indian metros.',
        results: [
          { title: 'India Quick Commerce & D2C Metro Report (Demo)', url: 'https://blinkit.com/', snippet: 'Urban consumers in Bengaluru, Mumbai & NCR shifting to 10-min convenience bundles.' },
          { title: 'WhatsApp Business India Adoption (Demo)', url: 'https://business.whatsapp.com/', snippet: 'Direct catalog & UPI checkout loops lifting repeat conversion in metros.' },
        ],
      },
    },
    {
      delayMs: 750,
      agentState: { agentId: 'arjun', state: 'researching', blipText: '📊 MECE', punchline: 'Checking FSSAI & GST norms...' },
      research: {
        id: 'demo-r2',
        agentId: 'arjun',
        timestamp: now(),
        type: 'blocked',
        url: 'https://www.statista.com/outlook/india-d2c-market',
        domain: 'statista.com',
        status: 'blocked_login_or_paywall',
        summary: 'Known login-wall or paywall domain (statista.com) — aborted immediately per sandbox policy.',
      },
    },
    {
      delayMs: 700,
      agentState: { agentId: 'rohan', state: 'researching', blipText: '💰 FUNNEL', punchline: 'Checking Blinkit & ONDC fees...' },
      research: {
        id: 'demo-r3',
        agentId: 'rohan',
        timestamp: now(),
        type: 'scrape',
        url: 'https://ondc.org/',
        domain: 'ondc.org',
        title: 'ONDC Open Network — Seller Info (Demo)',
        status: 'ok',
        summary: 'Scraped open public docs (demo sample): lower commission alternative vs closed marketplaces.',
        keyFacts: [
          'Open network lets D2C sellers connect across multiple buyer apps.',
          'Strong fit for hyperlocal Bengaluru & Delhi NCR fulfillment.',
        ],
      },
    },
    {
      delayMs: 850,
      agentState: { agentId: 'vex', state: 'speaking', blipText: '🔥 HOOK!', punchline: 'Found the viral metro wedge!' },
      message: {
        id: 'demo-m1',
        agentId: 'vex',
        phase: 'research',
        timestamp: now(),
        headline: 'VEX Research Brief — Brand & Viral Wedge',
        blipText: '🔥 TREND!',
        body: `[DEMO] In ${pilot}, metro buyers scroll past generic pitch decks and respond to price-transparency Hooks ("What ₹199 actually buys vs incumbents"). Micro-creators (5k–25k) in Indiranagar, Bandra & CyberHub convert far better per ₹ than broad Meta ads. [Estimate] Target ₹145 blended CAC via creator seeding + WhatsApp waitlist.`,
        citations: ['https://business.whatsapp.com/', 'https://blinkit.com/'],
      },
    },
    {
      delayMs: 850,
      agentState: { agentId: 'arjun', state: 'speaking', blipText: '₹ MARGIN?', punchline: 'Single-unit delivery bleeds!' },
      message: {
        id: 'demo-m2',
        agentId: 'arjun',
        phase: 'research',
        timestamp: now(),
        headline: 'ARJUN Research Brief — Ops & Unit Economics',
        blipText: '📊 MECE',
        body: `[DEMO] Note: statista.com hit a paywall gate and was skipped. Moving to open compliance & logistics math: selling a single ₹199 SKU with ₹55–₹65 [Estimate] hyperlocal delivery leaves almost zero room for CAC. A ₹549 3-pack bundle holds ₹264 [Estimate] contribution margin (48.1%) before CAC: ₹549 - ₹195 COGS - ₹72 delivery - ₹18 PG/misc.`,
        citations: ['https://foscos.fssai.gov.in/', 'https://www.gst.gov.in/'],
      },
    },
    {
      delayMs: 850,
      agentState: { agentId: 'rohan', state: 'speaking', blipText: '🤝 DEAL!', punchline: 'Start with 20 tech parks!' },
      message: {
        id: 'demo-m3',
        agentId: 'rohan',
        phase: 'research',
        timestamp: now(),
        headline: 'ROHAN Research Brief — Week-1 Revenue Channels',
        blipText: '💰 CLOSE!',
        body: `[DEMO] Skip burning cash on Blinkit/Zepto ads in Month 1. Two faster Week-1 cash channels in ${pilot}: (1) 4 weekend gated-society pop-ups (MyGate/NoBrokerHood) with UPI QR checkout, (2) 20 mid-sized startup/coworking offices (25–150 seats) on weekly standing invoices. Keep ₹199 strictly as a stall trial, push ₹549 3-pack for reorders.`,
        citations: ['https://www.mygate.com/', 'https://ondc.org/'],
      },
    },
    {
      delayMs: 650,
      phase: 'debate',
      phaseLabel: '2. War-Room Debate',
      phaseDetail: 'Round 1 & 2 — Agents stress-testing CAC, margins & rollout speed',
    },
    {
      delayMs: 950,
      agentState: { agentId: 'arjun', state: 'debating', blipText: '⚠️ RISK!', punchline: 'Objection on ₹145 CAC!' },
      message: {
        id: 'demo-m4',
        agentId: 'arjun',
        phase: 'debate',
        round: 1,
        challengeTarget: 'vex',
        timestamp: now(),
        headline: 'Round 1 — Arjun Challenges Vex’s CAC Assumption',
        blipText: '⚠️ RISK!',
        body: `[DEMO] @VEX, ₹145 blended CAC only holds if organic Reels and pop-up sampling carry 60%+ of volume. If paid Instagram takes over in Mumbai/Delhi NCR, CAC jumps to ₹320–₹480 [Estimate]. Prove the payback math under a conservative ₹260 CAC stress test before we commit a ₹1.0L creator budget.`,
      },
    },
    {
      delayMs: 950,
      agentState: { agentId: 'rohan', state: 'debating', blipText: '🎯 PILOT!', punchline: 'Lock 1 city, hit 150 orders!' },
      message: {
        id: 'demo-m5',
        agentId: 'rohan',
        phase: 'debate',
        round: 1,
        challengeTarget: 'arjun',
        timestamp: now(),
        headline: 'Round 1 — Rohan Pushes Back on Slow Rollout',
        blipText: '💰 CLOSE!',
        body: `[DEMO] @ARJUN fair stress test, so let's cap downside cleanly: run the first 30 days exclusively in ${focus[0]} with a ₹549 minimum reorder pack. If 10 coworking/office desks reorder at ₹1,899/mo [Estimate], B2B covers fixed hub cost while B2C proves repeat velocity—zero premature Q-commerce burn.`,
      },
    },
    {
      delayMs: 950,
      agentState: { agentId: 'vex', state: 'debating', blipText: '⚡ VIRAL!', punchline: 'Bundle-first hook locked!' },
      message: {
        id: 'demo-m6',
        agentId: 'vex',
        phase: 'debate',
        round: 2,
        timestamp: now(),
        headline: 'Round 2 — Vex Sharpens Positioning Around Bundles',
        blipText: '📣 HOOK?',
        body: `[DEMO] Sold on the ₹549 3-pack anchor. I'll re-frame all creator scripts around the "₹183/unit pack vs ₹250+ cafe/retail" hook and drive QR scans straight to WhatsApp reorder automation—dropping repeat-order CAC close to ₹20 [Estimate].`,
      },
    },
    {
      delayMs: 700,
      phase: 'approval',
      phaseLabel: '3. Cross-Agent Approval Gate',
      phaseDetail: 'Checking consensus on pilot scope, ₹ margins & Week-1 sales engine',
    },
    {
      delayMs: 800,
      agentState: { agentId: 'vex', state: 'approved', blipText: '✅ PASS', punchline: 'Brand wedge is sharp!' },
      vote: {
        agentId: 'vex',
        vote: 'APPROVED',
        round: 1,
        rationale: 'Clear ₹183/unit value hook paired with hyperlocal creator seeding and WhatsApp repeat loop.',
      },
    },
    {
      delayMs: 800,
      agentState: { agentId: 'arjun', state: 'approved', blipText: '✅ PASS', punchline: 'Unit math checks out!' },
      vote: {
        agentId: 'arjun',
        vote: 'APPROVED',
        round: 1,
        rationale: '₹549 hero bundle preserves ₹264 [Estimate] contribution margin while delaying high-burn Q-commerce to Month 3.',
      },
    },
    {
      delayMs: 800,
      agentState: { agentId: 'rohan', state: 'approved', blipText: '✅ PASS', punchline: 'Ready to close Week 1!' },
      vote: {
        agentId: 'rohan',
        vote: 'APPROVED',
        round: 1,
        rationale: 'Dual society pop-up + startup office retainer funnel generates immediate cash in pilot metro.',
      },
    },
    {
      delayMs: 700,
      phase: 'pitch',
      phaseLabel: '4. Synthesizing 6-Slide Deck',
      phaseDetail: 'Compiling final executive blueprint in ₹ INR',
    },
    {
      delayMs: 900,
    },
  ];
}
