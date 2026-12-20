export type PlyThickness = 12 | 15;
export type GateStyle = 'fixed' | 'hinged';
export type SheetTheme = 'white' | 'cyanotype';

export interface BoothConfig {
  depthMm: number; // 250 - 300 mm per client spec
  primaryPlyMm: PlyThickness; // 12 mm default lite plywood
  gateStyle: GateStyle; // fixed side wing or hinged swing gate
}

export const DEFAULT_CONFIG: BoothConfig = {
  depthMm: 300,
  primaryPlyMm: 12,
  gateStyle: 'hinged',
};

export interface PartSpec {
  id: string;
  balloon: number;
  name: string;
  category: 'Structure' | 'Puppet Stage' | 'Signage' | 'Gates & Base' | 'Props & Zones';
  qty: number;
  widthMm: number;
  heightMm: number;
  thicknessMm: number;
  material: string;
  cncOp: string;
  finish: string;
  notes: string;
}

export interface HardwareItem {
  id: string;
  item: string;
  spec: string;
  qty: string;
  supplierNote: string;
}

export interface NestedPartPlacement {
  partId: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  shape: 'rect' | 'backdrop' | 'archSign' | 'circle' | 'trianglePair' | 'hiveRing' | 'windowArch' | 'letters' | 'ovalSign';
  op: 'Profile Cut' | 'V-Groove + Profile' | 'Pocket + Profile' | 'Etch + Profile';
  grain: 'Vertical' | 'Horizontal';
}

export interface CncSheetLayout {
  sheetNo: string;
  title: string;
  thicknessMm: number;
  materialName: string;
  sheetW: number;
  sheetH: number;
  kerfMm: number;
  placements: NestedPartPlacement[];
  utilizationPct: number;
}

// Exact Engineering Datums matching the client's updated reference design
// Floor Y=0, Left edge X=0, Center X=500, Right edge X=1000
export const DATUMS = {
  OVERALL_W: 1000,
  OVERALL_H: 1800,
  CENTER_X: 500,
  BACKDROP_W: 680, // Centered honey-oak vertical panel (X = 160..840 mm); outer edges stay open behind flora
  BACKDROP_X1: 160,
  BACKDROP_X2: 840,
  GATE_H: 400, // Client spec: 400 mm Gate Peak Height
  WINDOW_W: 370, // Client spec: 370 mm Window Width
  WINDOW_H: 240, // Client spec: 240 mm Window Height
  SILL_TOP_Y: 840, // Ergonomic puppet sill top (840 mm from floor)
  SILL_THICK: 28,
  WINDOW_CROWN_Y: 1080, // 840 + 240 = 1080 mm exact
  WINDOW_JAMB_TOP_Y: 895, // 55 mm straight jamb + R185 semicircle = 240 mm height
  WINDOW_ARCH_R: 185, // 370 / 2 = 185 mm exact
  BACKDROP_EDGE_Y: 1665, // Arched top side edge height under BEE GARDEN banner
  BACKDROP_TOP_Y: 1790, // Backdrop top crown tucked cleanly behind sign
  BACKDROP_ARCH_R: 525, // Exact arc radius giving 125 mm rise over 680 mm span (1665 -> 1790 mm)
  SHEET_W: 1220,
  SHEET_H: 2440,
  LITE_PLY_DENSITY_KG_M3: 420,
};

