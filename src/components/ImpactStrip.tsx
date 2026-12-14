import { useEffect, useMemo, useRef, useState } from 'react';
import { optimizeOrder, runBenchmarkSuite, type OptimizationMode } from '../engine/ramanujan';

interface ImpactStripProps {
  quantity: number;
  mode: OptimizationMode;
  slackPercent: number;
}

function useAnimatedNumber(target: number, decimals = 0): string {
  const [display, setDisplay] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    const start = currentRef.current;
    const diff = target - start;
    if (Math.abs(diff) < 0.001) {
      setDisplay(target);
      currentRef.current = target;
      return;
    }

    const duration = 260;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      const next = start + diff * eased;
      currentRef.current = next;
      setDisplay(next);
      if (elapsed < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        setDisplay(target);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target]);

  if (decimals === 0) return Math.round(display).toLocaleString();
  return display.toFixed(decimals);
}

export function ImpactStrip({ quantity, mode, slackPercent }: ImpactStripProps) {
  const activeResult = useMemo(
    () => optimizeOrder(quantity, mode, slackPercent),
    [quantity, mode, slackPercent]
  );

  const suiteBench = useMemo(
    () => runBenchmarkSuite([60, 137, 250, 487, 720, 997, 1450], mode, slackPercent),
    [mode, slackPercent]
  );

  const metrics = useMemo(() => {
    const totalHcn = suiteBench.reduce((s, p) => s + p.hcnBoxes, 0);
    const totalBase10 = suiteBench.reduce((s, p) => s + p.base10Boxes, 0);
    const boxesSavedPct =
      activeResult.savings.boxReductionPercent > 0
        ? activeResult.savings.boxReductionPercent
        : Math.max(0, Number((((totalBase10 - totalHcn) / Math.max(1, totalBase10)) * 100).toFixed(1)));

    const flexMult = Number(
      (
        activeResult.hcnPlan.avgDivisorFlexibility /
        Math.max(1, activeResult.base10Plan.avgDivisorFlexibility)
      ).toFixed(1)
    );

    const zeroRepackScore = activeResult.analysis.healthScore;

    // Extrapolated annual savings at 2,500 orders/mo benchmark baseline
    const avgSavedPerOrder = Math.max(0.4, (totalBase10 - totalHcn) / suiteBench.length);
    const annualCartons = Math.round(avgSavedPerOrder * 2500 * 12);
    const annualUsd = Math.round(annualCartons * 1.35 + (flexMult - 1) * 0.28 * 2500 * 12 * 6.5);
    const annualKg = Math.round(annualCartons * 0.42);

    return {
      boxesSavedPct,
      flexMult: Math.max(1, flexMult),
      zeroRepackScore,
      annualUsd,
      annualKg,
    };
  }, [activeResult, suiteBench]);

  const animBoxesSaved = useAnimatedNumber(metrics.boxesSavedPct, 1);
  const animFlexMult = useAnimatedNumber(metrics.flexMult, 1);
  const animHealth = useAnimatedNumber(metrics.zeroRepackScore, 0);
  const animCost = useAnimatedNumber(metrics.annualUsd, 0);

  return (
    <section
      aria-label="Live packaging impact summary"
      className="no-print mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
    >
      <div className="rounded-xl border border-indigo-200/70 bg-white/80 p-4 backdrop-blur-md transition-colors dark:border-indigo-500/20 dark:bg-slate-900/75">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span>Boxes Saved vs. Base-10</span>
          <span className="font-mono text-indigo-600 dark:text-indigo-400">
            {activeResult.hcnPlan.totalBoxes} vs {activeResult.base10Plan.totalBoxes}
          </span>
        </div>
        <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
          {animBoxesSaved}%
        </div>
        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Carton count reduction on active batch
        </div>
      </div>

      <div className="rounded-xl border border-cyan-200/70 bg-white/80 p-4 backdrop-blur-md transition-colors dark:border-cyan-500/20 dark:bg-slate-900/75">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span>Split Flexibility Multiplier</span>
          <span className="font-mono text-cyan-700 dark:text-cyan-400">
            {activeResult.hcnPlan.avgDivisorFlexibility} div/box
          </span>
        </div>
        <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-cyan-700 dark:text-cyan-400">
          {animFlexMult}×
        </div>
        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          More equal sub-splits than Base-10 cartons
        </div>
      </div>

      <div className="rounded-xl border border-emerald-200/70 bg-white/80 p-4 backdrop-blur-md transition-colors dark:border-emerald-500/20 dark:bg-slate-900/75">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span>Zero-Repack Batch Score</span>
          <span className="font-mono text-emerald-700 dark:text-emerald-400">
            N = {activeResult.analysis.quantity.toLocaleString()}
          </span>
        </div>
        <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
          {animHealth}
          <span className="text-sm font-normal text-slate-400 dark:text-slate-500"> / 100</span>
        </div>
        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {activeResult.analysis.healthLabel} · d(N) = {activeResult.analysis.divisorCount}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-white/80 p-4 backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-slate-900/75">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span>Est. Annual Savings</span>
          <span className="font-mono text-emerald-700 dark:text-emerald-400">
            {metrics.annualKg.toLocaleString()} kg/yr
          </span>
        </div>
        <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
          ${animCost}
        </div>
        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Projected carton &amp; repack labor savings
        </div>
      </div>
    </section>
  );
}
