export const HCN_BOX_PALETTE = [1, 2, 4, 6, 12, 24, 36, 48, 60, 120, 180, 240, 360] as const;
export const BASE10_BOX_PALETTE = [1, 10, 25, 50, 100] as const;

export type OptimizationMode = 'exact' | 'smart_slack';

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
  capacity: number;
  filled: number;
  slack: number;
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
  healthScore: number;
  healthLabel: 'Optimal HCN' | 'High Flexibility' | 'Moderate' | 'Low Flexibility' | 'Prime Trap';
  nearestHCNUpgrade: {
    target: HCNRecord;
    delta: number;
    newDivisorCount: number;
    newHealthScore: number;
  };
}

export interface PartitionPlan {
  system: 'hcn' | 'base10';
  mode: OptimizationMode;
  requestedQty: number;
  totalCapacity: number;
  totalBoxes: number;
  slackUnits: number;
  voidPercent: number;
  avgDivisorFlexibility: number;
  tinyBoxCount: number;
  boxCounts: { size: number; count: number; divisorCount: number }[];
  boxes: BoxInstance[];
}

export interface OptimizeResult {
  analysis: BatchAnalysis;
  hcnPlan: PartitionPlan;
  base10Plan: PartitionPlan;
  savings: {
    boxesSaved: number;
    boxReductionPercent: number;
    flexibilityGain: number;
    voidDeltaPercent: number;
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
  perDestHealthScore: number;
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
  healthScore: number;
  isPrimeTrap: boolean;
  hcnBoxes: number;
  base10Boxes: number;
  boxesSaved: number;
  voidPercent: number;
  avgFlexibility: number;
  nearestUpgrade: number;
  upgradeDelta: number;
  boxSummary: string;
  base10Summary: string;
}

export interface BenchmarkPoint {
  quantity: number;
  label: string;
  hcnBoxes: number;
  base10Boxes: number;
  hcnFlexibility: number;
  base10Flexibility: number;
  hcnVoidPercent: number;
  base10VoidPercent: number;
  healthScore: number;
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

/**
 * Generates exact Highly Composite Numbers up to `limit` using Ramanujan's
 * 1915 prime-exponent theorem: consecutive primes starting at 2 with
 * non-increasing exponents (a1 >= a2 >= ... >= ak >= 1).
 */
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
  // Optimal minimizes perimeter (last entry, where r is closest to sqrt(clean))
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

  // Check Ramanujan exponent structure: consecutive primes from 2 with non-increasing exponents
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

  // Find best HCN <= quantity for d_max(N)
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
  // If quantity itself is an HCN, suggest next HCN above it if user wants to scale up, or delta=0
  const upgradeTarget = isHCN ? nearestHCN : nearestHCN;
  const dMaxUpToN = bestHCNUpToN.divisorCount;
  const healthScore = quantity === 1 ? 10 : Math.min(100, Math.max(1, Math.round((divisorCount / dMaxUpToN) * 100)));

  let healthLabel: BatchAnalysis['healthLabel'] = 'Moderate';
  if (isPrimeTrap) healthLabel = 'Prime Trap';
  else if (isHCN || healthScore >= 90) healthLabel = 'Optimal HCN';
  else if (healthScore >= 65) healthLabel = 'High Flexibility';
  else if (healthScore >= 35) healthLabel = 'Moderate';
  else healthLabel = 'Low Flexibility';

  const upgradeDelta = upgradeTarget.value - quantity;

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
    healthScore,
    healthLabel,
    nearestHCNUpgrade: {
      target: upgradeTarget,
      delta: upgradeDelta,
      newDivisorCount: upgradeTarget.divisorCount,
      newHealthScore: 100,
    },
  };
}

function solveExactDP(
  target: number,
  palette: readonly number[],
  boxDivCountMap: Map<number, number>
): number[] {
  const maxBox = palette[palette.length - 1];
  let prefilledCount = 0;
  let rem = target;

  // For very large batches, peel off largest box safely while leaving ample DP headroom
  const threshold = maxBox * 6;
  if (rem > threshold) {
    prefilledCount = Math.floor((rem - threshold) / maxBox);
    rem -= prefilledCount * maxBox;
  }

  const dpCount = new Int32Array(rem + 1).fill(1e9);
  const dpDivSum = new Int32Array(rem + 1).fill(-1);
  const dpChoice = new Int32Array(rem + 1).fill(0);

  dpCount[0] = 0;
  dpDivSum[0] = 0;

  for (let a = 1; a <= rem; a++) {
    for (let i = 0; i < palette.length; i++) {
      const box = palette[i];
      if (box > a) break;
      const prev = a - box;
      const candCount = dpCount[prev] + 1;
      const candDivSum = dpDivSum[prev] + (boxDivCountMap.get(box) ?? 1);
      if (
        candCount < dpCount[a] ||
        (candCount === dpCount[a] && candDivSum > dpDivSum[a])
      ) {
        dpCount[a] = candCount;
        dpDivSum[a] = candDivSum;
        dpChoice[a] = box;
      }
    }
  }

  const chosen: number[] = [];
  for (let i = 0; i < prefilledCount; i++) {
    chosen.push(maxBox);
  }
  let curr = rem;
  while (curr > 0) {
    const b = dpChoice[curr];
    if (b <= 0) break;
    chosen.push(b);
    curr -= b;
  }
  chosen.sort((a, b) => b - a);
  return chosen;
}

