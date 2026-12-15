/**
 * Automatic cost + materials estimator for FixItPH.
 *
 * The rules follow the categories and issue suggestions in
 * components/reports/ReportFormModal.jsx (Plumbing, Electrical, Structural / Building,
 * Roads & Sidewalks, Sanitation & Waste, Safety Hazards, Parks & Public Spaces, Other).
 *
 * Prices are realistic small-to-medium campus / barangay repair ranges in PHP, and they
 * are only a starting point for planning: the admin or crew can override the stored
 * estimate after a site inspection (see components/reports/CostEstimate.jsx).
 */

import { ROLES } from './constants';

// Multipliers applied to the rule range. Medium is the baseline.
export const PRIORITY_FACTORS = { Low: 0.85, Medium: 1, High: 1.25, Critical: 1.5 };

export const ESTIMATOR_DISCLAIMER =
  'Automated initial estimate only. The final cost depends on site inspection, scope of work and current material prices.';

const peso = new Intl.NumberFormat('en-PH', { maximumFractionDigits: 0 });

/** ₱1,500 */
export function formatPeso(amount) {
  return `₱${peso.format(Math.max(0, Math.round(Number(amount) || 0)))}`;
}

/** ₱1,500 – ₱3,200 */
export function formatRange(min, max) {
  return `${formatPeso(min)} – ${formatPeso(max)}`;
}

/**
 * Cost estimates are internal planning data: only Administrator and Maintenance Staff
 * see them. Community Reporters and guests never see costs.
 */
export function canViewEstimate(user) {
  return user?.role === ROLES.ADMIN || user?.role === ROLES.STAFF;
}

/**
 * Reads a stored `needed_materials` value (JSON array, JSON string or comma text)
 * and returns a clean list of names for the chips.
 */
export function parseMaterials(text) {
  if (Array.isArray(text)) return text.map((m) => String(m).trim()).filter(Boolean);
  const raw = String(text || '').trim();
  if (!raw) return [];
  if (raw.startsWith('[')) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map((m) => String(m).trim()).filter(Boolean);
    } catch {
      // Not JSON: fall through to the comma split below.
    }
  }
  return raw
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);
}

export function serializeMaterials(materials = []) {
  return parseMaterials(materials).join(', ');
}

/**
 * Reads a stored cost range back into numbers: "₱750 – ₱3,100" -> { min: 750, max: 3100 }.
 * Returns null when the text holds no amount.
 */
export function parseCostRange(text) {
  const numbers = [...String(text || '').matchAll(/(\d[\d,]*)/g)]
    .map((match) => Number(match[1].replace(/,/g, '')))
    .filter((n) => Number.isFinite(n));
  if (!numbers.length) return null;
  return { min: Math.min(...numbers), max: Math.max(...numbers) };
}

/**
 * Adds up the estimates of several reports for one trip.
 * Cost ranges are summed (min + min, max + max) and the needed materials are merged
 * into one list without duplicates, grouped by category.
 */
export function combineEstimates(reports = []) {
  let min = 0;
  let max = 0;
  let priced = 0;
  const groups = new Map();
  const seen = new Set();
  const materials = [];

  for (const report of reports) {
    const range = parseCostRange(report?.estimated_cost);
    if (range) {
      min += range.min;
      max += range.max;
      priced += 1;
    }

    const category = report?.category?.name || 'Other';
    for (const material of parseMaterials(report?.needed_materials)) {
      const key = material.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      materials.push(material);
      if (!groups.has(category)) groups.set(category, []);
      groups.get(category).push(material);
    }
  }

  return {
    count: reports.length,
    priced,
    min,
    max,
    costLabel: priced ? formatRange(min, max) : '',
    materials,
    groups: [...groups.entries()].map(([category, items]) => ({ category, materials: items })),
  };
}

const CATEGORY_NAMES = [
  'Plumbing',
  'Electrical',
  'Structural / Building',
  'Roads & Sidewalks',
  'Sanitation & Waste',
  'Safety Hazards',
  'Parks & Public Spaces',
  'Other',
];

