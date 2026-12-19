import React from 'react';
import { BoothConfig, DATUMS, getCncSheets, NestedPartPlacement, SheetTheme } from '../../cad/spec';
import { CadSheetFrame, getCadPalette } from './CadPrimitives';

interface Props {
  config: BoothConfig;
  theme: SheetTheme;
  selectedPartId: string | null;
  onSelectPart: (id: string) => void;
}

export const SheetCncNesting: React.FC<Props> = ({ config, theme, selectedPartId, onSelectPart }) => {
  const p = getCadPalette(theme);
  const sheets = getCncSheets(config);

  // Render all 4 1220x2440mm sheets cleanly in a 4-column drafting grid inside 1600x1120 A3 sheet
  // Each sheet card: width = 345 units, scale: 2440mm tall -> 700 units tall => scale = 700 / 2440 = 0.2868
  const ns = 0.282; // 1220*0.282 = 344px wide, 2440*0.282 = 688px tall!
  const startX = 72;
  const gapX = 24;
  const sheetY = 165;

  const opColor = (op: NestedPartPlacement['op']) => {
    if (op === 'V-Groove + Profile') return '#D97706';
    if (op === 'Pocket + Profile') return '#7C3AED';
    if (op === 'Etch + Profile') return '#059669';
    return p.accent;
  };

  return (
    <CadSheetFrame
      theme={theme}
      drawingNo="A-104"
      sheetTitle="CNC ROUTER CUT LAYOUT (1220 × 2440mm LITE PLYWOOD)"
      sheetIndex="4 OF 4"
      scaleLabel="1 : 3.5 (4×8 FT)"
      config={config}
    >
      <text x="800" y="76" textAnchor="middle" fontSize="14.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif" fill={p.ink}>
        CNC SHEET NESTING & TOOLPATH SCHEDULE — STANDARD 1220 × 2440 mm (4&apos; × 8&apos;) LITE PLYWOOD
      </text>
      <line x1="250" y1="83" x2="1350" y2="83" stroke={p.ink} strokeWidth="1" />

      {/* Toolpath Legend Strip */}
      <g transform="translate(72, 98)">
        <rect x="0" y="0" width="1452" height="36" fill={p.sectionFill} stroke={p.paperStroke} strokeWidth="1" />
        <text x="16" y="22" fontSize="10.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill={p.ink}>
          CNC TOOLPATHS:
        </text>
        <g transform="translate(145, 11)">
          <rect x="0" y="0" width="14" height="14" fill={p.accent} fillOpacity="0.25" stroke={p.accent} strokeWidth="1.4" />
          <text x="20" y="11" fontSize="10" fontFamily="IBM Plex Sans, sans-serif" fill={p.ink}>
            Profile Cut (Ø3.2mm Compression Bit)
          </text>
        </g>
        <g transform="translate(420, 11)">
          <rect x="0" y="0" width="14" height="14" fill="#D97706" fillOpacity="0.25" stroke="#D97706" strokeWidth="1.4" />
          <text x="20" y="11" fontSize="10" fontFamily="IBM Plex Sans, sans-serif" fill={p.ink}>
            90° V-Groove (3mm Deep @ 100mm Pitch)
          </text>
        </g>
        <g transform="translate(720, 11)">
          <rect x="0" y="0" width="14" height="14" fill="#7C3AED" fillOpacity="0.25" stroke="#7C3AED" strokeWidth="1.4" />
          <text x="20" y="11" fontSize="10" fontFamily="IBM Plex Sans, sans-serif" fill={p.ink}>
            Pocket / Dado + Profile
          </text>
        </g>
        <g transform="translate(950, 11)">
          <rect x="0" y="0" width="14" height="14" fill="#059669" fillOpacity="0.25" stroke="#059669" strokeWidth="1.4" />
          <text x="20" y="11" fontSize="10" fontFamily="IBM Plex Sans, sans-serif" fill={p.ink}>
            Engrave / Alignment Etch + Profile
          </text>
        </g>
        <text x="1436" y="22" textAnchor="end" fontSize="10" fontWeight="600" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
          KERF ALLOWANCE: 3.2 mm · EDGE MARGIN: 20 mm
        </text>
      </g>

      {/* 4 Sheets */}
      {sheets.map((sheet, idx) => {
        const sx = startX + idx * (1220 * ns + gapX);
        const sy = sheetY;
        const sw = 1220 * ns;
        const sh = 2440 * ns;

        return (
          <g key={sheet.sheetNo} transform={`translate(${sx}, ${sy})`}>
            {/* Sheet Header */}
            <text x="0" y="-18" fontSize="11.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill={p.accent}>
              {sheet.sheetNo} · {sheet.thicknessMm}mm LITE-PLY
            </text>
            <text x={sw} y="-18" textAnchor="end" fontSize="10.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
              UTIL ~{sheet.utilizationPct}%
            </text>
            <text x="0" y="-4" fontSize="9.5" fontFamily="IBM Plex Sans, sans-serif" fill={p.inkMuted}>
              {sheet.materialName}
            </text>

            {/* Raw 1220x2440 Sheet Boundary */}
            <rect x="0" y="0" width={sw} height={sh} fill={p.woodFill} stroke={p.ink} strokeWidth="1.8" />
            {/* 20mm Trim Margin dashed */}
            <rect
              x={20 * ns}
              y={20 * ns}
              width={(1220 - 40) * ns}
              height={(2440 - 40) * ns}
              fill="none"
              stroke={p.inkMuted}
              strokeWidth="0.6"
              strokeDasharray="3 3"
              opacity="0.55"
            />

            {/* Nested Parts */}
            {sheet.placements.map((item) => {
              const px = item.x * ns;
              const py = item.y * ns;
              const pw = item.w * ns;
              const ph = item.h * ns;
              const col = opColor(item.op);
              const isSel = selectedPartId === item.partId || (selectedPartId && item.partId.startsWith(selectedPartId));

              return (
                <g
                  key={item.partId}
                  className="cursor-pointer"
                  onClick={() => onSelectPart(item.partId.replace(/[LRABCF]$/, '').replace(/P1|P2|R1/, ''))}
                >
                  {/* Bounding box or exact shape */}
                  {item.shape === 'circle' ? (
                    <circle
                      cx={px + pw / 2}
                      cy={py + ph / 2}
                      r={pw / 2}
                      fill={isSel ? p.puppetAccent : col}
                      fillOpacity={isSel ? 0.35 : 0.16}
                      stroke={isSel ? p.puppetAccent : col}
                      strokeWidth={isSel ? 2 : 1.2}
                    />
                  ) : item.shape === 'ovalSign' ? (
                    <ellipse
                      cx={px + pw / 2}
                      cy={py + ph / 2}
                      rx={pw / 2}
                      ry={ph / 2}
                      fill={isSel ? p.puppetAccent : col}
                      fillOpacity={isSel ? 0.35 : 0.16}
                      stroke={isSel ? p.puppetAccent : col}
                      strokeWidth={isSel ? 2 : 1.2}
                    />
                  ) : item.shape === 'backdrop' ? (
                    <g>
                      <path
                        d={`M ${px} ${py + ph} L ${px + pw} ${py + ph} L ${px + pw} ${py + (ph - DATUMS.BACKDROP_EDGE_Y * ns)} A ${560 * ns} ${560 * ns} 0 0 0 ${px} ${py + (ph - DATUMS.BACKDROP_EDGE_Y * ns)} Z`}
                        fill={isSel ? p.puppetAccent : col}
                        fillOpacity={isSel ? 0.32 : 0.16}
                        stroke={isSel ? p.puppetAccent : col}
                        strokeWidth={isSel ? 2 : 1.4}
                      />
                      {/* Window cutout centered inside 680mm P-02 */}
                      <path
                        d={`M ${px + 155 * ns} ${py + ph - 840 * ns} L ${px + 155 * ns} ${py + ph - 895 * ns} A ${185 * ns} ${185 * ns} 0 0 1 ${px + 525 * ns} ${py + ph - 895 * ns} L ${px + 525 * ns} ${py + ph - 840 * ns} Z`}
                        fill={p.bg}
                        stroke={col}
                        strokeWidth="1.2"
                      />
                    </g>
                  ) : item.shape === 'trianglePair' ? (
                    <g>
                      <polygon
                        points={`${px},${py} ${px + pw},${py} ${px},${py + ph}`}
                        fill={isSel ? p.puppetAccent : col}
                        fillOpacity="0.18"
                        stroke={col}
                        strokeWidth="1.2"
                      />
                      <polygon
                        points={`${px + pw},${py + ph} ${px + 8},${py + ph} ${px + pw},${py + 8}`}
                        fill={isSel ? p.puppetAccent : col}
                        fillOpacity="0.18"
                        stroke={col}
                        strokeWidth="1.2"
                      />
                    </g>
                  ) : item.shape === 'hiveRing' ? (
                    <g>
                      <rect x={px} y={py} width={pw} height={ph} fill="none" stroke={p.inkMuted} strokeWidth="0.5" strokeDasharray="2 2" />
                      {[0, 1, 2, 3, 4].map((ring) => {
                        const r = (pw / 2) * (1 - ring * 0.14);
                        return (
                          <path
                            key={ring}
                            d={`M ${px + pw / 2 - r} ${py + ph - 4} A ${r} ${r} 0 0 1 ${px + pw / 2 + r} ${py + ph - 4}`}
                            fill="none"
                            stroke={col}
                            strokeWidth="3.5"
                            opacity="0.75"
                          />
                        );
                      })}
                    </g>
                  ) : (
                    <rect
                      x={px}
                      y={py}
                      width={pw}
                      height={ph}
                      rx="2"
                      fill={isSel ? p.puppetAccent : col}
                      fillOpacity={isSel ? 0.35 : 0.16}
                      stroke={isSel ? p.puppetAccent : col}
                      strokeWidth={isSel ? 2 : 1.2}
                    />
                  )}

                  {/* Part Label inside or centered */}
                  {pw > 45 && ph > 24 && (
                    <text
                      x={px + pw / 2}
                      y={py + ph / 2 + 3}
                      textAnchor="middle"
                      fontSize={pw > 150 ? '8.5' : '7'}
                      fontWeight="600"
                      fontFamily="IBM Plex Mono, monospace"
                      fill={p.ink}
                    >
                      {item.partId}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Sheet Dimensions Footer */}
            <text x={sw / 2} y={sh + 16} textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
              1220 mm × 2440 mm
            </text>
          </g>
        );
      })}

      {/* Bottom Left Summary Box */}
      <g transform="translate(72, 932)">
        <rect x="0" y="0" width="1030" height="154" fill={p.sectionFill} stroke={p.paperStroke} strokeWidth="1.3" />
        <text x="16" y="25" fontSize="12" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif" fill={p.ink}>
          CNC PURCHASING & ROUTING SUMMARY
        </text>
        <line x1="16" y1="33" x2="1014" y2="33" stroke={p.paperStroke} strokeWidth="0.8" opacity="0.4" />
        <g fontSize="10.5" fontFamily="IBM Plex Sans, sans-serif" fill={p.inkMuted}>
          <text x="16" y="56">
            • Sheet Order List: 2× {config.primaryPlyMm}mm Lite-Ply (1220×2440), 1× 9mm Lite-Ply (1220×2440), 1× 6mm Lite-Ply (1220×2440).
          </text>
          <text x="16" y="76">
            • Main 1000×1788mm Backdrop (P-02) cuts as ONE seamless piece on Sheet 1A — zero horizontal joint lines across the front face.
          </text>
          <text x="16" y="96">
            • Grain Orientation: Run outer ply grain vertically on P-02 backdrop & P-10 pickets for maximum stiffness and clean honey-oak staining.
          </text>
          <text x="16" y="116">
            • Tabs & Onion-Skinning: Leave 3mm × 1.5mm holding tabs on small parts (P-04, P-07L, P-08, P-17) during CNC routing.
          </text>
          <text x="16" y="138" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill={p.accent}>
            DXF EXPORT: CLICK &quot;DOWNLOAD DXF&quot; IN THE HEADER FOR 1:1 MILLIMETER VECTOR FILES READY FOR VCARVE / FUSION 360 / AUTOCAD.
          </text>
        </g>
      </g>
    </CadSheetFrame>
  );
};
