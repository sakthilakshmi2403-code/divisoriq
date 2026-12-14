export const HCN_BOX_PALETTE = [1, 2, 4, 6, 12, 24, 36, 48, 60, 120, 180, 240, 360] as const;

export type OptimizationMode = 'exact' | 'smart_slack';

export interface CartonSpec {
  id: string;
  name: string;
  capacity: number;
  costUsd: number | null;
  materialWeightKg: number | null;
  maxPayloadKg: number | null;
  enabled: boolean;
}

export interface CataloguePreset {
  id: string;
  label: string;
  description: string;
  cartons: CartonSpec[];
}

export const DEFAULT_SHARED_CATALOGUE: CartonSpec[] = [
  { id: 'c-1', name: 'Single Unit Pack', capacity: 1, costUsd: 0.12, materialWeightKg: 0.03, maxPayloadKg: 2, enabled: true },
  { id: 'c-6', name: '6-Unit Sleeve', capacity: 6, costUsd: 0.32, materialWeightKg: 0.11, maxPayloadKg: 6, enabled: true },
  { id: 'c-10', name: '10-Unit Inner', capacity: 10, costUsd: 0.44, materialWeightKg: 0.16, maxPayloadKg: 10, enabled: true },
  { id: 'c-12', name: '12-Unit Dozen Box', capacity: 12, costUsd: 0.48, materialWeightKg: 0.18, maxPayloadKg: 12, enabled: true },
  { id: 'c-24', name: '24-Unit Case', capacity: 24, costUsd: 0.78, materialWeightKg: 0.30, maxPayloadKg: 22, enabled: true },
  { id: 'c-25', name: '25-Unit Quarter Case', capacity: 25, costUsd: 0.82, materialWeightKg: 0.32, maxPayloadKg: 22, enabled: true },
  { id: 'c-50', name: '50-Unit Half Case', capacity: 50, costUsd: 1.32, materialWeightKg: 0.54, maxPayloadKg: 35, enabled: true },
  { id: 'c-60', name: '60-Unit Display Master', capacity: 60, costUsd: 1.45, materialWeightKg: 0.60, maxPayloadKg: 40, enabled: true },
  { id: 'c-100', name: '100-Unit Bulk Carton', capacity: 100, costUsd: 2.10, materialWeightKg: 0.90, maxPayloadKg: 60, enabled: true },
  { id: 'c-120', name: '120-Unit Modular Master', capacity: 120, costUsd: 2.35, materialWeightKg: 1.02, maxPayloadKg: 70, enabled: true },
];

export const CATALOGUE_PRESETS: CataloguePreset[] = [
  {
    id: 'unified',
    label: 'Unified Mixed Warehouse (1–120u)',
    description: 'Simulated sample: standard Base-10 and HCN cartons available together in one shared warehouse.',
    cartons: DEFAULT_SHARED_CATALOGUE,
  },
  {
    id: 'base10_only',
    label: 'Legacy Round Cartons Only (1–100u)',
    description: 'Simulated sample: tests how DP + Smart Slack improves over Greedy when only [1, 10, 25, 50, 100] cartons exist.',
    cartons: [
      { id: 'b-1', name: 'Single Unit Pack', capacity: 1, costUsd: 0.12, materialWeightKg: 0.03, maxPayloadKg: 2, enabled: true },
      { id: 'b-10', name: '10-Unit Inner', capacity: 10, costUsd: 0.44, materialWeightKg: 0.16, maxPayloadKg: 10, enabled: true },
      { id: 'b-25', name: '25-Unit Quarter Case', capacity: 25, costUsd: 0.82, materialWeightKg: 0.32, maxPayloadKg: 22, enabled: true },
      { id: 'b-50', name: '50-Unit Half Case', capacity: 50, costUsd: 1.32, materialWeightKg: 0.54, maxPayloadKg: 35, enabled: true },
      { id: 'b-100', name: '100-Unit Bulk Carton', capacity: 100, costUsd: 2.10, materialWeightKg: 0.90, maxPayloadKg: 60, enabled: true },
    ],
  },
  {
    id: 'hcn_only',
    label: 'HCN Modular Cartons Only (1–120u)',
    description: 'Simulated sample: standardized Highly Composite carton capacities [1, 4, 6, 12, 24, 36, 48, 60, 120].',
    cartons: [
      { id: 'h-1', name: 'Single Unit Pack', capacity: 1, costUsd: 0.12, materialWeightKg: 0.03, maxPayloadKg: 2, enabled: true },
      { id: 'h-4', name: '4-Unit Quad', capacity: 4, costUsd: 0.24, materialWeightKg: 0.08, maxPayloadKg: 5, enabled: true },
      { id: 'h-6', name: '6-Unit Sleeve', capacity: 6, costUsd: 0.32, materialWeightKg: 0.11, maxPayloadKg: 6, enabled: true },
      { id: 'h-12', name: '12-Unit Dozen Box', capacity: 12, costUsd: 0.48, materialWeightKg: 0.18, maxPayloadKg: 12, enabled: true },
      { id: 'h-24', name: '24-Unit Case', capacity: 24, costUsd: 0.78, materialWeightKg: 0.30, maxPayloadKg: 22, enabled: true },
      { id: 'h-36', name: '36-Unit Mid Case', capacity: 36, costUsd: 1.02, materialWeightKg: 0.41, maxPayloadKg: 28, enabled: true },
      { id: 'h-48', name: '48-Unit Double Case', capacity: 48, costUsd: 1.28, materialWeightKg: 0.52, maxPayloadKg: 35, enabled: true },
      { id: 'h-60', name: '60-Unit Display Master', capacity: 60, costUsd: 1.45, materialWeightKg: 0.60, maxPayloadKg: 40, enabled: true },
      { id: 'h-120', name: '120-Unit Modular Master', capacity: 120, costUsd: 2.35, materialWeightKg: 1.02, maxPayloadKg: 70, enabled: true },
    ],
  },
];

