import { ArrowRight, Box, CheckCircle2, Info, Layers, X } from 'lucide-react';
import { useState } from 'react';
import type { RealWorldDomain } from '../data/domains';

interface DomainSetupDrawerProps {
  domain: RealWorldDomain | null;
  onClose: () => void;
  onLaunchScenario: (domain: RealWorldDomain) => void;
}

export function DomainSetupDrawer({
  domain,
  onClose,
  onLaunchScenario,
}: DomainSetupDrawerProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!domain) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="domain-drawer-title"
      onClick={onClose}
    >
      <div
        className="relative flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <span className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
              Simulated Sample Scenario Blueprint
            </span>
            <h2
              id="domain-drawer-title"
              className="mt-0.5 font-display text-2xl font-bold text-slate-900 dark:text-white"
            >
              {domain.title}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {domain.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close setup drawer"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-950">
          {!imgFailed ? (
            <img
              src={domain.imagePath}
              alt={domain.imageAlt}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="aspect-[4/3] w-full object-cover"
            />
          ) : (
            <div className="flex aspect-[4/3] w-full flex-col items-center justify-center bg-gradient-to-br from-indigo-500/10 via-cyan-500/10 to-emerald-500/10 p-6 text-center">
              <Box className="h-10 w-10 text-indigo-600 dark:text-cyan-400" />
              <span className="mt-2 font-display text-base font-semibold text-slate-800 dark:text-slate-200">
                {domain.title}
              </span>
              <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {domain.standardBox}
              </span>
            </div>
          )}
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/70">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Sample Carton
            </span>
            <div className="mt-1 text-xs font-bold text-slate-900 dark:text-white">
              {domain.standardBox}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/70">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Theoretical Unit Grid
            </span>
            <div className="mt-1 font-mono text-xs font-bold text-cyan-700 dark:text-cyan-400">
              {domain.dimensions2D}
            </div>
            <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {domain.dimensions3D}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/70">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Equal Sub-Splits
            </span>
            <div className="mt-1 font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
              {domain.splitCount} divisors
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2 text-[11px] leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-400">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>
            Scope note: Unit grids show theoretical factor arrangements assuming identical unit cubes. They do not verify physical item dimensions, fragility, or 3D bin-packing fit.
          </span>
        </div>

        <div className="mt-5 space-y-4">
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {domain.summary}
          </p>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <h3 className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
              <Layers className="h-4 w-4 text-indigo-600 dark:text-cyan-400" />
              Suggested Evaluation Steps
            </h3>
            <ol className="mt-3 space-y-2.5">
              {domain.packingSteps.map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300"
                >
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    <strong className="font-mono text-slate-900 dark:text-white">
                      {idx + 1}.
                    </strong>{' '}
                    {step}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-200 pt-5 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Note: <strong className="text-emerald-700 dark:text-emerald-400">{domain.impactMetric}</strong>
          </div>
          <button
            type="button"
            onClick={() => {
              onLaunchScenario(domain);
              onClose();
            }}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
          >
            Load Sample ({domain.recommendedBatch.toLocaleString()}u)
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