export function getPartsList(config: BoothConfig): PartSpec[] {
  const t1 = config.primaryPlyMm;
  const gateWingDepth = config.depthMm - 2 * t1 - 24;

  return [
    {
      id: 'P-01',
      balloon: 1,
      name: 'Base Floor Plinth Deck & Front Threshold Beam',
      category: 'Gates & Base',
      qty: 1,
      widthMm: 1000,
      heightMm: config.depthMm,
      thicknessMm: t1,
      material: `${t1}mm Lite Plywood + 34×22mm Front Rail`,
      cncOp: 'Profile Cut + R10 Corners + Front Threshold Rail',
      finish: 'Warm Honey Oak Stain + Satin Sealer',
      notes: `Full 1000 × ${config.depthMm} mm footing deck with raised front wooden beam spanning straight between gate posts.`,
    },
    {
      id: 'P-02',
      balloon: 2,
      name: 'Central Arched Backdrop Panel',
      category: 'Structure',
      qty: 1,
      widthMm: DATUMS.BACKDROP_W,
      heightMm: 1788,
      thicknessMm: t1,
      material: `${t1}mm Lite Plywood`,
      cncOp: 'Profile Cut + 370×240 Arch Window Cutout + Vertical Grain Prep',
      finish: 'Warm Honey Oak Stain + Matte Clearcoat',
      notes: 'Centered 680 mm wide honey-oak panel (X=160–840 mm) leaving left/right sides open behind floral zones as pictured.',
    },
    {
      id: 'P-03',
      balloon: 3,
      name: 'Clean Straight Puppet Sill Bar',
      category: 'Puppet Stage',
      qty: 1,
      widthMm: 460,
      heightMm: 95,
      thicknessMm: 28,
      material: `2× ${t1}mm Laminated Lite-Ply + 4mm Cap`,
      cncOp: 'Straight Rectangular Bar + 2× Silver Bolt Counterbores',
      finish: 'Warm Honey Oak Stain + Satin Clearcoat',
      notes: 'Top datum at Y=840 mm; clean straight beam with 2 silver dome bolts centered directly over corbels.',
    },
    {
      id: 'P-04',
      balloon: 4,
      name: 'Tapered Sill Support Corbels (L & R)',
      category: 'Puppet Stage',
      qty: 2,
      widthMm: 72,
      heightMm: 108,
      thicknessMm: 2 * t1,
      material: `2× ${t1}mm Laminated Lite-Ply`,
      cncOp: 'Curved Tapered Corbel Profile',
      finish: 'Warm Honey Oak Stain',
      notes: 'Mounted at X=348 mm and X=652 mm (500 ± 152 mm) directly beneath the 2 silver sill bolts with rounded lower tips.',
    },
    {
      id: 'P-05',
      balloon: 5,
      name: 'Beehive Stacked Skep Dome (9 Tiers)',
      category: 'Puppet Stage',
      qty: 9,
      widthMm: 610,
      heightMm: 590,
      thicknessMm: 2 * t1,
      material: `${t1}mm Core + ${t1}mm Bullnose Shaped Lite-Ply`,
      cncOp: '4× Upper Arched Tiers + 5× Side Flanking Horizontal Pairs + R12 Roundover',
      finish: 'Deep Golden Honey Yellow Satin Enamel (#EDB109 / #D98F06)',
      notes: 'Spans Y=840–1430 mm (max width 610 mm): 4 deeply curved arched coils above window crown + 5 flanking horizontal coil pairs.',
    },
    {
      id: 'P-06',
      balloon: 6,
      name: 'Window Arch Reveal Frame (Bolt-Mounted)',
      category: 'Puppet Stage',
      qty: 1,
      widthMm: 426,
      heightMm: 268,
      thicknessMm: 9,
      material: '9mm Lite Plywood + Kerf Liner',
      cncOp: 'Arch Frame Profile Cut + 7× Bolt Holes (370×240mm Clear)',
      finish: 'Warm Honey Oak Stain + 7 Silver Carriage Bolts & Arch Rivets',
      notes: 'Frames the exact 370×240 mm puppet opening with 7 M6 silver dome bolts and small decorative silver rivets along the upper arch rim.',
    },
    {
      id: 'P-07',
      balloon: 7,
      name: 'Curved "BEE GARDEN" Arch Signboard',
      category: 'Signage',
      qty: 1,
      widthMm: 860,
      heightMm: 245,
      thicknessMm: 9,
      material: '9mm Lite Plywood',
      cncOp: 'Clean Curved Arch Banner + 4× Corner Bolt Holes',
      finish: 'Deep Golden Honey Yellow (#BF8007) + 4 Silver Bolts',
      notes: 'Pure curved arch header (Y=1555–1800 mm, crowning flush at OVERALL_H=1800 mm) mounted with 4 visible silver corner bolts.',
    },
    {
      id: 'P-07L',
      balloon: 8,
      name: '"BEE GARDEN" Raised Curved Letters',
      category: 'Signage',
      qty: 1,
      widthMm: 660,
      heightMm: 96,
      thicknessMm: 6,
      material: '6mm Lite Plywood',
      cncOp: '3mm Endmill Profile Cut (10 Block Letters)',
      finish: 'Matte/Satin Black Enamel (#121212)',
      notes: 'Bold enlarged 3D raised lettering curved concentrically along P-07 arch centerline.',
    },
    {
      id: 'P-08',
      balloon: 9,
      name: 'Signboard Stand-Off Spacer Blocks',
      category: 'Signage',
      qty: 4,
      widthMm: 46,
      heightMm: 46,
      thicknessMm: t1,
      material: `${t1}mm Lite Plywood`,
      cncOp: 'Circular / Square Spacer Cut + Through-Bolt Hole',
      finish: 'Concealed / Clear Sealer',
      notes: 'Aligned behind the 4 visible silver mounting bolts on P-07.',
    },
    {
      id: 'P-10',
      balloon: 10,
      name: 'Front 3-Picket Gate Wings & Hinge Posts (L & R)',
      category: 'Gates & Base',
      qty: 2,
      widthMm: gateWingDepth,
      heightMm: 400,
      thicknessMm: 21,
      material: `${t1}mm Backer + 9mm Pointed Pickets + 36×36mm Posts`,
      cncOp: '3× Pointed Pickets + Bottom Rail + Knob & Corner Bolt Holes',
      finish: 'Warm Honey Oak Stain + Dark Hinges & Black Knobs',
      notes: `Exact 400 mm peak height × ${gateWingDepth} mm leaf; 2 vertical dark strap hinges on each post + Ø38 mm black knobs + 1 silver corner bolt.`,
    },
    {
      id: 'P-11',
      balloon: 11,
      name: 'Rear Vertical Framing Stiles (L & R)',
      category: 'Structure',
      qty: 2,
      widthMm: 60,
      heightMm: 1620,
      thicknessMm: t1,
      material: `${t1}mm Lite Plywood`,
      cncOp: 'Rip Cut + Counterbore Screw Grid @ 250mm',
      finish: 'Clear Sealer',
      notes: 'Positioned at X=160–220 mm and X=780–840 mm (Y=12–1620 mm) behind P-02 leaving clear 560 mm center puppeteer bay.',
    },
    {
      id: 'P-12',
      balloon: 12,
      name: 'Rear Stability Corner Gussets (L & R)',
      category: 'Structure',
      qty: 2,
      widthMm: config.depthMm - 30,
      heightMm: 540,
      thicknessMm: t1,
      material: `${t1}mm Lite Plywood`,
      cncOp: 'Right-Triangle Profile + Lightening Cutout',
      finish: 'Clear Sealer',
      notes: `Concealed behind base garden & gates strictly inside ${config.depthMm} mm overall depth envelope (Y=12–552 mm).`,
    },
    {
      id: 'P-13',
      balloon: 13,
      name: 'Upper & Lower Rear Cross Battens',
      category: 'Structure',
      qty: 2,
      widthMm: 560,
      heightMm: 75,
      thicknessMm: t1,
      material: `${t1}mm Lite Plywood`,
      cncOp: 'Rect Profile Cut',
      finish: 'Clear Sealer',
      notes: 'Spans 560 mm between P-11 stiles at Y=280–355 mm (center 318) and Y=1480–1555 mm (center 1518) — 1125 mm clear opening.',
    },
    {
      id: 'P-14',
      balloon: 14,
      name: 'Rear Puppeteer Stage Shroud & Split Curtain',
      category: 'Puppet Stage',
      qty: 1,
      widthMm: 420,
      heightMm: 270,
      thicknessMm: t1,
      material: `${t1}mm Lite Plywood + Blackout Split Curtain`,
      cncOp: 'Arch Frame + Hook/Loop Strip Channel',
      finish: 'Matte Black Interior',
      notes: 'Keeps puppeteer hidden behind the 370×240 mm stage while allowing comfortable arm entry.',
    },
    {
      id: 'P-18',
      balloon: 15,
      name: 'Hollow Bark-Textured Log Tunnel (Left Prop)',
      category: 'Props & Zones',
      qty: 1,
      widthMm: 210,
      heightMm: 220,
      thicknessMm: 12,
      material: 'Kerf-Bent 9mm Lite-Ply Shell + Bark Veneer',
      cncOp: 'Kerf-Bend Tube + Brick-Stave Inner Liner',
      finish: 'Textured Natural Brown Bark Exterior / Warm Stave Interior',
      notes: 'Key structural floor prop positioned on the left rear corner behind the stump sign, angled slightly forward.',
    },
    {
      id: 'P-19',
      balloon: 16,
      name: '"Stop Smell and Notice" Stump Sign Plaque',
      category: 'Props & Zones',
      qty: 1,
      widthMm: 215,
      heightMm: 275,
      thicknessMm: 18,
      material: '9mm Bark-Edge Face + 9mm Backer Core',
      cncOp: 'Organic Oval Slice Profile + Engraved/Painted Text & Sprout',
      finish: 'Natural Pale Wood Face + Forest Green Text & Bark Edge',
      notes: 'Stands vertically behind left gate in front of log tunnel; reads "Stop / Smell / and Notice" with 2-leaf green sprout.',
    },
  ];
}