// Keyword rules. Order matters only for exact score ties: the more specific rule goes first.
const RULES = [
  // ---------- Electrical ----------
  {
    id: 'streetlight',
    label: 'Streetlight / Lighting',
    categories: ['Electrical', 'Parks & Public Spaces', 'Safety Hazards'],
    keywords: ['streetlight', 'street light', 'streetlamp', 'street lamp', 'lamp post', 'lamp-post', 'lamp', 'ilaw sa kalsada'],
    cost: [1800, 4200],
    materials: [
      'LED streetlight bulb (50–100 W)',
      'Weatherproof lamp holder & socket',
      'THHN electrical wire (2.0 mm²)',
      'Electrical tape & cable ties',
      'Circuit breaker (if tripping)',
    ],
  },
  {
    id: 'wiring',
    label: 'Wiring / Outlet / Breaker',
    categories: ['Electrical'],
    keywords: ['wiring', 'wire', 'exposed wire', 'dangling wire', 'hanging wire', 'live wire', 'outlet', 'socket', 'switch', 'short circuit', 'sparking', 'breaker', 'fuse', 'saksakan', 'kuryente'],
    cost: [1200, 3500],
    materials: [
      'THHN electrical wire',
      'Circuit breaker',
      'Outlet or switch',
      'Junction box & cover',
      'PVC conduit & clamps',
      'Wire connectors & electrical tape',
    ],
  },
  {
    id: 'lighting',
    label: 'Light Fixture',
    categories: ['Electrical', 'Structural / Building'],
    keywords: ['flicker', 'dead light', 'broken light', 'no light', 'dim light', 'fluorescent', 'light bulb', 'bulb', 'light', 'panel light'],
    cost: [450, 1500],
    materials: [
      'LED bulb or fluorescent tube',
      'Starter / ballast',
      'Lamp holder & socket',
      'Electrical tape',
      'Wire nuts',
    ],
  },
  {
    id: 'electrical-post',
    label: 'Electrical Post / Pole',
    categories: ['Electrical', 'Safety Hazards'],
    keywords: ['electrical post', 'utility pole', 'damaged post', 'damaged pole', 'leaning pole', 'leaning post', 'poste'],
    cost: [3500, 9000],
    materials: [
      'Steel or concrete pole section',
      'Anchor bolts & base plate',
      'Guy wire & clamps',
      'Warning cones & tape',
      'Welding rods',
    ],
  },

  // ---------- Plumbing ----------
  {
    id: 'faucet',
    label: 'Faucet / Leak',
    categories: ['Plumbing', 'Structural / Building'],
    keywords: ['faucet', 'tap', 'leak', 'drip', 'gripo', 'tulo', 'shower'],
    cost: [350, 1200],
    materials: [
      'Faucet cartridge or washer set',
      'Faucet set (if replacing)',
      'Teflon tape',
      'Silicone sealant',
      'Rags & bucket',
    ],
  },
  {
    id: 'pipe',
    label: 'Pipe / Water Line',
    categories: ['Plumbing'],
    keywords: ['pipe', 'burst', 'burst pipe', 'tubo', 'water line', 'supply line', 'tubig'],
    cost: [800, 3200],
    materials: [
      'PVC pipe (½"–1")',
      'PVC elbows & couplings',
      'PVC solvent cement',
      'Teflon tape',
      'Hacksaw blade',
      'Pipe wrench (if needed)',
    ],
  },
  {
    id: 'clog',
    label: 'Clogged Sink / Toilet',
    categories: ['Plumbing', 'Sanitation & Waste'],
    keywords: ['clog', 'clogged', 'barado', 'sink', 'toilet', 'bowl', 'flush', 'water closet'],
    cost: [500, 2000],
    materials: [
      'Plunger & drain snake',
      'Toilet wax ring',
      'Toilet bowl bolts',
      'Gloves & disinfectant',
      'De-clogging solution',
    ],
  },
  {
    id: 'drainage',
    label: 'Drainage / Septic',
    categories: ['Plumbing', 'Sanitation & Waste', 'Roads & Sidewalks'],
    keywords: ['drainage', 'drain', 'canal', 'septic', 'sewer', 'overflow', 'stagnant water', 'imbornal'],
    cost: [1500, 6000],
    materials: [
      'Concrete drainage grate',
      'Cement, sand & gravel',
      'PVC pipe & fittings',
      'Shovel & gloves',
      'Disinfectant',
    ],
  },
  {
    id: 'water-supply',
    label: 'Water Supply / Meter',
    categories: ['Plumbing'],
    keywords: ['no water', 'water meter', 'walang tubig', 'gate valve', 'valve', 'water pump'],
    cost: [700, 2500],
    materials: [
      'Water meter (if replacing)',
      'Gate valve',
      'Pipe fittings',
      'Teflon tape',
      'Meter seal & gasket',
    ],
  },

  // ---------- Structural / Building ----------
  {
    id: 'roof',
    label: 'Roof / Gutter Leak',
    categories: ['Structural / Building', 'Safety Hazards'],
    keywords: ['roof', 'leaking roof', 'bubong', 'gutter', 'downspout', 'siling'],
    cost: [1200, 5000],
    materials: [
      'GI sheet or roofing panel',
      'Roofing nails & washers',
      'Roof sealant',
      'Waterproofing membrane',
      'Lumber for rafters',
    ],
  },
  {
    id: 'wall-ceiling',
    label: 'Wall / Ceiling',
    categories: ['Structural / Building'],
    keywords: ['crack', 'cracked', 'ceiling', 'wall', 'pader', 'peeling paint', 'hole', 'butas', 'semento'],
    cost: [800, 3000],
    materials: [
      'Cement & sand',
      'Patching compound',
      'Fiberglass mesh tape',
      'Skim coat',
      'Latex paint & roller',
    ],
  },
  {
    id: 'door-window',
    label: 'Door / Lock / Window',
    categories: ['Structural / Building', 'Safety Hazards'],
    keywords: ['door', 'lock', 'window', 'hinge', 'doorknob', 'pinto', 'bintana', 'padlock', 'glass'],
    cost: [700, 2800],
    materials: [
      'Door knob or lockset',
      'Hinges & wood screws',
      'Door slab or plywood',
      'Glass pane & glazing putty',
      'Weather strip',
    ],
  },
  {
    id: 'stairs-floor',
    label: 'Stairs / Railing / Floor',
    categories: ['Structural / Building', 'Safety Hazards'],
    keywords: ['stairs', 'stair', 'step', 'railing', 'handrail', 'floor', 'tile', 'rampa'],
    cost: [1500, 6000],
    materials: [
      'Lumber or steel angle bar',
      'Welding rods',
      'Concrete mix',
      'Floor tiles & adhesive',
      'Tile grout',
    ],
  },
  {
    id: 'fan',
    label: 'Ceiling Fan / Ventilation',
    categories: ['Electrical', 'Structural / Building'],
    keywords: ['fan', 'ceiling fan', 'exhaust', 'ventilation', 'electric fan'],
    cost: [1200, 3500],
    materials: [
      'Ceiling fan unit',
      'Fan hanger bracket',
      'Wood screws & anchors',
      'THHN wire',
      'Switch & electrical tape',
    ],
  },

  // ---------- Roads & Sidewalks ----------
  {
    id: 'pothole',
    label: 'Pothole / Road Patch',
    categories: ['Roads & Sidewalks', 'Safety Hazards'],
    keywords: ['pothole', 'lubak', 'road', 'asphalt', 'pavement', 'kalsada', 'road damage', 'damaged road'],
    cost: [1500, 6000],
    materials: [
      'Cold-mix asphalt (25–50 kg)',
      'Gravel & sand',
      'Cement',
      'Plate compactor (if needed)',
      'Safety cones & warning sign',
    ],
  },
  {
    id: 'sidewalk',
    label: 'Sidewalk / Curb',
    categories: ['Roads & Sidewalks'],
    keywords: ['sidewalk', 'bangketa', 'curb', 'walkway', 'pavement crack'],
    cost: [1200, 4500],
    materials: [
      'Ready-mix concrete',
      'Sand & gravel',
      'Form lumber',
      'Rebar (10 mm)',
      'Curing plastic sheet',
    ],
  },
  {
    id: 'manhole',
    label: 'Manhole Cover',
    categories: ['Roads & Sidewalks', 'Safety Hazards'],
    keywords: ['manhole', 'manhole cover', 'missing cover', 'open pit'],
    cost: [1800, 5000],
    materials: [
      'Manhole cover & frame',
      'Cement & gravel',
      'Rebar',
      'Safety cones & caution tape',
    ],
  },
  {
    id: 'road-marking',
    label: 'Road Marking / Flooding',
    categories: ['Roads & Sidewalks'],
    keywords: ['flood', 'flooded', 'baha', 'road marking', 'paint marking', 'zebra', 'speed hump', 'hump'],
    cost: [900, 4500],
    materials: [
      'Traffic paint & thinner',
      'Paint roller & stencil',
      'Reflective road studs',
      'Sandbags (for flooding)',
      'Warning signs',
    ],
  },

  // ---------- Sanitation & Waste ----------
  {
    id: 'garbage',
    label: 'Garbage Collection / Dumping',
    categories: ['Sanitation & Waste'],
    keywords: ['garbage', 'trash', 'basura', 'dumping', 'collection', 'waste', 'litter'],
    cost: [600, 2500],
    materials: [
      'Heavy-duty garbage bags',
      'Wheeled bin (if needed)',
      'Gloves & face masks',
      'Disinfectant spray',
      'Hauling service',
    ],
  },
  {
    id: 'trash-bin',
    label: 'Trash Bin',
    categories: ['Sanitation & Waste'],
    keywords: ['trash bin', 'overflowing bin', 'bin', 'segregation', 'waste bin'],
    cost: [400, 1800],
    materials: [
      'Trash bin (50–100 L)',
      'Bin liners',
      'Segregation labels',
      'Gloves',
      'Disinfectant',
    ],
  },
  {
    id: 'pest',
    label: 'Pest / Foul Smell',
    categories: ['Sanitation & Waste', 'Safety Hazards'],
    keywords: ['foul smell', 'smell', 'pest', 'rat', 'rats', 'mosquito', 'dengue', 'lamok', 'daga', 'ipis'],
    cost: [800, 3500],
    materials: [
      'Disinfectant & bleach',
      'Larvicide',
      'Rodent bait stations',
      'Fogging service',
      'PPE (gloves, mask)',
    ],
  },

  // ---------- Safety Hazards ----------
  {
    id: 'excavation',
    label: 'Open Excavation / Barrier',
    categories: ['Safety Hazards'],
    keywords: ['excavation', 'open pit', 'hukay', 'uncovered', 'missing barrier', 'missing safety barrier', 'guard rail', 'barrier'],
    cost: [1200, 5000],
    materials: [
      'Plywood pit cover',
      'Caution tape & cones',
      'Warning signboard',
      'Reflective strips',
      'Lumber for barrier',
    ],
  },
  {
    id: 'fallen-tree',
    label: 'Fallen Tree / Branch',
    categories: ['Safety Hazards', 'Parks & Public Spaces'],
    keywords: ['fallen tree', 'branch', 'tree', 'sangay', 'punong kahoy', 'bungang kahoy'],
    cost: [1000, 4500],
    materials: [
      'Chainsaw fuel & blade',
      'Rope & rigging sling',
      'Gloves & hard hat',
      'Hauling truck (if needed)',
      'Wood chipper service (optional)',
    ],
  },
  {
    id: 'playground',
    label: 'Playground Equipment',
    categories: ['Safety Hazards', 'Parks & Public Spaces'],
    keywords: ['playground', 'slide', 'swing', 'see-saw', 'seesaw', 'play set', 'duyan'],
    cost: [900, 4000],
    materials: [
      'Bolts, nuts & washers',
      'Lumber or steel tube',
      'Welding rods & paint',
      'Safety padding',
      'Sandpaper',
    ],
  },
  {
    id: 'slippery-floor',
    label: 'Slippery / Unsafe Floor',
    categories: ['Safety Hazards'],
    keywords: ['slippery', 'madulas', 'wet floor', 'uneven floor', 'tripping'],
    cost: [500, 2000],
    materials: [
      'Anti-slip mat or coating',
      'Degreaser',
      'Mop & bucket',
      'Caution sign',
    ],
  },

  // ---------- Parks & Public Spaces ----------
  {
    id: 'bench',
    label: 'Bench / Table',
    categories: ['Parks & Public Spaces'],
    keywords: ['bench', 'upuan', 'table', 'mesa', 'bleacher'],
    cost: [900, 3200],
    materials: [
      'Hardwood planks',
      'Carriage bolts & screws',
      'Wood preservative',
      'Paint or varnish',
      'Sandpaper',
    ],
  },
  {
    id: 'fence-gate',
    label: 'Fence / Gate',
    categories: ['Parks & Public Spaces', 'Structural / Building'],
    keywords: ['fence', 'gate', 'bakod', 'grill', 'grille', 'railings'],
    cost: [1200, 4500],
    materials: [
      'GI wire or steel mesh',
      'Steel posts & hinges',
      'Padlock & latch',
      'Welding rods',
      'Enamel paint',
    ],
  },
  {
    id: 'graffiti',
    label: 'Vandalism / Graffiti',
    categories: ['Parks & Public Spaces', 'Other'],
    keywords: ['graffiti', 'vandalism', 'vandal', 'spray paint', 'defaced'],
    cost: [500, 2200],
    materials: [
      'Paint remover or thinner',
      'Wall paint & primer',
      'Brush & roller',
      'Sandpaper',
      'Masking tape & drop sheet',
    ],
  },
  {
    id: 'grounds',
    label: 'Overgrown Plants / Grass',
    categories: ['Parks & Public Spaces', 'Sanitation & Waste'],
    keywords: ['overgrown', 'grass', 'plants', 'damo', 'trim', 'pruning', 'bushes'],
    cost: [500, 2000],
    materials: [
      'Grass cutter fuel & blade',
      'Pruning shears',
      'Rake & sacks',
      'Gloves',
      'Spot herbicide',
    ],
  },
  {
    id: 'fountain',
    label: 'Fountain / Water Feature',
    categories: ['Parks & Public Spaces'],
    keywords: ['fountain', 'water feature', 'pump'],
    cost: [1500, 5500],
    materials: [
      'Water pump',
      'PVC fittings & sealant',
      'Chlorine tablets',
      'Filter cartridge',
      'Electrical tape',
    ],
  },

  // ---------- Other ----------
  {
    id: 'noise',
    label: 'Noise Complaint',
    categories: ['Other'],
    keywords: ['noise', 'ingay', 'videoke', 'karaoke', 'loud'],
    cost: [300, 1200],
    materials: [
      'Sound level meter (rental)',
      'Notice board & printing',
      'Copies of the ordinance',
    ],
  },
  {
    id: 'stray-animals',
    label: 'Stray Animals',
    categories: ['Other'],
    keywords: ['stray', 'stray dog', 'stray cat', 'dog', 'cat', 'aso', 'pusa', 'animal'],
    cost: [300, 1500],
    materials: [
      'Animal catch net',
      'Cage or trap',
      'Gloves',
      'Animal feed',
      'Coordination with the city pound',
    ],
  },
  {
    id: 'abandoned-vehicle',
    label: 'Abandoned Vehicle',
    categories: ['Other'],
    keywords: ['abandoned vehicle', 'junk car', 'sirang sasakyan', 'abandoned'],
    cost: [500, 2000],
    materials: [
      'Towing service',
      'Warning tape & cones',
      'Notice stickers',
    ],
  },
];