export interface PrimeFactor {
  prime: number;
  exponent: number;
}

export interface HCNRecord {
  value: number;
  divisorCount: number;
  factors: PrimeFactor[];
  formula: string;
}

export interface FactorPair2D {
  rows: number;
  cols: number;
  perimeter: number;
  aspectRatio: number;
}

export interface FactorTriple3D {
  length: number;
  width: number;
  height: number;
  surfaceArea: number;
}

export interface BoxInstance {
  id: string;
  cartonName: string;
  declaredCapacity: number;
  effectiveCapacity: number;
  filled: number;
  slack: number;
  weightCapped: boolean;
  costUsd: number | null;
  materialWeightKg: number | null;
  maxPayloadKg: number | null;
  divisorCount: number;
  divisors: number[];
  optimal2D: FactorPair2D;
  all2D: FactorPair2D[];
  optimal3D: FactorTriple3D;
  all3D: FactorTriple3D[];
}

export interface BatchAnalysis {
  quantity: number;
  divisorCount: number;
  divisors: number[];
  factors: PrimeFactor[];
  factorFormula: string;
  isPrimeTrap: boolean;
  isHCN: boolean;
  isRamanujanStructured: boolean;
  ramanujanRuleNotes: string[];
  dMaxUpToN: number;
  bestHCNUpToN: HCNRecord;
  divisibilityScore: number;
  divisibilityLabel: 'Optimal HCN' | 'High Divisibility' | 'Moderate' | 'Low Divisibility' | 'Prime Trap';
  nearestHCNUpgrade: {
    target: HCNRecord;
    delta: number;
    newDivisorCount: number;
    newDivisibilityScore: number;
  };
}

export interface PartitionPlan {
  strategy: 'baseline_greedy' | 'recommended_dp';
  strategyLabel: string;
  mode: OptimizationMode;
  requestedQty: number;
  totalCapacity: number;
  totalBoxes: number;
  slackUnits: number;
  voidPercent: number;
  avgDivisorFlexibility: number;
  tinyBoxCount: number;
  estimatedCostUsd: number | null;
  estimatedMaterialKg: number | null;
  missingCostCartons: string[];
  missingMaterialCartons: string[];
  feasible: boolean;
  infeasibleReason: string | null;
  boxCounts: {
    cartonName: string;
    declaredCapacity: number;
    effectiveCapacity: number;
    count: number;
    divisorCount: number;
    unitCostUsd: number | null;
    unitMaterialKg: number | null;
  }[];
  boxes: BoxInstance[];
}

export interface EffectiveCarton {
  spec: CartonSpec;
  effectiveCapacity: number;
  weightCapped: boolean;
}

export interface OptimizeResult {
  analysis: BatchAnalysis;
  itemUnitWeightKg: number | null;
  effectiveCatalogue: EffectiveCarton[];
  excludedCartons: { name: string; reason: string }[];
  baselinePlan: PartitionPlan;
  recommendedPlan: PartitionPlan;
  comparison: {
    boxesDelta: number; // baseline - recommended (positive = recommended uses fewer cartons)
    boxReductionPercent: number;
    flexibilityDelta: number; // recommended - baseline
    unusedCapacityDelta: number; // recommended.slackUnits - baseline.slackUnits
    costDeltaUsd: number | null; // baselineCost - recommendedCost (positive = recommended costs less)
    materialDeltaKg: number | null; // baselineMaterial - recommendedMaterial
  };
}

export interface SkuItem {
  id: string;
  name: string;
  category: string;
  availableQty: number;
}

export interface SkuDistributionRow extends SkuItem {
  destinations: number;
  perDestination: number;
  totalDistributed: number;
  leftover: number;
  topUpNeeded: number;
  utilizationPercent: number;
  perDestDivisibilityScore: number;
  perDestDivisors: number;
  perDestBoxSummary: string;
}

export interface MultiSkuDistributionResult {
  destinations: number;
  rows: SkuDistributionRow[];
  totalAvailable: number;
  totalDistributed: number;
  totalLeftover: number;
  totalTopUpNeeded: number;
  overallWastePercent: number;
  zeroWasteReady: boolean;
}

export interface CsvBatchRow {
  sku: string;
  name: string;
  category: string;
  quantity: number;
  divisibilityScore: number;
  isPrimeTrap: boolean;
  recommendedBoxes: number;
  baselineBoxes: number;
  boxesDelta: number;
  unusedUnits: number;
  voidPercent: number;
  avgFlexibility: number;
  estimatedCostUsd: number | null;
  estimatedMaterialKg: number | null;
  nearestUpgrade: number;
  upgradeDelta: number;
  recommendedSummary: string;
  baselineSummary: string;
  feasible: boolean;
}

export interface BenchmarkPoint {
  quantity: number;
  label: string;
  recommendedBoxes: number;
  baselineBoxes: number;
  recommendedFlexibility: number;
  baselineFlexibility: number;
  recommendedUnusedUnits: number;
  baselineUnusedUnits: number;
  recommendedVoidPercent: number;
  baselineVoidPercent: number;
  recommendedCostUsd: number | null;
  baselineCostUsd: number | null;
  recommendedMaterialKg: number | null;
  baselineMaterialKg: number | null;
  divisibilityScore: number;
}

