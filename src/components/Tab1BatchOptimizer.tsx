import {
  AlertTriangle,
  ArrowUpRight,
  BookmarkPlus,
  Box,
  Check,
  Eye,
  Grid2x2,
  Layers,
  Sparkles,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  formatBoxSummary,
  optimizeOrder,
  type BoxInstance,
  type OptimizationMode,
} from '../engine/ramanujan';
import { InfoTooltip } from './InfoTooltip';

interface Tab1BatchOptimizerProps {
  quantity: number;
  onQuantityChange: (qty: number) => void;
  mode: OptimizationMode;
  onModeChange: (mode: OptimizationMode) => void;
  slackPercent: number;
  onSlackPercentChange: (pct: number) => void;
  onSaveRun: (title: string, summary: string) => void;
  onOpenRealWorldSetup: (qty: number) => void;
}

const PRESETS = [
  { label: '137 Prime Trap', qty: 137 },
  { label: '60 Pure HCN', qty: 60 },
  { label: '250 Factory Batch', qty: 250 },
  { label: '1450 Warehouse Order', qty: 1450 },
];

const SPLIT_COLORS = [
  'bg-blue-600 dark:bg-blue-500',
  'bg-emerald-600 dark:bg-emerald-500',
  'bg-indigo-600 dark:bg-indigo-500',
  'bg-teal-600 dark:bg-teal-500',
  'bg-sky-600 dark:bg-sky-500',
  'bg-cyan-600 dark:bg-cyan-500',
];

function CuboidSvg({
  length,
  width,
  height,
  fillRatio,
}: {
  length: number;
  width: number;
  height: number;
  fillRatio: number;
}) {
  const maxDim = Math.max(length, width, height, 1);
  const w = 42 + (length / maxDim) * 58;
  const d = 18 + (width / maxDim) * 28;
  const h = 34 + (height / maxDim) * 48;

  const ox = 24;
  const oy = 98;
  const dx = d * 0.72;
  const dy = d * 0.45;

  // Front face
  const f1 = `${ox},${oy}`;
  const f2 = `${ox + w},${oy}`;
  const f3 = `${ox + w},${oy - h}`;
  const f4 = `${ox},${oy - h}`;

  // Top face
  const t3 = `${ox + w + dx},${oy - h - dy}`;
  const t4 = `${ox + dx},${oy - h - dy}`;

  // Side face
  const s2 = `${ox + w + dx},${oy - dy}`;

  const filledH = h * Math.max(0, Math.min(1, fillRatio));
  const ff3 = `${ox + w},${oy - filledH}`;
  const ff4 = `${ox},${oy - filledH}`;
  const fs3 = `${ox + w + dx},${oy - filledH - dy}`;

  return (
    <svg viewBox="0 0 160 120" className="h-28 w-full max-w-[160px]" aria-hidden="true">
      {/* Filled volume */}
      <polygon
        points={`${f1} ${f2} ${ff3} ${ff4}`}
        className="fill-blue-600/85 dark:fill-blue-500/85"
      />
      <polygon
        points={`${f2} ${s2} ${fs3} ${ff3}`}
        className="fill-blue-700/85 dark:fill-blue-600/85"
      />
      {/* Top unfilled cap if slack exists */}
      {fillRatio < 0.999 && (
        <polygon
          points={`${ff4} ${ff3} ${f3} ${f4}`}
          className="fill-amber-400/35 dark:fill-amber-500/30"
        />
      )}
      <polygon
        points={`${f4} ${f3} ${t3} ${t4}`}
        className="fill-blue-400/35 stroke-slate-400 dark:fill-blue-400/25 dark:stroke-slate-500"
        strokeWidth="1"
      />
      {/* Wireframe edges */}
      <polygon
        points={`${f1} ${f2} ${f3} ${f4}`}
        fill="none"
        className="stroke-slate-700 dark:stroke-slate-300"
        strokeWidth="1.25"
      />
      <polyline
        points={`${f4} ${t4} ${t3} ${s2} ${f2}`}
        fill="none"
        className="stroke-slate-700 dark:stroke-slate-300"
        strokeWidth="1.25"
      />
      <line
        x1={ox + w}
        y1={oy - h}
        x2={ox + w + dx}
        y2={oy - h - dy}
        className="stroke-slate-700 dark:stroke-slate-300"
        strokeWidth="1.25"
      />
    </svg>
  );
}

