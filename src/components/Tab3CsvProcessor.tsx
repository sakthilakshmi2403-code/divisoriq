import {
  BookmarkPlus,
  Check,
  Download,
  FileSpreadsheet,
  Printer,
  Search,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  parseCsvText,
  processCsvBatch,
  SAMPLE_WAREHOUSE_CSV,
  type CartonSpec,
  type OptimizationMode,
} from '../engine/ramanujan';

interface Tab3CsvProcessorProps {
  catalogue: CartonSpec[];
  itemUnitWeightKg: number | null;
  onSaveRun: (title: string, summary: string, payload: Record<string, unknown>) => void;
}

export function Tab3CsvProcessor({
  catalogue,
  itemUnitWeightKg,
  onSaveRun,
}: Tab3CsvProcessorProps) {
  const [csvText, setCsvText] = useState<string>(SAMPLE_WAREHOUSE_CSV);
  const [mode, setMode] = useState<OptimizationMode>('smart_slack');
  const [slackPercent, setSlackPercent] = useState<number>(6);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKind, setFilterKind] = useState<'all' | 'primes' | 'saved'>('all');
  const [isDragging, setIsDragging] = useState(false);
  const [showRawEditor, setShowRawEditor] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const parsed = useMemo(() => parseCsvText(csvText), [csvText]);
  const processedRows = useMemo(
    () => processCsvBatch(parsed.items, mode, slackPercent, catalogue, itemUnitWeightKg),
    [parsed.items, mode, slackPercent, catalogue, itemUnitWeightKg]
  );

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return processedRows.filter((row) => {
      if (filterKind === 'primes' && !row.isPrimeTrap) return false;
      if (filterKind === 'saved' && row.boxesDelta <= 0) return false;
      if (!q) return true;
      return (
        row.sku.toLowerCase().includes(q) ||
        row.name.toLowerCase().includes(q) ||
        row.category.toLowerCase().includes(q)
      );
    });
  }, [processedRows, searchQuery, filterKind]);

  const totals = useMemo(() => {
    const totalUnits = processedRows.reduce((s, r) => s + r.quantity, 0);
    const totalRecommended = processedRows.reduce((s, r) => s + r.recommendedBoxes, 0);
    const totalBaseline = processedRows.reduce((s, r) => s + r.baselineBoxes, 0);
    const primeTraps = processedRows.filter((r) => r.isPrimeTrap).length;
    const totalUnusedUnits = processedRows.reduce((s, r) => s + r.unusedUnits, 0);
    const avgVoid =
      processedRows.length > 0
        ? (processedRows.reduce((s, r) => s + r.voidPercent, 0) / processedRows.length).toFixed(2)
        : '0.00';

    const allHaveCost =
      processedRows.length > 0 &&
      processedRows.every((r) => r.feasible && r.estimatedCostUsd !== null);
    const allHaveMaterial =
      processedRows.length > 0 &&
      processedRows.every((r) => r.feasible && r.estimatedMaterialKg !== null);

    const totalCostUsd = allHaveCost
      ? Number(processedRows.reduce((s, r) => s + (r.estimatedCostUsd ?? 0), 0).toFixed(2))
      : null;
    const totalMaterialKg = allHaveMaterial
      ? Number(processedRows.reduce((s, r) => s + (r.estimatedMaterialKg ?? 0), 0).toFixed(2))
      : null;

    return {
      skus: processedRows.length,
      totalUnits,
      totalRecommended,
      totalBaseline,
      boxesDelta: totalBaseline - totalRecommended,
      primeTraps,
      totalUnusedUnits,
      avgVoid,
      totalCostUsd,
      totalMaterialKg,
    };
  }, [processedRows]);

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result;
      if (typeof content === 'string') {
        setCsvText(content);
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadCsv = () => {
    const header = [
      'SKU',
      'Name',
      'Category',
      'Quantity',
      'Divisibility_Score',
      'Prime_Trap',
      'Recommended_DP_Cartons',
      'Recommended_Manifest',
      'Baseline_Greedy_Cartons',
      'Baseline_Manifest',
      'Carton_Delta',
      'Unused_Units',
      'Void_Percent',
      'Avg_Divisor_Flexibility',
      'Est_Carton_Cost_USD',
      'Est_Carton_Material_KG',
      'Nearest_HCN_Target',
    ].join(',');
    const lines = processedRows.map((r) =>
      [
        `"${r.sku}"`,
        `"${r.name.replace(/"/g, '""')}"`,
        `"${r.category.replace(/"/g, '""')}"`,
        r.quantity,
        r.divisibilityScore,
        r.isPrimeTrap ? 'YES' : 'NO',
        r.recommendedBoxes,
        `"${r.recommendedSummary}"`,
        r.baselineBoxes,
        `"${r.baselineSummary}"`,
        r.boxesDelta,
        r.unusedUnits,
        r.voidPercent,
        r.avgFlexibility,
        r.estimatedCostUsd !== null ? r.estimatedCostUsd.toFixed(2) : 'MISSING_COST',
        r.estimatedMaterialKg !== null ? r.estimatedMaterialKg.toFixed(2) : 'MISSING_WEIGHT',
        r.nearestUpgrade,
      ].join(',')
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `divisoriq-packing-manifest-${mode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadJson = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      mode,
      slackPercent,
      itemUnitWeightKg,
      sharedCatalogue: catalogue,
      summary: totals,
      manifest: processedRows,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `divisoriq-packing-manifest-${mode}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSave = () => {
    onSaveRun(
      `CSV Manifest (${totals.skus} SKUs)`,
      `${totals.totalRecommended} DP cartons vs ${totals.totalBaseline} Greedy · ${totals.boxesDelta} net diff`,
      { mode, slackPercent, itemCount: totals.skus }
    );
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  return (
    <div className="space-y-6">
      <section className="no-print rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) handleFile(file);
            }}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition-colors lg:col-span-6 ${
              isDragging
                ? 'border-blue-600 bg-blue-50/60 dark:border-blue-400 dark:bg-blue-950/30'
                : 'border-slate-300 bg-slate-50/70 dark:border-slate-700 dark:bg-slate-950/50'
            }`}
          >
            <Upload className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
              Drop Warehouse CSV Manifest Here
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Preloaded with a simulated 15-SKU sample · Columns: SKU, Name, Category, Quantity
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Browse CSV File
              </button>
              <button
                type="button"
                onClick={() => setCsvText(SAMPLE_WAREHOUSE_CSV)}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Load Simulated Sample CSV
              </button>
              <button
                type="button"
                onClick={() => setShowRawEditor((s) => !s)}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {showRawEditor ? 'Hide CSV Editor' : 'Edit Raw CSV'}
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Shared-Catalogue DP Strategy
                </span>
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
                    Zero-Leftover (Exact)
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
                    Min-Box (Smart Slack)
                  </button>
                </div>
              </div>

              {mode === 'smart_slack' && (
                <div className="min-w-[160px] flex-1">
                  <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <span>Slack Tolerance</span>
                    <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                      {slackPercent}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={15}
                    value={slackPercent}
                    onChange={(e) => setSlackPercent(Number(e.target.value))}
                    className="h-2 w-full cursor-pointer accent-blue-600 dark:accent-blue-500"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={handleDownloadCsv}
                disabled={processedRows.length === 0}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
              >
                <Download className="h-3.5 w-3.5" />
                Download CSV Manifest
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                disabled={processedRows.length === 0}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                Download JSON
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                disabled={processedRows.length === 0}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Report
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={processedRows.length === 0}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                {savedToast ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    Saved
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    Save Batch
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {showRawEditor && (
          <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
            <label
              htmlFor="raw-csv-textarea"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Raw CSV Input (live-parsed as you edit)
            </label>
            <textarea
              id="raw-csv-textarea"
              rows={6}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        )}

        {parsed.errors.length > 0 && (
          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
            Skipped {parsed.errors.length} malformed row(s): {parsed.errors.slice(0, 3).join(' · ')}
          </div>
        )}
      </section>

      <div className="hidden print-only mb-4 border-b border-slate-300 pb-3">
        <h1 className="text-xl font-bold">DIVISORIQ Packing Manifest Report</h1>
        <p className="text-xs text-slate-600">
          Strategy: {mode === 'exact' ? 'Zero-Leftover Exact' : `Min-Box Smart Slack (${slackPercent}%)`} ·{' '}
          {totals.skus} SKUs · {totals.totalUnits.toLocaleString()} Total Units
        </p>
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">SKUs / Units</span>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {totals.skus}{' '}
            <span className="text-sm font-normal text-slate-400">
              / {totals.totalUnits.toLocaleString()}u
            </span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Prime Traps</span>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-red-600 dark:text-red-400">
            {totals.primeTraps}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Recommended DP</span>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
            {totals.totalRecommended}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Baseline Greedy: {totals.totalBaseline}
          </span>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Net Difference</span>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {totals.boxesDelta > 0 ? `-${totals.boxesDelta}` : totals.boxesDelta}
            <span className="ml-1.5 text-xs font-normal text-slate-500 dark:text-slate-400">
              ({totals.avgVoid}% avg void)
            </span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Est. Cost / Material</span>
          <div className="mt-1 font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
            {totals.totalCostUsd !== null ? `$${totals.totalCostUsd.toFixed(2)}` : 'Cost missing'}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {totals.totalMaterialKg !== null
              ? `${totals.totalMaterialKg.toFixed(2)} kg material`
              : 'Weight missing in catalogue'}
          </span>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search SKU, name, or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-950">
            {(
              [
                { id: 'all', label: `All (${processedRows.length})` },
                { id: 'primes', label: `Prime Traps (${totals.primeTraps})` },
                { id: 'saved', label: 'Fewer Cartons vs Greedy' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterKind(tab.id)}
                className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  filterKind === tab.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Product Name</th>
                <th className="px-4 py-3 text-right">Qty</th>
                <th className="px-4 py-3 text-right">Divisibility</th>
                <th className="px-4 py-3">Recommended DP Plan</th>
                <th className="px-4 py-3 text-right">DP</th>
                <th className="px-4 py-3 text-right">Greedy</th>
                <th className="px-4 py-3 text-right">Diff</th>
                <th className="px-4 py-3 text-right">Unused</th>
                <th className="px-4 py-3 text-right">Est. Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    No matching SKUs found. Adjust your filter or load the sample warehouse CSV.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr
                    key={`${row.sku}-${row.name}`}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {row.sku}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-slate-900 dark:text-white">{row.name}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {row.category}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {row.quantity.toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      <span
                        className={
                          row.isPrimeTrap
                            ? 'font-semibold text-red-600 dark:text-red-400'
                            : row.divisibilityScore >= 85
                              ? 'font-semibold text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-700 dark:text-slate-300'
                        }
                      >
                        {row.divisibilityScore}
                        {row.isPrimeTrap ? ' (Prime)' : ''}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-800 dark:text-slate-200">
                      {row.recommendedSummary}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                      {row.feasible ? row.recommendedBoxes : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {row.baselineBoxes || '—'}
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right font-mono font-semibold tabular-nums ${
                        row.boxesDelta > 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {row.boxesDelta > 0 ? `-${row.boxesDelta}` : row.boxesDelta}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {row.unusedUnits}u ({row.voidPercent}%)
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {row.estimatedCostUsd !== null ? `$${row.estimatedCostUsd.toFixed(2)}` : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
