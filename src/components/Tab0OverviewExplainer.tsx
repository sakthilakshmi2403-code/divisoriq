import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { REAL_WORLD_DOMAINS, type RealWorldDomain } from '../data/domains';
import {
  analyzeQuantity,
  formatFactorFormula,
  HCN_BOX_PALETTE,
  HCN_CATALOG,
} from '../engine/ramanujan';
import { InfoTooltip } from './InfoTooltip';

interface Tab0OverviewExplainerProps {
  onSendToOptimizer: (qty: number) => void;
  onSelectDomain: (domain: RealWorldDomain) => void;
}

const SPLIT_DIVISORS = [2, 3, 4, 5, 6, 10, 12];

const GROUP_PALETTE = [
  'bg-indigo-500 dark:bg-indigo-500',
  'bg-cyan-500 dark:bg-cyan-500',
  'bg-emerald-500 dark:bg-emerald-500',
  'bg-violet-500 dark:bg-violet-500',
  'bg-sky-500 dark:bg-sky-500',
  'bg-teal-500 dark:bg-teal-500',
];

function SplitVisualGrid({
  total,
  divisor,
  variant,
}: {
  total: number;
  divisor: number;
  variant: 'standard' | 'hcn';
}) {
  const perGroup = Math.floor(total / divisor);
  const remainder = total % divisor;
  const usableTotal = perGroup * divisor;
  const cols = total <= 24 ? 6 : total <= 60 ? 10 : 12;

  return (
    <div>
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono font-semibold text-slate-900 dark:text-white">
          {total} ÷ {divisor} = {perGroup} per group
          {remainder > 0 ? ` (+${remainder} leftover)` : ''}
        </span>
        {remainder === 0 ? (
          <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Even Split
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
            <AlertTriangle className="h-3.5 w-3.5" />
            {remainder} Unassigned
          </span>
        )}
      </div>

      <div
        className="grid gap-1 rounded-lg border border-slate-200/80 bg-slate-100/70 p-2.5 dark:border-slate-800 dark:bg-slate-950/70"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: total }).map((_, idx) => {
          const isLeftover = idx >= usableTotal;
          const groupIdx = perGroup > 0 ? Math.floor(idx / perGroup) : 0;
          const colorClass = isLeftover
            ? 'bg-red-500 ring-1 ring-red-300 dark:bg-red-500 dark:ring-red-400/50'
            : variant === 'hcn'
              ? GROUP_PALETTE[groupIdx % GROUP_PALETTE.length]
              : groupIdx % 2 === 0
                ? 'bg-slate-500 dark:bg-slate-500'
                : 'bg-slate-400 dark:bg-slate-600';

          return (
            <motion.span
              key={`${total}-${divisor}-${idx}`}
              layout
              initial={{ scale: 0.85, opacity: 0.7 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.16, delay: Math.min(idx * 0.002, 0.12) }}
              className={`block aspect-square w-full rounded-[2px] ${colorClass}`}
            />
          );
        })}
      </div>
    </div>
  );
}