export interface HistoryEntry {
  id: string;
  timestamp: string;
  type: 'batch' | 'kits' | 'csv';
  title: string;
  quantity?: number;
  mode?: OptimizationMode;
  slackPercent?: number;
  summary: string;
  payload: Record<string, unknown>;
}

const SMALL_PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31];
const SUPERSCRIPTS: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

export function toSuperscript(num: number): string {
  if (num === 1) return '';
  return String(num)
    .split('')
    .map((ch) => SUPERSCRIPTS[ch] ?? ch)
    .join('');
}

export function formatFactorFormula(factors: PrimeFactor[]): string {
  if (factors.length === 0) return '1';
  return factors
    .map((f) => `${f.prime}${f.exponent > 1 ? toSuperscript(f.exponent) : ''}`)
    .join(' × ');
}

export function factorize(n: number): PrimeFactor[] {
  const clean = Math.floor(n);
  if (clean <= 1) return [];
  const factors: PrimeFactor[] = [];
  let rem = clean;

  let count = 0;
  while (rem % 2 === 0) {
    count++;
    rem /= 2;
  }
  if (count > 0) factors.push({ prime: 2, exponent: count });

  for (let p = 3; p * p <= rem; p += 2) {
    let exp = 0;
    while (rem % p === 0) {
      exp++;
      rem /= p;
    }
    if (exp > 0) factors.push({ prime: p, exponent: exp });
  }
  if (rem > 1) factors.push({ prime: rem, exponent: 1 });
  return factors;
}

export function countDivisorsFromFactors(factors: PrimeFactor[]): number {
  if (factors.length === 0) return 1;
  return factors.reduce((acc, f) => acc * (f.exponent + 1), 1);
}

const divisorCache = new Map<number, number[]>();

export function getDivisors(n: number): number[] {
  const clean = Math.floor(n);
  if (clean <= 0) return [];
  if (clean === 1) return [1];
  const cached = divisorCache.get(clean);
  if (cached) return cached;

  const small: number[] = [];
  const large: number[] = [];
  const limit = Math.floor(Math.sqrt(clean));
  for (let i = 1; i <= limit; i++) {
    if (clean % i === 0) {
      small.push(i);
      const pair = clean / i;
      if (pair !== i) large.push(pair);
    }
  }
  const result = [...small, ...large.reverse()];
  if (divisorCache.size < 2000) {
    divisorCache.set(clean, result);
  }
  return result;
}

export function generateHCNs(limit = 5_000_000): HCNRecord[] {
  const candidates: { value: number; divisorCount: number; exps: number[] }[] = [
    { value: 1, divisorCount: 1, exps: [] },
  ];

  function dfs(primeIdx: number, currentVal: number, maxExp: number, currentDivs: number, exps: number[]) {
    if (primeIdx >= SMALL_PRIMES.length) return;
    const p = SMALL_PRIMES[primeIdx];
    let powerVal = currentVal;
    for (let e = 1; e <= maxExp; e++) {
      powerVal *= p;
      if (powerVal > limit) break;
      const nextDivs = currentDivs * (e + 1);
      const nextExps = [...exps, e];
      candidates.push({ value: powerVal, divisorCount: nextDivs, exps: nextExps });
      dfs(primeIdx + 1, powerVal, e, nextDivs, nextExps);
    }
  }

  dfs(0, 1, 30, 1, []);
  candidates.sort((a, b) => a.value - b.value);

  const hcns: HCNRecord[] = [];
  let maxDivs = 0;
  for (const c of candidates) {
    if (c.divisorCount > maxDivs) {
      maxDivs = c.divisorCount;
      const factors: PrimeFactor[] = c.exps.map((exponent, idx) => ({
        prime: SMALL_PRIMES[idx],
        exponent,
      }));
      hcns.push({
        value: c.value,
        divisorCount: c.divisorCount,
        factors,
        formula: formatFactorFormula(factors),
      });
    }
  }
  return hcns;
}

export const HCN_CATALOG: HCNRecord[] = generateHCNs(5_000_000);
const HCN_VALUE_SET = new Set(HCN_CATALOG.map((h) => h.value));

export function getFactorPairs2D(capacity: number): { optimal: FactorPair2D; all: FactorPair2D[] } {
  const clean = Math.max(1, Math.floor(capacity));
  const all: FactorPair2D[] = [];
  const limit = Math.floor(Math.sqrt(clean));
  for (let r = 1; r <= limit; r++) {
    if (clean % r === 0) {
      const c = clean / r;
      all.push({
        rows: r,
        cols: c,
        perimeter: 2 * (r + c),
        aspectRatio: Number((c / r).toFixed(2)),
      });
    }
  }
  const optimal = all[all.length - 1];
  return { optimal, all };
}

export function getFactorTriples3D(capacity: number): { optimal: FactorTriple3D; all: FactorTriple3D[] } {
  const clean = Math.max(1, Math.floor(capacity));
  const all: FactorTriple3D[] = [];
  const cbrtLimit = Math.floor(Math.cbrt(clean)) + 1;
  for (let h = 1; h <= cbrtLimit; h++) {
    if (clean % h !== 0) continue;
    const rem = clean / h;
    const sqrtRem = Math.floor(Math.sqrt(rem));
    for (let w = h; w <= sqrtRem; w++) {
      if (rem % w !== 0) continue;
      const l = rem / w;
      if (l >= w) {
        all.push({
          length: l,
          width: w,
          height: h,
          surfaceArea: 2 * (l * w + l * h + w * h),
        });
      }
    }
  }
  all.sort((a, b) => a.surfaceArea - b.surfaceArea || a.length - a.height - (b.length - b.height));
  return { optimal: all[0], all };
}