// Used when the issue words match no rule, per category.
const CATEGORY_DEFAULTS = {
  Plumbing: {
    label: 'General Plumbing Repair',
    cost: [700, 2500],
    materials: ['PVC pipe & fittings', 'Teflon tape', 'Faucet washer set', 'Silicone sealant', 'Basic hand tools'],
  },
  Electrical: {
    label: 'General Electrical Repair',
    cost: [800, 3000],
    materials: ['THHN electrical wire', 'Electrical tape', 'Outlet or switch', 'Wire connectors', 'Basic hand tools'],
  },
  'Structural / Building': {
    label: 'General Building Repair',
    cost: [1000, 4000],
    materials: ['Cement & sand', 'Lumber', 'Screws & nails', 'Sealant', 'Latex paint'],
  },
  'Roads & Sidewalks': {
    label: 'General Road / Sidewalk Repair',
    cost: [1200, 4500],
    materials: ['Asphalt patch or concrete mix', 'Sand & gravel', 'Warning cones', 'Shovel & rake', 'Curing sheet'],
  },
  'Sanitation & Waste': {
    label: 'General Sanitation Work',
    cost: [600, 2500],
    materials: ['Garbage bags', 'Gloves & masks', 'Disinfectant', 'Broom & shovel', 'Hauling service'],
  },
  'Safety Hazards': {
    label: 'General Safety Correction',
    cost: [800, 3000],
    materials: ['Safety cones', 'Caution tape', 'Warning signs', 'Lumber for barricade', 'Gloves & hard hat'],
  },
  'Parks & Public Spaces': {
    label: 'General Park Maintenance',
    cost: [600, 2500],
    materials: ['Paint & brush', 'Wood screws & bolts', 'Sandpaper', 'Garden tools', 'Trash bags'],
  },
  Other: {
    label: 'General Maintenance Work',
    cost: [500, 2500],
    materials: ['Fasteners & sealant', 'Cleaning supplies', 'Paint & brush', 'Gloves', 'Basic hand tools'],
  },
};

