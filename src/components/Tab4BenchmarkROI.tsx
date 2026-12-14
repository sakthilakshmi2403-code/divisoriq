import { AlertCircle, Calculator, Plus, RotateCcw, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { runBenchmarkSuite, type CartonSpec, type OptimizationMode } from '../engine/ramanujan';
import { InfoTooltip } from './InfoTooltip';

interface Tab4BenchmarkROIProps {
  isDark: boolean;
  catalogue: CartonSpec[];
  itemUnitWeightKg: number | null;
}

const BENCHMARK_SUITES: { id: string; label: string; quantities: number[] }[] = [
  {
    id: 'messy',
    label: 'Mixed & Prime Sample',
    quantities: [48, 60, 137, 250, 487, 720, 1450],
  },
  {
    id: 'ecommerce',
    label: 'E-Commerce Sample',
    quantities: [43, 89, 144, 211, 360, 523, 840],
  },
  {
    id: 'freight',
    label: 'Heavy Freight Sample',
    quantities: [311, 619, 960, 1277, 1680, 2143, 3000],
  },
];

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const n = Number(trimmed);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function Tab4BenchmarkROI({
  isDark,
  catalogue,
  itemUnitWeightKg,
}: Tab4BenchmarkROIProps) {
  const [activeSuiteId, setActiveSuiteId] = useState<string>('messy');
  const [quantities, setQuantities] = useState<number[]>(BENCHMARK_SUITES[0].quantities);
  const [newQtyInput, setNewQtyInput] = useState('373');
  const [mode, setMode] = useState<OptimizationMode>('smart_slack');
  const [slackPercent, setSlackPercent] = useState<number>(6);

  // User-supplied operating assumptions (empty string = missing -> do not invent values)
  const [monthlyOrdersStr, setMonthlyOrdersStr] = useState<string>('500');
  const [baselineRepackRateStr, setBaselineRepackRateStr] = useState<string>('12');
  const [avoidedShareStr, setAvoidedShareStr] = useState<string>('30');
  const [laborCostPerRepackStr, setLaborCostPerRepackStr] = useState<string>('6.50');
  const [minutesPerRepackStr, setMinutesPerRepackStr] = useState<string>('8');

  const points = useMemo(
    () => runBenchmarkSuite(quantities, mode, slackPercent, catalogue, itemUnitWeightKg),
    [quantities, mode, slackPercent, catalogue, itemUnitWeightKg]
  );

  const suiteStats = useMemo(() => {
    const n = Math.max(1, points.length);
    const totalRecommendedBoxes = points.reduce((s, p) => s + p.recommendedBoxes, 0);
    const totalBaselineBoxes = points.reduce((s, p) => s + p.baselineBoxes, 0);
    const avgBoxesSavedPerOrder = (totalBaselineBoxes - totalRecommendedBoxes) / n;
    const avgRecFlex = points.reduce((s, p) => s + p.recommendedFlexibility, 0) / n;
    const avgBaseFlex = points.reduce((s, p) => s + p.baselineFlexibility, 0) / n;
    const avgRecVoid = points.reduce((s, p) => s + p.recommendedVoidPercent, 0) / n;
    const avgBaseVoid = points.reduce((s, p) => s + p.baselineVoidPercent, 0) / n;

    const allCostsAvailable =
      points.length > 0 &&
      points.every((p) => p.recommendedCostUsd !== null && p.baselineCostUsd !== null);
    const allMaterialsAvailable =
      points.length > 0 &&
      points.every((p) => p.recommendedMaterialKg !== null && p.baselineMaterialKg !== null);

    const avgCostDeltaPerOrder = allCostsAvailable
      ? points.reduce(
          (s, p) => s + ((p.baselineCostUsd ?? 0) - (p.recommendedCostUsd ?? 0)),
          0
        ) / n
      : null;

    const avgMaterialDeltaPerOrder = allMaterialsAvailable
      ? points.reduce(
          (s, p) => s + ((p.baselineMaterialKg ?? 0) - (p.recommendedMaterialKg ?? 0)),
          0
        ) / n
      : null;

    return {
      totalRecommendedBoxes,
      totalBaselineBoxes,
      avgBoxesSavedPerOrder,
      avgRecFlex,
      avgBaseFlex,
      avgRecVoid,
      avgBaseVoid,
      allCostsAvailable,
      allMaterialsAvailable,
      avgCostDeltaPerOrder,
      avgMaterialDeltaPerOrder,
    };
  }, [points]);

  const estimates = useMemo(() => {
    const monthlyOrders = parseOptionalNumber(monthlyOrdersStr);
    const baselineRepackRatePct = parseOptionalNumber(baselineRepackRateStr);
    const avoidedSharePct = parseOptionalNumber(avoidedShareStr);
    const laborCostPerRepack = parseOptionalNumber(laborCostPerRepackStr);
    const minutesPerRepack = parseOptionalNumber(minutesPerRepackStr);

    const monthlyCartonCostSavingsUsd =
      monthlyOrders !== null && suiteStats.avgCostDeltaPerOrder !== null
        ? monthlyOrders * suiteStats.avgCostDeltaPerOrder
        : null;

    const monthlyMaterialDeltaKg =
      monthlyOrders !== null && suiteStats.avgMaterialDeltaPerOrder !== null
        ? monthlyOrders * suiteStats.avgMaterialDeltaPerOrder
        : null;

    const monthlyAvoidedRepacks =
      monthlyOrders !== null &&
      baselineRepackRatePct !== null &&
      avoidedSharePct !== null
        ? monthlyOrders * (baselineRepackRatePct / 100) * (avoidedSharePct / 100)
        : null;

    const monthlyLaborSavingsUsd =
      monthlyAvoidedRepacks !== null && laborCostPerRepack !== null
        ? monthlyAvoidedRepacks * laborCostPerRepack
        : null;

    const monthlyLaborHours =
      monthlyAvoidedRepacks !== null && minutesPerRepack !== null
        ? (monthlyAvoidedRepacks * minutesPerRepack) / 60
        : null;

    const totalMonthlyEstimateUsd =
      monthlyCartonCostSavingsUsd !== null && monthlyLaborSavingsUsd !== null
        ? monthlyCartonCostSavingsUsd + monthlyLaborSavingsUsd
        : null;

    return {
      monthlyOrders,
      monthlyCartonCostSavingsUsd,
      monthlyMaterialDeltaKg,
      monthlyAvoidedRepacks,
      monthlyLaborSavingsUsd,
      monthlyLaborHours,
      totalMonthlyEstimateUsd,
    };
  }, [
    monthlyOrdersStr,
    baselineRepackRateStr,
    avoidedShareStr,
    laborCostPerRepackStr,
    minutesPerRepackStr,
    suiteStats,
  ]);

  const handleAddQty = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(newQtyInput, 10);
    if (!Number.isFinite(val) || val <= 0) return;
    if (!quantities.includes(val)) {
      setQuantities((prev) => [...prev, Math.min(100000, val)].sort((a, b) => a - b));
    }
    setNewQtyInput('');
  };

  const handleClearOperatingInputs = () => {
    setMonthlyOrdersStr('');
    setBaselineRepackRateStr('');
    setAvoidedShareStr('');
    setLaborCostPerRepackStr('');
    setMinutesPerRepackStr('');
  };

  const handleLoadSampleOperatingInputs = () => {
    setMonthlyOrdersStr('500');
    setBaselineRepackRateStr('12');
    setAvoidedShareStr('30');
    setLaborCostPerRepackStr('6.50');
    setMinutesPerRepackStr('8');
  };

  const axisColor = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0f172a' : '#ffffff',
    borderColor: isDark ? '#334155' : '#e2e8f0',
    borderRadius: '8px',
    fontSize: '12px',
    color: isDark ? '#f8fafc' : '#0f172a',
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2.5">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Simulated Order Suites (Both Strategies Use Your Exact Same Shared Carton Catalogue)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {BENCHMARK_SUITES.map((suite) => (
                <button
                  key={suite.id}
                  type="button"
                  onClick={() => {
                    setActiveSuiteId(suite.id);
                    setQuantities([...suite.quantities]);
                  }}
                  className={`whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    activeSuiteId === suite.id
                      ? 'border-blue-600 bg-blue-600 text-white dark:border-blue-500 dark:bg-blue-500'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {suite.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-950">
              <button
                type="button"
                onClick={() => setMode('exact')}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'exact'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Zero-Leftover
              </button>
              <button
                type="button"
                onClick={() => setMode('smart_slack')}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'smart_slack'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Smart Slack ({slackPercent}%)
              </button>
            </div>

            {mode === 'smart_slack' && (
              <input
                type="range"
                min={2}
                max={15}
                value={slackPercent}
                onChange={(e) => setSlackPercent(Number(e.target.value))}
                aria-label="Benchmark slack tolerance"
                className="w-28 cursor-pointer accent-blue-600 dark:accent-blue-500"
              />
            )}

            <form onSubmit={handleAddQty} className="flex items-center gap-1.5">
              <input
                type="number"
                min={1}
                max={100000}
                placeholder="Add qty..."
                value={newQtyInput}
                onChange={(e) => setNewQtyInput(e.target.value)}
                className="w-24 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </form>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
          <span className="font-semibold text-slate-500 dark:text-slate-400">Active Batch Sizes:</span>
          {quantities.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                if (quantities.length > 1) {
                  setQuantities((prev) => prev.filter((item) => item !== q));
                }
              }}
              title="Click to remove from benchmark"
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs tabular-nums text-slate-700 hover:border-red-300 hover:text-red-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-red-700 dark:hover:text-red-400"
            >
              {q}
              {quantities.length > 1 && <X className="h-3 w-3 opacity-60" />}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setQuantities([...BENCHMARK_SUITES[0].quantities])}
            className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            Reset Suite
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-start justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Total Cartons Required (Same Catalogue)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {suiteStats.totalRecommendedBoxes} Recommended DP vs {suiteStats.totalBaselineBoxes} Baseline Greedy
              </p>
            </div>
            <InfoTooltip
              title="Fair Carton Comparison"
              description="Both strategies pick strictly from the exact same enabled Shared Carton Catalogue."
            />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={points} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="recommendedBoxes" name="Recommended (DP)" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="baselineBoxes" name="Baseline (Greedy)" fill="#94a3b8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white/85 p-5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
          <div className="mb-3 flex items-start justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Avg Divisor Splits / Carton
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {suiteStats.avgRecFlex.toFixed(1)} DP vs {suiteStats.avgBaseFlex.toFixed(1)} Greedy splits/carton
              </p>
            </div>
            <InfoTooltip
              title="Sub-Split Flexibility"
              description="Average number of equal divisors d(B) across selected cartons. Higher divisor counts allow more equal downstream splits without opening cartons."
            />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={points} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="recommendedFlexibility" name="Recommended Avg d(B)" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="baselineFlexibility" name="Baseline Avg d(B)" fill="#94a3b8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white/85 p-5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
          <div className="mb-3 flex items-start justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Unused Capacity % (Slack)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {suiteStats.avgRecVoid.toFixed(2)}% DP vs {suiteStats.avgBaseVoid.toFixed(2)}% Greedy
              </p>
            </div>
            <InfoTooltip
              title="Unused Unit Capacity"
              description="Percentage of allocated carton capacity left empty under Smart Slack or when no exact match exists."
            />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={points} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="recommendedVoidPercent" name="Recommended Slack %" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                <Bar dataKey="baselineVoidPercent" name="Baseline Slack %" fill="#94a3b8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Honest Operating & Material Estimator */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center dark:border-slate-800">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-slate-900 dark:text-white">
              <Calculator className="h-4 w-4 text-indigo-600 dark:text-cyan-400" />
              Operating Cost &amp; Material Estimator (All Outputs Are Estimates)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Carton cost &amp; material deltas use your Shared Carton Catalogue directly. Repack labor estimates require your own operating assumptions—blank fields will not be invented.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleLoadSampleOperatingInputs}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Load Sample Assumptions
            </button>
            <button
              type="button"
              onClick={handleClearOperatingInputs}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              Clear Assumptions
            </button>
          </div>
        </div>

        {(!suiteStats.allCostsAvailable || !suiteStats.allMaterialsAvailable) && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong>Missing Catalogue Data:</strong> One or more cartons used in this suite are missing{' '}
              {!suiteStats.allCostsAvailable && !suiteStats.allMaterialsAvailable
                ? 'unit cost ($) and material weight (kg)'
                : !suiteStats.allCostsAvailable
                  ? 'unit cost ($)'
                  : 'material weight (kg)'}{' '}
              in the Shared Carton Catalogue. Those outputs cannot be calculated until supplied.
            </span>
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* User-Supplied Assumptions */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-6">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
              <label
                htmlFor="est-monthly-orders"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Monthly Order Volume (orders/mo)
              </label>
              <input
                id="est-monthly-orders"
                type="number"
                min={0}
                placeholder="Enter volume (e.g. 500)"
                value={monthlyOrdersStr}
                onChange={(e) => setMonthlyOrdersStr(e.target.value)}
                className="mt-2 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <span className="mt-1 block text-[11px] text-slate-500 dark:text-slate-400">
                User input (default: simulated sample 500)
              </span>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
              <label
                htmlFor="est-repack-rate"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Baseline Repack Rate (% of orders)
              </label>
              <input
                id="est-repack-rate"
                type="number"
                min={0}
                max={100}
                step={0.5}
                placeholder="Enter % (e.g. 12)"
                value={baselineRepackRateStr}
                onChange={(e) => setBaselineRepackRateStr(e.target.value)}
                className="mt-2 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <span className="mt-1 block text-[11px] text-slate-500 dark:text-slate-400">
                Share of baseline orders manually opened/repacked
              </span>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
              <label
                htmlFor="est-avoided-share"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Estimated Repacks Avoided (% of repacks)
              </label>
              <input
                id="est-avoided-share"
                type="number"
                min={0}
                max={100}
                step={1}
                placeholder="Enter % (e.g. 30)"
                value={avoidedShareStr}
                onChange={(e) => setAvoidedShareStr(e.target.value)}
                className="mt-2 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <span className="mt-1 block text-[11px] text-slate-500 dark:text-slate-400">
                User hypothesis — not automatically guaranteed by math
              </span>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="est-labor-cost"
                    className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Labor $/Repack
                  </label>
                  <input
                    id="est-labor-cost"
                    type="number"
                    min={0}
                    step={0.25}
                    placeholder="$"
                    value={laborCostPerRepackStr}
                    onChange={(e) => setLaborCostPerRepackStr(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="est-repack-mins"
                    className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Min/Repack
                  </label>
                  <input
                    id="est-repack-mins"
                    type="number"
                    min={0}
                    step={1}
                    placeholder="min"
                    value={minutesPerRepackStr}
                    onChange={(e) => setMinutesPerRepackStr(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <span className="mt-1 block text-[11px] text-slate-500 dark:text-slate-400">
                Used only in the explicit formulas on the right
              </span>
            </div>
          </div>

          {/* Transparent Estimated Outputs with Explicit Formulas */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-6">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Est. Monthly Carton Cost Delta
              </span>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {estimates.monthlyCartonCostSavingsUsd !== null
                  ? `${estimates.monthlyCartonCostSavingsUsd >= 0 ? '' : '-'}$${Math.abs(estimates.monthlyCartonCostSavingsUsd).toFixed(2)}/mo`
                  : 'Cannot calculate'}
              </div>
              <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                Formula: Orders × Avg(Baseline$ − DP$)
                {suiteStats.avgCostDeltaPerOrder !== null
                  ? ` = ${estimates.monthlyOrders ?? '?'} × $${suiteStats.avgCostDeltaPerOrder.toFixed(2)}`
                  : ' (needs catalogue cost)'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Est. Monthly Material Delta
              </span>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {estimates.monthlyMaterialDeltaKg !== null
                  ? `${estimates.monthlyMaterialDeltaKg.toFixed(1)} kg/mo`
                  : 'Cannot calculate'}
              </div>
              <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                Formula: Orders × Avg(Baseline_kg − DP_kg)
                {suiteStats.avgMaterialDeltaPerOrder !== null
                  ? ` = ${estimates.monthlyOrders ?? '?'} × ${suiteStats.avgMaterialDeltaPerOrder.toFixed(2)} kg`
                  : ' (needs material kg)'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Est. Monthly Labor Savings
              </span>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {estimates.monthlyLaborSavingsUsd !== null
                  ? `$${estimates.monthlyLaborSavingsUsd.toFixed(2)}/mo`
                  : 'Cannot calculate'}
              </div>
              <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                Formula: Orders × RepackRate × AvoidedShare × $/Repack
                {estimates.monthlyLaborHours !== null
                  ? ` (${estimates.monthlyLaborHours.toFixed(1)} hrs/mo)`
                  : ''}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
              <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                Combined Monthly Estimate
              </span>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {estimates.totalMonthlyEstimateUsd !== null
                  ? `$${estimates.totalMonthlyEstimateUsd.toFixed(2)}/mo`
                  : 'Cannot calculate'}
              </div>
              <p className="mt-1 font-mono text-[11px] text-emerald-800/80 dark:text-emerald-300/80">
                {estimates.totalMonthlyEstimateUsd !== null
                  ? `Carton Delta + Labor Estimate · $${(estimates.totalMonthlyEstimateUsd * 12).toFixed(0)}/yr (Estimated)`
                  : 'Requires catalogue costs + all labor assumptions'}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