export function Tab0OverviewExplainer({
  onSendToOptimizer,
  onSelectDomain,
}: Tab0OverviewExplainerProps) {
  const [standardNum, setStandardNum] = useState<number>(50);
  const [hcnNum, setHcnNum] = useState<number>(60);
  const [activeDivisor, setActiveDivisor] = useState<number>(4);

  const [exp2, setExp2] = useState<number>(2);
  const [exp3, setExp3] = useState<number>(1);
  const [exp5, setExp5] = useState<number>(1);
  const [exp7, setExp7] = useState<number>(0);

  const stdAnalysis = useMemo(() => analyzeQuantity(standardNum), [standardNum]);
  const hcnAnalysis = useMemo(() => analyzeQuantity(hcnNum), [hcnNum]);

  const builderStats = useMemo(() => {
    const value = Math.pow(2, exp2) * Math.pow(3, exp3) * Math.pow(5, exp5) * Math.pow(7, exp7);
    const divisorCount = (exp2 + 1) * (exp3 + 1) * (exp5 + 1) * (exp7 + 1);
    const factors = [
      ...(exp2 > 0 ? [{ prime: 2, exponent: exp2 }] : []),
      ...(exp3 > 0 ? [{ prime: 3, exponent: exp3 }] : []),
      ...(exp5 > 0 ? [{ prime: 5, exponent: exp5 }] : []),
      ...(exp7 > 0 ? [{ prime: 7, exponent: exp7 }] : []),
    ];
    const formula = formatFactorFormula(factors);
    const monotonic = exp2 >= exp3 && exp3 >= exp5 && exp5 >= exp7;
    const noGap =
      (exp7 === 0 || exp5 > 0) &&
      (exp5 === 0 || exp3 > 0) &&
      (exp3 === 0 || exp2 > 0);
    const followsRule = monotonic && noGap;
    const analysis = analyzeQuantity(value);
    return {
      value,
      divisorCount,
      formula,
      followsRule,
      isExactHcn: analysis.isHCN,
      divisibilityScore: analysis.divisibilityScore,
      divisors: analysis.divisors,
    };
  }, [exp2, exp3, exp5, exp7]);

  const handleSnapExponents = () => {
    const e2 = Math.max(1, exp2);
    const e3 = Math.min(e2, exp3);
    const e5 = Math.min(e3, exp5);
    const e7 = Math.min(e5, exp7);
    setExp2(e2);
    setExp3(e3);
    setExp5(e5);
    setExp7(e7);
  };

  const hcnReferenceList = useMemo(
    () => HCN_CATALOG.filter((h) => h.value <= 720),
    []
  );
  const paletteSet = useMemo(() => new Set<number>(HCN_BOX_PALETTE), []);

  return (
    <div className="space-y-8">
      {/* Beginner Plain-English Glossary */}
      <section className="rounded-2xl border border-slate-200/80 bg-white/85 p-5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-cyan-400">
          <BookOpen className="h-4 w-4" />
          Plain-English Guide to the Terms Used Here
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              Highly Composite Number (HCN)
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              A whole number (like 12, 24, 60, or 120) with more exact divisors than any smaller positive number, making it easy to split evenly.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              Divisor Count d(N)
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              The exact count of equal sub-group sizes a batch N can divide into without leftovers. A prime number has d(N) = 2 (a Prime Trap).
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              Divisibility Score (0–100)
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Compares d(N) to the best HCN ≤ N. It measures mathematical grouping flexibility—not physical carton strength or real-world fit.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              Smart Slack
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Permits a small percentage of unused carton slots so DP can avoid tiny 1-unit cartons. Both Baseline and Recommended share the same carton catalogue.
            </p>
          </div>
        </div>
      </section>

      {/* Section 1: Interactive Side-by-Side Comparison (50 vs 60) */}
      <section className="rounded-2xl border border-slate-200/80 bg-white/85 p-6 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200/70 pb-5 lg:flex-row lg:items-center dark:border-slate-800">
          <div>
            <span className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
              Interactive Visual Proof
            </span>
            <h2 className="mt-0.5 font-display text-xl font-bold text-slate-900 dark:text-white">
              Sub-Group Splitting: 50 vs. 60 Units
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Click a split divisor below to compare how equal sub-grouping behaves mathematically. High divisor count improves downstream equal splits, though physical carton sizing still depends on your actual carton catalogue.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Split across:
            </span>
            {SPLIT_DIVISORS.map((d) => {
              const active = activeDivisor === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setActiveDivisor(d)}
                  className={`whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition-all ${
                    active
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm dark:border-cyan-500 dark:bg-cyan-500 dark:text-slate-950'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-cyan-700'
                  }`}
                >
                  ÷ {d}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Left: Standard Round Number */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Legacy Round Quantity
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {standardNum} Units
                  </span>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    d({standardNum}) = {stdAnalysis.divisorCount} divisors · Divisibility {stdAnalysis.divisibilityScore}/100
                  </span>
                </div>
              </div>
              <div className="flex gap-1">
                {[25, 50, 100].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setStandardNum(n)}
                    className={`rounded-md border px-2 py-1 font-mono text-xs font-semibold ${
                      standardNum === n
                        ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                        : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <SplitVisualGrid total={standardNum} divisor={activeDivisor} variant="standard" />

            <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Clean splits in [2..12]: {SPLIT_DIVISORS.filter((d) => standardNum % d === 0).length} of 7</span>
              <button
                type="button"
                onClick={() => onSendToOptimizer(standardNum)}
                className="font-semibold text-indigo-600 hover:underline dark:text-cyan-400"
              >
                Test {standardNum} in Optimizer →
              </button>
            </div>
          </div>

          {/* Right: Ramanujan HCN */}
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/30 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/15">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Ramanujan Highly Composite Quantity
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {hcnNum} Units
                  </span>
                  <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400">
                    d({hcnNum}) = {hcnAnalysis.divisorCount} divisors · Divisibility {hcnAnalysis.divisibilityScore}/100
                  </span>
                </div>
              </div>
              <div className="flex gap-1">
                {[12, 24, 60, 120].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setHcnNum(n)}
                    className={`rounded-md border px-2 py-1 font-mono text-xs font-semibold ${
                      hcnNum === n
                        ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500'
                        : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <SplitVisualGrid total={hcnNum} divisor={activeDivisor} variant="hcn" />

            <div className="mt-3 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
              <span>Clean splits in [2..12]: {SPLIT_DIVISORS.filter((d) => hcnNum % d === 0).length} of 7</span>
              <button
                type="button"
                onClick={() => onSendToOptimizer(hcnNum)}
                className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Optimize {hcnNum} in Optimizer →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Interactive Prime-Exponent Builder (Ramanujan's 1915 Rule) */}
      <section className="rounded-2xl border border-slate-200/80 bg-white/85 p-6 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-semibold text-cyan-700 dark:text-cyan-400">
                  Prime-Exponent Sandbox
                </span>
                <h2 className="mt-0.5 flex items-center gap-2 font-display text-xl font-bold text-slate-900 dark:text-white">
                  Build Your Own Highly Composite Number
                  <InfoTooltip
                    title="Ramanujan's 1915 Exponent Theorem"
                    description="Every Highly Composite Number uses consecutive primes starting at 2 (2, 3, 5, 7...) with non-increasing exponents (a₁ ≥ a₂ ≥ a₃ ≥ a₄). Breaking that order reduces divisor density."
                  />
                </h2>
              </div>
              {!builderStats.followsRule && (
                <button
                  type="button"
                  onClick={handleSnapExponents}
                  className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-amber-700"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Snap to a₁ ≥ a₂ ≥ a₃
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Power of 2 (a₁)</span>
                  <span className="font-mono text-indigo-600 dark:text-indigo-400">
                    2^{exp2} = {Math.pow(2, exp2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={5}
                  value={exp2}
                  onChange={(e) => setExp2(Number(e.target.value))}
                  aria-label="Exponent for prime 2"
                  className="mt-2.5 w-full cursor-pointer accent-indigo-600 dark:accent-indigo-400"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Power of 3 (a₂)</span>
                  <span className="font-mono text-cyan-700 dark:text-cyan-400">
                    3^{exp3} = {Math.pow(3, exp3)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4}
                  value={exp3}
                  onChange={(e) => setExp3(Number(e.target.value))}
                  aria-label="Exponent for prime 3"
                  className="mt-2.5 w-full cursor-pointer accent-cyan-600 dark:accent-cyan-400"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Power of 5 (a₃)</span>
                  <span className="font-mono text-emerald-700 dark:text-emerald-400">
                    5^{exp5} = {Math.pow(5, exp5)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={3}
                  value={exp5}
                  onChange={(e) => setExp5(Number(e.target.value))}
                  aria-label="Exponent for prime 5"
                  className="mt-2.5 w-full cursor-pointer accent-emerald-600 dark:accent-emerald-400"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Power of 7 (a₄)</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300">
                    7^{exp7} = {Math.pow(7, exp7)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  value={exp7}
                  onChange={(e) => setExp7(Number(e.target.value))}
                  aria-label="Exponent for prime 7"
                  className="mt-2.5 w-full cursor-pointer accent-slate-600 dark:accent-slate-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setExp2(2);
                  setExp3(1);
                  setExp5(1);
                  setExp7(0);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                60 (2² × 3 × 5)
              </button>
              <button
                type="button"
                onClick={() => {
                  setExp2(3);
                  setExp3(1);
                  setExp5(1);
                  setExp7(0);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                120 (2³ × 3 × 5)
              </button>
              <button
                type="button"
                onClick={() => {
                  setExp2(3);
                  setExp3(2);
                  setExp5(1);
                  setExp7(0);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                360 (2³ × 3² × 5)
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/80 p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-950/75">
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-500 dark:text-slate-400">
                  Generated Quantity N
                </span>
                <span
                  className={`font-semibold ${
                    builderStats.isExactHcn
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : builderStats.followsRule
                        ? 'text-cyan-700 dark:text-cyan-400'
                        : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {builderStats.isExactHcn
                    ? 'Exact Ramanujan HCN'
                    : builderStats.followsRule
                      ? 'Valid Exponent Order'
                      : 'Rule Violation (aᵢ < aᵢ₊₁ or gap)'}
                </span>
              </div>

              <div className="mt-2 flex items-baseline gap-3">
                <span className="font-display text-4xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {builderStats.value.toLocaleString()}
                </span>
                <span className="font-mono text-sm font-semibold text-indigo-600 dark:text-cyan-400">
                  = {builderStats.formula}
                </span>
              </div>

              <div className="mt-4 rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="text-slate-500 dark:text-slate-400">Divisor Formula (Divisibility {builderStats.divisibilityScore}/100):</div>
                <div className="mt-1 font-semibold text-slate-900 dark:text-white">
                  d({builderStats.value.toLocaleString()}) = ({exp2}+1)({exp3}+1)({exp5}+1)({exp7}+1) ={' '}
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {builderStats.divisorCount} equal splits
                  </span>
                </div>
              </div>

              <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Sample equal group sizes:{' '}
                <span className="font-mono text-slate-700 dark:text-slate-200">
                  {builderStats.divisors.slice(0, 10).join(', ')}
                  {builderStats.divisors.length > 10 ? ' …' : ''}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSendToOptimizer(builderStats.value)}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
            >
              Pack {builderStats.value.toLocaleString()} Units in Optimizer
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Section 3: Clickable Simulated Real-World Scenario Gallery */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <span className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
              Simulated Sample Scenarios
            </span>
            <h2 className="mt-0.5 font-display text-xl font-bold text-slate-900 dark:text-white">
              Explore Domain Scenarios &amp; Theoretical Unit Grids
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {REAL_WORLD_DOMAINS.map((domain, idx) => (
            <div
              key={domain.id}
              onClick={() => onSelectDomain(domain)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectDomain(domain);
                }
              }}
              className={`group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white/85 backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-cyan-500/50 ${
                idx === 0 ? 'md:col-span-2 lg:col-span-1' : ''
              }`}
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-950">
                <img
                  src={domain.imagePath}
                  alt={domain.imageAlt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
                <div className="absolute right-3 bottom-3 left-3 flex items-end justify-between gap-2 text-white">
                  <div>
                    <div className="font-display text-lg font-bold leading-tight">
                      {domain.title}
                    </div>
                    <div className="text-xs text-slate-200">{domain.standardBox}</div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-cyan-300">
                    {domain.splitCount} splits
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono">{domain.dimensions2D}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{domain.dimensions3D}</span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {domain.summary}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {domain.impactMetric}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 group-hover:underline dark:text-cyan-400">
                    <Eye className="h-3.5 w-3.5" />
                    Inspect Sample
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: Standardized HCN Reference Strip */}
      <section className="rounded-2xl border border-slate-200/80 bg-white/85 p-5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Ramanujan HCN Reference Ladder (1 – 720)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any Highly Composite Number below to test that unit quantity in the Batch &amp; Box Optimizer.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-7">
          {hcnReferenceList.map((h) => {
            const isBox = paletteSet.has(h.value);
            return (
              <button
                key={h.value}
                type="button"
                onClick={() => onSendToOptimizer(h.value)}
                className={`rounded-xl border p-2.5 text-left transition-colors ${
                  isBox
                    ? 'border-emerald-200 bg-emerald-50/40 hover:border-emerald-400 dark:border-emerald-900/60 dark:bg-emerald-950/20'
                    : 'border-slate-200 bg-slate-50/60 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-950/50'
                }`}
              >
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-base font-bold tabular-nums text-slate-900 dark:text-white">
                    {h.value}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-indigo-600 dark:text-cyan-400">
                    d={h.divisorCount}
                  </span>
                </div>
                <div className="mt-0.5 truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {h.formula}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