export function Tab1BatchOptimizer({
  quantity,
  onQuantityChange,
  mode,
  onModeChange,
  slackPercent,
  onSlackPercentChange,
  onSaveRun,
  onOpenRealWorldSetup,
}: Tab1BatchOptimizerProps) {
  const [rawInput, setRawInput] = useState(String(quantity));
  const [geometryView, setGeometryView] = useState<'2d' | '3d'>('2d');
  const [selectedBoxId, setSelectedBoxId] = useState<string | null>(null);
  const [activeSplitGroup, setActiveSplitGroup] = useState<number | null>(null);
  const [savedFeedback, setSavedFeedback] = useState(false);

  // Sync raw input if parent updates quantity externally (e.g. Load History or Apply Upgrade)
  const effectiveDisplayQty = Number(rawInput) === quantity ? rawInput : String(quantity);

  const result = useMemo(
    () => optimizeOrder(quantity, mode, slackPercent),
    [quantity, mode, slackPercent]
  );

  const { analysis, hcnPlan, base10Plan, savings } = result;

  // Group identical full boxes if box count > 18 so huge quantities remain fast & crisp
  const displayBoxes = useMemo(() => {
    if (hcnPlan.boxes.length <= 18) {
      return hcnPlan.boxes.map((b) => ({ box: b, repeatCount: 1 }));
    }
    const grouped: { box: BoxInstance; repeatCount: number }[] = [];
    for (const b of hcnPlan.boxes) {
      const last = grouped[grouped.length - 1];
      if (
        last &&
        last.box.capacity === b.capacity &&
        last.box.filled === b.filled &&
        last.box.slack === b.slack
      ) {
        last.repeatCount += 1;
      } else {
        grouped.push({ box: b, repeatCount: 1 });
      }
    }
    return grouped;
  }, [hcnPlan.boxes]);

  const selectedBox = useMemo(() => {
    if (!selectedBoxId) return hcnPlan.boxes[0] ?? null;
    return hcnPlan.boxes.find((b) => b.id === selectedBoxId) ?? hcnPlan.boxes[0] ?? null;
  }, [hcnPlan.boxes, selectedBoxId]);

  const handleQtyInput = (val: string) => {
    setRawInput(val);
    const parsed = parseInt(val, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      onQuantityChange(Math.min(1_000_000, parsed));
      setActiveSplitGroup(null);
    }
  };

  const handleApplyUpgrade = () => {
    const nextQty = analysis.nearestHCNUpgrade.target.value;
    setRawInput(String(nextQty));
    onQuantityChange(nextQty);
    setActiveSplitGroup(null);
  };

  const handleSave = () => {
    const summary = `${hcnPlan.totalBoxes} HCN boxes (${formatBoxSummary(hcnPlan)}) vs ${base10Plan.totalBoxes} Base-10 · ${hcnPlan.voidPercent}% void`;
    onSaveRun(`Order ${analysis.quantity} Units`, summary);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 1800);
  };

  const healthColorClass =
    analysis.isPrimeTrap
      ? 'text-red-600 dark:text-red-400'
      : analysis.healthScore >= 85
        ? 'text-emerald-600 dark:text-emerald-400'
        : analysis.healthScore >= 50
          ? 'text-blue-600 dark:text-blue-400'
          : 'text-amber-600 dark:text-amber-400';

  const healthBarClass =
    analysis.isPrimeTrap
      ? 'bg-red-600 dark:bg-red-500'
      : analysis.healthScore >= 85
        ? 'bg-emerald-600 dark:bg-emerald-500'
        : analysis.healthScore >= 50
          ? 'bg-blue-600 dark:bg-blue-500'
          : 'bg-amber-600 dark:bg-amber-500';

  return (
    <div className="space-y-6">
      {/* Input & Strategy Bar */}
      <section className="rounded-2xl border border-slate-200/80 bg-white/85 p-5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <label
                htmlFor="batch-qty-input"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Order Quantity (Units)
                <InfoTooltip
                  title="Order Quantity"
                  description="Enter any positive integer order size up to 1,000,000 units. DIVISORIQ evaluates its divisor flexibility and partitions it into standardized Highly Composite Number (HCN) boxes."
                />
              </label>
              <input
                id="batch-qty-input"
                type="number"
                min={1}
                max={1000000}
                value={effectiveDisplayQty}
                onChange={(e) => handleQtyInput(e.target.value)}
                onBlur={() => {
                  if (!rawInput || parseInt(rawInput, 10) <= 0) {
                    setRawInput(String(quantity));
                  }
                }}
                className="w-40 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 font-mono text-base font-semibold tabular-nums text-slate-900 transition-colors focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:border-blue-500"
              />
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Quick Presets
              </span>
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((preset) => {
                  const active = quantity === preset.qty;
                  return (
                    <button
                      key={preset.qty}
                      type="button"
                      onClick={() => {
                        setRawInput(String(preset.qty));
                        onQuantityChange(preset.qty);
                        setActiveSplitGroup(null);
                      }}
                      className={`whitespace-nowrap shrink-0 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'border-blue-600 bg-blue-600 text-white dark:border-blue-500 dark:bg-blue-500'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-4">
            <div>
              <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                Partitioning Mode
                <InfoTooltip
                  title="Exact vs. Smart Slack"
                  description="Zero-Leftover (Exact) packs the exact order count with 0 empty slots. Min-Box (Smart Slack) allows a small void tolerance to snap awkward remainders into larger HCN boxes, eliminating tiny 1-unit or 2-unit boxes."
                />
              </span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-950">
                <button
                  type="button"
                  onClick={() => onModeChange('exact')}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    mode === 'exact'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Zero-Leftover (Exact)
                </button>
                <button
                  type="button"
                  onClick={() => onModeChange('smart_slack')}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    mode === 'smart_slack'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Min-Box (Smart Slack)
                </button>
              </div>
            </div>

            {mode === 'smart_slack' && (
              <div className="min-w-[160px]">
                <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Max Slack</span>
                  <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                    {slackPercent}%
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={15}
                  step={1}
                  value={slackPercent}
                  onChange={(e) => onSlackPercentChange(Number(e.target.value))}
                  aria-label="Maximum slack tolerance percentage"
                  className="h-2 w-full cursor-pointer accent-blue-600 dark:accent-blue-500"
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => onOpenRealWorldSetup(analysis.quantity)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-950/40 dark:text-cyan-300 dark:hover:bg-indigo-900/50"
            >
              <Eye className="h-3.5 w-3.5" />
              View Real-World Setup
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              {savedFeedback ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  Saved
                </>
              ) : (
                <>
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  Save Run
                </>
              )}
            </button>
          </div>
        </div>

        {/* Prime Trap Alert */}
        {analysis.isPrimeTrap && (
          <div className="mt-4 flex flex-col justify-between gap-3 rounded-lg border border-red-200 bg-red-50/70 px-4 py-3 text-sm sm:flex-row sm:items-center dark:border-red-900/60 dark:bg-red-950/30">
            <div className="flex items-start gap-2.5 text-red-800 dark:text-red-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
              <div>
                <span className="font-semibold">Prime Trap Detected ({analysis.quantity}):</span>{' '}
                <span>
                  This batch is prime with d({analysis.quantity}) = 2 divisors (1 and{' '}
                  {analysis.quantity}). It cannot be split evenly across any intermediate number of
                  sub-pallets or destinations without breaking boxes.
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleApplyUpgrade}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600"
            >
              Upgrade to {analysis.nearestHCNUpgrade.target.value} (+{analysis.nearestHCNUpgrade.delta})
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Batch Health Score */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Batch Health Score
              <InfoTooltip
                title="Batch Health Score (0–100)"
                description="Measures how divisible your order quantity N is compared to the theoretical maximum divisor count d_max(N) of the best Ramanujan Highly Composite Number up to N."
              />
            </span>
            <span className={`text-xs font-semibold ${healthColorClass}`}>{analysis.healthLabel}</span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className={`font-display text-3xl font-bold tabular-nums ${healthColorClass}`}>
              {analysis.healthScore}
            </span>
            <span className="text-sm font-medium text-slate-400 dark:text-slate-500">/ 100</span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className={`h-full transition-all duration-200 ${healthBarClass}`}
              style={{ width: `${analysis.healthScore}%` }}
            />
          </div>
          <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
            Benchmark d<sub>max</sub>({analysis.quantity}) ={' '}
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
              {analysis.dMaxUpToN}
            </span>{' '}
            at HCN {analysis.bestHCNUpToN.value.toLocaleString()}
          </p>
        </div>

        {/* Card 2: Prime Factorization & d(N) */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Prime Factorization &amp; d(N)
              <InfoTooltip
                title="Divisor Counting Function d(N)"
                description="If N = p₁^a × p₂^b × ..., then d(N) = (a+1)(b+1)... gives the exact number of equal group sizes N can split into without opening boxes."
              />
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {analysis.isHCN ? 'Pure HCN' : analysis.isRamanujanStructured ? 'HCN-Aligned' : 'Non-HCN'}
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {analysis.factorFormula}
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <span>
              d({analysis.quantity}) ={' '}
              <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                {analysis.divisorCount}
              </strong>{' '}
              exact divisors
            </span>
          </div>
          <p className="mt-2 truncate font-mono text-xs text-slate-500 dark:text-slate-400">
            Divisors: {analysis.divisors.slice(0, 8).join(', ')}
            {analysis.divisors.length > 8 ? ` … +${analysis.divisors.length - 8} more` : ''}
          </p>
        </div>

        {/* Card 3: Nearest HCN Upgrade */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Nearest HCN Upgrade
              <InfoTooltip
                title="HCN Batch Upgrade"
                description="Adding a small delta of units elevates your batch to the next Highly Composite Number, unlocking maximum equal-split flexibility across depots."
              />
            </span>
            <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              +{analysis.nearestHCNUpgrade.delta} units
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
              {analysis.nearestHCNUpgrade.target.value.toLocaleString()}
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              ({analysis.nearestHCNUpgrade.newDivisorCount} divisors)
            </span>
          </div>
          <p className="mt-1.5 font-mono text-xs text-slate-500 dark:text-slate-400">
            {analysis.nearestHCNUpgrade.target.formula} · Health 100/100
          </p>
          <button
            type="button"
            onClick={handleApplyUpgrade}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Apply Upgrade (+{analysis.nearestHCNUpgrade.delta})
          </button>
        </div>

        {/* Card 4: Optimal Box Count vs Base-10 */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Optimal Box Count vs. Base-10
              <InfoTooltip
                title="Dynamic Programming Partition"
                description="Minimum number of standardized HCN cartons [1, 2, 4, 6, 12, 24, 36, 48, 60, 120, 180, 240, 360] vs. standard Base-10 cartons [1, 10, 25, 50, 100]."
              />
            </span>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {savings.boxesSaved >= 0
                ? `${savings.boxesSaved} fewer (${savings.boxReductionPercent}%)`
                : `${Math.abs(savings.boxesSaved)} more`}
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
              {hcnPlan.totalBoxes}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              HCN boxes vs.{' '}
              <strong className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                {base10Plan.totalBoxes}
              </strong>{' '}
              Base-10
            </span>
          </div>
          <div className="mt-2.5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex justify-between">
              <span>HCN Plan</span>
              <span className="font-mono font-medium text-slate-900 dark:text-white">
                {formatBoxSummary(hcnPlan)}
              </span>
            </div>
            <div className="flex justify-between text-slate-500 dark:text-slate-400">
              <span>Avg Flex / Void</span>
              <span className="font-mono tabular-nums">
                {hcnPlan.avgDivisorFlexibility} div · {hcnPlan.voidPercent}% void
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Split: Visual Packing Grid + Split-Flexibility Inspector */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: 2D / 3D Visual Packing Grid */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center dark:border-slate-800">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Physical Carton Layout &amp; Factor Geometry
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Click any carton to inspect zero-repack equal splits, 2D tray footprints, and 3D cuboid dimensions.
              </p>
            </div>
            <div className="inline-flex self-start rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-950">
              <button
                type="button"
                onClick={() => setGeometryView('2d')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  geometryView === '2d'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Grid2x2 className="h-3.5 w-3.5" />
                2D Factor Grid
              </button>
              <button
                type="button"
                onClick={() => setGeometryView('3d')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  geometryView === '3d'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                3D Cuboid Geometry
              </button>
            </div>
          </div>

          {/* Legend */}
          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-blue-600 dark:bg-blue-500" />
              Filled Units ({hcnPlan.requestedQty.toLocaleString()})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs border border-amber-400 bg-amber-200/70 dark:border-amber-600 dark:bg-amber-900/40" />
              Smart Slack Slots ({hcnPlan.slackUnits.toLocaleString()})
            </span>
            <span className="ml-auto font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              Total Capacity: {hcnPlan.totalCapacity.toLocaleString()} units
            </span>
          </div>

          {/* Grid of Cartons */}
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {displayBoxes.map(({ box, repeatCount }) => {
              const isSelected = selectedBox?.id === box.id;
              const { rows, cols } = box.optimal2D;
              const useCompactMatrix = box.capacity > 60;
              // Scale compact representation to max 60 visual blocks while preserving exact ratio
              const visualTotal = useCompactMatrix ? 60 : box.capacity;
              const visualCols = useCompactMatrix ? 10 : cols;
              const visualFilled = useCompactMatrix
                ? Math.round((box.filled / box.capacity) * visualTotal)
                : box.filled;

              const activeSplit =
                isSelected && activeSplitGroup && box.capacity % activeSplitGroup === 0
                  ? activeSplitGroup
                  : null;
              const splitChunkSize = activeSplit ? box.capacity / activeSplit : 0;

              return (
                <button
                  key={box.id}
                  type="button"
                  onClick={() => {
                    setSelectedBoxId(box.id);
                    if (activeSplitGroup && box.capacity % activeSplitGroup !== 0) {
                      setActiveSplitGroup(null);
                    }
                  }}
                  className={`group flex flex-col rounded-xl border p-4 text-left transition-all ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-600/20 dark:border-blue-500 dark:bg-blue-950/20 dark:ring-blue-500/20'
                      : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {box.capacity}-Unit HCN Box
                      </span>
                      {repeatCount > 1 && (
                        <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                          ×{repeatCount} identical
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {box.filled}/{box.capacity} filled
                    </span>
                  </div>

                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      {geometryView === '2d'
                        ? `${rows} × ${cols} tray (P = ${box.optimal2D.perimeter})`
                        : `${box.optimal3D.length} × ${box.optimal3D.width} × ${box.optimal3D.height} (SA = ${box.optimal3D.surfaceArea})`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>d({box.capacity}) = {box.divisorCount}</span>
                  </div>

                  {geometryView === '2d' ? (
                    <div className="mt-3 w-full">
                      <div
                        className="grid gap-1"
                        style={{
                          gridTemplateColumns: `repeat(${visualCols}, minmax(0, 1fr))`,
                        }}
                      >
                        {Array.from({ length: visualTotal }).map((_, idx) => {
                          const isFilled = idx < visualFilled;
                          let cellColor = isFilled
                            ? 'bg-blue-600 dark:bg-blue-500'
                            : 'border border-amber-400/80 bg-amber-200/60 dark:border-amber-600/80 dark:bg-amber-900/30';

                          if (activeSplit && !useCompactMatrix && isFilled) {
                            const groupIndex = Math.floor(idx / splitChunkSize);
                            cellColor = SPLIT_COLORS[groupIndex % SPLIT_COLORS.length];
                          }

                          return (
                            <span
                              key={idx}
                              className={`block aspect-square w-full rounded-[2px] ${cellColor}`}
                            />
                          );
                        })}
                      </div>
                      {useCompactMatrix && (
                        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                          Scaled preview (1 cell = {box.capacity / 60} units) · Optimal grid is {rows} × {cols}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="mt-3 flex w-full items-center justify-between gap-4">
                      <CuboidSvg
                        length={box.optimal3D.length}
                        width={box.optimal3D.width}
                        height={box.optimal3D.height}
                        fillRatio={box.filled / box.capacity}
                      />
                      <div className="space-y-1.5 text-xs">
                        <div>
                          <span className="text-slate-500 dark:text-slate-400">Optimal 3D</span>
                          <div className="font-mono font-semibold text-slate-900 dark:text-white">
                            {box.optimal3D.length} × {box.optimal3D.width} × {box.optimal3D.height}
                          </div>
                        </div>
                        <div>
                          <span className="text-slate-500 dark:text-slate-400">Surface Area</span>
                          <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                            {box.optimal3D.surfaceArea} sq units
                          </div>
                        </div>
                        <div>
                          <span className="text-slate-500 dark:text-slate-400">Fill Ratio</span>
                          <div className="font-mono font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                            {Math.round((box.filled / box.capacity) * 100)}%
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Split-Flexibility Inspector */}
        <aside className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          {selectedBox ? (
            <div className="space-y-5">
              <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                    Split-Flexibility Inspector
                  </span>
                  <h3 className="mt-0.5 font-display text-xl font-bold text-slate-900 dark:text-white">
                    {selectedBox.capacity}-Unit Carton
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {selectedBox.filled} filled · {selectedBox.slack} slack · {selectedBox.divisorCount} zero-repack splits
                  </p>
                </div>
                {activeSplitGroup && (
                  <button
                    type="button"
                    onClick={() => setActiveSplitGroup(null)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <X className="h-3 w-3" />
                    Reset
                  </button>
                )}
              </div>

              {/* Zero-Repack Equal Splits */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <Layers className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                    Zero-Repack Equal Splits
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Click to preview
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {selectedBox.divisors.map((div) => {
                    const unitsEach = selectedBox.capacity / div;
                    const isActive = activeSplitGroup === div;
                    return (
                      <button
                        key={div}
                        type="button"
                        onClick={() => setActiveSplitGroup(isActive ? null : div)}
                        className={`flex items-center justify-between rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                          isActive
                            ? 'border-blue-600 bg-blue-600 text-white dark:border-blue-500 dark:bg-blue-500'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-slate-700'
                        }`}
                      >
                        <span className="font-mono font-semibold tabular-nums">{div} groups</span>
                        <span
                          className={`font-mono tabular-nums ${
                            isActive ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {unitsEach}u ea
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optimal 2D Factor Pairs */}
              <div>
                <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  2D Tray Footprints (r × c)
                </span>
                <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Grid</th>
                        <th className="px-3 py-2 text-right font-semibold">Perimeter</th>
                        <th className="px-3 py-2 text-right font-semibold">Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {selectedBox.all2D.map((pair) => {
                        const isBest =
                          pair.rows === selectedBox.optimal2D.rows &&
                          pair.cols === selectedBox.optimal2D.cols;
                        return (
                          <tr
                            key={`${pair.rows}x${pair.cols}`}
                            className={
                              isBest ? 'bg-emerald-50/60 dark:bg-emerald-950/20' : ''
                            }
                          >
                            <td className="px-3 py-1.5 font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                              {pair.rows} × {pair.cols}
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                              {pair.perimeter}
                            </td>
                            <td className="px-3 py-1.5 text-right text-slate-500 dark:text-slate-400">
                              {isBest ? (
                                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                  Min Perimeter
                                </span>
                              ) : (
                                `${pair.aspectRatio}:1`
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Optimal 3D Factor Triples */}
              <div>
                <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  3D Cuboid Dimensions (L × W × H)
                </span>
                <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Dimensions</th>
                        <th className="px-3 py-2 text-right font-semibold">Surface Area</th>
                        <th className="px-3 py-2 text-right font-semibold">Rank</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {selectedBox.all3D.slice(0, 6).map((triple, idx) => (
                        <tr
                          key={`${triple.length}x${triple.width}x${triple.height}`}
                          className={idx === 0 ? 'bg-emerald-50/60 dark:bg-emerald-950/20' : ''}
                        >
                          <td className="px-3 py-1.5 font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                            {triple.length} × {triple.width} × {triple.height}
                          </td>
                          <td className="px-3 py-1.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                            {triple.surfaceArea}
                          </td>
                          <td className="px-3 py-1.5 text-right text-slate-500 dark:text-slate-400">
                            {idx === 0 ? (
                              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                Optimal Cube
                              </span>
                            ) : (
                              `#${idx + 1}`
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              Select a carton from the grid to inspect its divisors and dimensions.
            </div>
          )}
        </aside>
      </section>
    </div>
  );
}
