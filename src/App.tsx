import { History, Moon, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { DomainSetupDrawer } from './components/DomainSetupDrawer';
import { HistoryDrawer } from './components/HistoryDrawer';
import { ImpactStrip } from './components/ImpactStrip';
import { Tab0OverviewExplainer } from './components/Tab0OverviewExplainer';
import { Tab1BatchOptimizer } from './components/Tab1BatchOptimizer';
import { Tab2MultiSkuDistributor } from './components/Tab2MultiSkuDistributor';
import { Tab3CsvProcessor } from './components/Tab3CsvProcessor';
import { Tab4BenchmarkROI } from './components/Tab4BenchmarkROI';
import { REAL_WORLD_DOMAINS, type RealWorldDomain } from './data/domains';
import {
  DEFAULT_SHARED_CATALOGUE,
  type CartonSpec,
  type HistoryEntry,
  type OptimizationMode,
} from './engine/ramanujan';
import {
  clearAllHistory,
  deleteHistoryEntry,
  fetchHistoryEntries,
  saveHistoryEntry,
} from './services/historyService';

type TabId = 'overview' | 'optimizer' | 'distributor' | 'csv' | 'benchmark';

const TABS: { id: TabId; label: string; shortLabel: string }[] = [
  { id: 'overview', label: 'Overview & How HCN Works', shortLabel: 'How HCN Works' },
  { id: 'optimizer', label: 'Batch & Box Optimizer', shortLabel: 'Batch Optimizer' },
  { id: 'distributor', label: 'Multi-SKU Kit Distributor', shortLabel: 'Kit Distributor' },
  { id: 'csv', label: 'Bulk CSV Processor', shortLabel: 'CSV Processor' },
  { id: 'benchmark', label: 'Benchmark & Estimates', shortLabel: 'Benchmark & Estimates' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('optimizer');
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return document.documentElement.classList.contains('dark');
    } catch {
      return false;
    }
  });

  const [quantity, setQuantity] = useState<number>(137);
  const [mode, setMode] = useState<OptimizationMode>('smart_slack');
  const [slackPercent, setSlackPercent] = useState<number>(6);
  const [catalogue, setCatalogue] = useState<CartonSpec[]>(() =>
    DEFAULT_SHARED_CATALOGUE.map((c) => ({ ...c }))
  );
  const [itemUnitWeightKg, setItemUnitWeightKg] = useState<number | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [activeDomain, setActiveDomain] = useState<RealWorldDomain | null>(null);
  const [kitPresetTrigger, setKitPresetTrigger] = useState<{ id: string; nonce: number } | null>(
    null
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('divisoriq_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    let active = true;
    fetchHistoryEntries().then((entries) => {
      if (active) setHistory(entries);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveBatchRun = async (title: string, summary: string) => {
    const updated = await saveHistoryEntry({
      type: 'batch',
      title,
      quantity,
      mode,
      slackPercent,
      summary,
      payload: { quantity, mode, slackPercent, itemUnitWeightKg },
    });
    setHistory(updated);
  };

  const handleSaveGenericRun = async (
    type: 'kits' | 'csv',
    title: string,
    summary: string,
    payload: Record<string, unknown>
  ) => {
    const updated = await saveHistoryEntry({
      type,
      title,
      summary,
      payload,
    });
    setHistory(updated);
  };

  const handleLoadHistory = (entry: HistoryEntry) => {
    if (typeof entry.quantity === 'number' && entry.quantity > 0) {
      setQuantity(entry.quantity);
    }
    if (entry.mode === 'exact' || entry.mode === 'smart_slack') {
      setMode(entry.mode);
    }
    if (typeof entry.slackPercent === 'number') {
      setSlackPercent(entry.slackPercent);
    }
    setActiveTab('optimizer');
  };

  const handleDeleteHistory = async (id: string) => {
    const updated = await deleteHistoryEntry(id);
    setHistory(updated);
  };

  const handleClearHistory = async () => {
    const updated = await clearAllHistory();
    setHistory(updated);
  };

  const handleLaunchScenario = (domain: RealWorldDomain) => {
    if (domain.targetModule === 'distributor' && domain.presetKey) {
      setKitPresetTrigger({ id: domain.presetKey, nonce: Date.now() });
      setActiveTab('distributor');
    } else {
      setQuantity(domain.recommendedBatch);
      setActiveTab('optimizer');
    }
  };

  const handleOpenRealWorldSetupForQty = (qty: number) => {
    if (qty === 137) {
      setActiveDomain(REAL_WORLD_DOMAINS[4]);
    } else if (qty <= 72) {
      setActiveDomain(REAL_WORLD_DOMAINS[1]);
    } else if (qty <= 300) {
      setActiveDomain(REAL_WORLD_DOMAINS[3]);
    } else if (qty >= 1000) {
      setActiveDomain(REAL_WORLD_DOMAINS[0]);
    } else {
      setActiveDomain(REAL_WORLD_DOMAINS[2]);
    }
  };

  return (
    <div className="ambient-mesh min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <header className="no-print sticky top-0 z-40 border-b border-slate-200/80 bg-white/80 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3 sm:px-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('optimizer');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-white"
          >
            DIVISORIQ
          </a>

          <nav
            aria-label="Primary modules"
            className="hidden items-center gap-6 text-sm font-medium text-slate-600 lg:flex dark:text-slate-300"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`whitespace-nowrap shrink-0 border-b-2 py-1 text-sm font-medium transition-colors ${
                    isActive
                      ? 'border-indigo-600 text-indigo-600 dark:border-cyan-400 dark:text-cyan-400'
                      : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {tab.shortLabel}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white/80 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {isDark ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span>Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Dark Mode</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
        <div className="no-print mb-6 flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-slate-800/80">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <h1
                className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white"
                style={{ textWrap: 'balance' }}
              >
                Ramanujan-Based Batch Grouping &amp; Carton Comparison Tool
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Audit order divisibility using Highly Composite Numbers and compare Greedy vs. Dynamic Programming carton plans using your shared carton catalogue.
              </p>
            </div>

            <div className="flex items-center gap-2.5 self-start lg:self-end">
              <button
                type="button"
                onClick={() => setHistoryOpen(true)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white/85 px-3.5 py-2 text-xs font-semibold text-slate-700 backdrop-blur-md transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/85 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <History className="h-3.5 w-3.5 text-indigo-600 dark:text-cyan-400" />
                Saved History ({history.length})
              </button>
            </div>
          </div>

          {/* 4-Step Beginner Workflow Guide */}
          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            <button
              type="button"
              onClick={() => setActiveTab('optimizer')}
              className="rounded-lg border border-slate-200/80 bg-white/75 px-3 py-2 text-left transition-colors hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/75 dark:hover:border-cyan-600"
            >
              <span className="font-mono font-bold text-indigo-600 dark:text-cyan-400">Step 1</span>
              <div className="font-semibold text-slate-900 dark:text-white">Enter Order &amp; Catalogue</div>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('optimizer')}
              className="rounded-lg border border-slate-200/80 bg-white/75 px-3 py-2 text-left transition-colors hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/75 dark:hover:border-cyan-600"
            >
              <span className="font-mono font-bold text-indigo-600 dark:text-cyan-400">Step 2</span>
              <div className="font-semibold text-slate-900 dark:text-white">Compare Baseline vs. DP</div>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className="rounded-lg border border-slate-200/80 bg-white/75 px-3 py-2 text-left transition-colors hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/75 dark:hover:border-cyan-600"
            >
              <span className="font-mono font-bold text-indigo-600 dark:text-cyan-400">Step 3</span>
              <div className="font-semibold text-slate-900 dark:text-white">Inspect Divisibility Math</div>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('csv')}
              className="rounded-lg border border-slate-200/80 bg-white/75 px-3 py-2 text-left transition-colors hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/75 dark:hover:border-cyan-600"
            >
              <span className="font-mono font-bold text-indigo-600 dark:text-cyan-400">Step 4</span>
              <div className="font-semibold text-slate-900 dark:text-white">Export Packing Manifest</div>
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Workspace modules"
            className="flex gap-1.5 overflow-x-auto pb-1"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`whitespace-nowrap shrink-0 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs dark:border-indigo-500 dark:bg-indigo-500'
                      : 'border-slate-200/90 bg-white/80 text-slate-700 hover:bg-white dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <ImpactStrip
          quantity={quantity}
          mode={mode}
          slackPercent={slackPercent}
          catalogue={catalogue}
          itemUnitWeightKg={itemUnitWeightKg}
        />

        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          {activeTab === 'overview' && (
            <Tab0OverviewExplainer
              onSendToOptimizer={(qty) => {
                setQuantity(qty);
                setActiveTab('optimizer');
              }}
              onSelectDomain={(domain) => setActiveDomain(domain)}
            />
          )}

          {activeTab === 'optimizer' && (
            <Tab1BatchOptimizer
              quantity={quantity}
              onQuantityChange={setQuantity}
              mode={mode}
              onModeChange={setMode}
              slackPercent={slackPercent}
              onSlackPercentChange={setSlackPercent}
              catalogue={catalogue}
              onCatalogueChange={setCatalogue}
              itemUnitWeightKg={itemUnitWeightKg}
              onItemUnitWeightChange={setItemUnitWeightKg}
              onSaveRun={handleSaveBatchRun}
              onOpenRealWorldSetup={handleOpenRealWorldSetupForQty}
            />
          )}

          {activeTab === 'distributor' && (
            <Tab2MultiSkuDistributor
              catalogue={catalogue}
              itemUnitWeightKg={itemUnitWeightKg}
              onSaveRun={(title, summary, payload) =>
                handleSaveGenericRun('kits', title, summary, payload)
              }
              externalPreset={kitPresetTrigger}
            />
          )}

          {activeTab === 'csv' && (
            <Tab3CsvProcessor
              catalogue={catalogue}
              itemUnitWeightKg={itemUnitWeightKg}
              onSaveRun={(title, summary, payload) =>
                handleSaveGenericRun('csv', title, summary, payload)
              }
            />
          )}

          {activeTab === 'benchmark' && (
            <Tab4BenchmarkROI
              isDark={isDark}
              catalogue={catalogue}
              itemUnitWeightKg={itemUnitWeightKg}
            />
          )}
        </motion.div>
      </main>

      <DomainSetupDrawer
        domain={activeDomain}
        onClose={() => setActiveDomain(null)}
        onLaunchScenario={handleLaunchScenario}
      />

      <HistoryDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        history={history}
        onLoadHistory={handleLoadHistory}
        onDeleteHistory={handleDeleteHistory}
        onClearHistory={handleClearHistory}
      />
    </div>
  );
}
