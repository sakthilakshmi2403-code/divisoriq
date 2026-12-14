import type { HistoryEntry } from '../engine/ramanujan';

const LOCAL_STORAGE_KEY = 'divisoriq_history_v1';

const DEFAULT_SEED_ENTRIES: HistoryEntry[] = [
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

function readLocalHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return DEFAULT_SEED_ENTRIES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_SEED_ENTRIES;
  } catch {
    return DEFAULT_SEED_ENTRIES;
  }
}

function writeLocalHistory(entries: HistoryEntry[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(entries.slice(0, 100)));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export async function fetchHistoryEntries(): Promise<HistoryEntry[]> {
  try {
    const res = await fetch('/api/history');
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.entries)) {
        writeLocalHistory(data.entries);
        return data.entries;
      }
    }
  } catch {
    // Fallback to localStorage seamlessly
  }
  return readLocalHistory();
}

export async function saveHistoryEntry(entry: Omit<HistoryEntry, 'id' | 'timestamp'>): Promise<HistoryEntry[]> {
  const fullEntry: HistoryEntry = {
    ...entry,
    id: `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  };

  const localUpdated = [fullEntry, ...readLocalHistory().filter((i) => i.id !== fullEntry.id)];
  writeLocalHistory(localUpdated);

  try {
    const res = await fetch('/api/history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fullEntry),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.entries)) {
        writeLocalHistory(data.entries);
        return data.entries;
      }
    }
  } catch {
    // Local persistence already updated
  }
  return localUpdated;
}

export async function deleteHistoryEntry(id: string): Promise<HistoryEntry[]> {
  const localUpdated = readLocalHistory().filter((item) => item.id !== id);
  writeLocalHistory(localUpdated);

  try {
    const res = await fetch(`/api/history/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.entries)) {
        writeLocalHistory(data.entries);
        return data.entries;
      }
    }
  } catch {
    // Local persistence already updated
  }
  return localUpdated;
}

export async function clearAllHistory(): Promise<HistoryEntry[]> {
  writeLocalHistory([]);
  try {
    await fetch('/api/history', { method: 'DELETE' });
  } catch {
    // Ignore network error
  }
  return [];
}