export function analyzeQuantity(rawQty: number): BatchAnalysis {
  const quantity = Math.max(1, Math.min(1_000_000, Math.floor(Number.isFinite(rawQty) ? rawQty : 1)));
  const factors = factorize(quantity);
  const divisorCount = countDivisorsFromFactors(factors);
  const divisors = getDivisors(quantity);
  const factorFormula = formatFactorFormula(factors);
  const isPrimeTrap = quantity > 1 && divisorCount === 2;
  const isHCN = HCN_VALUE_SET.has(quantity);

  const ramanujanRuleNotes: string[] = [];
  let isRamanujanStructured = true;
  if (quantity === 1) {
    ramanujanRuleNotes.push('Unit quantity (1) has a single trivial divisor.');
  } else {
    for (let i = 0; i < factors.length; i++) {
      if (factors[i].prime !== SMALL_PRIMES[i]) {
        isRamanujanStructured = false;
        ramanujanRuleNotes.push(
          `Skipped prime ${SMALL_PRIMES[i]} before ${factors[i].prime}, reducing divisor density.`
        );
        break;
      }
    }
    for (let i = 1; i < factors.length; i++) {
      if (factors[i].exponent > factors[i - 1].exponent) {
        isRamanujanStructured = false;
        ramanujanRuleNotes.push(
          `Exponent inversion: ${factors[i].prime}^${factors[i].exponent} exceeds ${factors[i - 1].prime}^${factors[i - 1].exponent}.`
        );
      }
    }
    if (isRamanujanStructured && isHCN) {
      ramanujanRuleNotes.push('Satisfies consecutive prime ordering and non-increasing exponents (e₁ ≥ e₂ ≥ ...).');
    } else if (isRamanujanStructured && !isHCN) {
      ramanujanRuleNotes.push('Follows consecutive prime non-increasing exponents, though a smaller number achieves equal or higher divisors.');
    }
  }

  let bestHCNUpToN = HCN_CATALOG[0];
  let nearestHCN = HCN_CATALOG[HCN_CATALOG.length - 1];
  for (let i = 0; i < HCN_CATALOG.length; i++) {
    const h = HCN_CATALOG[i];
    if (h.value <= quantity) {
      bestHCNUpToN = h;
    }
    if (h.value > quantity) {
      nearestHCN = h;
      break;
    }
  }

  const dMaxUpToN = bestHCNUpToN.divisorCount;
  const divisibilityScore =
    quantity === 1 ? 10 : Math.min(100, Math.max(1, Math.round((divisorCount / dMaxUpToN) * 100)));

  let divisibilityLabel: BatchAnalysis['divisibilityLabel'] = 'Moderate';
  if (isPrimeTrap) divisibilityLabel = 'Prime Trap';
  else if (isHCN || divisibilityScore >= 90) divisibilityLabel = 'Optimal HCN';
  else if (divisibilityScore >= 65) divisibilityLabel = 'High Divisibility';
  else if (divisibilityScore >= 35) divisibilityLabel = 'Moderate';
  else divisibilityLabel = 'Low Divisibility';

  const upgradeDelta = nearestHCN.value - quantity;

  return {
    quantity,
    divisorCount,
    divisors,
    factors,
    factorFormula,
    isPrimeTrap,
    isHCN,
    isRamanujanStructured,
    ramanujanRuleNotes,
    dMaxUpToN,
    bestHCNUpToN,
    divisibilityScore,
    divisibilityLabel,
    nearestHCNUpgrade: {
      target: nearestHCN,
      delta: upgradeDelta,
      newDivisorCount: nearestHCN.divisorCount,
      newDivisibilityScore: 100,
    },
  };
}

export function resolveEffectiveCatalogue(
  catalogue: CartonSpec[],
  itemUnitWeightKg: number | null
): {
  effective: EffectiveCarton[];
  excluded: { name: string; reason: string }[];
} {
  const effective: EffectiveCarton[] = [];
  const excluded: { name: string; reason: string }[] = [];
  const hasWeight =
    itemUnitWeightKg !== null && Number.isFinite(itemUnitWeightKg) && itemUnitWeightKg > 0;

  // Deduplicate effective capacities only if identical? No, keep distinct cartons but sort by effectiveCapacity asc
  for (const spec of catalogue) {
    if (!spec.enabled) {
      excluded.push({ name: spec.name, reason: 'Disabled in catalogue' });
      continue;
    }
    const declared = Math.max(1, Math.floor(spec.capacity));
    let effCap = declared;
    let weightCapped = false;

    if (hasWeight && spec.maxPayloadKg !== null && spec.maxPayloadKg > 0) {
      const weightLimitUnits = Math.floor(spec.maxPayloadKg / itemUnitWeightKg!);
      if (weightLimitUnits <= 0) {
        excluded.push({
          name: spec.name,
          reason: `Max payload (${spec.maxPayloadKg} kg) is below 1 item weight (${itemUnitWeightKg} kg)`,
        });
        continue;
      }
      if (weightLimitUnits < declared) {
        effCap = weightLimitUnits;
        weightCapped = true;
      }
    }

    effective.push({
      spec: { ...spec, capacity: declared },
      effectiveCapacity: effCap,
      weightCapped,
    });
  }

  effective.sort((a, b) => a.effectiveCapacity - b.effectiveCapacity || (a.spec.costUsd ?? 0) - (b.spec.costUsd ?? 0));
  return { effective, excluded };
}

