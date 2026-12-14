import { Plus, RotateCcw, X } from 'lucide-react';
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
import { runBenchmarkSuite, type OptimizationMode } from '../engine/ramanujan';
import { InfoTooltip } from './InfoTooltip';

interface Tab4BenchmarkROIProps {
  isDark: boolean;
}

const BENCHMARK_SUITES: { id: string; label: string; quantities: number[] }[] = [
  {
    id: 'messy',
    label: 'Prime & Messy Stress Test',
    quantities: [60, 137, 250, 487, 720, 997, 1450],
  },
  {
    id: 'ecommerce',
    label: 'E-Commerce Fulfillment',
    quantities: [43, 89, 144, 211, 360, 523, 840],
  },
  {
    id: 'freight',
    label: 'Heavy Freight Pallets',
    quantities: [311, 619, 960, 1277, 1680, 2143, 3000],
  },
];

export function Tab4BenchmarkROI({ isDark }: Tab4BenchmarkROIProps) {
  const [activeSuiteId, setActiveSuiteId] = useState<string>('messy');
  const [quantities, setQuantities] = useState<number[]>(BENCHMARK_SUITES[0].quantities);
  const [newQtyInput, setNewQtyInput] = useState('373');
  const [mode, setMode] = useState<OptimizationMode>('smart_slack');
  const [slackPercent, setSlackPercent] = useState<number>(6);

  // ROI & Sustainability Sliders
  const [costPerCarton, setCostPerCarton] = useState<number>(1.35);
  const [repackLaborCost, setRepackLaborCost] = useState<number>(6.5);
  const [monthlyOrders, setMonthlyOrders] = useState<number>(2500);
  const [cardboardKgPerBox, setCardboardKgPerBox] = useState<number>(0.42);

  const points = useMemo(
    () => runBenchmarkSuite(quantities, mode, slackPercent),
    [quantities, mode, slackPercent]
  );

  const aggregate = useMemo(() => {
    const n = Math.max(1, points.length);
    const totalHcnBoxes = points.reduce((s, p) => s + p.hcnBoxes, 0);
    const totalBase10Boxes = points.reduce((s, p) => s + p.base10Boxes, 0);
    const avgBoxesSavedPerOrder = (totalBase10Boxes - totalHcnBoxes) / n;
    const avgHcnFlex = points.reduce((s, p) => s + p.hcnFlexibility, 0) / n;
    const avgBase10Flex = points.reduce((s, p) => s + p.base10Flexibility, 0) / n;
    const avgHcnVoid = points.reduce((s, p) => s + p.hcnVoidPercent, 0) / n;
    const avgBase10Void = points.reduce((s, p) => s + p.base10VoidPercent, 0) / n;

    // Estimate avoided repacks per order proportional to divisor flexibility advantage
    // When Base-10 cartons have low flexibility, ~35% of multi-destination orders need manual box opening
    const flexRatio = avgHcnFlex / Math.max(1, avgBase10Flex);
    const repacksAvoidedPerOrder = Math.min(0.85, Math.max(0.15, (flexRatio - 1) * 0.28));

    const monthlyCartonsSaved = Math.max(0, Math.round(avgBoxesSavedPerOrder * monthlyOrders));
    const monthlyCartonSavingsUsd = monthlyCartonsSaved * costPerCarton;
    const monthlyRepackSavingsUsd = repacksAvoidedPerOrder * monthlyOrders * repackLaborCost;
    const totalMonthlySavingsUsd = monthlyCartonSavingsUsd + monthlyRepackSavingsUsd;
    const annualSavingsUsd = totalMonthlySavingsUsd * 12;
    const annualCardboardSavedKg = monthlyCartonsSaved * 12 * cardboardKgPerBox;
    const annualLaborHoursSaved = Math.round((repacksAvoidedPerOrder * monthlyOrders * 12 * 8) / 60); // ~8 min per manual repack

    return {
      totalHcnBoxes,
      totalBase10Boxes,
      avgBoxesSavedPerOrder: avgBoxesSavedPerOrder.toFixed(1),
      avgHcnFlex: avgHcnFlex.toFixed(1),
      avgBase10Flex: avgBase10Flex.toFixed(1),
      avgHcnVoid: avgHcnVoid.toFixed(2),
      avgBase10Void: avgBase10Void.toFixed(2),
      monthlyCartonsSaved,
      totalMonthlySavingsUsd,
      annualSavingsUsd,
      annualCardboardSavedKg,
      annualLaborHoursSaved,
    };
  }, [points, monthlyOrders, costPerCarton, repackLaborCost, cardboardKgPerBox]);

  const handleAddQty = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(newQtyInput, 10);
    if (!Number.isFinite(val) || val <= 0) return;
    if (!quantities.includes(val)) {
      setQuantities((prev) => [...prev, Math.min(100000, val)].sort((a, b) => a - b));
    }
    setNewQtyInput('');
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
      {/* Suite Selector & Strategy Controls */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2.5">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Stress-Test Order Suites (vs. Standard [10, 25, 50, 100] Cartons)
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

        {/* Active Test Quantities */}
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

      {/* Comparative Charts Grid */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Chart 1: Total Boxes Required */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-start justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Total Boxes Required
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Lower is better ({aggregate.totalHcnBoxes} HCN vs {aggregate.totalBase10Boxes} Base-10)
              </p>
            </div>
            <InfoTooltip
              title="Carton Count Reduction"
              description="Compares the minimum cartons needed under Ramanujan HCN standards versus legacy Base-10 [1, 10, 25, 50, 100] boxing."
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
                <Bar dataKey="hcnBoxes" name="Ramanujan HCN" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="base10Boxes" name="Base-10 [10,25,50,100]" fill="#94a3b8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Average Divisor Flexibility */}
        <div className="rounded-xl border border-slate-200/80 bg-white/85 p-5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
          <div className="mb-3 flex items-start justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Avg Divisor Split Flexibility
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Higher is better ({aggregate.avgHcnFlex} vs {aggregate.avgBase10Flex} splits/box)
              </p>
            </div>
            <InfoTooltip
              title="Divisor Split Flexibility"
              description="Average number of equal sub-groups each packed box can split into without unsealing and recounting units."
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
                <Bar dataKey="hcnFlexibility" name="HCN Avg d(B)" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="base10Flexibility" name="Base-10 Avg d(B)" fill="#94a3b8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Void Space % */}
        <div className="rounded-xl border border-slate-200/80 bg-white/85 p-5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
          <div className="mb-3 flex items-start justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Void Space %
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Empty carton volume ({aggregate.avgHcnVoid}% HCN vs {aggregate.avgBase10Void}% Base-10)
              </p>
            </div>
            <InfoTooltip
              title="Void Space Percentage"
              description="Percentage of carton capacity left empty when snapping orders into standard box sizes under Smart Slack."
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
                <Bar dataKey="hcnVoidPercent" name="HCN Void %" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                <Bar dataKey="base10VoidPercent" name="Base-10 Void %" fill="#94a3b8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* ROI & Sustainability Estimator */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Warehouse ROI &amp; Sustainability Estimator
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Projected monthly and annual savings extrapolated from your benchmark suite ({aggregate.avgBoxesSavedPerOrder} boxes saved/order on average).
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Sliders */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-6">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Cost per Carton</span>
                <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                  ${costPerCarton.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.25}
                max={5}
                step={0.05}
                value={costPerCarton}
                onChange={(e) => setCostPerCarton(Number(e.target.value))}
                className="mt-3 w-full cursor-pointer accent-blue-600 dark:accent-blue-500"
              />
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Labor Cost per Repack</span>
                <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                  ${repackLaborCost.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={1.5}
                max={25}
                step={0.5}
                value={repackLaborCost}
                onChange={(e) => setRepackLaborCost(Number(e.target.value))}
                className="mt-3 w-full cursor-pointer accent-blue-600 dark:accent-blue-500"
              />
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Monthly Order Volume</span>
                <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                  {monthlyOrders.toLocaleString()} orders
                </span>
              </div>
              <input
                type="range"
                min={100}
                max={25000}
                step={100}
                value={monthlyOrders}
                onChange={(e) => setMonthlyOrders(Number(e.target.value))}
                className="mt-3 w-full cursor-pointer accent-blue-600 dark:accent-blue-500"
              />
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Cardboard per Box</span>
                <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                  {cardboardKgPerBox.toFixed(2)} kg
                </span>
              </div>
              <input
                type="range"
                min={0.15}
                max={1.5}
                step={0.05}
                value={cardboardKgPerBox}
                onChange={(e) => setCardboardKgPerBox(Number(e.target.value))}
                className="mt-3 w-full cursor-pointer accent-blue-600 dark:accent-blue-500"
              />
            </div>
          </div>

          {/* Calculated Financial & ESG Outcomes */}
          <div className="grid grid-cols-2 gap-4 lg:col-span-6">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
              <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                Annual Cost Savings
              </span>
              <div className="mt-1.5 font-display text-3xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                ${Math.round(aggregate.annualSavingsUsd).toLocaleString()}
              </div>
              <span className="mt-1 block text-xs text-emerald-700/80 dark:text-emerald-300/80">
                ${Math.round(aggregate.totalMonthlySavingsUsd).toLocaleString()} / month net
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Annual Cardboard Saved
              </span>
              <div className="mt-1.5 font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                {Math.round(aggregate.annualCardboardSavedKg).toLocaleString()}{' '}
                <span className="text-base font-normal text-slate-500">kg</span>
              </div>
              <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                {(aggregate.monthlyCartonsSaved * 12).toLocaleString()} fewer cartons/yr
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Repack Labor Eliminated
              </span>
              <div className="mt-1.5 font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                {aggregate.annualLaborHoursSaved.toLocaleString()}{' '}
                <span className="text-base font-normal text-slate-500">hrs/yr</span>
              </div>
              <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                At ~8 min manual split &amp; recount
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Monthly Cartons Avoided
              </span>
              <div className="mt-1.5 font-display text-3xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
                {aggregate.monthlyCartonsSaved.toLocaleString()}
              </div>
              <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                {aggregate.avgBoxesSavedPerOrder} fewer boxes per order
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
