export interface RealWorldDomain {
  id: string;
  title: string;
  subtitle: string;
  imagePath: string;
  imageAlt: string;
  recommendedBatch: number;
  standardBox: string;
  dimensions2D: string;
  dimensions3D: string;
  splitCount: number;
  impactMetric: string;
  targetModule: 'optimizer' | 'distributor';
  presetKey?: string;
  summary: string;
  packingSteps: string[];
}

export const REAL_WORLD_DOMAINS: RealWorldDomain[] = [
  {
    id: 'warehouse-pallets',
    title: 'Warehouse Pallets',
    subtitle: 'Simulated Sample Scenario · High-volume distribution & pallet staging',
    imagePath: '/src/assets/images/domain_warehouse_pallets_1797268172712.jpg',
    imageAlt: 'Automated logistics warehouse aisle with uniform corrugated cartons stacked on wooden pallets',
    recommendedBatch: 1450,
    standardBox: '120-Unit Modular Master',
    dimensions2D: '10 × 12 theoretical grid',
    dimensions3D: '6 × 5 × 4 unit cuboid',
    splitCount: 16,
    impactMetric: 'Simulated · 16 equal splits per 120u master',
    targetModule: 'optimizer',
    summary:
      'Simulated scenario: 120-unit modular cartons (d = 16 divisors) divide evenly into 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 24, 30, 40, or 60 sub-groups. On 1,450 units, Smart Slack packs 12×120 + 1×10 = 13 cartons vs. 15 cartons if limited to 100u.',
    packingSteps: [
      'Review the Shared Carton Catalogue in the Batch Optimizer to confirm which carton sizes and payload limits match your warehouse.',
      'Compare Baseline (Greedy Largest-First) against Recommended (DP + HCN Tie-Break) on the exact same carton list.',
      'Use 10 × 12 (2D) or 6 × 5 × 4 (3D) as theoretical unit-count layouts, then verify physical item dimensions separately.',
      'Export the resulting carton manifest as CSV or JSON for warehouse staging.',
    ],
  },
  {
    id: 'retail-packaging',
    title: 'Retail Packaging',
    subtitle: 'Simulated Sample Scenario · Store display trays & inner packs',
    imagePath: '/src/assets/images/domain_retail_packaging_1797268171765.jpg',
    imageAlt: 'Modular kraft and indigo retail shipping boxes arranged in divided compartment trays',
    recommendedBatch: 60,
    standardBox: '60-Unit Display Master',
    dimensions2D: '6 × 10 theoretical grid',
    dimensions3D: '5 × 4 × 3 unit cuboid',
    splitCount: 12,
    impactMetric: 'Simulated · 12 equal splits (d(60) = 12)',
    targetModule: 'optimizer',
    summary:
      'Simulated scenario: 60 is a Highly Composite Number (2² × 3 × 5) with 12 exact divisors. A 60-unit batch splits evenly across 2, 3, 4, 5, 6, 10, 12, 15, 20, or 30 retail store allocations without remainder units.',
    packingSteps: [
      'Test 60 units in the Batch Optimizer and click the Split-Flexibility Inspector divisors (÷2, ÷3, ÷4, ÷5, ÷6, ÷10, ÷12).',
      'Group inner packs by 5, 6, 10, or 12 units depending on downstream store allocation rules.',
      'Confirm carton cost, material weight, and physical box dimensions in your own ERP/packaging specs before shipping.',
    ],
  },
  {
    id: 'school-kits',
    title: 'School Kit Drives',
    subtitle: 'Simulated Sample Scenario · Equitable multi-SKU classroom bundles',
    imagePath: '/src/assets/images/domain_school_kits_1797268172660.jpg',
    imageAlt: 'Organized school supply kits arranged in uniform modular bundles for school delivery',
    recommendedBatch: 480,
    standardBox: '24-Unit Classroom Bundle',
    dimensions2D: '4 × 6 theoretical grid',
    dimensions3D: '4 × 3 × 2 unit cuboid',
    splitCount: 8,
    impactMetric: 'Simulated · 0 leftovers after top-up across 24 schools',
    targetModule: 'distributor',
    presetKey: 'school',
    summary:
      'Simulated scenario: donations often arrive in prime or uneven counts (193 compasses, 731 pencils). The Multi-SKU Kit Distributor computes exact per-school allocations and the minimum top-up needed for 0 leftovers.',
    packingSteps: [
      'Enter the number of destination schools (e.g., 24) and actual available SKU quantities in the Kit Distributor.',
      'Review stranded leftovers and use Zero-Waste Top-Up if purchasing a few extra units makes every kit identical.',
      'Check the suggested per-destination carton breakdown derived from your Shared Carton Catalogue.',
    ],
  },
  {
    id: 'manufacturing-batches',
    title: 'Manufacturing Batches',
    subtitle: 'Simulated Sample Scenario · Fastener runs & modular WIP trays',
    imagePath: '/src/assets/images/domain_manufacturing_batches_1797268172603.jpg',
    imageAlt: 'Precision CNC-machined fasteners organized in compartmentalized factory assembly trays',
    recommendedBatch: 250,
    standardBox: '240-Unit Upgrade Batch (2 × 120u)',
    dimensions2D: '10 × 12 theoretical grid (per 120u)',
    dimensions3D: '6 × 5 × 4 unit cuboid (per 120u)',
    splitCount: 20,
    impactMetric: 'Simulated · 240u offers 20 splits vs. 8 at 250u',
    targetModule: 'optimizer',
    summary:
      'Simulated scenario: a 250-unit batch has 8 divisors (1, 2, 5, 10, 25, 50, 125, 250) and cannot divide evenly by 3, 4, 6, 8, or 12. Adjusting to 240 units (2⁴ × 3 × 5) provides 20 exact divisors.',
    packingSteps: [
      'Audit 250 units in the Batch Optimizer to inspect its Divisibility Score and divisor list.',
      'Compare packing 250 units with the Shared Carton Catalogue in Exact vs. Smart Slack mode.',
      'Evaluate whether shifting production batch targets toward 240 units simplifies downstream line feeding.',
    ],
  },
  {
    id: 'disaster-relief',
    title: 'Disaster Relief',
    subtitle: 'Simulated Sample Scenario · Rapid-deployment aid kits & camp dispatch',
    imagePath: '/src/assets/images/domain_disaster_relief_1797268173993.jpg',
    imageAlt: 'Humanitarian relief logistics center with labeled emergency aid cartons stacked on pallets',
    recommendedBatch: 137,
    standardBox: '120 + 24 Smart Slack Pair',
    dimensions2D: '10 × 12 + 4 × 6 grids',
    dimensions3D: '6 × 5 × 4 + 4 × 3 × 2',
    splitCount: 16,
    impactMetric: 'Simulated · 137u packs in 2 cartons (7u slack) vs. 3–4 exact',
    targetModule: 'distributor',
    presetKey: 'relief',
    summary:
      'Simulated scenario: aid counts often arrive in prime quantities like 137 respirators (only divisible by 1 and 137). With 6% Smart Slack on the shared catalogue, DP packs 137 into 120 + 24 (2 cartons, 7 unused unit slots).',
    packingSteps: [
      'Flag prime-number quantities using Prime Trap Detection (d(137) = 2 divisors).',
      'Compare Zero-Leftover Exact mode vs. Smart Slack (6%) in the Batch Optimizer to inspect the trade-off between unused capacity and fewer cartons.',
      'Use the Multi-SKU Kit Distributor to balance blankets, lanterns, and medical supplies across relief camps.',
    ],
  },
];