function solveExactDPWithCatalogue(
  target: number,
  effective: EffectiveCarton[]
): EffectiveCarton[] | null {
  if (target <= 0) return [];
  if (effective.length === 0) return null;

  const maxBox = effective[effective.length - 1];
  let prefilledCount = 0;
  let rem = target;

  const threshold = Math.max(360, maxBox.effectiveCapacity * 6);
  if (rem > threshold) {
    prefilledCount = Math.floor((rem - threshold) / maxBox.effectiveCapacity);
    rem -= prefilledCount * maxBox.effectiveCapacity;
  }

  const INF = 1e9;
  const dpCount = new Int32Array(rem + 1).fill(INF);
  const dpDivSum = new Int32Array(rem + 1).fill(-1);
  const dpChoice = new Int32Array(rem + 1).fill(-1);

  dpCount[0] = 0;
  dpDivSum[0] = 0;

  const divCounts = effective.map((e) => getDivisors(e.effectiveCapacity).length);

  for (let a = 1; a <= rem; a++) {
    for (let i = 0; i < effective.length; i++) {
      const cap = effective[i].effectiveCapacity;
      if (cap > a) break;
      const prev = a - cap;
      if (dpCount[prev] >= INF) continue;
      const candCount = dpCount[prev] + 1;
      const candDivSum = dpDivSum[prev] + divCounts[i];
      if (
        candCount < dpCount[a] ||
        (candCount === dpCount[a] && candDivSum > dpDivSum[a])
      ) {
        dpCount[a] = candCount;
        dpDivSum[a] = candDivSum;
        dpChoice[a] = i;
      }
    }
  }

  if (dpCount[rem] >= INF) {
    return null;
  }

  const chosen: EffectiveCarton[] = [];
  for (let i = 0; i < prefilledCount; i++) {
    chosen.push(maxBox);
  }
  let curr = rem;
  while (curr > 0) {
    const idx = dpChoice[curr];
    if (idx < 0) return null;
    chosen.push(effective[idx]);
    curr -= effective[idx].effectiveCapacity;
  }
  chosen.sort((a, b) => b.effectiveCapacity - a.effectiveCapacity);
  return chosen;
}

function solveGreedyWithCatalogue(
  target: number,
  effective: EffectiveCarton[]
): { chosen: EffectiveCarton[]; exactMatch: boolean } {
  if (target <= 0) return { chosen: [], exactMatch: true };
  if (effective.length === 0) return { chosen: [], exactMatch: false };

  const desc = [...effective].sort((a, b) => b.effectiveCapacity - a.effectiveCapacity);
  const chosen: EffectiveCarton[] = [];
  let rem = target;

  for (const item of desc) {
    if (item.effectiveCapacity <= rem) {
      const count = Math.floor(rem / item.effectiveCapacity);
      for (let i = 0; i < count; i++) {
        chosen.push(item);
      }
      rem -= count * item.effectiveCapacity;
    }
  }

  if (rem === 0) {
    return { chosen, exactMatch: true };
  }

  // If greedy exact leaves an unfillable remainder, try adding smallest carton >= rem
  const smallestCover = effective.find((e) => e.effectiveCapacity >= rem);
  if (smallestCover) {
    chosen.push(smallestCover);
    return { chosen, exactMatch: false };
  }

  return { chosen: [], exactMatch: false };
}

function buildPlanFromCartons(
  chosen: EffectiveCarton[] | null,
  requestedQty: number,
  strategy: PartitionPlan['strategy'],
  strategyLabel: string,
  mode: OptimizationMode,
  infeasibleReason: string | null = null
): PartitionPlan {
  if (!chosen || chosen.length === 0) {
    return {
      strategy,
      strategyLabel,
      mode,
      requestedQty,
      totalCapacity: 0,
      totalBoxes: 0,
      slackUnits: 0,
      voidPercent: 0,
      avgDivisorFlexibility: 0,
      tinyBoxCount: 0,
      estimatedCostUsd: null,
      estimatedMaterialKg: null,
      missingCostCartons: [],
      missingMaterialCartons: [],
      feasible: false,
      infeasibleReason:
        infeasibleReason ??
        'No combination of the enabled cartons can pack this exact quantity. Enable a 1-unit carton or switch to Smart Slack.',
      boxCounts: [],
      boxes: [],
    };
  }

  let remainingToFill = requestedQty;
  const boxes: BoxInstance[] = chosen.map((item, idx) => {
    const cap = item.effectiveCapacity;
    const filled = Math.min(cap, Math.max(0, remainingToFill));
    remainingToFill -= filled;
    const slack = cap - filled;
    const divisors = getDivisors(cap);
    const dim2D = getFactorPairs2D(cap);
    const dim3D = getFactorTriples3D(cap);
    return {
      id: `${strategy}-${idx + 1}`,
      cartonName: item.spec.name,
      declaredCapacity: item.spec.capacity,
      effectiveCapacity: cap,
      filled,
      slack,
      weightCapped: item.weightCapped,
      costUsd: item.spec.costUsd,
      materialWeightKg: item.spec.materialWeightKg,
      maxPayloadKg: item.spec.maxPayloadKg,
      divisorCount: divisors.length,
      divisors,
      optimal2D: dim2D.optimal,
      all2D: dim2D.all,
      optimal3D: dim3D.optimal,
      all3D: dim3D.all,
    };
  });

  const totalCapacity = boxes.reduce((s, b) => s + b.effectiveCapacity, 0);
  const totalBoxes = boxes.length;
  const slackUnits = Math.max(0, totalCapacity - requestedQty);
  const voidPercent = totalCapacity > 0 ? Number(((slackUnits / totalCapacity) * 100).toFixed(2)) : 0;
  const avgDivisorFlexibility =
    totalBoxes > 0
      ? Number((boxes.reduce((s, b) => s + b.divisorCount, 0) / totalBoxes).toFixed(2))
      : 0;
  const tinyBoxCount = boxes.filter((b) => b.effectiveCapacity < 6).length;

  const missingCostSet = new Set<string>();
  const missingMatSet = new Set<string>();
  let costSum = 0;
  let matSum = 0;

  for (const b of boxes) {
    if (b.costUsd === null || !Number.isFinite(b.costUsd)) {
      missingCostSet.add(b.cartonName);
    } else {
      costSum += b.costUsd;
    }
    if (b.materialWeightKg === null || !Number.isFinite(b.materialWeightKg)) {
      missingMatSet.add(b.cartonName);
    } else {
      matSum += b.materialWeightKg;
    }
  }

  const missingCostCartons = Array.from(missingCostSet);
  const missingMaterialCartons = Array.from(missingMatSet);
  const estimatedCostUsd =
    missingCostCartons.length === 0 ? Number(costSum.toFixed(2)) : null;
  const estimatedMaterialKg =
    missingMaterialCartons.length === 0 ? Number(matSum.toFixed(2)) : null;

  const groupMap = new Map<
    string,
    {
      cartonName: string;
      declaredCapacity: number;
      effectiveCapacity: number;
      count: number;
      divisorCount: number;
      unitCostUsd: number | null;
      unitMaterialKg: number | null;
    }
  >();

  for (const b of boxes) {
    const key = `${b.cartonName}-${b.effectiveCapacity}`;
    const existing = groupMap.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      groupMap.set(key, {
        cartonName: b.cartonName,
        declaredCapacity: b.declaredCapacity,
        effectiveCapacity: b.effectiveCapacity,
        count: 1,
        divisorCount: b.divisorCount,
        unitCostUsd: b.costUsd,
        unitMaterialKg: b.materialWeightKg,
      });
    }
  }

  const boxCounts = Array.from(groupMap.values()).sort(
    (a, b) => b.effectiveCapacity - a.effectiveCapacity
  );

  return {
    strategy,
    strategyLabel,
    mode,
    requestedQty,
    totalCapacity,
    totalBoxes,
    slackUnits,
    voidPercent,
    avgDivisorFlexibility,
    tinyBoxCount,
    estimatedCostUsd,
    estimatedMaterialKg,
    missingCostCartons,
    missingMaterialCartons,
    feasible: true,
    infeasibleReason: null,
    boxCounts,
    boxes,
  };
}

