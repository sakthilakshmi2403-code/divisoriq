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
  type OptimizationMode,
} from '../engine/ramanujan';

interface Tab3CsvProcessorProps {
  onSaveRun: (title: string, summary: string, payload: Record<string, unknown>) => void;
}

export function Tab3CsvProcessor({ onSaveRun }: Tab3CsvProcessorProps) {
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
    () => processCsvBatch(parsed.items, mode, slackPercent),
    [parsed.items, mode, slackPercent]
  );

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return processedRows.filter((row) => {
      if (filterKind === 'primes' && !row.isPrimeTrap) return false;
      if (filterKind === 'saved' && row.boxesSaved <= 0) return false;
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
    const totalHcn = processedRows.reduce((s, r) => s + r.hcnBoxes, 0);
    const totalBase10 = processedRows.reduce((s, r) => s + r.base10Boxes, 0);
    const primeTraps = processedRows.filter((r) => r.isPrimeTrap).length;
    const avgVoid =
      processedRows.length > 0
        ? (processedRows.reduce((s, r) => s + r.voidPercent, 0) / processedRows.length).toFixed(2)
        : '0.00';
    return {
      skus: processedRows.length,
      totalUnits,
      totalHcn,
      totalBase10,
      boxesSaved: totalBase10 - totalHcn,
      primeTraps,
      avgVoid,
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
      'Health_Score',
      'Prime_Trap',
      'HCN_Boxes',
      'HCN_Manifest',
      'Base10_Boxes',
      'Boxes_Saved',
      'Void_Percent',
      'Avg_Divisor_Flexibility',
      'Nearest_HCN_Upgrade',
    ].join(',');
    const lines = processedRows.map((r) =>
      [
        `"${r.sku}"`,
        `"${r.name.replace(/"/g, '""')}"`,
        `"${r.category.replace(/"/g, '""')}"`,
        r.quantity,
        r.healthScore,
        r.isPrimeTrap ? 'YES' : 'NO',
        r.hcnBoxes,
        `"${r.boxSummary}"`,
        r.base10Boxes,
        r.boxesSaved,
        r.voidPercent,
        r.avgFlexibility,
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
      `${totals.totalHcn} HCN cartons vs ${totals.totalBase10} Base-10 · ${totals.boxesSaved} cartons saved`,
      { mode, slackPercent, itemCount: totals.skus }
    );
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Upload & Strategy Controls */}
      <section className="no-print rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Drag-and-Drop Zone */}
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
              Columns: SKU, Name, Category, Quantity (supports 10–500+ SKUs)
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
                Load Sample Warehouse CSV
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

          {/* Mode + Export Actions */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Batch Partition Strategy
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

      {/* Print Header */}
      <div className="hidden print-only mb-4 border-b border-slate-300 pb-3">
        <h1 className="text-xl font-bold">DIVISORIQ Packing Manifest Report</h1>
        <p className="text-xs text-slate-600">
          Strategy: {mode === 'exact' ? 'Zero-Leftover Exact' : `Min-Box Smart Slack (${slackPercent}%)`} ·{' '}
          {totals.skus} SKUs · {totals.totalUnits.toLocaleString()} Total Units
        </p>
      </div>

      {/* Summary Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">SKUs / Units</span>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {totals.skus} <span className="text-sm font-normal text-slate-400">/ {totals.totalUnits.toLocaleString()}u</span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Prime Traps</span>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-red-600 dark:text-red-400">
            {totals.primeTraps}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">HCN Cartons</span>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
            {totals.totalHcn}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Base-10 Cartons</span>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-700 dark:text-slate-300">
            {totals.totalBase10}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Net Boxes Saved</span>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {totals.boxesSaved >= 0 ? `+${totals.boxesSaved}` : totals.boxesSaved}
            <span className="ml-1.5 text-xs font-normal text-slate-500 dark:text-slate-400">
              ({totals.avgVoid}% avg void)
            </span>
          </div>
        </div>
      </section>

      {/* Filter & Manifest Table */}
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
                { id: 'saved', label: 'Box Reduction' },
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
                <th className="px-4 py-3 text-right">Health</th>
                <th className="px-4 py-3">HCN Box Partition</th>
                <th className="px-4 py-3 text-right">HCN</th>
                <th className="px-4 py-3 text-right">Base-10</th>
                <th className="px-4 py-3 text-right">Saved</th>
                <th className="px-4 py-3 text-right">Void %</th>
                <th className="px-4 py-3 text-right">HCN Upgrade</th>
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
                            : row.healthScore >= 85
                              ? 'font-semibold text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-700 dark:text-slate-300'
                        }
                      >
                        {row.healthScore}
                        {row.isPrimeTrap ? ' (Prime)' : ''}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-800 dark:text-slate-200">
                      {row.boxSummary}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                      {row.hcnBoxes}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {row.base10Boxes}
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right font-mono font-semibold tabular-nums ${
                        row.boxesSaved > 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {row.boxesSaved > 0 ? `-${row.boxesSaved}` : row.boxesSaved}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {row.voidPercent}%
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {row.nearestUpgrade} (+{row.upgradeDelta})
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
