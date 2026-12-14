import { useMemo } from 'react';
import { optimizeOrder, type CartonSpec, type OptimizationMode } from '../engine/ramanujan';

interface ImpactStripProps {
  quantity: number;
  mode: OptimizationMode;
  slackPercent: number;
  catalogue: CartonSpec[];
  itemUnitWeightKg: number | null;
}

export function ImpactStrip({
  quantity,
  mode,
  slackPercent,
  catalogue,
  itemUnitWeightKg,
}: ImpactStripProps) {
  const activeResult = useMemo(
    () => optimizeOrder(quantity, mode, slackPercent, catalogue, itemUnitWeightKg),
    [quantity, mode, slackPercent, catalogue, itemUnitWeightKg]
  );

  const { analysis, baselinePlan, recommendedPlan, comparison } = activeResult;
  const bothFeasible = baselinePlan.feasible && recommendedPlan.feasible;

  return (
    <section
      aria-label="Active batch comparison summary"
      className="no-print mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
    >
      <div className="rounded-xl border border-indigo-200/70 bg-white/80 p-4 backdrop-blur-md transition-colors dark:border-indigo-500/20 dark:bg-slate-900/75">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span>Cartons (Rec vs. Baseline)</span>
          <span className="font-mono text-indigo-600 dark:text-indigo-400">
            Same catalogue
          </span>
        </div>
        <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
          {recommendedPlan.feasible ? recommendedPlan.totalBoxes : '—'}{' '}
          <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
            vs {baselinePlan.feasible ? baselinePlan.totalBoxes : '—'}
          </span>
        </div>
        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {!bothFeasible
            ? 'Check catalogue constraints'
            : comparison.boxesDelta > 0
              ? `${comparison.boxesDelta} fewer cartons (${comparison.boxReductionPercent}%) · ${recommendedPlan.slackUnits}u slack`
              : comparison.boxesDelta === 0
                ? `Same carton count · ${recommendedPlan.slackUnits}u slack`
                : `${Math.abs(comparison.boxesDelta)} more carton(s)`}
        </div>
      </div>

      <div className="rounded-xl border border-cyan-200/70 bg-white/80 p-4 backdrop-blur-md transition-colors dark:border-cyan-500/20 dark:bg-slate-900/75">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span>Avg Divisor Splits / Carton</span>
          <span className="font-mono text-cyan-700 dark:text-cyan-400">
            {comparison.flexibilityDelta >= 0 ? `+${comparison.flexibilityDelta}` : comparison.flexibilityDelta} vs Base
          </span>
        </div>
        <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-cyan-700 dark:text-cyan-400">
          {recommendedPlan.feasible ? recommendedPlan.avgDivisorFlexibility : '—'}
          <span className="text-sm font-normal text-slate-400 dark:text-slate-500"> splits</span>
        </div>
        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Baseline avg: {baselinePlan.feasible ? `${baselinePlan.avgDivisorFlexibility} splits/carton` : '—'}
        </div>
      </div>

      <div className="rounded-xl border border-emerald-200/70 bg-white/80 p-4 backdrop-blur-md transition-colors dark:border-emerald-500/20 dark:bg-slate-900/75">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span>Divisibility Score (0–100)</span>
          <span className="font-mono text-emerald-700 dark:text-emerald-400">
            N = {analysis.quantity.toLocaleString()}
          </span>
        </div>
        <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
          {analysis.divisibilityScore}
          <span className="text-sm font-normal text-slate-400 dark:text-slate-500"> / 100</span>
        </div>
        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {analysis.divisibilityLabel} · d(N) = {analysis.divisorCount} divisors
        </div>
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-white/80 p-4 backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-slate-900/75">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span>Est. Carton Cost &amp; Material</span>
          <span className="font-mono text-slate-600 dark:text-slate-300">
            {recommendedPlan.estimatedMaterialKg !== null
              ? `${recommendedPlan.estimatedMaterialKg.toFixed(2)} kg`
              : 'Weight N/A'}
          </span>
        </div>
        <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
          {recommendedPlan.estimatedCostUsd !== null
            ? `$${recommendedPlan.estimatedCostUsd.toFixed(2)}`
            : 'Not calculated'}
        </div>
        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {recommendedPlan.estimatedCostUsd === null || recommendedPlan.estimatedMaterialKg === null
            ? 'Supply carton cost & weight in Catalogue'
            : comparison.costDeltaUsd !== null
              ? comparison.costDeltaUsd >= 0
                ? `Est. $${comparison.costDeltaUsd.toFixed(2)} below Baseline`
                : `Est. $${Math.abs(comparison.costDeltaUsd).toFixed(2)} above Baseline`
              : 'Estimated from Shared Catalogue'}
        </div>
      </div>
    </section>
  );
}
