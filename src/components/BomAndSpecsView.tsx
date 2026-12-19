import React, { useState } from 'react';
import { Download, Printer, FileSpreadsheet, CheckSquare } from 'lucide-react';
import { BoothConfig, estimateBoothWeightKg, getCncSheets, getHardwareList, getPartsList } from '../cad/spec';
import { generateBomCsv, generateBoothDxf, triggerFileDownload } from '../cad/dxfExporter';

interface BomAndSpecsViewProps {
  config: BoothConfig;
  initialSection?: 'bom' | 'build';
  onJumpToSheet: (sheet: 'A-101' | 'A-102' | 'A-103' | 'A-104', partId?: string) => void;
}

export const BomAndSpecsView: React.FC<BomAndSpecsViewProps> = ({ config, initialSection = 'bom', onJumpToSheet }) => {
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const parts = getPartsList(config);
  const hardware = getHardwareList(config);
  const sheets = getCncSheets(config);
  const weights = estimateBoothWeightKg(config);

  const categories = ['All', 'Structure', 'Puppet Stage', 'Signage', 'Gates & Base', 'Props & Zones'];
  const filteredParts = categoryFilter === 'All' ? parts : parts.filter((p) => p.category === categoryFilter);

  const assemblySteps = [
    {
      step: 1,
      phase: 'CNC Cutting & Kerf-Bend Prep',
      detail: `Cut Sheets 1A, 1B (${config.primaryPlyMm}mm Lite-Ply), Sheet 2 (9mm), and Sheet 3 (6mm) using Ø3.2mm compression bit. Run parallel kerf-bend relief grooves on P-18 log tunnel wrap before bending into cylinder.`,
      partsRef: 'P-01 to P-19',
      tools: 'CNC Router · Ø3.2mm Bit · Kerf Grooving Pass',
    },
    {
      step: 2,
      phase: 'Sanding, Staining & Finish',
      detail: 'Sand all routed edges (180–240 grit), stain P-01/P-02/P-03/P-04/P-06/P-10 warm honey oak, paint P-05 9-tier beehive coils buttercup yellow, coat P-07 golden blonde with forest green letters, and finish P-18 bark & P-19 stump plaque.',
      partsRef: 'All Wood Parts',
      tools: '180/240 Grit · Honey Oak Stain · Yellow & Green Enamel',
    },
    {
      step: 3,
      phase: 'Rear Frame Behind 680mm Backdrop',
      detail: 'Bond and screw P-11L/R vertical stiles (at X=160 & X=780mm), P-13A upper rail (Y=1520mm), and P-13B lower rail (Y=320mm) to rear of P-02. Keep center 560mm puppeteer bay clear between Y=400 and Y=1350mm.',
      partsRef: 'P-02, P-11, P-13',
      tools: 'Ø4.0×25mm Screws · PVA D3 Glue · Square',
    },
    {
      step: 4,
      phase: 'Puppet Stage, 9-Tier Hive & Silver Bolts',
      detail: 'Install P-06 arch reveal with 7 silver dome bolts around the 370×240mm cutout, mount straight P-03 sill bar (2 silver bolts) over P-04 corbels, laminate 4 arched crown + 5 flanking beehive roll pairs, and fit P-14 blackout curtain.',
      partsRef: 'P-03, P-04, P-05, P-06, P-14, H-03',
      tools: 'Ø8×35mm Dowels · Clamps · M6 Carriage Bolts',
    },
    {
      step: 5,
      phase: 'Base Plinth, Front Rail, Gates & Strap Hinges',
      detail: `Attach P-01 plinth (${config.depthMm}mm depth) with raised front threshold beam, bolt P-12 gussets, and hang P-10L/R 400mm 3-picket gates using 2 dark vertical strap hinges per post, Ø38mm black knobs, and 1 lower silver corner bolt.`,
      partsRef: 'P-01, P-10, P-12, H-01, H-02, H-03',
      tools: 'Ø4.0×30mm Screws · 2.5mm Pilot Bit · M4/M6 Drivers',
    },
    {
      step: 6,
      phase: 'BEE GARDEN Sign, Log Tunnel, Stump Sign & Zones',
      detail: 'Mount P-07 curved "BEE GARDEN" arch on P-08 spacers with 4 visible silver corner bolts, secure P-18 hollow log tunnel and P-19 "Stop Smell and Notice" stump plaque on left floor deck, and stage client flora/discs per A-101 markers.',
      partsRef: 'P-07, P-08, P-18, P-19, H-07',
      tools: 'Level · Tape Measure · M6 Bolts',
    },
  ];

  const finishPalette = [
    { name: 'Warm Honey Oak Stain', code: 'Backdrop, Plinth, Sill & Gates', swatch: '#DC8D2E', finish: 'Satin Clear Water-Based Sealer' },
    { name: 'Golden Blonde Signboard', code: 'P-07 BEE GARDEN Arch', swatch: '#F9CF66', finish: 'Matte UV Acrylic Topcoat' },
    { name: 'Buttercup Beehive Yellow', code: 'P-05 9-Tier Skep Dome', swatch: '#FDCF24', finish: 'Satin Child-Safe Enamel' },
    { name: 'Forest Moss Green', code: 'Sign Letters & Sprout Icon', swatch: '#256630', finish: 'Semi-Gloss Enamel (#256630)' },
    { name: 'Natural Bark & Matte Iron', code: 'P-18 Log, Strap Hinges & Knobs', swatch: '#6F4420', finish: 'Bark Texture / Matte Black Hardware' },
  ];

  const qcChecks = [
    { spec: 'Overall Width', target: '1000 mm (100 cm)', tolerance: '± 1.5 mm', verifyOn: 'Sheet A-101' },
    { spec: 'Overall Height', target: '1800 mm (180 cm)', tolerance: '± 1.5 mm', verifyOn: 'Sheet A-101' },
    { spec: 'Central Backdrop Width', target: '680 mm (X = 160–840 mm)', tolerance: '± 1.5 mm', verifyOn: 'Sheet A-101 / A-103' },
    { spec: 'Footprint Depth', target: `${config.depthMm} mm (250–300 mm spec)`, tolerance: '± 2.0 mm', verifyOn: 'Sheet A-102' },
    { spec: 'Puppet Window Aperture', target: '370 mm W × 240 mm H', tolerance: '± 1.0 mm', verifyOn: 'Sheet A-101 / A-102' },
    { spec: 'Front Gate Peak Height', target: '400 mm from floor datum', tolerance: '± 1.5 mm', verifyOn: 'Sheet A-101 / A-102' },
  ];

  const toggleStep = (step: number) => {
    setCheckedSteps((prev) => ({ ...prev, [step]: !prev[step] }));
  };

  const completedCount = assemblySteps.filter((s) => checkedSteps[s.step]).length;

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-8 space-y-10">
      {/* Top Summary & Direct Exports */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-mono-tech text-blue-700 font-semibold">
            {initialSection === 'build'
              ? 'WORKSHOP ASSEMBLY MANUAL · STEP-BY-STEP SEQUENCE · QC CHECKLIST'
              : 'PURCHASING & CNC TAKE-OFF · BILL OF MATERIALS · HARDWARE SCHEDULE'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-slate-900 mt-1 text-balance">
            {initialSection === 'build' ? 'Build Sequence & Workshop Fabrication Guide' : 'Bill of Materials & Hardware Schedule'}
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            {initialSection === 'build'
              ? `Exact assembly order, joinery fasteners, paint finishes, and dimensional quality control checks for the 1000 × 1800 × ${config.depthMm} mm Bee Garden Puppet Booth.`
              : `Complete lite-plywood sheet purchasing take-off, millimeter cut list, and hardware procurement schedule for the 1000 × 1800 × ${config.depthMm} mm Bee Garden Puppet Booth.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => triggerFileDownload(`BeeGarden_1000x1800x${config.depthMm}.dxf`, generateBoothDxf(config), 'application/dxf')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-blue-700 text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Download 1:1 DXF
          </button>
          <button
            type="button"
            onClick={() => triggerFileDownload(`BeeGarden_BOM_${config.depthMm}mm.csv`, generateBomCsv(config), 'text/csv;charset=utf-8')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export CSV Cut List
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            {initialSection === 'build' ? 'Print Build Guide' : 'Print BOM'}
          </button>
        </div>
      </div>

      {/* Key Engineering Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Overall Envelope</div>
          <div className="text-xl font-mono-tech font-bold text-slate-900 mt-1">
            1000 × 1800 × {config.depthMm}
            <span className="text-xs font-normal text-slate-500 ml-1">mm</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">Window 370×240 · Gate 400mm</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Estimated Total Weight</div>
          <div className="text-xl font-mono-tech font-bold text-slate-900 mt-1">
            {weights.totalKg.toFixed(1)}
            <span className="text-xs font-normal text-slate-500 ml-1">kg</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {weights.woodKg} kg lite-ply + {weights.hardwareAndPropsKg} kg props
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">Plywood Sheets (1220×2440)</div>
          <div className="text-xl font-mono-tech font-bold text-slate-900 mt-1">
            {sheets.length}
            <span className="text-xs font-normal text-slate-500 ml-1">sheets</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">2× {config.primaryPlyMm}mm, 1× 9mm, 1× 6mm</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs text-slate-500">{initialSection === 'build' ? 'Assembly Progress' : 'Unique Cut Components'}</div>
          <div className="text-xl font-mono-tech font-bold text-slate-900 mt-1">
            {initialSection === 'build' ? `${completedCount} / ${assemblySteps.length}` : parts.length}
            <span className="text-xs font-normal text-slate-500 ml-1">{initialSection === 'build' ? 'stages' : 'types'}</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {initialSection === 'build' ? 'Click any stage to check off' : `${parts.reduce((acc, p) => acc + p.qty, 0)} total wood pieces`}
          </div>
        </div>
      </div>

      {initialSection === 'bom' ? (
        <>
          {/* BILL OF MATERIALS VIEW: Cut List + Hardware */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-display font-bold text-slate-900">01. CNC Parts Cut List &amp; Material Take-Off</h2>
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      categoryFilter === cat ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-3 font-mono-tech">ID</th>
                      <th className="py-2.5 px-3">Part Description</th>
                      <th className="py-2.5 px-3 text-right font-mono-tech">Qty</th>
                      <th className="py-2.5 px-3 text-right font-mono-tech">L × W × T (mm)</th>
                      <th className="py-2.5 px-3">Material</th>
                      <th className="py-2.5 px-3">CNC Operation</th>
                      <th className="py-2.5 px-3">Finish / Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {filteredParts.map((part) => (
                      <tr key={part.id} className="hover:bg-blue-50/40 transition-colors">
                        <td className="py-2.5 px-3 font-mono-tech font-semibold text-blue-700 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onJumpToSheet('A-101', part.id)}
                            className="hover:underline text-left"
                            title="Locate part on Sheet A-101"
                          >
                            #{part.balloon} · {part.id}
                          </button>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">{part.name}</div>
                          <div className="text-slate-500 mt-0.5">{part.category}</div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tech font-semibold text-slate-900">{part.qty}</td>
                        <td className="py-2.5 px-3 text-right font-mono-tech text-slate-800 whitespace-nowrap">
                          {part.widthMm} × {part.heightMm} × {part.thicknessMm}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">{part.material}</td>
                        <td className="py-2.5 px-3 text-slate-700">{part.cncOp}</td>
                        <td className="py-2.5 px-3 text-slate-600">
                          <div className="font-medium text-slate-800">{part.finish}</div>
                          <div className="mt-0.5">{part.notes}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-display font-bold text-slate-900">02. Hardware, Puppet Stage &amp; Botanical Props Schedule</h2>
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-3 font-mono-tech">Code</th>
                      <th className="py-2.5 px-3">Item</th>
                      <th className="py-2.5 px-3">Specification</th>
                      <th className="py-2.5 px-3 text-right font-mono-tech">Qty</th>
                      <th className="py-2.5 px-3">Installation / Procurement Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {hardware.map((hw) => (
                      <tr key={hw.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-mono-tech font-semibold text-slate-700 whitespace-nowrap">{hw.id}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{hw.item}</td>
                        <td className="py-2.5 px-3 font-mono-tech text-slate-700">{hw.spec}</td>
                        <td className="py-2.5 px-3 text-right font-mono-tech font-semibold text-slate-900 whitespace-nowrap">{hw.qty}</td>
                        <td className="py-2.5 px-3 text-slate-600">{hw.supplierNote}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </>
      ) : (
        <>
          {/* BUILD SEQUENCE VIEW: Step-by-step Shop Assembly + Finishes + QC */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-display font-bold text-slate-900">01. Step-by-Step Workshop Assembly Sequence</h2>
              <button type="button" onClick={() => onJumpToSheet('A-103')} className="text-xs font-semibold text-blue-700 hover:underline">
                Open Joinery Details Sheet (A-103) →
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {assemblySteps.map((item) => {
                const done = !!checkedSteps[item.step];
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => toggleStep(item.step)}
                    className={`text-left p-4 rounded-lg border transition-colors flex items-start gap-3 ${
                      done ? 'bg-emerald-50/60 border-emerald-200' : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <CheckSquare className={`w-4 h-4 mt-0.5 shrink-0 ${done ? 'text-emerald-600' : 'text-slate-400'}`} />
                    <div className="space-y-1.5">
                      <div className={`text-sm font-semibold ${done ? 'text-emerald-900 line-through' : 'text-slate-900'}`}>
                        Stage 0{item.step}: {item.phase}
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
                      <div className="text-xs font-mono-tech text-slate-500 pt-1">
                        Parts: {item.partsRef} · Tools: {item.tools}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-display font-bold text-slate-900">02. Finishing &amp; Paint Specification (Client Palette Match)</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {finishPalette.map((f) => (
                <div key={f.name} className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
                  <div className="w-full h-8 rounded border border-slate-200" style={{ backgroundColor: f.swatch }} />
                  <div className="text-xs font-semibold text-slate-900">{f.name}</div>
                  <div className="text-xs text-slate-600">{f.code}</div>
                  <div className="text-xs font-mono-tech text-slate-500">{f.finish}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-display font-bold text-slate-900">03. Pre-Delivery Client Dimension QC Check</h2>
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4">Client Dimension Check</th>
                    <th className="py-2.5 px-4 font-mono-tech">Target Value</th>
                    <th className="py-2.5 px-4 font-mono-tech">Tolerance</th>
                    <th className="py-2.5 px-4">Blueprint Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {qcChecks.map((row) => (
                    <tr key={row.spec} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-semibold text-slate-900">{row.spec}</td>
                      <td className="py-2.5 px-4 font-mono-tech text-blue-700 font-semibold">{row.target}</td>
                      <td className="py-2.5 px-4 font-mono-tech text-slate-600">{row.tolerance}</td>
                      <td className="py-2.5 px-4">
                        <button
                          type="button"
                          onClick={() => onJumpToSheet(row.verifyOn.includes('A-103') ? 'A-103' : row.verifyOn.includes('A-102') ? 'A-102' : 'A-101')}
                          className="text-blue-700 hover:underline font-medium"
                        >
                          {row.verifyOn}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
