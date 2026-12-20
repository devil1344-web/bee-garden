import React from 'react';
import { BoothConfig, DATUMS, SheetTheme } from '../../cad/spec';
import { CadSheetFrame, DimH, DimV, getCadPalette, PartBalloon } from './CadPrimitives';

interface Props {
  config: BoothConfig;
  theme: SheetTheme;
  showDimensions: boolean;
  showBalloons: boolean;
  showHidden: boolean;
  selectedPartId: string | null;
  onSelectPart: (id: string) => void;
}

export const SheetFramingDetails: React.FC<Props> = ({
  config,
  theme,
  showDimensions,
  showBalloons,
  showHidden,
  selectedPartId,
  onSelectPart,
}) => {
  const p = getCadPalette(theme);
  const s = 0.45;
  const originX = 180;
  const originY = 930;
  const rx = (mmX: number) => originX + mmX * s;
  const ry = (mmY: number) => originY - mmY * s;

  const t1 = config.primaryPlyMm;
  const topArchR = DATUMS.BACKDROP_ARCH_R * s;
  const winR = DATUMS.WINDOW_ARCH_R * s;

  const backdropRearPath = `
    M ${rx(DATUMS.BACKDROP_X1)} ${ry(t1)}
    L ${rx(DATUMS.BACKDROP_X2)} ${ry(t1)}
    L ${rx(DATUMS.BACKDROP_X2)} ${ry(DATUMS.BACKDROP_EDGE_Y)}
    A ${topArchR} ${topArchR} 0 0 0 ${rx(DATUMS.BACKDROP_X1)} ${ry(DATUMS.BACKDROP_EDGE_Y)}
    Z
  `;

  const windowPath = `
    M ${rx(315)} ${ry(DATUMS.SILL_TOP_Y)}
    L ${rx(315)} ${ry(DATUMS.WINDOW_JAMB_TOP_Y)}
    A ${winR} ${winR} 0 0 1 ${rx(685)} ${ry(DATUMS.WINDOW_JAMB_TOP_Y)}
    L ${rx(685)} ${ry(DATUMS.SILL_TOP_Y)}
    Z
  `;

  return (
    <CadSheetFrame
      theme={theme}
      drawingNo="A-103"
      sheetTitle="REAR STRUCTURAL FRAMING & JOINERY DETAILS"
      sheetIndex="3 OF 4"
      scaleLabel="1 : 2.2 / DETAILS 1 : 1"
      config={config}
    >
      {/* REAR ELEVATION TITLE */}
      <text x={rx(500)} y="82" textAnchor="middle" fontSize="14" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif" fill={p.ink}>
        REAR STRUCTURAL ELEVATION &amp; PUPPETEER ACCESS BAY (SCALE 1:2.2)
      </text>
      <line x1={rx(120)} y1="88" x2={rx(880)} y2="88" stroke={p.ink} strokeWidth="1" />

      {/* Floor Line */}
      <line x1={rx(-60)} y1={ry(0)} x2={rx(1060)} y2={ry(0)} stroke={p.ink} strokeWidth="1.5" />

      {/* Rear Face of Centered 680mm Backdrop P-02 */}
      <path d={backdropRearPath} fill={p.woodFill} stroke={p.ink} strokeWidth="1.6" />

      {/* Full 1000mm Rear Plinth Edge P-01 */}
      <rect x={rx(0)} y={ry(t1)} width={1000 * s} height={t1 * s} fill={`url(#ply-hatch-${theme})`} stroke={p.ink} strokeWidth="1.4" />

      {/* Unobstructed Puppeteer Bay Zone Highlight (exact 560 × 1125 mm between battens) */}
      <rect
        x={rx(220)}
        y={ry(1480)}
        width={560 * s}
        height={1125 * s}
        fill={p.accent}
        fillOpacity="0.06"
        stroke={p.accent}
        strokeWidth="1"
        strokeDasharray="8 4"
      />
      <text x={rx(500)} y={ry(640)} textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill={p.accent}>
        CLEAR PUPPETEER ACCESS BAY
      </text>
      <text x={rx(500)} y={ry(600)} textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
        NO CROSS-BATTENS BETWEEN Y=355 &amp; Y=1480
      </text>

      {/* P-11L & P-11R Vertical Rear Stiles (X=160 & X=780) */}
      <rect
        x={rx(DATUMS.BACKDROP_X1)}
        y={ry(1620)}
        width={60 * s}
        height={1608 * s}
        fill={p.sectionFill}
        stroke={p.ink}
        strokeWidth="1.4"
        className="cursor-pointer"
        onClick={() => onSelectPart('P-11')}
      />
      <rect
        x={rx(DATUMS.BACKDROP_X2 - 60)}
        y={ry(1620)}
        width={60 * s}
        height={1608 * s}
        fill={p.sectionFill}
        stroke={p.ink}
        strokeWidth="1.4"
        className="cursor-pointer"
        onClick={() => onSelectPart('P-11')}
      />

      {/* Screw grid markers on Stiles */}
      {[120, 370, 620, 870, 1120, 1370, 1580].map((syMm) => (
        <g key={syMm} stroke={p.inkMuted} strokeWidth="1">
          <circle cx={rx(DATUMS.BACKDROP_X1 + 30)} cy={ry(syMm)} r="2.2" fill={p.bg} />
          <circle cx={rx(DATUMS.BACKDROP_X2 - 30)} cy={ry(syMm)} r="2.2" fill={p.bg} />
        </g>
      ))}

      {/* P-13A Upper Cross Batten (560 mm span) */}
      <rect
        x={rx(220)}
        y={ry(1555)}
        width={560 * s}
        height={75 * s}
        fill={p.sectionFill}
        stroke={p.ink}
        strokeWidth="1.4"
        className="cursor-pointer"
        onClick={() => onSelectPart('P-13')}
      />

      {/* P-13B Lower Tie Rail (560 mm span) */}
      <rect
        x={rx(220)}
        y={ry(355)}
        width={560 * s}
        height={75 * s}
        fill={p.sectionFill}
        stroke={p.ink}
        strokeWidth="1.4"
        className="cursor-pointer"
        onClick={() => onSelectPart('P-13')}
      />

      {/* P-12 Rear Edge of Gussets */}
      <rect x={rx(DATUMS.BACKDROP_X1 + 30)} y={ry(552)} width={t1 * s} height={540 * s} fill={`url(#ply-hatch-${theme})`} stroke={p.ink} strokeWidth="1.2" />
      <rect x={rx(DATUMS.BACKDROP_X2 - 42)} y={ry(552)} width={t1 * s} height={540 * s} fill={`url(#ply-hatch-${theme})`} stroke={p.ink} strokeWidth="1.2" />

      {/* P-14 Rear Puppeteer Stage Box Shroud + Blackout Curtain */}
      <path
        d={`M ${rx(295)} ${ry(830)} L ${rx(295)} ${ry(895)} A ${205 * s} ${205 * s} 0 0 1 ${rx(705)} ${ry(895)} L ${rx(705)} ${ry(830)}`}
        fill={p.sectionFill}
        stroke={p.ink}
        strokeWidth="1.6"
        className="cursor-pointer"
        onClick={() => onSelectPart('P-14')}
      />
      <path d={windowPath} fill={theme === 'cyanotype' ? '#071B30' : '#1E293B'} stroke={p.ink} strokeWidth="1.5" />
      {/* Split Blackout Curtain Indicator */}
      <line x1={rx(500)} y1={ry(840)} x2={rx(500)} y2={ry(1080)} stroke="#F59E0B" strokeWidth="1.3" strokeDasharray="4 3" />
      <text x={rx(500)} y={ry(970)} textAnchor="middle" fontSize="9" fontFamily="IBM Plex Mono, monospace" fill="#FDE68A">
        VELCRO SPLIT CURTAIN (H-06)
      </text>

      {showHidden && (
        <line
          x1={rx(500)}
          y1={ry(-20)}
          x2={rx(500)}
          y2={ry(1830)}
          stroke={p.accent}
          strokeWidth="0.9"
          strokeDasharray="16 4 3 4"
          opacity="0.7"
        />
      )}

      {showDimensions && (
        <g>
          <DimH x1={rx(220)} x2={rx(780)} yAnchor={ry(1555)} yDim={ry(1675)} label="560 mm BATTEN" color={p.dimColor} bg={p.bg} />
          <DimH x1={rx(220)} x2={rx(780)} yAnchor={ry(430)} yDim={ry(460)} label="560 mm CLEAR BAY" color={p.dimColor} bg={p.bg} />
          <DimV y1={ry(355)} y2={ry(1480)} xAnchor={rx(DATUMS.BACKDROP_X2)} xDim={rx(1045)} label="1125 mm CLEAR" color={p.dimColor} bg={p.bg} />
        </g>
      )}

      {showBalloons && (
        <g>
          <PartBalloon num={13} partId="P-13" tx={rx(320)} ty={ry(1520)} bx={rx(-45)} by={ry(1520)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
          <PartBalloon num={11} partId="P-11" tx={rx(DATUMS.BACKDROP_X1 + 30)} ty={ry(1200)} bx={rx(-45)} by={ry(1200)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
          <PartBalloon num={14} partId="P-14" tx={rx(310)} ty={ry(980)} bx={rx(-45)} by={ry(980)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
          <PartBalloon num={12} partId="P-12" tx={rx(DATUMS.BACKDROP_X1 + 36)} ty={ry(450)} bx={rx(-45)} by={ry(450)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
        </g>
      )}

      {/* RIGHT COLUMN: 3 ENLARGED JOINERY DETAILS (D1, D2, D3) */}
      {/* DETAIL D1: BEEHIVE COIL STEPPED LAMINATION */}
      <g transform="translate(755, 72)">
        <rect x="0" y="0" width="775" height="270" fill={p.bg} stroke={p.paperStroke} strokeWidth="1.4" />
        <text x="16" y="25" fontSize="12.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif" fill={p.ink}>
          DETAIL D1: 9-TIER BEEHIVE LAMINATION &amp; BOLT REVEAL (SCALE 1:1)
        </text>
        <line x1="16" y1="33" x2="759" y2="33" stroke={p.paperStroke} strokeWidth="0.8" opacity="0.4" />

        <g transform="translate(55, 65)">
          <rect x="60" y="10" width="24" height="175" fill={`url(#ply-hatch-${theme})`} stroke={p.ink} strokeWidth="1.5" />
          <text x="72" y="198" textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
            P-02 ({t1}mm)
          </text>
          <rect x="52" y="148" width="44" height="18" fill={p.woodFill} stroke={p.ink} strokeWidth="1.3" />
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(84, ${18 + i * 42})`}>
              <rect x="0" y="0" width="24" height="38" fill={p.hiveFill} stroke={p.ink} strokeWidth="1.2" />
              <rect x="24" y="3" width="18" height="32" rx="6" fill={p.hiveFill} stroke={p.ink} strokeWidth="1.2" />
              <rect x="-12" y="16" width="28" height="6" fill={p.accent} fillOpacity="0.35" stroke={p.accent} strokeWidth="0.8" />
            </g>
          ))}
        </g>

        <g transform="translate(275, 68)" fontSize="10.8" fontFamily="IBM Plex Sans, sans-serif" fill={p.inkMuted}>
          <text x="0" y="14" fontWeight="700" fill={p.accent}>
            9-TIER SKEP LAMINATION &amp; 7-BOLT REVEAL
          </text>
          <text x="0" y="36">• 4 upper arched crown tiers + 5 horizontal side coil pairs.</text>
          <text x="0" y="56">• Core: {t1}mm Lite-Ply bonded to P-02; Front: {t1}mm bullnose roundover.</text>
          <text x="0" y="76">• Alignment: 2× Ø8mm beech dowels per tier prevent slippage.</text>
          <text x="0" y="96">• Window Reveal (P-06): 9mm liner + 7× M6 bolts &amp; decorative arch rivets.</text>
          <text x="0" y="122" fontWeight="600" fontFamily="IBM Plex Mono, monospace" fill={p.ink}>
            TOTAL RELIEF PROJECTION: {t1 * 2} mm PROUD OF BACKDROP FACE
          </text>
        </g>
      </g>

      {/* DETAIL D2: SILL LEDGE & CORBEL MORTISE */}
      <g transform="translate(755, 360)">
        <rect x="0" y="0" width="775" height="265" fill={p.bg} stroke={p.paperStroke} strokeWidth="1.4" />
        <text x="16" y="25" fontSize="12.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif" fill={p.ink}>
          DETAIL D2: PUPPET SILL LEDGE & CORBEL JOINT (SCALE 1:1)
        </text>
        <line x1="16" y1="33" x2="759" y2="33" stroke={p.paperStroke} strokeWidth="0.8" opacity="0.4" />

        <g transform="translate(65, 62)">
          {/* Backdrop */}
          <rect x="40" y="0" width="24" height="175" fill={`url(#ply-hatch-${theme})`} stroke={p.ink} strokeWidth="1.5" />
          {/* Sill P-03 (28 mm laminated) */}
          <rect x="20" y="45" width="135" height="28" rx="4" fill={p.woodFill} stroke={p.ink} strokeWidth="1.5" />
          {/* Corbel P-04 */}
          <path d="M 64 73 L 138 73 Q 105 118 64 158 Z" fill={p.woodFill} stroke={p.ink} strokeWidth="1.4" />
          {/* Screws */}
          <line x1="12" y1="59" x2="58" y2="59" stroke={p.accent} strokeWidth="1.5" strokeDasharray="3 2" />
          <line x1="28" y1="104" x2="80" y2="104" stroke={p.accent} strokeWidth="1.5" strokeDasharray="3 2" />
          <text x="88" y="34" textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fill={p.dimColor}>
            Y = 840 mm DATUM
          </text>
        </g>

        <g transform="translate(275, 68)" fontSize="10.8" fontFamily="IBM Plex Sans, sans-serif" fill={p.inkMuted}>
          <text x="0" y="14" fontWeight="700" fill={p.accent}>
            SILL &amp; CORBEL ASSEMBLY
          </text>
          <text x="0" y="36">• Sill Thickness: 28mm laminated (2×{t1}mm + 4mm cap) with R6 bullnose edge.</text>
          <text x="0" y="56">• Fasteners: 2× M6 silver dome bolts + rear screws into P-03 sill edge.</text>
          <text x="0" y="76">• Corbels (P-04): 72×108mm glued &amp; screwed at X=348 &amp; X=652mm.</text>
          <text x="0" y="96">• Rear Sill Lip: 20mm inner ledge prevents puppet prop snagging on backdrop.</text>
          <text x="0" y="122" fontWeight="600" fontFamily="IBM Plex Mono, monospace" fill={p.ink}>
            SILL LOAD RATING: 8 KG STATIC (DISPLAY PROPS ONLY)
          </text>
        </g>
      </g>

      {/* DETAIL D3: GATE WING & BASE PLINTH FOOTING */}
      <g transform="translate(755, 643)">
        <rect x="0" y="0" width="775" height="265" fill={p.bg} stroke={p.paperStroke} strokeWidth="1.4" />
        <text x="16" y="25" fontSize="12.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif" fill={p.ink}>
          DETAIL D3: GATE WING, BASE PLINTH & GUSSET BRACING (SCALE 1:1)
        </text>
        <line x1="16" y1="33" x2="759" y2="33" stroke={p.paperStroke} strokeWidth="0.8" opacity="0.4" />

        <g transform="translate(55, 62)">
          {/* Floor */}
          <line x1="-15" y1="165" x2="185" y2="165" stroke={p.ink} strokeWidth="1.5" />
          {/* Base Plinth P-01 */}
          <rect x="0" y="147" width="160" height="18" fill={`url(#ply-hatch-${theme})`} stroke={p.ink} strokeWidth="1.5" />
          {/* Backdrop P-02 */}
          <rect x="18" y="12" width="20" height="135" fill={`url(#ply-hatch-${theme})`} stroke={p.ink} strokeWidth="1.5" />
          {/* Gusset P-12 */}
          <polygon points="38,147 135,147 38,30" fill={p.sectionFill} stroke={p.accent} strokeWidth="1.3" strokeDasharray="4 2" />
          {/* Gate cheek hinge */}
          <rect x="38" y="55" width="14" height="92" fill={p.woodFill} stroke={p.ink} strokeWidth="1.3" />
          <text x="90" y="182" textAnchor="middle" fontSize="9" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
            P-01 PLINTH + P-12 GUSSET
          </text>
        </g>

        <g transform="translate(275, 68)" fontSize="10.8" fontFamily="IBM Plex Sans, sans-serif" fill={p.inkMuted}>
          <text x="0" y="14" fontWeight="700" fill={p.accent}>
            BASE & WING JOINT
          </text>
          <text x="0" y="36">• Plinth-to-Backdrop: 6× Ø4.0×30mm countersunk screws upward through P-01 + PVA glue.</text>
          <text x="0" y="56">• Corner Gussets (P-12): Pocket-screwed into P-01 plinth & vertical stiles P-11.</text>
          <text x="0" y="76">• Gate Wings (P-10): {config.gateStyle === 'hinged' ? '2× 75×22mm matte black strap hinges per side; Ø38mm knobs &amp; corner bolt.' : 'Steel L-brackets bolt wings rigidly to P-01.'}</text>
          <text x="0" y="96">• Non-Slip Pads: 4× 2mm EPDM rubber pads recessed under P-01 corners.</text>
        </g>
      </g>
    </CadSheetFrame>
  );
};
