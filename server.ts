import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  distributeMultiSku,
  optimizeOrder,
  processCsvBatch,
  runBenchmarkSuite,
} from './src/engine/ramanujan.ts';
import type { HistoryEntry, OptimizationMode, SkuItem } from './src/engine/ramanujan.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '.data');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

function ensureDataFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(HISTORY_FILE)) {
    const seeded: HistoryEntry[] = [
      {
        id: 'seed-137',
        timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
        type: 'batch',
        title: '137 Prime Trap Audit',
        quantity: 137,
        mode: 'smart_slack',
        slackPercent: 6,
        summary: '2 HCN boxes (120 + 24) · 4.86% void · Upgrade target 180 (+43)',
        payload: { quantity: 137, mode: 'smart_slack', slackPercent: 6 },
      },
      {
        id: 'seed-1450',
        timestamp: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
        type: 'batch',
        title: '1450 Warehouse Order',
        quantity: 1450,
        mode: 'exact',
        slackPercent: 6,
        summary: '6 HCN boxes vs 15 Base-10 boxes · 60% fewer cartons',
        payload: { quantity: 1450, mode: 'exact', slackPercent: 6 },
      },
    ];
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(seeded, null, 2), 'utf-8');
  }
}

function readHistory(): HistoryEntry[] {
  ensureDataFile();
  try {
    const raw = fs.readFileSync(HISTORY_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeHistory(entries: HistoryEntry[]): void {
  ensureDataFile();
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(entries.slice(0, 100), null, 2), 'utf-8');
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.post('/api/optimize', (req, res) => {
    try {
      const quantity = Number(req.body?.quantity);
      const mode: OptimizationMode = req.body?.mode === 'smart_slack' ? 'smart_slack' : 'exact';
      const slackPercent = Number(req.body?.slackPercent ?? 6);
      if (!Number.isFinite(quantity) || quantity <= 0) {
        res.status(400).json({ error: 'Quantity must be a positive number.' });
        return;
      }
      const result = optimizeOrder(quantity, mode, Number.isFinite(slackPercent) ? slackPercent : 6);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Optimization failed' });
    }
  });

  app.post('/api/kits', (req, res) => {
    try {
      const destinations = Number(req.body?.destinations ?? 1);
      const skus: SkuItem[] = Array.isArray(req.body?.skus) ? req.body.skus : [];
      if (!Number.isFinite(destinations) || destinations <= 0) {
        res.status(400).json({ error: 'Destinations must be a positive integer.' });
        return;
      }
      const result = distributeMultiSku(skus, destinations);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Distribution failed' });
    }
  });

  app.post('/api/csv-batch', (req, res) => {
    try {
      const items = Array.isArray(req.body?.items) ? req.body.items : [];
      const mode: OptimizationMode = req.body?.mode === 'exact' ? 'exact' : 'smart_slack';
      const slackPercent = Number(req.body?.slackPercent ?? 6);
      const rows = processCsvBatch(items, mode, Number.isFinite(slackPercent) ? slackPercent : 6);
      res.json({ rows });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'CSV batch processing failed' });
    }
  });

  app.post('/api/benchmark', (req, res) => {
    try {
      const quantities: number[] = Array.isArray(req.body?.quantities)
        ? req.body.quantities.map(Number).filter((n: number) => Number.isFinite(n) && n > 0)
        : [60, 137, 250, 487, 997, 1450];
      const mode: OptimizationMode = req.body?.mode === 'exact' ? 'exact' : 'smart_slack';
      const slackPercent = Number(req.body?.slackPercent ?? 6);
      const points = runBenchmarkSuite(quantities, mode, Number.isFinite(slackPercent) ? slackPercent : 6);
      res.json({ points });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Benchmark failed' });
    }
  });

  app.get('/api/history', (_req, res) => {
    res.json({ entries: readHistory() });
  });

  app.post('/api/history', (req, res) => {
    try {
      const entry = req.body as HistoryEntry;
      if (!entry || typeof entry.title !== 'string') {
        res.status(400).json({ error: 'Invalid history payload.' });
        return;
      }
      const normalized: HistoryEntry = {
        id: entry.id || `run-${Date.now()}`,
        timestamp: entry.timestamp || new Date().toISOString(),
        type: entry.type || 'batch',
        title: entry.title,
        quantity: entry.quantity,
        mode: entry.mode,
        slackPercent: entry.slackPercent,
        summary: entry.summary || '',
        payload: entry.payload || {},
      };
      const existing = readHistory().filter((item) => item.id !== normalized.id);
      const updated = [normalized, ...existing];
      writeHistory(updated);
      res.status(201).json({ entry: normalized, entries: updated });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save history' });
    }
  });

  app.delete('/api/history/:id', (req, res) => {
    const id = req.params.id;
    const updated = readHistory().filter((item) => item.id !== id);
    writeHistory(updated);
    res.json({ entries: updated });
  });

  app.delete('/api/history', (_req, res) => {
    writeHistory([]);
    res.json({ entries: [] });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*path', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`DIVISORIQ server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
