import { ArrowUpRight, CheckCircle2, Trash2, XCircle } from 'lucide-react';
import { useMemo } from 'react';
import {
  analyzeQuantity,
  HCN_BOX_PALETTE,
  HCN_CATALOG,
  type HistoryEntry,
} from '../engine/ramanujan';
import { InfoTooltip } from './InfoTooltip';

interface Tab5MathAndHistoryProps {
  quantity: number;
  onInspectQuantity: (qty: number, jumpToOptimizer?: boolean) => void;
  history: HistoryEntry[];
  onLoadHistory: (entry: HistoryEntry) => void;
  onDeleteHistory: (id: string) => void;
  onClearHistory: () => void;
}

const HCN_PALETTE_SET = new Set<number>(HCN_BOX_PALETTE);

export function Tab5MathAndHistory({
  quantity,
  onInspectQuantity,
  history,
  onLoadHistory,
  onDeleteHistory,
  onClearHistory,
}: Tab5MathAndHistoryProps) {
  const analysis = useMemo(() => analyzeQuantity(quantity), [quantity]);
  const maxExponent = useMemo(
    () => Math.max(1, ...analysis.factors.map((f) => f.exponent)),
    [analysis.factors]
  );

  // Complementary divisor pairs (d, N/d)
  const divisorPairs = useMemo(() => {
    const pairs: { low: number; high: number }[] = [];
    const divs = analysis.divisors;
    const mid = Math.ceil(divs.length / 2);
    for (let i = 0; i < mid; i++) {
      pairs.push({
        low: divs[i],
        high: divs[divs.length - 1 - i],
      });
    }
    return pairs;
  }, [analysis.divisors]);

  const referenceHcns = useMemo(
    () => HCN_CATALOG.filter((h) => h.value <= 5040),
    []
  );

  return (
    <div className="space-y-6">
      {/* Top Split: Ramanujan Exponent Rule + Divisor Lattice */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Exponent Rule Visualizer */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Ramanujan&apos;s 1915 HCN Exponent Rule
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                To maximize d(N) = ∏(eᵢ + 1), primes must start at 2 without gaps and exponents must be non-increasing (e₁ ≥ e₂ ≥ e₃ …).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="math-qty-input" className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Inspect N:
              </label>
              <input
                id="math-qty-input"
                type="number"
                min={1}
                max={1000000}
                value={quantity}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (Number.isFinite(val) && val > 0) onInspectQuantity(val, false);
                }}
                className="w-24 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 font-mono text-sm font-semibold tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          {/* Monotonicity Rule Check */}
          <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950">
            {analysis.isRamanujanStructured ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            )}
            <div className="text-slate-700 dark:text-slate-300">
              <strong className="font-mono text-slate-900 dark:text-white">
                {analysis.quantity} = {analysis.factorFormula}
              </strong>{' '}
              — {analysis.ramanujanRuleNotes[0]}
            </div>
          </div>

          {/* Exponent Tower Bars */}
          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
              <span>Prime Exponent Profile (eᵢ)</span>
              <span className="font-mono tabular-nums">
                d({analysis.quantity}) = {analysis.divisorCount}
              </span>
            </div>
            {analysis.factors.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                N = 1 has an empty prime factorization (d(1) = 1).
              </p>
            ) : (
              <div className="space-y-2.5">
                {analysis.factors.map((f, idx) => {
                  const prevExp = idx > 0 ? analysis.factors[idx - 1].exponent : Infinity;
                  const violatesOrder = f.exponent > prevExp;
                  const widthPct = Math.max(12, Math.round((f.exponent / maxExponent) * 100));
                  return (
                    <div key={f.prime} className="flex items-center gap-3">
                      <span className="w-12 font-mono text-xs font-semibold text-slate-700 dark:text-slate-200">
                        p = {f.prime}
                      </span>
                      <div className="flex-1 overflow-hidden rounded-md bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`flex h-6 items-center justify-between px-2.5 font-mono text-xs font-semibold text-white transition-all duration-200 ${
                            violatesOrder
                              ? 'bg-amber-600 dark:bg-amber-500'
                              : 'bg-blue-600 dark:bg-blue-500'
                          }`}
                          style={{ width: `${widthPct}%` }}
                        >
                          <span>e = {f.exponent}</span>
                        </div>
                      </div>
                      <span className="w-16 text-right font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        ×({f.exponent}+1)
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Divisor Pair Lattice */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Divisor Lattice &amp; Complementary Pairs
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Every pair (a, b) with a × b = {analysis.quantity} represents two exact warehouse splitting layouts.
              </p>
            </div>
            <InfoTooltip
              title="Divisor Symmetry"
              description="Divisors come in mirrored pairs around √N. For example, 60 = 4 × 15 means 4 depots get 15 units each, or 15 depots get 4 units each—both with zero repacking."
            />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {divisorPairs.slice(0, 12).map((pair) => (
              <div
                key={`${pair.low}-${pair.high}`}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 font-mono text-xs dark:border-slate-800 dark:bg-slate-950/60"
              >
                <span className="font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                  {pair.low}
                </span>
                <span className="text-slate-400 dark:text-slate-500">×</span>
                <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
                  {pair.high}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  = {analysis.quantity}
                </span>
              </div>
            ))}
          </div>
          {divisorPairs.length > 12 && (
            <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
              Showing 12 of {divisorPairs.length} complementary divisor pairs ({analysis.divisorCount} total divisors).
            </p>
          )}
        </div>
      </section>

      {/* HCN Reference Ladder */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Ramanujan Highly Composite Number Ladder (1 – 5,040)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Every highlighted entry is part of DIVISORIQ&apos;s standardized warehouse carton palette. Click any HCN to inspect or load into the optimizer.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7">
          {referenceHcns.map((h) => {
            const inPalette = HCN_PALETTE_SET.has(h.value);
            const isSelected = quantity === h.value;
            return (
              <button
                key={h.value}
                type="button"
                onClick={() => onInspectQuantity(h.value, false)}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/30'
                    : inPalette
                      ? 'border-emerald-200 bg-emerald-50/40 hover:border-emerald-300 dark:border-emerald-900/50 dark:bg-emerald-950/15 dark:hover:border-emerald-800'
                      : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-base font-bold tabular-nums text-slate-900 dark:text-white">
                    {h.value.toLocaleString()}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                    d={h.divisorCount}
                  </span>
                </div>
                <div className="mt-1 truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {h.formula}
                </div>
                <div className="mt-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                  {inPalette ? 'Standard Carton' : 'Batch Target'}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Saved Optimization History */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Saved Optimization History
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Persisted across sessions via API &amp; local storage. Click &ldquo;Load&rdquo; to restore any run.
            </p>
          </div>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-red-300 hover:text-red-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-red-800 dark:hover:text-red-400"
            >
              Clear All
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No saved optimization runs yet. Use &ldquo;Save Run&rdquo; in Tab 1, Tab 2, or Tab 3 to record a run here.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {history.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400">
                      {entry.type}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(entry.timestamp).toLocaleString()}</span>
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                    {entry.title}
                  </div>
                  <div className="font-mono text-xs text-slate-600 dark:text-slate-300">
                    {entry.summary}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {entry.type === 'batch' && (
                    <button
                      type="button"
                      onClick={() => onLoadHistory(entry)}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
                    >
                      Load in Optimizer
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteHistory(entry.id)}
                    aria-label={`Delete ${entry.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition-colors hover:border-red-300 hover:text-red-600 dark:border-slate-700 dark:hover:border-red-800 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