export function formatBoxSummary(plan: PartitionPlan): string {
  if (!plan.feasible || plan.boxCounts.length === 0) return 'Not feasible';
  return plan.boxCounts.map((b) => `${b.count}×${b.effectiveCapacity}`).join(' + ');
}

export function optimizeOrder(
  rawQty: number,
  mode: OptimizationMode = 'exact',
  slackPercent = 6,
  catalogue: CartonSpec[] = DEFAULT_SHARED_CATALOGUE,
  itemUnitWeightKg: number | null = null
): OptimizeResult {
  const analysis = analyzeQuantity(rawQty);
  const requestedQty = analysis.quantity;
  const { effective, excluded } = resolveEffectiveCatalogue(catalogue, itemUnitWeightKg);

  // Strategy 1: Baseline (Greedy Largest-First on the same shared catalogue)
  const greedyRes = solveGreedyWithCatalogue(requestedQty, effective);
  const baselinePlan = buildPlanFromCartons(
    greedyRes.chosen.length > 0 ? greedyRes.chosen : null,
    requestedQty,
    'baseline_greedy',
    'Baseline (Greedy Largest-First)',
    'exact',
    effective.length === 0
      ? 'No cartons satisfy the payload weight limit or enabled state.'
      : !greedyRes.exactMatch && greedyRes.chosen.length === 0
        ? 'Greedy largest-first cannot satisfy this quantity with the enabled cartons.'
        : null
  );

  // Strategy 2: Recommended (Dynamic Programming + HCN Divisibility Tie-Breaker on the same shared catalogue)
  let recChosen: EffectiveCarton[] | null = null;
  if (mode === 'exact') {
    recChosen = solveExactDPWithCatalogue(requestedQty, effective);
  } else {
    const clampedSlack = Math.max(0, Math.min(25, slackPercent));
    const maxExtra = Math.max(1, Math.floor((requestedQty * clampedSlack) / 100));
    const searchLimit = Math.min(maxExtra, 360);
    let bestScore: [number, number, number, number] | null = null;

    for (let extra = 0; extra <= searchLimit; extra++) {
      const cap = requestedQty + extra;
      const cand = solveExactDPWithCatalogue(cap, effective);
      if (!cand) continue;
      const boxCount = cand.length;
      const tinyCount = cand.filter((c) => c.effectiveCapacity < 6).length;
      const divSum = cand.reduce((s, c) => s + getDivisors(c.effectiveCapacity).length, 0);
      const avgDiv = divSum / Math.max(1, boxCount);
      const score: [number, number, number, number] = [boxCount, tinyCount, extra, -avgDiv];
      if (
        !bestScore ||
        score[0] < bestScore[0] ||
        (score[0] === bestScore[0] && score[1] < bestScore[1]) ||
        (score[0] === bestScore[0] && score[1] === bestScore[1] && score[2] < bestScore[2]) ||
        (score[0] === bestScore[0] &&
          score[1] === bestScore[1] &&
          score[2] === bestScore[2] &&
          score[3] < bestScore[3])
      ) {
        bestScore = score;
        recChosen = cand;
      }
    }
  }

  const recommendedPlan = buildPlanFromCartons(
    recChosen,
    requestedQty,
    'recommended_dp',
    mode === 'exact' ? 'Recommended (DP Exact + HCN Tie-Break)' : 'Recommended (DP Smart Slack + HCN Tie-Break)',
    mode,
    effective.length === 0
      ? 'No cartons satisfy the payload weight limit or enabled state.'
      : null
  );

  const bothFeasible = baselinePlan.feasible && recommendedPlan.feasible;
  const boxesDelta = bothFeasible ? baselinePlan.totalBoxes - recommendedPlan.totalBoxes : 0;
  const boxReductionPercent =
    bothFeasible && baselinePlan.totalBoxes > 0
      ? Number(((boxesDelta / baselinePlan.totalBoxes) * 100).toFixed(1))
      : 0;
  const flexibilityDelta = bothFeasible
    ? Number((recommendedPlan.avgDivisorFlexibility - baselinePlan.avgDivisorFlexibility).toFixed(2))
    : 0;
  const unusedCapacityDelta = bothFeasible
    ? recommendedPlan.slackUnits - baselinePlan.slackUnits
    : 0;

  const costDeltaUsd =
    bothFeasible &&
    baselinePlan.estimatedCostUsd !== null &&
    recommendedPlan.estimatedCostUsd !== null
      ? Number((baselinePlan.estimatedCostUsd - recommendedPlan.estimatedCostUsd).toFixed(2))
      : null;

  const materialDeltaKg =
    bothFeasible &&
    baselinePlan.estimatedMaterialKg !== null &&
    recommendedPlan.estimatedMaterialKg !== null
      ? Number((baselinePlan.estimatedMaterialKg - recommendedPlan.estimatedMaterialKg).toFixed(2))
      : null;

  return {
    analysis,
    itemUnitWeightKg,
    effectiveCatalogue: effective,
    excludedCartons: excluded,
    baselinePlan,
    recommendedPlan,
    comparison: {
      boxesDelta,
      boxReductionPercent,
      flexibilityDelta,
      unusedCapacityDelta,
      costDeltaUsd,
      materialDeltaKg,
    },
  };
}

