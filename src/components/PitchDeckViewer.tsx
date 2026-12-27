import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileJson,
  FileText,
  Maximize2,
  Minimize2,
  Printer,
  Copy,
  Check,
  ExternalLink,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import type { PitchDeck, PitchSlide } from '../types';
import { deckToMarkdown, triggerFileDownload } from '../utils/exportDeck';

interface PitchDeckViewerProps {
  deck: PitchDeck;
}

const SlideContent: React.FC<{ slide: PitchSlide; deckTitle: string; compact?: boolean; isDemo?: boolean }> = ({
  slide,
  deckTitle,
  compact = false,
  isDemo,
}) => {
  return (
    <div
      className={`flex h-full flex-col justify-between rounded-xl border border-slate-700/80 bg-[#0f172a] ${
        compact ? 'p-4' : 'p-7 md:p-9'
      }`}
      style={{
        boxShadow: `inset 0 3px 0 0 ${slide.accentColor}`,
      }}
    >
      {/* Header */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex shrink-0 items-center gap-1.5">
            <span
              className="whitespace-nowrap rounded px-2 py-0.5 font-pixel text-[9px] font-bold tracking-wider text-slate-950"
              style={{ backgroundColor: slide.accentColor }}
            >
              SLIDE {slide.slideNumber}/6 • {slide.tag}
            </span>
            {isDemo && (
              <span className="whitespace-nowrap rounded border border-amber-400/50 bg-amber-500/15 px-1.5 py-0.5 font-pixel text-[8px] text-amber-300">
                DEMO DATA
              </span>
            )}
          </div>
          <span className="truncate text-[10px] font-medium text-slate-500">{deckTitle}</span>
        </div>

        <h3 className={`mt-2.5 font-bold tracking-tight text-white ${compact ? 'text-base' : 'text-2xl md:text-3xl'}`}>
          {slide.title}
        </h3>
        <p className={`mt-0.5 text-slate-400 ${compact ? 'text-xs' : 'text-sm md:text-base'}`}>{slide.subtitle}</p>
      </div>

      {/* Body */}
      <div className={`my-3 flex-1 overflow-y-auto space-y-3 ${compact ? 'text-xs' : 'text-sm'}`}>
        {/* Metrics strip */}
        {slide.metrics && slide.metrics.length > 0 && (
          <div className={`grid gap-2 ${compact ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-4'}`}>
            {slide.metrics.map((m, i) => (
              <div
                key={i}
                className="rounded-lg border border-slate-800 bg-slate-950/75 px-3 py-2"
              >
                <div className="text-[10px] font-medium uppercase tracking-wide text-slate-400">{m.label}</div>
                <div className={`mt-0.5 font-bold text-white ${compact ? 'text-sm' : 'text-lg'}`}>{m.value}</div>
                {m.note && (
                  <div className="mt-0.5 text-[10px] text-slate-500">
                    {m.note}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Bullets */}
        {slide.bullets && slide.bullets.length > 0 && (
          <ul className="space-y-1.5">
            {slide.bullets.map((b, idx) => (
              <li key={idx} className="flex items-start gap-2 leading-relaxed text-slate-200">
                <span
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-sm"
                  style={{ backgroundColor: slide.accentColor }}
                />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        )}

        {/* Table */}
        {slide.table && slide.table.headers.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-slate-800">
            <table className="w-full border-collapse text-left text-[11px]">
              <thead className="bg-slate-950/90 text-slate-300">
                <tr>
                  {slide.table.headers.map((h, i) => (
                    <th key={i} className="border-b border-slate-800 px-2.5 py-1.5 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {slide.table.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="odd:bg-slate-900/40 even:bg-slate-950/40">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="border-b border-slate-800/60 px-2.5 py-1.5 text-slate-200">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Sales Funnel */}
        {slide.funnel && slide.funnel.length > 0 && (
          <div className="space-y-1.5">
            {slide.funnel.map((f, idx) => {
              const widthPct = Math.max(46, 100 - idx * 14);
              return (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5"
                  style={{ width: compact ? '100%' : `${widthPct}%` }}
                >
                  <div>
                    <div className="font-semibold text-amber-200">{f.stage}</div>
                    {f.note && <div className="text-[10px] text-slate-400">{f.note}</div>}
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono font-bold text-white">{f.volume}</div>
                    {f.conversion && f.conversion !== '—' && (
                      <div className="text-[10px] text-emerald-300">{f.conversion} conv</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 90-Day Timeline */}
        {slide.timeline && slide.timeline.length > 0 && (
          <div className={`grid gap-2 ${compact ? 'grid-cols-1' : 'grid-cols-3'}`}>
            {slide.timeline.map((t, idx) => (
              <div key={idx} className="rounded-lg border border-slate-800 bg-slate-950/75 p-2.5">
                <div className="font-pixel text-[9px] text-purple-300">{t.period}</div>
                <div className="mt-0.5 text-xs font-bold text-white">{t.focus}</div>
                <ul className="mt-1.5 space-y-1 text-[11px] text-slate-300">
                  {t.milestones.map((m, mi) => (
                    <li key={mi}>• {m}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {/* Risks */}
        {slide.risks && slide.risks.length > 0 && (
          <div className="space-y-1.5">
            {slide.risks.map((r, idx) => (
              <div key={idx} className="flex items-start gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-1.5 text-[11px]">
                <ShieldAlert
                  className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                    r.severity === 'High'
                      ? 'text-red-400'
                      : r.severity === 'Medium'
                        ? 'text-amber-400'
                        : 'text-sky-400'
                  }`}
                />
                <div>
                  <span className="font-semibold text-white">{r.risk}</span>
                  <span className="ml-1.5 rounded bg-slate-800 px-1 text-[9px] text-slate-300">{r.severity}</span>
                  <div className="text-slate-400">{r.mitigation}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Readiness Verdict */}
        {slide.readinessScore && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/40 bg-emerald-950/35 px-3.5 py-2.5">
            <div>
              <div className="flex items-center gap-1.5 font-pixel text-[10px] text-emerald-300">
                <TrendingUp className="h-3.5 w-3.5" />
                {slide.readinessScore.verdict}
              </div>
              <p className="mt-1 text-[11px] text-slate-300">{slide.readinessScore.rationale}</p>
            </div>
            <div className="shrink-0 text-right">
              <div className="font-pixel text-2xl font-bold text-emerald-300">{slide.readinessScore.score}</div>
              <div className="text-[9px] text-slate-400">/100 READY</div>
            </div>
          </div>
        )}

        {/* Callout */}
        {slide.callout && (
          <div className="rounded-lg border border-sky-500/35 bg-sky-950/30 px-3 py-2 text-[11px]">
            <span className="font-pixel text-[9px] text-sky-300">{slide.callout.label}: </span>
            <span className="text-slate-200">{slide.callout.text}</span>
          </div>
        )}
      </div>

      {/* Footer citations */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2 text-[10px] text-slate-500">
        <div className="flex flex-wrap items-center gap-2">
          {slide.citations && slide.citations.length > 0 ? (
            <>
              <span className="font-semibold text-slate-400">Sources:</span>
              {slide.citations.slice(0, 3).map((url, idx) => {
                let host = url;
                try {
                  host = new URL(url).hostname.replace(/^www\./, '');
                } catch {
                  // ignore
                }
                return (
                  <a
                    key={idx}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-0.5 text-sky-400 hover:underline"
                  >
                    {host}
                    <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                );
              })}
            </>
          ) : (
            <span>MetroFoundry • India Tier-1 Metro Edition</span>
          )}
        </div>
        <span className="font-mono text-slate-500">₹ INR</span>
      </div>
    </div>
  );
};

export const PitchDeckViewer: React.FC<PitchDeckViewerProps> = ({ deck }) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);

  const slide = deck.slides[activeIdx] || deck.slides[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!fullscreen) return;
      if (e.key === 'ArrowRight') {
        setActiveIdx((i) => Math.min(deck.slides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setActiveIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Escape') {
        setFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen, deck.slides.length]);

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(deckToMarkdown(deck));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownloadMd = () => {
    const slug = deck.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 36) || 'metrofoundry-deck';
    triggerFileDownload(`${slug}.md`, deckToMarkdown(deck), 'text/markdown;charset=utf-8');
  };

  const handleDownloadJson = () => {
    const slug = deck.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 36) || 'metrofoundry-deck';
    triggerFileDownload(`${slug}.json`, JSON.stringify(deck, null, 2), 'application/json;charset=utf-8');
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <>
      {/* Embedded Right-Panel Deck View */}
      <div className="flex h-full flex-col gap-2.5">
        {/* Export Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-slate-800 bg-slate-950/70 p-2">
          <div className="flex items-center gap-1">
            <button
              onClick={handlePrintPdf}
              className="voxel-btn flex items-center gap-1 rounded-md border border-emerald-400/50 bg-emerald-500/15 px-2 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
              title="Print-optimized 16:9 PDF export"
            >
              <Printer className="h-3.5 w-3.5" /> PDF
            </button>
            <button
              onClick={handleCopyMarkdown}
              className="voxel-btn flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-200 hover:border-slate-500"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy MD'}
            </button>
            <button
              onClick={handleDownloadMd}
              className="voxel-btn flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-200 hover:border-slate-500"
              title="Download Markdown"
            >
              <FileText className="h-3.5 w-3.5" /> .MD
            </button>
            <button
              onClick={handleDownloadJson}
              className="voxel-btn flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-200 hover:border-slate-500"
              title="Download JSON"
            >
              <FileJson className="h-3.5 w-3.5" /> .JSON
            </button>
          </div>
          <button
            onClick={() => setFullscreen(true)}
            className="voxel-btn flex items-center gap-1 rounded-md border border-sky-400/50 bg-sky-500/15 px-2 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25"
          >
            <Maximize2 className="h-3.5 w-3.5" /> Present
          </button>
        </div>

        {/* Active Slide */}
        <div className="min-h-0 flex-1 overflow-hidden">
          <SlideContent slide={slide} deckTitle={deck.title} compact isDemo={deck.isDemo} />
        </div>

        {/* Slide Thumbnails & Prev/Next */}
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
            disabled={activeIdx === 0}
            className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-white disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="flex flex-1 items-center justify-center gap-1.5 overflow-x-auto">
            {deck.slides.map((s, idx) => (
              <button
                key={s.slideNumber}
                onClick={() => setActiveIdx(idx)}
                className={`flex h-7 w-9 shrink-0 items-center justify-center rounded-md border font-pixel text-[10px] font-bold transition ${
                  idx === activeIdx
                    ? 'border-white bg-slate-800 text-white shadow-voxel-sm'
                    : 'border-slate-800 bg-slate-950 text-slate-500 hover:border-slate-600 hover:text-slate-300'
                }`}
                style={idx === activeIdx ? { borderColor: s.accentColor } : undefined}
              >
                {s.slideNumber}
              </button>
            ))}
          </div>
          <button
            onClick={() => setActiveIdx((i) => Math.min(deck.slides.length - 1, i + 1))}
            disabled={activeIdx === deck.slides.length - 1}
            className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-white disabled:opacity-35"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Fullscreen Presentation Modal */}
      {fullscreen && (
        <div className="no-print fixed inset-0 z-50 flex flex-col bg-[#060a13]/95 p-4 backdrop-blur-md md:p-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="font-pixel text-xs font-bold text-sky-300">EXECUTIVE DECK</span>
              <span className="truncate text-sm font-semibold text-white">{deck.title}</span>
              <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                Arrow keys ← → • Esc to exit
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrintPdf}
                className="voxel-btn flex items-center gap-1.5 rounded-lg border border-emerald-400/60 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200"
              >
                <Download className="h-3.5 w-3.5" /> Export PDF
              </button>
              <button
                onClick={() => setFullscreen(false)}
                className="voxel-btn flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-white"
              >
                <Minimize2 className="h-3.5 w-3.5" /> Exit
              </button>
            </div>
          </div>

          <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 items-center gap-3">
            <button
              onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
              disabled={activeIdx === 0}
              className="rounded-xl border border-slate-700 bg-slate-900/90 p-3 text-slate-200 hover:border-slate-400 disabled:opacity-30"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <div className="aspect-video max-h-full w-full overflow-hidden">
              <SlideContent slide={slide} deckTitle={deck.title} isDemo={deck.isDemo} />
            </div>
            <button
              onClick={() => setActiveIdx((i) => Math.min(deck.slides.length - 1, i + 1))}
              disabled={activeIdx === deck.slides.length - 1}
              className="rounded-xl border border-slate-700 bg-slate-900/90 p-3 text-slate-200 hover:border-slate-400 disabled:opacity-30"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>

          <div className="mt-3 flex items-center justify-center gap-2">
            {deck.slides.map((s, idx) => (
              <button
                key={s.slideNumber}
                onClick={() => setActiveIdx(idx)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  idx === activeIdx
                    ? 'bg-slate-800 text-white'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-600'
                }`}
                style={idx === activeIdx ? { borderColor: s.accentColor } : undefined}
              >
                {s.slideNumber}. {s.tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Print-Only 16:9 Landscape Deck Pages for PDF Export */}
      <div className="print-deck-only">
        {deck.slides.map((s) => (
          <div key={s.slideNumber} className="print-slide-page">
            <SlideContent slide={s} deckTitle={deck.title} isDemo={deck.isDemo} />
          </div>
        ))}
      </div>
    </>
  );
};
