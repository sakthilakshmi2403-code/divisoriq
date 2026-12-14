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
    subtitle: 'High-volume distribution & automated racking',
    imagePath: '/src/assets/images/domain_warehouse_pallets_1797268172712.jpg',
    imageAlt: 'Automated logistics warehouse aisle with uniform corrugated cartons stacked on wooden pallets',
    recommendedBatch: 1450,
    standardBox: '360-Unit Master Carton',
    dimensions2D: '18 × 20 grid',
    dimensions3D: '10 × 9 × 4 cuboid',
    splitCount: 24,
    impactMetric: '60% fewer cartons vs. Base-100',
    targetModule: 'optimizer',
    summary:
      'Master cartons of 360 units (d = 24 divisors) stack onto Euro/US pallets cleanly and subdivide into 2, 3, 4, 5, 6, 8, 9, 10, 12, 15, or 24 branch shipments without unsealing.',
    packingSteps: [
      'Run the order through Dynamic Programming to peel off 360-unit HCN master cartons first.',
      'Arrange each 360-unit carton in its minimal-surface-area 10 × 9 × 4 internal grid.',
      'Snap residual units (e.g., 10u remainder on 1,450u) into 12-unit Smart Slack cartons or 6 + 4 exact sub-packs.',
      'Dispatch sealed cartons directly to regional hubs with zero manual pallet breakdown.',
    ],
  },
  {
    id: 'retail-packaging',
    title: 'Retail Packaging',
    subtitle: 'Store-ready display trays & nested shipping sleeves',
    imagePath: '/src/assets/images/domain_retail_packaging_1797268171765.jpg',
    imageAlt: 'Modular kraft and indigo retail shipping boxes arranged in divided compartment trays',
    recommendedBatch: 60,
    standardBox: '60-Unit Display Master',
    dimensions2D: '6 × 10 shelf tray',
    dimensions3D: '5 × 4 × 3 box',
    splitCount: 12,
    impactMetric: '12 zero-repack shelf splits',
    targetModule: 'optimizer',
    summary:
      '60 is a pure Ramanujan HCN (2² × 3 × 5) with 12 exact divisors. A single 60-unit master box divides cleanly across 2, 3, 4, 5, 6, 10, 12, 15, or 20 store endcaps.',
    packingSteps: [
      'Pack consumer SKUs in 6 × 10 modular inner trays (or 5 × 4 × 3 stacked inserts).',
      'Group inner sleeves by 5, 6, 10, or 12 units depending on retail tier size.',
      'Ship sealed 60-unit cartons to regional stores with zero shelf-stocking recount labor.',
    ],
  },
  {
    id: 'school-kits',
    title: 'School Kit Drives',
    subtitle: 'Equitable multi-SKU bundles for classrooms & districts',
    imagePath: '/src/assets/images/domain_school_kits_1797268172660.jpg',
    imageAlt: 'Organized school supply kits arranged in uniform modular bundles for school delivery',
    recommendedBatch: 480,
    standardBox: '24-Unit Classroom Bundle',
    dimensions2D: '4 × 6 kit pack',
    dimensions3D: '4 × 3 × 2 bundle',
    splitCount: 8,
    impactMetric: '100% parity across 24 schools',
    targetModule: 'distributor',
    presetKey: 'school',
    summary:
      'Non-profits often receive uneven donations (e.g., 193 compasses, 731 pencils). Multi-SKU HCN pairing computes exact per-school kits and minimal Zero-Waste Top-Ups.',
    packingSteps: [
      'Enter total destination schools (e.g., 24) and current SKU counts in the Kit Distributor.',
      'Apply the 1-click Zero-Waste Top-Up to eliminate stranded leftovers across every item.',
      'Bundle per-school allocations into 24-unit (4 × 6) or 12-unit (3 × 4) classroom cartons.',
    ],
  },
  {
    id: 'manufacturing-batches',
    title: 'Manufacturing Batches',
    subtitle: 'CNC fasteners & modular work-in-progress trays',
    imagePath: '/src/assets/images/domain_manufacturing_batches_1797268172603.jpg',
    imageAlt: 'Precision CNC-machined fasteners organized in 6x10 compartmentalized factory assembly trays',
    recommendedBatch: 250,
    standardBox: '240-Unit CNC Tote',
    dimensions2D: '15 × 16 tray / 12 × 20',
    dimensions3D: '8 × 6 × 5 tote',
    splitCount: 20,
    impactMetric: '2.5× higher split flexibility',
    targetModule: 'optimizer',
    summary:
      'Factory runs of 250 units suffer low divisibility (only 8 divisors), whereas upgrading or tooling trays to 240 units (2⁴ × 3 × 5) unlocks 20 equal shift/station splits.',
    packingSteps: [
      'Audit batch size with Batch Health Score to detect rigid multiples of 25 or 50.',
      'Use Nearest HCN Upgrade or 240-unit CNC totes (d = 20) for machine-cell feeding.',
      'Split sealed 240-unit totes evenly across 3, 4, 5, 6, 8, 10, 12, or 16 assembly lines.',
    ],
  },
  {
    id: 'disaster-relief',
    title: 'Disaster Relief',
    subtitle: 'Rapid-deployment aid kits & emergency airlifts',
    imagePath: '/src/assets/images/domain_disaster_relief_1797268173993.jpg',
    imageAlt: 'Humanitarian relief logistics center with labeled emergency aid cartons stacked on pallets',
    recommendedBatch: 137,
    standardBox: '120 + 24 Smart Slack Pair',
    dimensions2D: '10 × 12 + 4 × 6 grid',
    dimensions3D: '6 × 5 × 4 + 4 × 3 × 2',
    splitCount: 16,
    impactMetric: 'Cuts 137 Prime Trap from 4 to 2 boxes',
    targetModule: 'distributor',
    presetKey: 'relief',
    summary:
      'Emergency shipments frequently arrive in prime-number counts like 137 respirators. Smart Slack snaps 137 into 120 + 24 (2 boxes, 4.86% slack) for instant camp dispatch.',
    packingSteps: [
      'Flag prime-number aid receipts immediately with Prime Trap Detection.',
      'Enable Smart Slack (6%) to pack 137 units into 120 + 24 HCN cartons instead of 4 fragmented boxes.',
      'Use Multi-SKU Distributor to balance thermal blankets, lanterns, and sachets across relief camps.',
    ],
  },
];
