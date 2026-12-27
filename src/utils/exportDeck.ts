import type { PitchDeck } from '../types';

export function deckToMarkdown(deck: PitchDeck): string {
  const lines: string[] = [
    `# ${deck.title}`,
    `> ${deck.tagline}`,
    '',
    `- **Focus Metros:** ${deck.metroFocus.join(', ')}`,
    `- **Generated:** ${new Date(deck.generatedAt).toLocaleString('en-IN')}`,
    deck.isDemo ? `- **Mode:** Simulated Demo Preview` : `- **Mode:** Live Web-Grounded Run`,
    '',
    '---',
    '',
  ];

  for (const slide of deck.slides) {
    lines.push(`## Slide ${slide.slideNumber}: ${slide.title}`);
    lines.push(`*${slide.subtitle}*`);
    lines.push('');

    if (slide.metrics?.length) {
      lines.push('**Key Metrics:**');
      for (const m of slide.metrics) {
        lines.push(`- **${m.label}:** ${m.value}${m.note ? ` (${m.note})` : ''}`);
      }
      lines.push('');
    }

    if (slide.bullets?.length) {
      for (const b of slide.bullets) {
        lines.push(`- ${b}`);
      }
      lines.push('');
    }

    if (slide.table) {
      lines.push(`| ${slide.table.headers.join(' | ')} |`);
      lines.push(`| ${slide.table.headers.map(() => '---').join(' | ')} |`);
      for (const row of slide.table.rows) {
        lines.push(`| ${row.join(' | ')} |`);
      }
      lines.push('');
    }

    if (slide.funnel?.length) {
      lines.push('**Conversion Funnel:**');
      for (const f of slide.funnel) {
        lines.push(`- **${f.stage}:** ${f.volume}${f.conversion ? ` (${f.conversion})` : ''}${f.note ? ` — ${f.note}` : ''}`);
      }
      lines.push('');
    }

    if (slide.timeline?.length) {
      lines.push('**90-Day Rollout:**');
      for (const t of slide.timeline) {
        lines.push(`- **${t.period} — ${t.focus}:** ${t.milestones.join('; ')}`);
      }
      lines.push('');
    }

    if (slide.risks?.length) {
      lines.push('**Top Risks & Mitigations:**');
      for (const r of slide.risks) {
        lines.push(`- **[${r.severity}] ${r.risk}:** ${r.mitigation}`);
      }
      lines.push('');
    }

    if (slide.readinessScore) {
      lines.push(
        `> **Verdict:** ${slide.readinessScore.verdict} (${slide.readinessScore.score}/100) — ${slide.readinessScore.rationale}`
      );
      lines.push('');
    }

    if (slide.callout) {
      lines.push(`> **${slide.callout.label}:** ${slide.callout.text}`);
      lines.push('');
    }

    if (slide.citations?.length) {
      lines.push(`**Sources:** ${slide.citations.join(', ')}`);
      lines.push('');
    }

    lines.push('---', '');
  }

  return lines.join('\n');
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