function buildBoxInstances(
  boxSizes: number[],
  requestedQty: number,
  prefix: string
): BoxInstance[] {
  let remainingToFill = requestedQty;
  return boxSizes.map((cap, idx) => {
    const filled = Math.min(cap, Math.max(0, remainingToFill));
    remainingToFill -= filled;
    const slack = cap - filled;
    const divisors = getDivisors(cap);
    const dim2D = getFactorPairs2D(cap);
    const dim3D = getFactorTriples3D(cap);
    return {
      id: `${prefix}-${idx + 1}`,
      capacity: cap,
      filled,
      slack,
      divisorCount: divisors.length,
      divisors,
      optimal2D: dim2D.optimal,
      all2D: dim2D.all,
      optimal3D: dim3D.optimal,
      all3D: dim3D.all,
    };
  });
}

export function partitionOrder(
  rawQty: number,
  system: 'hcn' | 'base10',
  mode: OptimizationMode,
  slackPercent = 6
): PartitionPlan {
  const requestedQty = Math.max(1, Math.min(1_000_000, Math.floor(Number.isFinite(rawQty) ? rawQty : 1)));
  const palette = system === 'hcn' ? HCN_BOX_PALETTE : BASE10_BOX_PALETTE;
  const boxDivCountMap = new Map<number, number>();
  for (const b of palette) {
    boxDivCountMap.set(b, getDivisors(b).length);
  }

  let bestSizes: number[] = [];
  let bestCapacity = requestedQty;

  if (mode === 'exact') {
    bestSizes = solveExactDP(requestedQty, palette, boxDivCountMap);
    bestCapacity = requestedQty;
  } else {
    const clampedSlack = Math.max(0, Math.min(25, slackPercent));
    const maxExtra = Math.max(1, Math.floor((requestedQty * clampedSlack) / 100));
    // Cap search window for performance while keeping full accuracy on remainder
    const searchLimit = Math.min(maxExtra, 360);
    let bestScore: [number, number, number, number] | null = null;

    for (let extra = 0; extra <= searchLimit; extra++) {
      const cap = requestedQty + extra;
      const sizes = solveExactDP(cap, palette, boxDivCountMap);
      const tinyCount = sizes.filter((s) => s < 6).length;
      const boxCount = sizes.length;
      const divSum = sizes.reduce((acc, s) => acc + (boxDivCountMap.get(s) ?? 1), 0);
      const avgDiv = divSum / Math.max(1, boxCount);

      // Score tuple: minimize boxCount, minimize tiny boxes (<6), minimize extra slack, maximize avgDiv
      const candidateScore: [number, number, number, number] = [boxCount, tinyCount, extra, -avgDiv];
      if (
        !bestScore ||
        candidateScore[0] < bestScore[0] ||
        (candidateScore[0] === bestScore[0] && candidateScore[1] < bestScore[1]) ||
        (candidateScore[0] === bestScore[0] &&
          candidateScore[1] === bestScore[1] &&
          candidateScore[2] < bestScore[2]) ||
        (candidateScore[0] === bestScore[0] &&
          candidateScore[1] === bestScore[1] &&
          candidateScore[2] === bestScore[2] &&
          candidateScore[3] < bestScore[3])
      ) {
        bestScore = candidateScore;
        bestSizes = sizes;
        bestCapacity = cap;
      }
    }
  }

  const boxes = buildBoxInstances(bestSizes, requestedQty, system);
  const totalBoxes = boxes.length;
  const slackUnits = bestCapacity - requestedQty;
  const voidPercent = bestCapacity > 0 ? Number(((slackUnits / bestCapacity) * 100).toFixed(2)) : 0;
  const avgDivisorFlexibility =
    totalBoxes > 0
      ? Number((boxes.reduce((sum, b) => sum + b.divisorCount, 0) / totalBoxes).toFixed(2))
      : 0;
  const tinyBoxCount = boxes.filter((b) => b.capacity < 6).length;

  const countMap = new Map<number, number>();
  for (const b of bestSizes) {
    countMap.set(b, (countMap.get(b) ?? 0) + 1);
  }
  const boxCounts = Array.from(countMap.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([size, count]) => ({
      size,
      count,
      divisorCount: boxDivCountMap.get(size) ?? getDivisors(size).length,
    }));

  return {
    system,
    mode,
    requestedQty,
    totalCapacity: bestCapacity,
    totalBoxes,
    slackUnits,
    voidPercent,
    avgDivisorFlexibility,
    tinyBoxCount,
    boxCounts,
    boxes,
  };
}