const GENERAL_DEFAULT = CATEGORY_DEFAULTS.Other;

function normalizeText(value) {
  return String(value || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Short keywords use word edges, so "tap" does not match "update". */
function hasKeyword(text, keyword) {
  if (!text || !keyword) return false;
  if (keyword.length <= 4) {
    return new RegExp(`(^|[^a-z0-9])${keyword}([^a-z0-9]|$)`, 'i').test(text);
  }
  return text.includes(keyword);
}

function categoryNameOf(category) {
  if (!category) return '';
  const raw = typeof category === 'string' ? category : category.name;
  const match = CATEGORY_NAMES.find((name) => name.toLowerCase() === normalizeText(raw));
  return match || (raw ? String(raw).trim() : '');
}

/** Rounds to the nearest ₱50 below ₱1,000, and to the nearest ₱100 above it. */
function roundCost(value) {
  const step = value < 1000 ? 50 : 100;
  return Math.max(step, Math.round(value / step) * step);
}

function pickRule(text, categoryName) {
  let best = null;
  let bestScore = 0;
  for (const rule of RULES) {
    const hits = rule.keywords.reduce((n, kw) => n + (hasKeyword(text, kw) ? 1 : 0), 0);
    if (!hits) continue;
    const score = hits * 3 + (rule.categories.includes(categoryName) ? 4 : 0);
    if (score > bestScore) {
      best = rule;
      bestScore = score;
    }
  }
  return best;
}

/**
 * Builds the estimate shown in the report form and stored on the report.
 *
 * @param {object}   input
 * @param {string|object} input.category  Category name (`'Electrical'`) or a category row.
 * @param {string}   input.title          Preset issue chip or custom issue text.
 * @param {string}   input.priority       Low | Medium | High | Critical.
 */
export function estimateRepair({ category, title = '', priority = 'Medium' } = {}) {
  const categoryName = categoryNameOf(category);
  const factor = PRIORITY_FACTORS[priority] ?? 1;
  const rule = pickRule(normalizeText(title), categoryName);
  const fallback = CATEGORY_DEFAULTS[categoryName] || GENERAL_DEFAULT;

  const basisCategory = rule
    ? rule.categories.includes(categoryName) ? categoryName : rule.categories[0]
    : categoryName || 'Other';
  const label = rule?.label || fallback.label;

  const baseMin = (rule?.cost || fallback.cost)[0];
  const baseMax = (rule?.cost || fallback.cost)[1];
  const min = roundCost(baseMin * factor);
  let max = roundCost(baseMax * factor);
  if (max <= min) max = min + 50;

  const baseMaterials = rule?.materials || fallback.materials;
  const materials = [...baseMaterials];
  // A small priority extra: bigger or more urgent jobs need safety kit.
  if (priority === 'Critical' || priority === 'High') {
    const hasSafetyGear = materials.some((m) => /safety cone|caution tape|cone/i.test(m));
    if (!hasSafetyGear) materials.push('Safety cones & caution tape');
  }

  const safePriority = PRIORITY_FACTORS[priority] ? priority : 'Medium';

  return {
    category: basisCategory,
    ruleId: rule?.id || 'default',
    ruleLabel: label,
    priority: safePriority,
    min,
    max,
    costLabel: formatRange(min, max),
    materials,
    materialsText: serializeMaterials(materials),
    basis: `Based on ${basisCategory} • ${label} & ${safePriority} priority`,
    disclaimer: ESTIMATOR_DISCLAIMER,
  };
}
