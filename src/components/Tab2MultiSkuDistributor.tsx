import {
  BookmarkPlus,
  Check,
  Download,
  Minus,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { distributeMultiSku, type CartonSpec, type SkuItem } from '../engine/ramanujan';
import { InfoTooltip } from './InfoTooltip';

interface Tab2MultiSkuDistributorProps {
  catalogue: CartonSpec[];
  itemUnitWeightKg: number | null;
  onSaveRun: (title: string, summary: string, payload: Record<string, unknown>) => void;
  externalPreset?: { id: string; nonce: number } | null;
}

interface KitPreset {
  id: string;
  label: string;
  destinations: number;
  skus: SkuItem[];
}

const KIT_PRESETS: KitPreset[] = [
  {
    id: 'school',
    label: 'School Kit Drive (Sample)',
    destinations: 24,
    skus: [
      { id: 'sk-1', name: 'Ruled Notebooks (Packs)', category: 'Stationery', availableQty: 480 },
      { id: 'sk-2', name: 'HB Pencil Boxes', category: 'Stationery', availableQty: 731 },
      { id: 'sk-3', name: 'Geometry Compass Sets', category: 'Math Kits', availableQty: 193 },
      { id: 'sk-4', name: 'Solar Desk Lamps', category: 'Lighting', availableQty: 250 },
    ],
  },
  {
    id: 'relief',
    label: 'Disaster Relief Aid (Sample)',
    destinations: 12,
    skus: [
      { id: 'dr-1', name: 'Thermal Foil Blankets', category: 'Shelter', availableQty: 311 },
      { id: 'dr-2', name: 'Electrolyte Sachets', category: 'Hydration', availableQty: 960 },
      { id: 'dr-3', name: 'N95 Respirator Packs', category: 'Medical', availableQty: 137 },
      { id: 'dr-4', name: 'Solar Lantern Units', category: 'Power', availableQty: 240 },
    ],
  },
  {
    id: 'hardware',
    label: 'Hardware Assembly (Sample)',
    destinations: 15,
    skus: [
      { id: 'hw-1', name: 'Hex Bolt M8 Packs', category: 'Fasteners', availableQty: 1450 },
      { id: 'hw-2', name: 'Steel Mounting Brackets', category: 'Chassis', availableQty: 367 },
      { id: 'hw-3', name: 'Wiring Harnesses', category: 'Electronics', availableQty: 185 },
      { id: 'hw-4', name: 'Torque Driver Bits', category: 'Tooling', availableQty: 360 },
    ],
  },
];

export function Tab2MultiSkuDistributor({
  catalogue,
  itemUnitWeightKg,
  onSaveRun,
  externalPreset,
}: Tab2MultiSkuDistributorProps) {
  const [activePresetId, setActivePresetId] = useState<string>('school');
  const [destinations, setDestinations] = useState<number>(KIT_PRESETS[0].destinations);
  const [skus, setSkus] = useState<SkuItem[]>(KIT_PRESETS[0].skus);
  const [newSkuName, setNewSkuName] = useState('');
  const [newSkuCat, setNewSkuCat] = useState('General');
  const [newSkuQty, setNewSkuQty] = useState('120');
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    if (!externalPreset) return;
    const found = KIT_PRESETS.find((p) => p.id === externalPreset.id);
    if (found) {
      setActivePresetId(found.id);
      setDestinations(found.destinations);
      setSkus(found.skus.map((s) => ({ ...s })));
    }
  }, [externalPreset]);

  const result = useMemo(
    () => distributeMultiSku(skus, destinations, catalogue, itemUnitWeightKg),
    [skus, destinations, catalogue, itemUnitWeightKg]
  );

  const applyPreset = (preset: KitPreset) => {
    setActivePresetId(preset.id);
    setDestinations(preset.destinations);
    setSkus(preset.skus.map((s) => ({ ...s })));
  };

  const handleApplyAllTopUps = () => {
    setSkus((prev) =>
      prev.map((sku) => {
        const leftover = sku.availableQty % destinations;
        const needed = leftover === 0 ? 0 : destinations - leftover;
        return { ...sku, availableQty: sku.availableQty + needed };
      })
    );
  };

  const handleApplySingleTopUp = (id: string, needed: number) => {
    setSkus((prev) =>
      prev.map((sku) =>
        sku.id === id ? { ...sku, availableQty: sku.availableQty + needed } : sku
      )
    );
  };

  const handleUpdateSku = (id: string, patch: Partial<SkuItem>) => {
    setSkus((prev) => prev.map((sku) => (sku.id === id ? { ...sku, ...patch } : sku)));
  };

  const handleRemoveSku = (id: string) => {
    setSkus((prev) => prev.filter((sku) => sku.id !== id));
  };

  const handleAddSku = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newSkuName.trim();
    const qty = Math.max(1, parseInt(newSkuQty, 10) || 1);
    if (!cleanName) return;
    setSkus((prev) => [
      ...prev,
      {
        id: `sku-${Date.now()}`,
        name: cleanName,
        category: newSkuCat.trim() || 'General',
        availableQty: qty,
      },
    ]);
    setNewSkuName('');
    setNewSkuQty('120');
  };

  const handleExportCsv = () => {
    const header = [
      'SKU',
      'Category',
      'Available_Qty',
      'Destinations',
      'Per_Destination',
      'Total_Distributed',
      'Leftover',
      'TopUp_Needed',
      'Per_Dest_Divisibility_Score',
      'Per_Dest_Recommended_Cartons',
    ].join(',');
    const lines = result.rows.map((r) =>
      [
        `"${r.name.replace(/"/g, '""')}"`,
        `"${r.category.replace(/"/g, '""')}"`,
        r.availableQty,
        r.destinations,
        r.perDestination,
        r.totalDistributed,
        r.leftover,
        r.topUpNeeded,
        r.perDestDivisibilityScore,
        `"${r.perDestBoxSummary}"`,
      ].join(',')
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `divisoriq-kit-distribution-${destinations}dest.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSave = () => {
    onSaveRun(
      `Multi-SKU Kit (${destinations} Destinations)`,
      `${result.rows.length} SKUs · ${result.totalDistributed.toLocaleString()} units distributed · ${result.totalLeftover} leftover`,
      { destinations, skus }
    );
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Sample Distribution Scenarios (Simulated Data)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {KIT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`whitespace-nowrap shrink-0 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      activePresetId === preset.id
                        ? 'border-blue-600 bg-blue-600 text-white dark:border-blue-500 dark:bg-blue-500'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="dest-count-input"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Destinations (D)
                <InfoTooltip
                  title="Destinations (D)"
                  description="Number of schools, relief camps, retail branches, or workstations receiving identical per-site kits. Per-site carton packs follow your Shared Carton Catalogue."
                />
              </label>
              <div className="inline-flex items-center rounded-lg border border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-950">
                <button
                  type="button"
                  onClick={() => setDestinations((d) => Math.max(1, d - 1))}
                  aria-label="Decrease destinations"
                  className="px-2.5 py-2 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  id="dest-count-input"
                  type="number"
                  min={1}
                  max={10000}
                  value={destinations}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (Number.isFinite(val) && val >= 1) setDestinations(Math.min(10000, val));
                  }}
                  className="w-16 bg-transparent py-2 text-center font-mono text-sm font-semibold tabular-nums text-slate-900 focus:outline-none dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setDestinations((d) => Math.min(10000, d + 1))}
                  aria-label="Increase destinations"
                  className="px-2.5 py-2 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleApplyAllTopUps}
              disabled={result.totalTopUpNeeded === 0}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {result.totalTopUpNeeded === 0
                ? 'Zero-Leftover Parity Reached'
                : `Apply Zero-Leftover Top-Up (+${result.totalTopUpNeeded})`}
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={skus.length === 0}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={skus.length === 0}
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
                  Save Run
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Total Inventory Pool
          </span>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {result.totalAvailable.toLocaleString()}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Across {result.rows.length} SKU lines
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Evenly Allocated
          </span>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {result.totalDistributed.toLocaleString()}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {(100 - result.overallWastePercent).toFixed(1)}% allocated across {destinations} sites
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Stranded Leftovers
          </span>
          <div
            className={`mt-1 font-display text-2xl font-bold tabular-nums ${
              result.totalLeftover === 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-amber-600 dark:text-amber-400'
            }`}
          >
            {result.totalLeftover.toLocaleString()}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {result.totalLeftover === 0 ? 'Zero leftover units' : `${result.overallWastePercent}% unallocated`}
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Zero-Leftover Top-Up
            <InfoTooltip
              title="Zero-Leftover Top-Up"
              description="Exact unit addition (D - (Qty mod D)) required so every SKU divides evenly across all D destinations."
            />
          </span>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
            +{result.totalTopUpNeeded.toLocaleString()}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {result.zeroWasteReady ? 'All SKUs evenly aligned' : 'Units to eliminate remainders'}
          </span>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">SKU Name</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Available Qty</th>
                <th className="px-4 py-3 text-right">Per Destination</th>
                <th className="px-4 py-3 text-right">Total Allocated</th>
                <th className="px-4 py-3 text-right">Leftover</th>
                <th className="px-4 py-3 text-right">Top-Up Needed</th>
                <th className="px-4 py-3">Per-Dest Cartons (Shared Catalogue)</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {result.rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    No SKUs in this distribution manifest. Add a SKU row below or select a sample preset above.
                  </td>
                </tr>
              ) : (
                result.rows.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-2.5">
                      <input
                        type="text"
                        value={row.name}
                        aria-label={`SKU name for ${row.name}`}
                        onChange={(e) => handleUpdateSku(row.id, { name: e.target.value })}
                        className="w-44 rounded border border-transparent bg-transparent px-1.5 py-1 text-sm font-medium text-slate-900 focus:border-slate-300 focus:bg-white focus:outline-none dark:text-white dark:focus:border-slate-700 dark:focus:bg-slate-950"
                      />
                    </td>
                    <td className="px-4 py-2.5">
                      <input
                        type="text"
                        value={row.category}
                        aria-label={`Category for ${row.name}`}
                        onChange={(e) => handleUpdateSku(row.id, { category: e.target.value })}
                        className="w-28 rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-600 focus:border-slate-300 focus:bg-white focus:outline-none dark:text-slate-300 dark:focus:border-slate-700 dark:focus:bg-slate-950"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        value={row.availableQty}
                        aria-label={`Available quantity for ${row.name}`}
                        onChange={(e) => {
                          const qty = Math.max(0, parseInt(e.target.value, 10) || 0);
                          handleUpdateSku(row.id, { availableQty: qty });
                        }}
                        className="w-24 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-right font-mono text-sm font-semibold tabular-nums text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {row.perDestination.toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {row.totalDistributed.toLocaleString()}
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right font-mono font-semibold tabular-nums ${
                        row.leftover === 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {row.leftover}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {row.topUpNeeded === 0 ? (
                        <span className="font-mono text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          Aligned (0)
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleApplySingleTopUp(row.id, row.topUpNeeded)}
                          className="rounded-md border border-blue-200 bg-blue-50 px-2 py-1 font-mono text-xs font-semibold tabular-nums text-blue-700 transition-colors hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-900/60"
                        >
                          +{row.topUpNeeded} top-up
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                      {row.perDestBoxSummary}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveSku(row.id)}
                        aria-label={`Remove ${row.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <form
          onSubmit={handleAddSku}
          className="flex flex-wrap items-center gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/60"
        >
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
            Add SKU Line:
          </span>
          <input
            type="text"
            placeholder="Item name (e.g. Water Filter Straws)"
            value={newSkuName}
            onChange={(e) => setNewSkuName(e.target.value)}
            className="min-w-[200px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <input
            type="text"
            placeholder="Category"
            value={newSkuCat}
            onChange={(e) => setNewSkuCat(e.target.value)}
            className="w-32 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <input
            type="number"
            min={1}
            placeholder="Qty"
            value={newSkuQty}
            onChange={(e) => setNewSkuQty(e.target.value)}
            className="w-24 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Add SKU
          </button>
        </form>
      </section>
    </div>
  );
}
