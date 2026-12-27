import React, { useEffect, useState } from 'react';
import { X, Eye, EyeOff, KeyRound, Globe, Cpu, CheckCircle2, AlertCircle, Loader2, Play, ShieldCheck } from 'lucide-react';
import type { ApiConfig } from '../types';

interface ApiConfigModalProps {
  open: boolean;
  initialConfig: ApiConfig | null;
  onClose: () => void;
  onSave: (config: ApiConfig) => void;
  onClear: () => void;
  onEnterDemoMode: () => void;
  isFirstLaunch?: boolean;
}

const EXAMPLE_PROVIDERS = [
  { label: 'OpenAI', url: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  { label: 'OpenRouter', url: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini' },
  { label: 'Groq', url: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile' },
  { label: 'Gemini', url: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-2.5-flash' },
  { label: 'Ollama', url: 'http://localhost:11434/v1', model: 'llama3.1' },
];

export const ApiConfigModal: React.FC<ApiConfigModalProps> = ({
  open,
  initialConfig,
  onClose,
  onSave,
  onClear,
  onEnterDemoMode,
  isFirstLaunch,
}) => {
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [availableModels, setAvailableModels] = useState<{ id: string; name?: string }[]>([]);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (open) {
      setBaseUrl(initialConfig?.baseUrl || '');
      setApiKey(initialConfig?.apiKey || '');
      setModel(initialConfig?.model || '');
      setAvailableModels([]);
      setTestResult(null);
    }
  }, [open, initialConfig]);

  if (!open) return null;

  const handleFetchModels = async () => {
    if (!baseUrl.trim()) {
      setTestResult({ ok: false, message: 'Enter your API Base URL first to fetch available models.' });
      return;
    }
    setFetchingModels(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/list-models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ baseUrl: baseUrl.trim(), apiKey: apiKey.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.ok && Array.isArray(data.models) && data.models.length > 0) {
        setAvailableModels(data.models);
        if (!model.trim()) {
          setModel(data.models[0].id);
        }
        setTestResult({
          ok: true,
          message: `Found ${data.models.length} models — click one below to select it.`,
        });
      } else {
        setTestResult({ ok: false, message: data.error || 'No models returned by this endpoint.' });
      }
    } catch (err) {
      setTestResult({
        ok: false,
        message: err instanceof Error ? err.message : 'Unable to fetch models from endpoint.',
      });
    } finally {
      setFetchingModels(false);
    }
  };

  const handleTest = async () => {
    if (!baseUrl.trim() || !model.trim()) {
      setTestResult({ ok: false, message: 'Enter both API Base URL and Model Name first.' });
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          baseUrl: baseUrl.trim(),
          apiKey: apiKey.trim(),
          model: model.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setTestResult({
          ok: true,
          message: `Connected in ${data.latencyMs}ms! Reply: "${data.reply}"`,
        });
      } else {
        setTestResult({ ok: false, message: data.error || 'Connection test failed.' });
      }
    } catch (err) {
      setTestResult({
        ok: false,
        message: err instanceof Error ? err.message : 'Unable to reach local backend proxy.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!baseUrl.trim() || !model.trim()) {
      setTestResult({ ok: false, message: 'API Base URL and Model Name are required.' });
      return;
    }
    onSave({
      baseUrl: baseUrl.trim(),
      apiKey: apiKey.trim(),
      model: model.trim(),
    });
    onClose();
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border-2 border-slate-700/90 bg-[#0f1729] shadow-[0_12px_0_0_rgba(2,6,23,0.7),0_25px_60px_rgba(0,0,0,0.65)]">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 bg-gradient-to-r from-slate-900 via-[#15203b] to-slate-900 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
              <h2 className="font-pixel text-sm font-bold tracking-wider text-white">
                CONNECT YOUR AI ENGINE
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Any OpenAI-compatible <code className="rounded bg-slate-800 px-1 text-sky-300">/chat/completions</code> endpoint works.
              Stored strictly in your browser&apos;s <code className="text-slate-300">localStorage</code>.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-700/80 bg-slate-900 p-1.5 text-slate-400 hover:border-slate-500 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 p-5">
          {/* Quick Reference Chips (user-clicked only, nothing prefilled) */}
          <div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Quick Fill Format Examples
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {EXAMPLE_PROVIDERS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setBaseUrl(p.url);
                    setModel(p.model);
                    setTestResult(null);
                  }}
                  className="voxel-btn rounded-md border border-slate-700 bg-slate-900/90 px-2 py-1 text-[11px] font-medium text-slate-300 hover:border-sky-400/60 hover:text-sky-200"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Base URL */}
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <Globe className="h-3.5 w-3.5 text-sky-400" />
              API Base URL
            </label>
            <input
              type="text"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://api.openai.com/v1  or  https://openrouter.ai/api/v1"
              className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400"
              autoComplete="off"
            />
            <p className="mt-1 text-[10px] text-slate-500">
              Examples: api.groq.com/openai/v1 • generativelanguage.googleapis.com/v1beta/openai • localhost:11434/v1
            </p>
          </div>

          {/* API Key */}
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <KeyRound className="h-3.5 w-3.5 text-amber-400" />
              API Key
              <span className="text-[10px] font-normal text-slate-500">(optional for local Ollama)</span>
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Paste your API key here (never hardcoded or saved on disk)"
                className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3 py-2 pr-10 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowKey((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Model Name */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <Cpu className="h-3.5 w-3.5 text-emerald-400" />
                Model Name
              </label>
              <button
                type="button"
                onClick={handleFetchModels}
                disabled={fetchingModels || !baseUrl.trim()}
                className="flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-45"
              >
                {fetchingModels ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : null}
                <span>Fetch Models</span>
              </button>
            </div>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="gpt-4o-mini  |  gemini-2.5-flash  |  llama-3.3-70b-versatile"
              className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-1 focus:ring-emerald-400"
              autoComplete="off"
            />
            {availableModels.length > 0 && (
              <div className="mt-1.5 flex max-h-20 flex-wrap gap-1 overflow-y-auto">
                {availableModels.slice(0, 24).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setModel(m.id);
                      setTestResult(null);
                    }}
                    className={`rounded border px-1.5 py-0.5 font-mono text-[10px] transition ${
                      model === m.id
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                    }`}
                    title={m.name || m.id}
                  >
                    {m.id}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Privacy Note */}
          <div className="flex items-start gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-[11px] text-slate-400">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <span>
              Your key stays in this browser&apos;s <code className="text-slate-300">localStorage</code> and is forwarded per-request through the local Express proxy (<code className="text-slate-300">localhost:4000</code>).
            </span>
          </div>

          {/* Test Result Banner */}
          {testResult && (
            <div
              className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                testResult.ok
                  ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-200'
                  : 'border-red-500/50 bg-red-950/50 text-red-200'
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              )}
              <span className="break-words">{testResult.message}</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTest}
                disabled={testing}
                className="voxel-btn flex items-center gap-1.5 rounded-lg border border-sky-400/60 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 shadow-voxel-sm hover:bg-sky-500/25 disabled:opacity-60"
              >
                {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                <span>Test Connection</span>
              </button>
              {initialConfig && (
                <button
                  type="button"
                  onClick={() => {
                    onClear();
                    setBaseUrl('');
                    setApiKey('');
                    setModel('');
                    setTestResult({ ok: true, message: 'Cleared saved credentials from localStorage.' });
                  }}
                  className="rounded-lg border border-slate-700 px-2.5 py-2 text-xs text-slate-400 hover:border-red-500/50 hover:text-red-300"
                >
                  Clear
                </button>
              )}
            </div>

            <button
              type="submit"
              className="voxel-btn rounded-lg border border-emerald-400 bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-voxel-emerald hover:bg-emerald-400"
            >
              Save &amp; Connect
            </button>
          </div>

          {/* Demo Preview Entry */}
          <div className="border-t border-slate-800 pt-3">
            <button
              type="button"
              onClick={() => {
                onEnterDemoMode();
                onClose();
              }}
              className="voxel-btn flex w-full items-center justify-center gap-2 rounded-lg border border-amber-400/40 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-200 hover:border-amber-400/80 hover:bg-amber-500/20"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>
                {isFirstLaunch ? 'Preview Voxel Room First (Demo Mode)' : 'Close & Preview Voxel Room (Demo Mode)'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
