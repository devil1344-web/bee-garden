import React, { useRef, useState } from 'react';
import { ZoomIn, ZoomOut, Maximize2, Printer, Download, Image as ImageIcon } from 'lucide-react';
import { SheetTheme } from '../cad/spec';

interface CadSheetCanvasProps {
  sheetId: string;
  sheetTheme: SheetTheme;
  onToggleTheme: () => void;
  showDimensions: boolean;
  onToggleDimensions: () => void;
  showBalloons: boolean;
  onToggleBalloons: () => void;
  showHidden: boolean;
  onToggleHidden: () => void;
  showDecor: boolean;
  onToggleDecor: () => void;
  children: React.ReactNode;
}

export const CadSheetCanvas: React.FC<CadSheetCanvasProps> = ({
  sheetId,
  sheetTheme,
  onToggleTheme,
  showDimensions,
  onToggleDimensions,
  showBalloons,
  onToggleBalloons,
  showHidden,
  onToggleHidden,
  showDecor,
  onToggleDecor,
  children,
}) => {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [showRefModal, setShowRefModal] = useState(false);
  const dragOrigin = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const svgRef = useRef<SVGSVGElement | null>(null);

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      setZoom((z) => Math.min(2.6, Math.max(0.65, Number((z + delta).toFixed(2)))));
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, g.cursor-pointer')) return;
    setDragging(true);
    dragOrigin.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    setPan({
      x: dragOrigin.current.panX + (e.clientX - dragOrigin.current.x),
      y: dragOrigin.current.panY + (e.clientY - dragOrigin.current.y),
    });
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleDownloadSvg = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgRef.current);
    const blob = new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + source], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BeeGarden_${sheetId}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full relative">
      {/* Sheet Layer & Viewport Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-white border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1">Layers:</span>
          <button
            type="button"
            onClick={onToggleDimensions}
            className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
              showDimensions ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Dimensions
          </button>
          <button
            type="button"
            onClick={onToggleBalloons}
            className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
              showBalloons ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Part Balloons
          </button>
          <button
            type="button"
            onClick={onToggleHidden}
            className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
              showHidden ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Framing &amp; CL
          </button>
          <button
            type="button"
            onClick={onToggleDecor}
            className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
              showDecor ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Positioning Zones
          </button>
          <button
            type="button"
            onClick={() => setShowRefModal((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
              showRefModal ? 'bg-amber-50 text-amber-800 border-amber-300' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            Client Reference
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="px-2.5 py-1 text-xs font-medium rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors whitespace-nowrap"
          >
            {sheetTheme === 'white' ? 'Cyanotype Mode' : 'Print White Mode'}
          </button>

          <div className="flex items-center border border-slate-200 rounded bg-slate-50 overflow-hidden">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out"
              className="p-1.5 text-slate-600 hover:bg-slate-200/60 transition-colors"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs font-mono-tech text-slate-700 min-w-[48px] text-center">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in"
              className="p-1.5 text-slate-600 hover:bg-slate-200/60 transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={resetView}
              aria-label="Fit sheet"
              title="Reset zoom & pan"
              className="p-1.5 text-slate-600 hover:bg-slate-200/60 border-l border-slate-200 transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadSvg}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            SVG
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border border-slate-900 bg-slate-900 hover:bg-slate-800 text-white transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Sheet
          </button>
        </div>
      </div>

      {/* Drafting Mat Viewport + Optional Side-by-Side Client Reference */}
      <div className="flex-1 flex overflow-hidden">
        <div
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className={`print-sheet-container flex-1 overflow-hidden flex items-center justify-center p-4 lg:p-6 select-none ${
            sheetTheme === 'cyanotype' ? 'drafting-mat-cyan' : 'drafting-mat'
          } ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        >
          <div
            className="print-svg-reset w-full max-w-[1140px] shadow-md border border-slate-300 transition-transform duration-75 origin-center"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            }}
          >
            <svg ref={svgRef} viewBox="0 0 1600 1120" className="w-full h-auto block" xmlns="http://www.w3.org/2000/svg">
              {children}
            </svg>
          </div>
        </div>

        {showRefModal && (
          <div className="no-print w-[280px] shrink-0 bg-white border-l border-slate-200 p-3 flex flex-col gap-2 overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900">Client Reference Design</span>
              <button
                type="button"
                onClick={() => setShowRefModal(false)}
                className="text-xs text-slate-500 hover:text-slate-900 px-1.5 py-0.5 rounded"
              >
                Close
              </button>
            </div>
            <div className="rounded border border-slate-200 overflow-hidden bg-slate-50">
              <img
                src="/assets/aistudio/954184113_943999648705107_4287389269897223231_n_1136eda8.jpg"
                alt="Updated Client Bee Garden Reference Design"
                referrerPolicy="no-referrer"
                className="w-full h-auto object-cover"
              />
            </div>
            <div className="text-xs text-slate-600 space-y-1">
              <div className="font-mono-tech text-slate-800 font-semibold">1000 × 1800 × 250–300 mm</div>
              <p>Centered 680mm backdrop · Clean BEE GARDEN arch · 9-tier beehive · Hollow log tunnel · Stop Smell &amp; Notice sign · 400mm gates.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
