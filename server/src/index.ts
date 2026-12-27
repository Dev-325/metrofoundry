import express from 'express';
import cors from 'cors';
import { listLLMModels, testLLMConnection } from './llm.js';
import { addDirective, getRun, killRun, startWarRoomRun } from './orchestrator.js';
import { INDIA_METROS, type ApiConfig, type SSEEvent } from './types.js';

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'metrofoundry-api', timestamp: new Date().toISOString() });
});

app.post('/api/list-models', async (req, res) => {
  try {
    const { baseUrl, apiKey } = req.body as Partial<ApiConfig>;
    if (!baseUrl?.trim()) {
      res.status(400).json({ ok: false, error: 'API Base URL is required.' });
      return;
    }
    const result = await listLLMModels(String(baseUrl), String(apiKey || ''));
    res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch models';
    res.status(400).json({ ok: false, error: message });
  }
});

app.post('/api/test-connection', async (req, res) => {
  try {
    const config = req.body as Partial<ApiConfig>;
    if (!config?.baseUrl || !config?.model) {
      res.status(400).json({ ok: false, error: 'API Base URL and Model Name are required.' });
      return;
    }
    const result = await testLLMConnection({
      baseUrl: String(config.baseUrl),
      apiKey: String(config.apiKey || ''),
      model: String(config.model),
    });
    res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Connection failed';
    res.status(400).json({ ok: false, error: message });
  }
});

app.post('/api/run', (req, res) => {
  const { idea, metros, config, demo } = req.body as {
    idea?: string;
    metros?: string[];
    config?: Partial<ApiConfig>;
    demo?: boolean;
  };

  const trimmedIdea = (idea || '').trim();
  if (!trimmedIdea) {
    res.status(400).json({ error: 'Please enter a startup or product idea first.' });
    return;
  }

  const isDemo = Boolean(demo);
  if (!isDemo) {
    if (!config?.baseUrl?.trim() || !config?.model?.trim()) {
      res.status(400).json({
        error: 'API Base URL and Model Name are required for live runs. Open API Config or run Demo Mode.',
      });
      return;
    }
  }

  const validMetros = Array.isArray(metros) && metros.length > 0 ? metros : [...INDIA_METROS];

  const run = startWarRoomRun({
    idea: trimmedIdea,
    metros: validMetros,
    config: isDemo
      ? undefined
      : {
          baseUrl: String(config!.baseUrl).trim(),
          apiKey: String(config!.apiKey || '').trim(),
          model: String(config!.model).trim(),
        },
    isDemo,
  });

  res.json({ runId: run.id, isDemo: run.isDemo });
});

app.get('/api/run/:id/stream', (req, res) => {
  const run = getRun(req.params.id);
  if (!run) {
    res.status(404).json({ error: 'Run not found' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const send = (ev: SSEEvent) => {
    if (res.writableEnded) return;
    res.write(`data: ${JSON.stringify(ev)}\n\n`);
  };

  // Replay buffered events so client never misses early messages
  for (const ev of run.events) {
    send(ev);
  }

  if (run.status !== 'running') {
    res.end();
    return;
  }

  const listener = (ev: SSEEvent) => {
    send(ev);
    if (ev.type === 'done') {
      run.listeners.delete(listener);
      clearInterval(heartbeat);
      if (!res.writableEnded) res.end();
    }
  };
  run.listeners.add(listener);

  const heartbeat = setInterval(() => {
    if (res.writableEnded) {
      clearInterval(heartbeat);
      return;
    }
    res.write(': ping\n\n');
  }, 15000);

  req.on('close', () => {
    clearInterval(heartbeat);
    run.listeners.delete(listener);
  });
});

app.post('/api/run/:id/directive', (req, res) => {
  const { text } = req.body as { text?: string };
  if (!text?.trim()) {
    res.status(400).json({ ok: false, error: 'Directive text is empty.' });
    return;
  }
  const ok = addDirective(req.params.id, text);
  if (!ok) {
    res.status(404).json({ ok: false, error: 'Active run not found.' });
    return;
  }
  res.json({ ok: true });
});

app.post('/api/run/:id/kill', (req, res) => {
  const ok = killRun(req.params.id);
  if (!ok) {
    res.status(404).json({ ok: false, error: 'Run not found.' });
    return;
  }
  res.json({ ok: true, status: 'stopped_by_ceo' });
});

app.listen(PORT, () => {
  console.log(`[MetroFoundry API] Listening on http://localhost:${PORT}`);
});