export function formatBoxSummary(plan: PartitionPlan): string {
  return plan.boxCounts.map((b) => `${b.count}×${b.size}`).join(' + ');
}

export function optimizeOrder(
  quantity: number,
  mode: OptimizationMode = 'exact',
  slackPercent = 6
): OptimizeResult {
  const analysis = analyzeQuantity(quantity);
  const hcnPlan = partitionOrder(analysis.quantity, 'hcn', mode, slackPercent);
  const base10Plan = partitionOrder(analysis.quantity, 'base10', mode, slackPercent);

  const boxesSaved = base10Plan.totalBoxes - hcnPlan.totalBoxes;
  const boxReductionPercent =
    base10Plan.totalBoxes > 0
      ? Number(((boxesSaved / base10Plan.totalBoxes) * 100).toFixed(1))
      : 0;
  const flexibilityGain = Number(
    (hcnPlan.avgDivisorFlexibility - base10Plan.avgDivisorFlexibility).toFixed(2)
  );
  const voidDeltaPercent = Number((base10Plan.voidPercent - hcnPlan.voidPercent).toFixed(2));

  return {
    analysis,
    hcnPlan,
    base10Plan,
    savings: {
      boxesSaved,
      boxReductionPercent,
      flexibilityGain,
      voidDeltaPercent,
    },
  };
}

export function distributeMultiSku(
  skus: SkuItem[],
  rawDestinations: number
): MultiSkuDistributionResult {
  const destinations = Math.max(1, Math.min(10_000, Math.floor(Number.isFinite(rawDestinations) ? rawDestinations : 1)));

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
    const perDestPlan = perDestination > 0 ? partitionOrder(perDestination, 'hcn', 'exact') : null;

    return {
      ...sku,
      availableQty: qty,
      destinations,
      perDestination,
      totalDistributed: distributed,
      leftover,
      topUpNeeded,
      utilizationPercent,
      perDestHealthScore: perDestAnalysis ? perDestAnalysis.healthScore : 0,
      perDestDivisors: perDestAnalysis ? perDestAnalysis.divisorCount : 0,
      perDestBoxSummary: perDestPlan ? formatBoxSummary(perDestPlan) : '0 units',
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
  slackPercent = 6
): CsvBatchRow[] {
  return items.map((item) => {
    const res = optimizeOrder(item.quantity, mode, slackPercent);
    return {
      sku: item.sku,
      name: item.name,
      category: item.category,
      quantity: res.analysis.quantity,
      healthScore: res.analysis.healthScore,
      isPrimeTrap: res.analysis.isPrimeTrap,
      hcnBoxes: res.hcnPlan.totalBoxes,
      base10Boxes: res.base10Plan.totalBoxes,
      boxesSaved: res.savings.boxesSaved,
      voidPercent: res.hcnPlan.voidPercent,
      avgFlexibility: res.hcnPlan.avgDivisorFlexibility,
      nearestUpgrade: res.analysis.nearestHCNUpgrade.target.value,
      upgradeDelta: res.analysis.nearestHCNUpgrade.delta,
      boxSummary: formatBoxSummary(res.hcnPlan),
      base10Summary: formatBoxSummary(res.base10Plan),
    };
  });
}

export function runBenchmarkSuite(
  quantities: number[],
  mode: OptimizationMode = 'smart_slack',
  slackPercent = 6
): BenchmarkPoint[] {
  return quantities.map((q) => {
    const res = optimizeOrder(q, mode, slackPercent);
    return {
      quantity: res.analysis.quantity,
      label: `${res.analysis.quantity}u`,
      hcnBoxes: res.hcnPlan.totalBoxes,
      base10Boxes: res.base10Plan.totalBoxes,
      hcnFlexibility: res.hcnPlan.avgDivisorFlexibility,
      base10Flexibility: res.base10Plan.avgDivisorFlexibility,
      hcnVoidPercent: res.hcnPlan.voidPercent,
      base10VoidPercent: res.base10Plan.voidPercent,
      healthScore: res.analysis.healthScore,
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