export function distributeMultiSku(
  skus: SkuItem[],
  rawDestinations: number,
  catalogue: CartonSpec[] = DEFAULT_SHARED_CATALOGUE,
  itemUnitWeightKg: number | null = null
): MultiSkuDistributionResult {
  const destinations = Math.max(
    1,
    Math.min(10_000, Math.floor(Number.isFinite(rawDestinations) ? rawDestinations : 1))
  );

  let totalAvailable = 0;
  let totalDistributed = 0;
  let totalLeftover = 0;
  let totalTopUpNeeded = 0;

  const rows: SkuDistributionRow[] = skus.map((sku) => {
    const qty = Math.max(0, Math.floor(Number.isFinite(sku.availableQty) ? sku.availableQty : 0));
    const perDestination = Math.floor(qty / destinations);
    const distributed = perDestination * destinations;
    const leftover = qty % destinations;
    const topUpNeeded = leftover === 0 ? 0 : destinations - leftover;
    const utilizationPercent = qty > 0 ? Number(((distributed / qty) * 100).toFixed(1)) : 100;

    totalAvailable += qty;
    totalDistributed += distributed;
    totalLeftover += leftover;
    totalTopUpNeeded += topUpNeeded;

    const perDestAnalysis = perDestination > 0 ? analyzeQuantity(perDestination) : null;
    const perDestOpt =
      perDestination > 0
        ? optimizeOrder(perDestination, 'exact', 0, catalogue, itemUnitWeightKg)
        : null;

    return {
      ...sku,
      availableQty: qty,
      destinations,
      perDestination,
      totalDistributed: distributed,
      leftover,
      topUpNeeded,
      utilizationPercent,
      perDestDivisibilityScore: perDestAnalysis ? perDestAnalysis.divisibilityScore : 0,
      perDestDivisors: perDestAnalysis ? perDestAnalysis.divisorCount : 0,
      perDestBoxSummary: perDestOpt ? formatBoxSummary(perDestOpt.recommendedPlan) : '0 units',
    };
  });

  const overallWastePercent =
    totalAvailable > 0 ? Number(((totalLeftover / totalAvailable) * 100).toFixed(2)) : 0;

  return {
    destinations,
    rows,
    totalAvailable,
    totalDistributed,
    totalLeftover,
    totalTopUpNeeded,
    overallWastePercent,
    zeroWasteReady: totalLeftover === 0 && rows.length > 0,
  };
}

export function processCsvBatch(
  items: { sku: string; name: string; category: string; quantity: number }[],
  mode: OptimizationMode = 'smart_slack',
  slackPercent = 6,
  catalogue: CartonSpec[] = DEFAULT_SHARED_CATALOGUE,
  itemUnitWeightKg: number | null = null
): CsvBatchRow[] {
  return items.map((item) => {
    const res = optimizeOrder(item.quantity, mode, slackPercent, catalogue, itemUnitWeightKg);
    return {
      sku: item.sku,
      name: item.name,
      category: item.category,
      quantity: res.analysis.quantity,
      divisibilityScore: res.analysis.divisibilityScore,
      isPrimeTrap: res.analysis.isPrimeTrap,
      recommendedBoxes: res.recommendedPlan.totalBoxes,
      baselineBoxes: res.baselinePlan.totalBoxes,
      boxesDelta: res.comparison.boxesDelta,
      unusedUnits: res.recommendedPlan.slackUnits,
      voidPercent: res.recommendedPlan.voidPercent,
      avgFlexibility: res.recommendedPlan.avgDivisorFlexibility,
      estimatedCostUsd: res.recommendedPlan.estimatedCostUsd,
      estimatedMaterialKg: res.recommendedPlan.estimatedMaterialKg,
      nearestUpgrade: res.analysis.nearestHCNUpgrade.target.value,
      upgradeDelta: res.analysis.nearestHCNUpgrade.delta,
      recommendedSummary: formatBoxSummary(res.recommendedPlan),
      baselineSummary: formatBoxSummary(res.baselinePlan),
      feasible: res.recommendedPlan.feasible,
    };
  });
}