export function getHardwareList(config: BoothConfig): HardwareItem[] {
  return [
    {
      id: 'H-01',
      item: 'Turned Matte Black Gate Knobs (Both Sides)',
      spec: 'Ø38 mm × 32 mm projection, M4 through-bolt',
      qty: '4 pcs (2 pairs)',
      supplierNote: 'Mounted on center picket of L & R 400 mm gates at Y=210 mm',
    },
    {
      id: 'H-02',
      item: config.gateStyle === 'hinged' ? 'Dark/Black Vertical Strap Hinges' : 'Heavy-Duty L-Angle Brackets',
      spec: config.gateStyle === 'hinged' ? '75 × 22 mm matte black butt/strap hinges (2 screws ea.)' : '40 × 40 × 20 mm steel L-brackets',
      qty: config.gateStyle === 'hinged' ? '4 hinges (2 per side)' : '6 brackets',
      supplierNote: 'Visible dark hinges on front outer faces of L & R corner posts matching photo',
    },
    {
      id: 'H-03',
      item: 'Silver Dome-Head Carriage Bolts (Accent Hardware)',
      spec: 'M6 × 25 mm stainless dome bolts (sign, arch, sill & gates)',
      qty: '15 pcs',
      supplierNote: '4 on P-07 sign, 7 on P-06 arch rim, 2 on P-03 sill bar, 2 on P-10 lower gate corners',
    },
    {
      id: 'H-04',
      item: 'Pocket Screws, Wood Screws & Beech Dowels',
      spec: 'Ø4.0 × 25/30 mm countersunk + Ø8 × 35 mm dowels + PVA D3 glue',
      qty: '65 screws + 32 dowels',
      supplierNote: 'Pre-drill 2.5 mm pilot holes in lite plywood; dowels align 9-tier beehive coils',
    },
    {
      id: 'H-05',
      item: 'Non-Slip Base Pads & Rear Stabilizer Cleats',
      spec: '4× EPDM rubber pads + 2× optional floor/sandbag tabs',
      qty: '1 set',
      supplierNote: `Keeps freestanding unit stable within ${config.depthMm} mm footprint depth`,
    },
    {
      id: 'H-06',
      item: 'Puppeteer Blackout Split Curtain',
      spec: '440 × 360 mm matte black cotton twill + hook/loop tape',
      qty: '1 set',
      supplierNote: 'Conceals puppeteer behind 370 × 240 mm opening',
    },
    {
      id: 'H-07',
      item: 'Dressing Zones Kit (Client / Florist Placed)',
      spec: 'Position zones marked on CAD & 3D (sunflowers, cosmos, daisies, bottlebrush, shrubs, 4 stepping discs, pebbles & bugs)',
      qty: 'Layout only',
      supplierNote: 'Minor dressing items excluded from structural cut list per client request — mounting centers provided on A-101',
    },
  ];
}

