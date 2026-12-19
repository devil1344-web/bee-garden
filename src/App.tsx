import React, { useState } from 'react';
import { Download, Layers, Box, FileSpreadsheet, Wrench, FileText } from 'lucide-react';
import { BoothConfig, DEFAULT_CONFIG, estimateBoothWeightKg, getPartsList, SheetTheme } from './cad/spec';
import { generateBoothDxf, triggerFileDownload } from './cad/dxfExporter';
import { CadSheetCanvas } from './components/CadSheetCanvas';
import { SheetFrontElevation } from './components/sheets/SheetFrontElevation';
import { SheetSectionPlan } from './components/sheets/SheetSectionPlan';
import { SheetFramingDetails } from './components/sheets/SheetFramingDetails';
import { SheetCncNesting } from './components/sheets/SheetCncNesting';
import { ThreeAssemblyView } from './components/ThreeAssemblyView';
import { BomAndSpecsView } from './components/BomAndSpecsView';

type ActiveMode = 'blueprints' | 'cnc' | '3d' | 'bom' | 'build';
type SheetId = 'A-101' | 'A-102' | 'A-103' | 'A-104';

export default function App() {
  const [config, setConfig] = useState<BoothConfig>(DEFAULT_CONFIG);
  const [mode, setMode] = useState<ActiveMode>('blueprints');
  const [activeSheet, setActiveSheet] = useState<SheetId>('A-101');
  const [sheetTheme, setSheetTheme] = useState<SheetTheme>('white');
  const [showDimensions, setShowDimensions] = useState(true);
  const [showBalloons, setShowBalloons] = useState(true);
  const [showHidden, setShowHidden] = useState(true);
  const [showDecor, setShowDecor] = useState(true);
  const [selectedPartId, setSelectedPartId] = useState<string | null>('P-02');

  const parts = getPartsList(config);
  const selectedPart = parts.find((p) => p.id === selectedPartId) || null;
  const weights = estimateBoothWeightKg(config);

  const handleNavClick = (targetMode: ActiveMode) => {
    setMode(targetMode);
    if (targetMode === 'cnc') {
      setActiveSheet('A-104');
    } else if (targetMode === 'blueprints' && activeSheet === 'A-104') {
      setActiveSheet('A-101');
    }
  };

  const handleJumpToSheet = (sheet: SheetId, partId?: string) => {
    setActiveSheet(sheet);
    setMode(sheet === 'A-104' ? 'cnc' : 'blueprints');
    if (partId) setSelectedPartId(partId);
  };

  const isSheetView = mode === 'blueprints' || mode === 'cnc';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 Zones separated by gap-8 */}
      <header className="no-print flex items-center justify-between gap-8 px-6 py-3 bg-white border-b border-slate-200">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('blueprints')}
          className="text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Bee Garden CAD
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => handleNavClick('blueprints')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              mode === 'blueprints'
                ? 'text-blue-700 border-blue-700 font-semibold'
                : 'border-transparent hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            Blueprint Sheets
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('cnc')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              mode === 'cnc'
                ? 'text-blue-700 border-blue-700 font-semibold'
                : 'border-transparent hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            CNC Nesting
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('3d')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              mode === '3d'
                ? 'text-blue-700 border-blue-700 font-semibold'
                : 'border-transparent hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            3D Assembly
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('bom')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              mode === 'bom'
                ? 'text-blue-700 border-blue-700 font-semibold'
                : 'border-transparent hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            Bill of Materials
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('build')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              mode === 'build'
                ? 'text-blue-700 border-blue-700 font-semibold'
                : 'border-transparent hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            Build Sequence
          </button>
        </nav>

        {/* Zone 3: 1 Primary CTA */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() =>
              triggerFileDownload(`BeeGarden_1000x1800x${config.depthMm}mm.dxf`, generateBoothDxf(config), 'application/dxf')
            }
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Download DXF
          </button>
        </div>
      </header>

      {/* Mobile Nav Strip */}
      <div className="no-print md:hidden flex items-center gap-2 overflow-x-auto px-4 py-2 bg-white border-b border-slate-200 text-xs">
        {(
          [
            ['blueprints', 'Blueprints', FileText],
            ['cnc', 'CNC Nest', Layers],
            ['3d', '3D View', Box],
            ['bom', 'BOM', FileSpreadsheet],
            ['build', 'Build', Wrench],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => handleNavClick(id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap ${
              mode === id ? 'bg-blue-50 text-blue-700' : 'text-slate-600'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Workspace Parameter & Sheet Selection Strip */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 px-6 py-2 bg-slate-100 border-b border-slate-200 text-xs">
        {/* Left: Sheet Tabs (when in Blueprint/CNC) or Spec Summary */}
        <div className="flex flex-wrap items-center gap-1.5">
          {isSheetView ? (
            <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md">
              {(
                [
                  ['A-101', 'A-101 Front Elevation'],
                  ['A-102', 'A-102 Section & Plan'],
                  ['A-103', 'A-103 Framing & Details'],
                  ['A-104', 'A-104 CNC Nesting'],
                ] as const
              ).map(([sid, label]) => (
                <button
                  key={sid}
                  type="button"
                  onClick={() => handleJumpToSheet(sid)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                    activeSheet === sid ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-slate-600 font-mono-tech">
              <span>1000 × 1800 × {config.depthMm} mm</span>
              <span aria-hidden="true">·</span>
              <span>Window 370 × 240 mm</span>
              <span aria-hidden="true">·</span>
              <span>Gate 400 mm</span>
              <span aria-hidden="true">·</span>
              <span>Est. {weights.totalKg.toFixed(1)} kg</span>
            </div>
          )}
        </div>

        {/* Right: Parametric Client Controls */}
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-slate-700 font-medium whitespace-nowrap">
            <span>Footprint Depth</span>
            <select
              value={config.depthMm}
              onChange={(e) => setConfig((c) => ({ ...c, depthMm: Number(e.target.value) }))}
              className="px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono-tech text-slate-900"
            >
              <option value={250}>250 mm</option>
              <option value={280}>280 mm</option>
              <option value={300}>300 mm (Rec.)</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-slate-700 font-medium whitespace-nowrap">
            <span>Lite-Ply Spec</span>
            <select
              value={config.primaryPlyMm}
              onChange={(e) => setConfig((c) => ({ ...c, primaryPlyMm: Number(e.target.value) as 12 | 15 }))}
              className="px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono-tech text-slate-900"
            >
              <option value={12}>12 mm Primary</option>
              <option value={15}>15 mm Heavy</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-slate-700 font-medium whitespace-nowrap">
            <span>400mm Gates</span>
            <select
              value={config.gateStyle}
              onChange={(e) => setConfig((c) => ({ ...c, gateStyle: e.target.value as 'fixed' | 'hinged' }))}
              className="px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono-tech text-slate-900"
            >
              <option value="hinged">Hinged Folding</option>
              <option value="fixed">Fixed Wing</option>
            </select>
          </label>
        </div>
      </div>

      {/* Main Content Workspace */}
      <main className="flex-1 flex flex-col">
        {isSheetView && (
          <div className="flex-1 flex flex-col xl:flex-row min-h-[680px]">
            {/* Left / Center Drafting Sheet Canvas */}
            <div className="flex-1 flex flex-col min-w-0">
              <CadSheetCanvas
                sheetId={activeSheet}
                sheetTheme={sheetTheme}
                onToggleTheme={() => setSheetTheme((t) => (t === 'white' ? 'cyanotype' : 'white'))}
                showDimensions={showDimensions}
                onToggleDimensions={() => setShowDimensions((v) => !v)}
                showBalloons={showBalloons}
                onToggleBalloons={() => setShowBalloons((v) => !v)}
                showHidden={showHidden}
                onToggleHidden={() => setShowHidden((v) => !v)}
                showDecor={showDecor}
                onToggleDecor={() => setShowDecor((v) => !v)}
              >
                {activeSheet === 'A-101' && (
                  <SheetFrontElevation
                    config={config}
                    theme={sheetTheme}
                    showDimensions={showDimensions}
                    showBalloons={showBalloons}
                    showHidden={showHidden}
                    showDecor={showDecor}
                    selectedPartId={selectedPartId}
                    onSelectPart={setSelectedPartId}
                  />
                )}
                {activeSheet === 'A-102' && (
                  <SheetSectionPlan
                    config={config}
                    theme={sheetTheme}
                    showDimensions={showDimensions}
                    showBalloons={showBalloons}
                    showHidden={showHidden}
                    showDecor={showDecor}
                    selectedPartId={selectedPartId}
                    onSelectPart={setSelectedPartId}
                  />
                )}
                {activeSheet === 'A-103' && (
                  <SheetFramingDetails
                    config={config}
                    theme={sheetTheme}
                    showDimensions={showDimensions}
                    showBalloons={showBalloons}
                    showHidden={showHidden}
                    selectedPartId={selectedPartId}
                    onSelectPart={setSelectedPartId}
                  />
                )}
                {activeSheet === 'A-104' && (
                  <SheetCncNesting
                    config={config}
                    theme={sheetTheme}
                    selectedPartId={selectedPartId}
                    onSelectPart={setSelectedPartId}
                  />
                )}
              </CadSheetCanvas>
            </div>

            {/* Right Part Inspector & Quick Schedule Sidebar */}
            <aside className="no-print w-full xl:w-[320px] shrink-0 bg-white border-t xl:border-t-0 xl:border-l border-slate-200 flex flex-col">
              <div className="p-4 border-b border-slate-200">
                <div className="text-xs font-mono-tech text-slate-500">SELECTED COMPONENT</div>
                {selectedPart ? (
                  <div className="mt-2 space-y-2.5">
                    <div>
                      <div className="text-xs font-mono-tech font-semibold text-blue-700">
                        Balloon #{selectedPart.balloon} · {selectedPart.id}
                      </div>
                      <h3 className="text-sm font-display font-bold text-slate-900 mt-0.5">{selectedPart.name}</h3>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                      <div className="bg-slate-50 border border-slate-200 rounded p-2">
                        <div className="text-slate-500">Dimensions</div>
                        <div className="font-mono-tech font-semibold text-slate-900 mt-0.5">
                          {selectedPart.widthMm} × {selectedPart.heightMm}
                        </div>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded p-2">
                        <div className="text-slate-500">Thick / Qty</div>
                        <div className="font-mono-tech font-semibold text-slate-900 mt-0.5">
                          {selectedPart.thicknessMm}mm · ×{selectedPart.qty}
                        </div>
                      </div>
                    </div>

                    <div className="text-xs space-y-1.5 text-slate-600">
                      <div>
                        <span className="font-semibold text-slate-800">Material:</span> {selectedPart.material}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-800">CNC Op:</span> {selectedPart.cncOp}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-800">Finish:</span> {selectedPart.finish}
                      </div>
                      <p className="pt-1 text-slate-600 leading-relaxed">{selectedPart.notes}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 mt-2">Click any part or numbered balloon on the blueprint sheet to inspect cut specs.</p>
                )}
              </div>

              {/* Quick Parts Index */}
              <div className="flex-1 overflow-y-auto max-h-[380px] xl:max-h-none divide-y divide-slate-100">
                <div className="px-4 py-2 bg-slate-50 text-xs font-semibold text-slate-600 flex items-center justify-between">
                  <span>Parts Index ({parts.length})</span>
                  <span className="font-mono-tech text-slate-500">{weights.totalKg.toFixed(1)} kg</span>
                </div>
                {parts.map((part) => (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => setSelectedPartId(part.id)}
                    className={`w-full text-left px-4 py-2 text-xs flex items-center justify-between gap-2 transition-colors ${
                      selectedPartId === part.id ? 'bg-blue-50 text-blue-900 font-semibold' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span className="truncate">
                      <span className="font-mono-tech text-blue-700 mr-1.5">#{part.balloon}</span>
                      {part.name}
                    </span>
                    <span className="font-mono-tech text-slate-500 shrink-0">
                      {part.widthMm}×{part.heightMm}
                    </span>
                  </button>
                ))}
              </div>
            </aside>
          </div>
        )}

        {mode === '3d' && <ThreeAssemblyView config={config} />}

        {(mode === 'bom' || mode === 'build') && (
          <BomAndSpecsView config={config} initialSection={mode === 'build' ? 'build' : 'bom'} onJumpToSheet={handleJumpToSheet} />
        )}
      </main>
    </div>
  );
}