export function runBenchmarkSuite(
  quantities: number[],
  mode: OptimizationMode = 'smart_slack',
  slackPercent = 6,
  catalogue: CartonSpec[] = DEFAULT_SHARED_CATALOGUE,
  itemUnitWeightKg: number | null = null
): BenchmarkPoint[] {
  return quantities.map((q) => {
    const res = optimizeOrder(q, mode, slackPercent, catalogue, itemUnitWeightKg);
    return {
      quantity: res.analysis.quantity,
      label: `${res.analysis.quantity}u`,
      recommendedBoxes: res.recommendedPlan.totalBoxes,
      baselineBoxes: res.baselinePlan.totalBoxes,
      recommendedFlexibility: res.recommendedPlan.avgDivisorFlexibility,
      baselineFlexibility: res.baselinePlan.avgDivisorFlexibility,
      recommendedUnusedUnits: res.recommendedPlan.slackUnits,
      baselineUnusedUnits: res.baselinePlan.slackUnits,
      recommendedVoidPercent: res.recommendedPlan.voidPercent,
      baselineVoidPercent: res.baselinePlan.voidPercent,
      recommendedCostUsd: res.recommendedPlan.estimatedCostUsd,
      baselineCostUsd: res.baselinePlan.estimatedCostUsd,
      recommendedMaterialKg: res.recommendedPlan.estimatedMaterialKg,
      baselineMaterialKg: res.baselinePlan.estimatedMaterialKg,
      divisibilityScore: res.analysis.divisibilityScore,
    };
  });
}

export function parseCsvText(csvText: string): {
  items: { sku: string; name: string; category: string; quantity: number }[];
  errors: string[];
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { items: [], errors: ['CSV input is empty.'] };
  }

  const splitLine = (line: string): string[] => {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  };

  const firstCells = splitLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader = firstCells.some(
    (c) => c.includes('sku') || c.includes('name') || c.includes('qty') || c.includes('quantity')
  );

  let skuIdx = 0;
  let nameIdx = 1;
  let catIdx = 2;
  let qtyIdx = 3;
  let startRow = 0;

  if (hasHeader) {
    startRow = 1;
    const foundSku = firstCells.findIndex((c) => c.includes('sku') || c.includes('code') || c.includes('id'));
    const foundName = firstCells.findIndex((c) => c.includes('name') || c.includes('item') || c.includes('product'));
    const foundCat = firstCells.findIndex((c) => c.includes('cat') || c.includes('dept') || c.includes('group'));
    const foundQty = firstCells.findIndex((c) => c.includes('qty') || c.includes('quant') || c.includes('count') || c.includes('units'));

    if (foundQty !== -1) qtyIdx = foundQty;
    else if (firstCells.length === 2) qtyIdx = 1;
    else if (firstCells.length === 3) qtyIdx = 2;

    if (foundSku !== -1) skuIdx = foundSku;
    if (foundName !== -1) nameIdx = foundName;
    else if (foundSku !== -1) nameIdx = foundSku;
    if (foundCat !== -1) catIdx = foundCat;
  }

  const items: { sku: string; name: string; category: string; quantity: number }[] = [];
  const errors: string[] = [];

  for (let i = startRow; i < lines.length; i++) {
    const cols = splitLine(lines[i]);
    if (cols.length < 2) {
      errors.push(`Row ${i + 1}: expected at least 2 columns.`);
      continue;
    }
    const rawQty = cols[qtyIdx] ?? cols[cols.length - 1];
    const parsedQty = Number(rawQty.replace(/,/g, ''));
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      errors.push(`Row ${i + 1}: invalid quantity "${rawQty}".`);
      continue;
    }
    const sku = cols[skuIdx] || `SKU-${String(items.length + 1).padStart(3, '0')}`;
    const name = cols[nameIdx] || sku;
    const category = cols[catIdx] && catIdx !== qtyIdx ? cols[catIdx] : 'General';
    items.push({
      sku,
      name,
      category,
      quantity: Math.floor(parsedQty),
    });
  }

  return { items, errors };
}

export const SAMPLE_WAREHOUSE_CSV = `SKU,Name,Category,Quantity
WH-101,N95 Respirator Packs,Medical Relief,137
WH-102,Solar Lantern Units,Emergency Aid,250
WH-103,Grade-5 Math Workbooks,Education Kits,480
WH-104,Stainless Water Bottles,Hydration,193
WH-105,USB-C Power Banks,Field Hardware,360
WH-106,Hex Bolt M8 Assortment,Fasteners,1450
WH-107,First-Aid Gauze Rolls,Medical Relief,89
WH-108,Ballpoint Pen Cartons,Stationery,720
WH-109,Thermal Foil Blankets,Emergency Aid,311
WH-110,LED Work Lamps,Field Hardware,144
WH-111,Canvas Tool Pouches,Hardware,67
WH-112,Electrolyte Sachets,Hydration,960
WH-113,Geometry Compass Sets,Education Kits,173
WH-114,Ceramic Fuse Packs,Electronics,425
WH-115,Heavy-Duty Cable Ties,Fasteners,1080`;