export function getCncSheets(config: BoothConfig): CncSheetLayout[] {
  const t1 = config.primaryPlyMm;
  const gateW = config.depthMm - 2 * t1 - 24;
  const gussetW = config.depthMm - 30;

  const sheet1A: NestedPartPlacement[] = [
    { partId: 'P-02', label: 'P-02 Central Backdrop (680×1788)', x: 20, y: 20, w: 680, h: 1788, shape: 'backdrop', op: 'Profile Cut', grain: 'Vertical' },
    { partId: 'P-01', label: `P-01 Base Plinth (1000×${config.depthMm})`, x: 20, y: 1830, w: 1000, h: config.depthMm, shape: 'rect', op: 'Pocket + Profile', grain: 'Horizontal' },
    { partId: 'P-13A', label: 'P-13A Upper Cross Rail (560×75)', x: 20, y: 2150, w: 560, h: 75, shape: 'rect', op: 'Profile Cut', grain: 'Horizontal' },
    { partId: 'P-13B', label: 'P-13B Lower Tie Rail (560×75)', x: 20, y: 2245, w: 560, h: 75, shape: 'rect', op: 'Profile Cut', grain: 'Horizontal' },
    { partId: 'P-03', label: 'P-03 Sill Bar (460×95)', x: 600, y: 2150, w: 460, h: 95, shape: 'rect', op: 'Profile Cut', grain: 'Horizontal' },
    { partId: 'P-14C', label: 'P-14 Stage Shroud Top (410×100)', x: 600, y: 2265, w: 410, h: 100, shape: 'rect', op: 'Pocket + Profile', grain: 'Horizontal' },
    { partId: 'P-11L', label: 'P-11L Rear Stile (60×1620)', x: 725, y: 20, w: 60, h: 1620, shape: 'rect', op: 'Profile Cut', grain: 'Vertical' },
    { partId: 'P-11R', label: 'P-11R Rear Stile (60×1620)', x: 805, y: 20, w: 60, h: 1620, shape: 'rect', op: 'Profile Cut', grain: 'Vertical' },
    { partId: 'P-12', label: `P-12 Gusset Pair (${gussetW}×540)`, x: 890, y: 20, w: gussetW + 20, h: 560, shape: 'trianglePair', op: 'Profile Cut', grain: 'Vertical' },
    { partId: 'P-18', label: 'P-18 Log Tunnel Kerf Panel (660×220)', x: 890, y: 610, w: 220, h: 660, shape: 'rect', op: 'V-Groove + Profile', grain: 'Vertical' },
    { partId: 'P-04L', label: 'P-04L Corbel', x: 890, y: 1295, w: 72, h: 108, shape: 'rect', op: 'Profile Cut', grain: 'Vertical' },
    { partId: 'P-04R', label: 'P-04R Corbel', x: 985, y: 1295, w: 72, h: 108, shape: 'rect', op: 'Profile Cut', grain: 'Vertical' },
    { partId: 'P-14L', label: 'P-14L Cheek', x: 890, y: 1425, w: 120, h: 140, shape: 'rect', op: 'Profile Cut', grain: 'Vertical' },
    { partId: 'P-14R', label: 'P-14R Cheek', x: 1030, y: 1425, w: 120, h: 140, shape: 'rect', op: 'Profile Cut', grain: 'Vertical' },
    { partId: 'P-08', label: 'P-08 Spacers (×4)', x: 890, y: 1585, w: 120, h: 120, shape: 'rect', op: 'Profile Cut', grain: 'Vertical' },
  ];

  const sheet1B: NestedPartPlacement[] = [
    { partId: 'P-10L', label: `P-10L Gate Frame (${gateW}×385)`, x: 20, y: 20, w: gateW, h: 385, shape: 'rect', op: 'Profile Cut', grain: 'Vertical' },
    { partId: 'P-10R', label: `P-10R Gate Frame (${gateW}×385)`, x: 20 + gateW + 25, y: 20, w: gateW, h: 385, shape: 'rect', op: 'Profile Cut', grain: 'Vertical' },
    { partId: 'P-05A', label: 'P-05 Beehive Core Tiers (9 Tiers)', x: 20, y: 440, w: 610, h: 590, shape: 'hiveRing', op: 'Profile Cut', grain: 'Horizontal' },
    { partId: 'P-19B', label: 'P-19 Stump Plaque Core (215×275)', x: 660, y: 20, w: 215, h: 275, shape: 'ovalSign', op: 'Profile Cut', grain: 'Vertical' },
  ];

  const sheet2: NestedPartPlacement[] = [
    { partId: 'P-07', label: 'P-07 "BEE GARDEN" Arch Header (860×245)', x: 20, y: 20, w: 860, h: 245, shape: 'archSign', op: 'Etch + Profile', grain: 'Horizontal' },
    { partId: 'P-06', label: 'P-06 Window Reveal Collar (426×268)', x: 20, y: 290, w: 426, h: 268, shape: 'windowArch', op: 'Profile Cut', grain: 'Horizontal' },
    { partId: 'P-19', label: 'P-19 "Stop Smell & Notice" Face (215×275)', x: 470, y: 290, w: 215, h: 275, shape: 'ovalSign', op: 'Etch + Profile', grain: 'Vertical' },
    { partId: 'P-05F', label: 'P-05 Beehive Bullnose Tiers (×9)', x: 20, y: 585, w: 610, h: 575, shape: 'hiveRing', op: 'Profile Cut', grain: 'Horizontal' },
    { partId: 'P-10P1', label: 'P-10 Pickets 1–3 (78×390 ×3)', x: 20, y: 1185, w: 260, h: 395, shape: 'rect', op: 'Profile Cut', grain: 'Vertical' },
    { partId: 'P-10P2', label: 'P-10 Pickets 4–6 (78×390 ×3)', x: 300, y: 1185, w: 260, h: 395, shape: 'rect', op: 'Profile Cut', grain: 'Vertical' },
    { partId: 'P-10R1', label: 'P-10 Gate Rails & Corner Posts', x: 580, y: 1185, w: 320, h: 280, shape: 'rect', op: 'Profile Cut', grain: 'Horizontal' },
  ];

  const sheet3: NestedPartPlacement[] = [
    { partId: 'P-07L', label: 'P-07L "BEE GARDEN" 6mm Letters', x: 20, y: 20, w: 680, h: 130, shape: 'letters', op: 'Profile Cut', grain: 'Horizontal' },
    { partId: 'P-03C', label: 'P-03 Sill Front Cap (460×28)', x: 20, y: 175, w: 460, h: 50, shape: 'rect', op: 'Profile Cut', grain: 'Horizontal' },
    { partId: 'P-01S', label: 'Stepping Discs Templates (Ø165 ×4)', x: 20, y: 260, w: 165, h: 165, shape: 'circle', op: 'Profile Cut', grain: 'Horizontal' },
    { partId: 'P-01S2', label: 'Stepping Disc Template #2', x: 205, y: 260, w: 165, h: 165, shape: 'circle', op: 'Profile Cut', grain: 'Horizontal' },
    { partId: 'P-01S3', label: 'Stepping Disc Template #3', x: 390, y: 260, w: 165, h: 165, shape: 'circle', op: 'Profile Cut', grain: 'Horizontal' },
    { partId: 'P-01S4', label: 'Stepping Disc Template #4', x: 575, y: 260, w: 165, h: 165, shape: 'circle', op: 'Profile Cut', grain: 'Horizontal' },
  ];

  const calcUtil = (items: NestedPartPlacement[]) => {
    const area = items.reduce((acc, item) => acc + item.w * item.h * 0.85, 0);
    return Math.min(95, Math.round((area / (1220 * 2440)) * 100));
  };

  return [
    {
      sheetNo: 'SHT-01A',
      title: `Sheet 1A — ${t1}mm Lite Plywood (Central Backdrop, Plinth & Log)`,
      thicknessMm: t1,
      materialName: `${t1}mm Poplar/Falcata Lite-Ply (1220×2440mm)`,
      sheetW: 1220,
      sheetH: 2440,
      kerfMm: 3.2,
      placements: sheet1A,
      utilizationPct: calcUtil(sheet1A),
    },
    {
      sheetNo: 'SHT-01B',
      title: `Sheet 1B — ${t1}mm Lite Plywood (Gates, Hive Core & Stump Core)`,
      thicknessMm: t1,
      materialName: `${t1}mm Poplar/Falcata Lite-Ply (1220×2440mm)`,
      sheetW: 1220,
      sheetH: 2440,
      kerfMm: 3.2,
      placements: sheet1B,
      utilizationPct: calcUtil(sheet1B),
    },
    {
      sheetNo: 'SHT-02',
      title: 'Sheet 2 — 9mm Lite Plywood (Signage, Pickets, Stump & Hive Relief)',
      thicknessMm: 9,
      materialName: '9mm Poplar/Falcata Lite-Ply (1220×2440mm)',
      sheetW: 1220,
      sheetH: 2440,
      kerfMm: 3.2,
      placements: sheet2,
      utilizationPct: calcUtil(sheet2),
    },
    {
      sheetNo: 'SHT-03',
      title: 'Sheet 3 — 6mm Lite Plywood (Raised Letters & Floor Disc Guides)',
      thicknessMm: 6,
      materialName: '6mm Poplar/Falcata Lite-Ply (1220×2440mm)',
      sheetW: 1220,
      sheetH: 2440,
      kerfMm: 3.0,
      placements: sheet3,
      utilizationPct: calcUtil(sheet3),
    },
  ];
}

export function estimateBoothWeightKg(config: BoothConfig): {
  woodKg: number;
  hardwareAndPropsKg: number;
  totalKg: number;
} {
  const parts = getPartsList(config);
  const density = DATUMS.LITE_PLY_DENSITY_KG_M3;
  const volumeM3 = parts.reduce((sum, part) => {
    const fill =
      part.id === 'P-02'
        ? 0.9
        : part.id === 'P-05'
          ? 0.34
          : part.id === 'P-07' || part.id === 'P-07L'
            ? 0.45
            : part.id === 'P-12'
              ? 0.5
              : part.id === 'P-18'
                ? 0.4
                : 0.9;
    const v = (part.widthMm / 1000) * (part.heightMm / 1000) * (part.thicknessMm / 1000) * part.qty * fill;
    return sum + v;
  }, 0);
  const woodKg = Math.round(volumeM3 * density * 10) / 10;
  const hardwareAndPropsKg = 2.8;
  return {
    woodKg,
    hardwareAndPropsKg,
    totalKg: Math.round((woodKg + hardwareAndPropsKg) * 10) / 10,
  };
}
