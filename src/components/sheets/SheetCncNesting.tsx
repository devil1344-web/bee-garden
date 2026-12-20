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

  const toCanonicalPartId = (nestedId: string) => {
    if (nestedId === 'P-07L') return 'P-07L';
    if (nestedId.startsWith('P-01S')) return 'P-01';
    if (nestedId === 'P-03C') return 'P-03';
    if (nestedId.startsWith('P-04')) return 'P-04';
    if (nestedId.startsWith('P-05')) return 'P-05';
    if (nestedId.startsWith('P-10')) return 'P-10';
    if (nestedId.startsWith('P-11')) return 'P-11';
    if (nestedId.startsWith('P-13')) return 'P-13';
    if (nestedId.startsWith('P-14')) return 'P-14';
    if (nestedId.startsWith('P-19')) return 'P-19';
    return nestedId;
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
              const canonicalId = toCanonicalPartId(item.partId);
              const isSel = selectedPartId === item.partId || selectedPartId === canonicalId;

              return (
                <g
                  key={item.partId}
                  className="cursor-pointer"
                  onClick={() => onSelectPart(canonicalId)}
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
                        d={`M ${px} ${py + ph} L ${px + pw} ${py + ph} L ${px + pw} ${py + (ph - (DATUMS.BACKDROP_EDGE_Y - config.primaryPlyMm) * ns)} A ${DATUMS.BACKDROP_ARCH_R * ns} ${DATUMS.BACKDROP_ARCH_R * ns} 0 0 0 ${px} ${py + (ph - (DATUMS.BACKDROP_EDGE_Y - config.primaryPlyMm) * ns)} Z`}
                        fill={isSel ? p.puppetAccent : col}
                        fillOpacity={isSel ? 0.32 : 0.16}
                        stroke={isSel ? p.puppetAccent : col}
                        strokeWidth={isSel ? 2 : 1.4}
                      />
                      {/* Window cutout centered inside 680mm P-02 (Y relative to P-02 bottom = Y - ply) */}
                      <path
                        d={`M ${px + 155 * ns} ${py + ph - (DATUMS.SILL_TOP_Y - config.primaryPlyMm) * ns} L ${px + 155 * ns} ${py + ph - (DATUMS.WINDOW_JAMB_TOP_Y - config.primaryPlyMm) * ns} A ${185 * ns} ${185 * ns} 0 0 1 ${px + 525 * ns} ${py + ph - (DATUMS.WINDOW_JAMB_TOP_Y - config.primaryPlyMm) * ns} L ${px + 525 * ns} ${py + ph - (DATUMS.SILL_TOP_Y - config.primaryPlyMm) * ns} Z`}
                        fill={p.bg}
                        stroke={col}
                        strokeWidth="1.2"
                      />
                    </g>
                  ) : item.shape === 'archSign' ? (
                    <g>
                      <path
                        d={`M ${px} ${py + 153 * ns} A ${680 * ns} ${680 * ns} 0 0 1 ${px + pw} ${py + 153 * ns} L ${px + pw - 65 * ns} ${py + ph} A ${580 * ns} ${580 * ns} 0 0 0 ${px + 65 * ns} ${py + ph} Z`}
                        fill={isSel ? p.puppetAccent : col}
                        fillOpacity={isSel ? 0.35 : 0.18}
                        stroke={isSel ? p.puppetAccent : col}
                        strokeWidth={isSel ? 2 : 1.3}
                      />
                      {[
                        [52, 144],
                        [88, 202],
                        [808, 144],
                        [772, 202],
                      ].map(([bx, by], bi) => (
                        <circle key={bi} cx={px + bx * ns} cy={py + by * ns} r={2} fill={p.bg} stroke={col} strokeWidth="0.9" />
                      ))}
                    </g>
                  ) : item.shape === 'windowArch' ? (
                    <g>
                      <path
                        d={`M ${px} ${py + ph} L ${px} ${py + (ph - 55 * ns)} A ${213 * ns} ${213 * ns} 0 0 1 ${px + pw} ${py + (ph - 55 * ns)} L ${px + pw} ${py + ph} Z`}
                        fill={isSel ? p.puppetAccent : col}
                        fillOpacity={isSel ? 0.35 : 0.18}
                        stroke={isSel ? p.puppetAccent : col}
                        strokeWidth={isSel ? 2 : 1.3}
                      />
                      <path
                        d={`M ${px + 28 * ns} ${py + ph} L ${px + 28 * ns} ${py + (ph - 55 * ns)} A ${185 * ns} ${185 * ns} 0 0 1 ${px + pw - 28 * ns} ${py + (ph - 55 * ns)} L ${px + pw - 28 * ns} ${py + ph} Z`}
                        fill={p.bg}
                        stroke={col}
                        strokeWidth="1"
                      />
                      {[180, 145, 115, 90, 65, 35, 0].map((deg) => {
                        const rad = (deg * Math.PI) / 180;
                        return (
                          <circle
                            key={deg}
                            cx={px + pw / 2 + Math.cos(rad) * 199 * ns}
                            cy={py + (ph - 55 * ns) - Math.sin(rad) * 199 * ns}
                            r="1.3"
                            fill={p.bg}
                            stroke={col}
                            strokeWidth="0.7"
                          />
                        );
                      })}
                    </g>
                  ) : item.shape === 'letters' ? (
                    <g>
                      <rect
                        x={px}
                        y={py}
                        width={pw}
                        height={ph}
                        rx="2"
                        fill={isSel ? p.puppetAccent : col}
                        fillOpacity={isSel ? 0.32 : 0.14}
                        stroke={isSel ? p.puppetAccent : col}
                        strokeWidth={isSel ? 2 : 1.2}
                      />
                      <text
                        x={px + pw / 2}
                        y={py + ph / 2 + 4}
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="800"
                        letterSpacing="2"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                        fill={theme === 'cyanotype' ? p.ink : '#121212'}
                        opacity="0.72"
                      >
                        BEE GARDEN
                      </text>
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
                      {/* 4 upper arched crown tiers */}
                      {[
                        { y: 12, h: 64, w: 220 },
                        { y: 82, h: 64, w: 345 },
                        { y: 152, h: 64, w: 455 },
                        { y: 222, h: 64, w: 545 },
                      ].map((t, ti) => (
                        <rect
                          key={`ct-${ti}`}
                          x={px + ((610 - t.w) / 2) * ns}
                          y={py + (t.y / 590) * ph}
                          width={t.w * ns}
                          height={(t.h / 590) * ph}
                          rx="6"
                          fill={isSel ? p.puppetAccent : col}
                          fillOpacity="0.2"
                          stroke={col}
                          strokeWidth="1"
                        />
                      ))}
                      {/* 5 flanking horizontal coil pairs */}
                      {[0, 1, 2, 3, 4].map((si) => {
                        const swPair = (si === 2 ? 120 : si === 1 || si === 3 ? 116 : 108) * ns;
                        const yOff = py + ((294 + si * 58) / 590) * ph;
                        const ch = (52 / 590) * ph;
                        return (
                          <g key={`sp-${si}`}>
                            <rect x={px + 6} y={yOff} width={swPair} height={ch} rx="5" fill={isSel ? p.puppetAccent : col} fillOpacity="0.2" stroke={col} strokeWidth="1" />
                            <rect x={px + pw - swPair - 6} y={yOff} width={swPair} height={ch} rx="5" fill={isSel ? p.puppetAccent : col} fillOpacity="0.2" stroke={col} strokeWidth="1" />
                          </g>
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
                  {pw > 45 && ph > 24 && item.shape !== 'letters' && (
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
            • Main 680×1788mm Backdrop (P-02) cuts as ONE seamless piece on Sheet 1A — zero horizontal joint lines across the front face.
          </text>
          <text x="16" y="96">
            • Grain Orientation: Run outer ply grain vertically on P-02 backdrop &amp; P-10 pickets for maximum stiffness and clean honey-oak staining.
          </text>
          <text x="16" y="116">
            • Tabs &amp; Onion-Skinning: Leave 3mm × 1.5mm holding tabs on small parts (P-04, P-07L, P-08) during CNC routing.
          </text>
          <text x="16" y="138" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill={p.accent}>
            DXF EXPORT: CLICK &quot;DOWNLOAD DXF&quot; IN THE HEADER FOR 1:1 MILLIMETER VECTOR FILES READY FOR VCARVE / FUSION 360 / AUTOCAD.
          </text>
        </g>
      </g>
    </CadSheetFrame>
  );
};
