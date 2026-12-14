import { ChevronDown, ChevronUp, Plus, RotateCcw, SlidersHorizontal, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  CATALOGUE_PRESETS,
  DEFAULT_SHARED_CATALOGUE,
  type CartonSpec,
  type EffectiveCarton,
} from '../engine/ramanujan';
import { InfoTooltip } from './InfoTooltip';

interface CartonCatalogueEditorProps {
  catalogue: CartonSpec[];
  onCatalogueChange: (next: CartonSpec[]) => void;
  itemUnitWeightKg: number | null;
  onItemUnitWeightChange: (weight: number | null) => void;
  effectiveCatalogue: EffectiveCarton[];
  excludedCartons: { name: string; reason: string }[];
}

export function CartonCatalogueEditor({
  catalogue,
  onCatalogueChange,
  itemUnitWeightKg,
  onItemUnitWeightChange,
  effectiveCatalogue,
  excludedCartons,
}: CartonCatalogueEditorProps) {
  const [expanded, setExpanded] = useState(false);
  const [activePresetId, setActivePresetId] = useState<string>('unified');
  const [newName, setNewName] = useState('');
  const [newCap, setNewCap] = useState('36');
  const [newCost, setNewCost] = useState('1.05');
  const [newMat, setNewMat] = useState('0.40');
  const [newMaxKg, setNewMaxKg] = useState('25');

  const enabledCount = catalogue.filter((c) => c.enabled).length;
  const missingCostCount = catalogue.filter((c) => c.enabled && c.costUsd === null).length;
  const missingMatCount = catalogue.filter((c) => c.enabled && c.materialWeightKg === null).length;

  const updateRow = (id: string, patch: Partial<CartonSpec>) => {
    setActivePresetId('custom');
    onCatalogueChange(catalogue.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const removeRow = (id: string) => {
    setActivePresetId('custom');
    onCatalogueChange(catalogue.filter((c) => c.id !== id));
  };

  const handleAddRow = (e: React.FormEvent) => {
    e.preventDefault();
    const cap = Math.max(1, parseInt(newCap, 10) || 1);
    const name = newName.trim() || `${cap}-Unit Custom Carton`;
    const cost = newCost.trim() === '' ? null : Math.max(0, Number(newCost));
    const mat = newMat.trim() === '' ? null : Math.max(0, Number(newMat));
    const maxKg = newMaxKg.trim() === '' ? null : Math.max(0.1, Number(newMaxKg));
    setActivePresetId('custom');
    onCatalogueChange([
      ...catalogue,
      {
        id: `custom-${Date.now()}`,
        name,
        capacity: cap,
        costUsd: Number.isFinite(cost) ? cost : null,
        materialWeightKg: Number.isFinite(mat) ? mat : null,
        maxPayloadKg: Number.isFinite(maxKg) ? maxKg : null,
        enabled: true,
      },
    ]);
    setNewName('');
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = CATALOGUE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    onCatalogueChange(preset.cartons.map((c) => ({ ...c })));
  };

  const handleClearCostsAndWeights = () => {
    setActivePresetId('custom');
    onCatalogueChange(
      catalogue.map((c) => ({
        ...c,
        costUsd: null,
        materialWeightKg: null,
      }))
    );
  };

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
      {/* Collapsed Summary / Toggle Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <SlidersHorizontal className="h-4 w-4 text-indigo-600 dark:text-cyan-400" />
          <span className="font-semibold text-slate-900 dark:text-white">
            Shared Carton Catalogue
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
          <span className="text-slate-600 dark:text-slate-300">
            {enabledCount} of {catalogue.length} cartons enabled (used by both Baseline and Recommended plans)
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
          <span className="font-medium text-amber-700 dark:text-amber-400">
            {activePresetId === 'custom' ? 'User-edited catalogue' : 'Simulated sample defaults'}
          </span>
          {(missingCostCount > 0 || missingMatCount > 0) && (
            <>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
              <span className="text-slate-500 dark:text-slate-400">
                Missing {missingCostCount > 0 ? `${missingCostCount} cost` : ''}
                {missingCostCount > 0 && missingMatCount > 0 ? ' / ' : ''}
                {missingMatCount > 0 ? `${missingMatCount} weight` : ''} value(s)
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          {expanded ? (
            <>
              Hide Catalogue
              <ChevronUp className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              Edit Carton Catalogue &amp; Weight Limits
              <ChevronDown className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </div>

      {expanded && (
        <div className="space-y-4 border-t border-slate-200/80 p-5 dark:border-slate-800">
          {/* Presets & Item Weight Constraint */}
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                Catalogue Presets (Simulated Sample Data)
                <InfoTooltip
                  title="Fair Shared Catalogue"
                  description="Both Baseline (Greedy) and Recommended (DP + HCN) must pick strictly from the exact same enabled carton list below. Neither strategy gets hidden larger cartons."
                />
              </span>
              <div className="flex flex-wrap gap-1.5">
                {CATALOGUE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset.id)}
                    className={`whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      activePresetId === preset.id
                        ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label
                  htmlFor="item-unit-weight"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Item Unit Weight (kg, optional)
                  <InfoTooltip
                    title="Payload Weight Constraint"
                    description="If you enter a unit weight (e.g. 0.8 kg), each carton's effective unit capacity is capped at floor(Max Payload kg / Item Weight kg)."
                  />
                </label>
                <input
                  id="item-unit-weight"
                  type="number"
                  min={0}
                  step={0.05}
                  placeholder="Optional (kg)"
                  value={itemUnitWeightKg ?? ''}
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    if (raw === '') {
                      onItemUnitWeightChange(null);
                    } else {
                      const val = Number(raw);
                      onItemUnitWeightChange(Number.isFinite(val) && val > 0 ? val : null);
                    }
                  }}
                  className="w-36 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <button
                type="button"
                onClick={handleClearCostsAndWeights}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Clear Costs &amp; Weights
              </button>

              <button
                type="button"
                onClick={() => {
                  setActivePresetId('unified');
                  onCatalogueChange(DEFAULT_SHARED_CATALOGUE.map((c) => ({ ...c })));
                  onItemUnitWeightChange(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Defaults
              </button>
            </div>
          </div>

          {excludedCartons.length > 0 && itemUnitWeightKg !== null && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              Excluded by constraints: {excludedCartons.map((e) => `${e.name} (${e.reason})`).join(' · ')}
            </div>
          )}

          {/* Editable Carton Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Use</th>
                  <th className="px-3 py-2.5 font-semibold">Carton Name</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Declared Units</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Effective Units</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Cost ($/box)</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Material (kg)</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Max Payload (kg)</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {catalogue.map((c) => {
                  const eff = effectiveCatalogue.find((e) => e.spec.id === c.id);
                  return (
                    <tr key={c.id} className={!c.enabled ? 'opacity-50' : ''}>
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          checked={c.enabled}
                          aria-label={`Enable ${c.name}`}
                          onChange={(e) => updateRow(c.id, { enabled: e.target.checked })}
                          className="h-4 w-4 rounded accent-indigo-600"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={c.name}
                          aria-label={`Name for ${c.name}`}
                          onChange={(e) => updateRow(c.id, { name: e.target.value })}
                          className="w-44 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          min={1}
                          value={c.capacity}
                          aria-label={`Capacity for ${c.name}`}
                          onChange={(e) =>
                            updateRow(c.id, {
                              capacity: Math.max(1, parseInt(e.target.value, 10) || 1),
                            })
                          }
                          className="w-20 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-right font-mono tabular-nums text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {!c.enabled ? (
                          <span className="text-slate-400">Off</span>
                        ) : eff ? (
                          <span
                            className={
                              eff.weightCapped
                                ? 'font-semibold text-amber-600 dark:text-amber-400'
                                : 'text-slate-700 dark:text-slate-300'
                            }
                          >
                            {eff.effectiveCapacity}
                            {eff.weightCapped ? ' (capped)' : ''}
                          </span>
                        ) : (
                          <span className="text-red-600 dark:text-red-400">Over limit</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          min={0}
                          step={0.01}
                          placeholder="—"
                          value={c.costUsd ?? ''}
                          aria-label={`Cost for ${c.name}`}
                          onChange={(e) => {
                            const raw = e.target.value.trim();
                            updateRow(c.id, {
                              costUsd: raw === '' ? null : Math.max(0, Number(raw) || 0),
                            });
                          }}
                          className="w-20 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-right font-mono tabular-nums text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          min={0}
                          step={0.01}
                          placeholder="—"
                          value={c.materialWeightKg ?? ''}
                          aria-label={`Material weight for ${c.name}`}
                          onChange={(e) => {
                            const raw = e.target.value.trim();
                            updateRow(c.id, {
                              materialWeightKg: raw === '' ? null : Math.max(0, Number(raw) || 0),
                            });
                          }}
                          className="w-20 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-right font-mono tabular-nums text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          min={0.1}
                          step={0.5}
                          placeholder="—"
                          value={c.maxPayloadKg ?? ''}
                          aria-label={`Max payload for ${c.name}`}
                          onChange={(e) => {
                            const raw = e.target.value.trim();
                            updateRow(c.id, {
                              maxPayloadKg: raw === '' ? null : Math.max(0.1, Number(raw) || 0.1),
                            });
                          }}
                          className="w-20 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-right font-mono tabular-nums text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => removeRow(c.id)}
                          aria-label={`Delete ${c.name}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Add Carton Row */}
          <form onSubmit={handleAddRow} className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-600 dark:text-slate-400">Add Carton:</span>
            <input
              type="text"
              placeholder="Carton name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-40 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <input
              type="number"
              min={1}
              placeholder="Units"
              value={newCap}
              onChange={(e) => setNewCap(e.target.value)}
              className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <input
              type="number"
              min={0}
              step={0.01}
              placeholder="Cost $"
              value={newCost}
              onChange={(e) => setNewCost(e.target.value)}
              className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <input
              type="number"
              min={0}
              step={0.01}
              placeholder="Mat kg"
              value={newMat}
              onChange={(e) => setNewMat(e.target.value)}
              className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <input
              type="number"
              min={0.1}
              step={0.5}
              placeholder="Max kg"
              value={newMaxKg}
              onChange={(e) => setNewMaxKg(e.target.value)}
              className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Carton
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
