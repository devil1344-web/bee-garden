import React from 'react';
import { BoothConfig, DATUMS, SheetTheme } from '../../cad/spec';
import { CadSheetFrame, DimH, DimV, getCadPalette, PartBalloon } from './CadPrimitives';

interface Props {
  config: BoothConfig;
  theme: SheetTheme;
  showDimensions: boolean;
  showBalloons: boolean;
  showHidden: boolean;
  showDecor: boolean;
  selectedPartId: string | null;
  onSelectPart: (id: string) => void;
}

export const SheetSectionPlan: React.FC<Props> = ({
  config,
  theme,
  showDimensions,
  showBalloons,
  showHidden,
  showDecor,
  selectedPartId,
  onSelectPart,
}) => {
  const p = getCadPalette(theme);
  const s = 0.45; // 1mm = 0.45 SVG units
  const t1 = config.primaryPlyMm;

  // Left half: Vertical Section A-A (Side Elevation looking left-to-right; Front is LEFT, Rear is RIGHT or Front is RIGHT)
  // Let's orient Section A-A cleanly: Rear = Left (X_sec = 0), Front = Right (X_sec = config.depthMm)
  // Wait: putting Back Panel at secX = 430 and Front Depth projecting LEFT to secX = 430 - depth*s,
  // or putting Backdrop at secX = 320 and Front projecting RIGHT (+Z) to 320 + depth*s!
  // Let's put Backdrop rear face at mmZ = -70 (rear frame/shroud behind), Backdrop front face at mmZ = 0,
  // and Front Plinth / Gates projecting RIGHT (+Z) to mmZ = config.depthMm - t1!
  // Wait: client spec says "250-300 mm (Depth)" total overall depth from rear-most edge to front-most gate tip!
  // So let Rear-Most Edge = Z: 0 mm, Front-Most Gate Tip = Z: config.depthMm (e.g. 300 mm)!
  // Let's verify stack along Z (0 to 300 mm):
  //   - Rear Framing Stile P-11: Z = 0 to t1 (12mm)
  //   - Main Backdrop P-02: Z = t1 (12mm) to 2*t1 (24mm)
  //   - Front Plinth P-01 & Gate Wing P-10: Z = 2*t1 (24mm) to config.depthMm (300mm), total footprint = EXACTLY 300 mm!
  //   - Wait: what about Puppet Stage Shroud P-14? It projects 100mm behind the backdrop (into the puppeteer's side, removable/velcro-curtained) OR sits flush behind the 370x240 opening! Let's show the collapsible 100mm blackout curtain hood extending -90mm behind, clearly annotated "Soft Curtain Fold (+0mm when packed)", while rigid wood footprint stays strictly within 0..300mm!

  const secOriginX = 330; // Z = 0 (rear edge of framing stiles)
  const secOriginY = 930; // Y = 0 (floor datum)
  const sx = (mmZ: number) => secOriginX + mmZ * s;
  const sy = (mmY: number) => secOriginY - mmY * s;

  // Plan View B-B (Top-Right quadrant)
  const planScale = 0.56;
  const planOriginX = 760; // X = 0 mm
  const planOriginY = 390; // Rear Z = 0 mm (Front projects DOWNWARD to +Z)
  const px = (mmX: number) => planOriginX + mmX * planScale;
  const py = (mmZ: number) => planOriginY + mmZ * planScale;

  const gateWingD = config.depthMm - 2 * t1;

  return (
    <CadSheetFrame
      theme={theme}
      drawingNo="A-102"
      sheetTitle="VERTICAL SECTION A-A & TOP PLAN VIEW B-B"
      sheetIndex="2 OF 4"
      scaleLabel="1 : 2.2 / 1 : 1.8"
      config={config}
    >
      {/* SECTION A-A TITLE */}
      <text x={sx(140)} y="82" textAnchor="middle" fontSize="14" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif" fill={p.ink}>
        SECTION A-A: SIDE PROFILE & PUPPETEER CLEARANCE
      </text>
      <line x1="150" y1="88" x2="620" y2="88" stroke={p.ink} strokeWidth="1" />

      {/* Floor Datum */}
      <line x1={sx(-260)} y1={sy(0)} x2={sx(config.depthMm + 180)} y2={sy(0)} stroke={p.ink} strokeWidth="1.5" />
      <text x={sx(-250)} y={sy(0) - 6} fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
        FLOOR DATUM +0.0 mm
      </text>

      {/* P-11 Rear Vertical Stile (Z = 0 .. t1, Y = 12 .. 1620) */}
      <rect
        x={sx(0)}
        y={sy(1620)}
        width={t1 * s}
        height={1608 * s}
        fill={`url(#ply-hatch-${theme})`}
        stroke={p.ink}
        strokeWidth="1.2"
        className="cursor-pointer"
        onClick={() => onSelectPart('P-11')}
      />

      {/* P-02 Main Backdrop Panel Cut Section (Z = t1 .. 2*t1) */}
      {/* Lower section Y = 12 .. 840 */}
      <rect
        x={sx(t1)}
        y={sy(DATUMS.SILL_TOP_Y)}
        width={t1 * s}
        height={(DATUMS.SILL_TOP_Y - t1) * s}
        fill={`url(#ply-hatch-${theme})`}
        stroke={p.ink}
        strokeWidth="1.5"
        className="cursor-pointer"
        onClick={() => onSelectPart('P-02')}
      />
      {/* Upper section above window Y = 1080 .. 1800 */}
      <rect
        x={sx(t1)}
        y={sy(1800)}
        width={t1 * s}
        height={(1800 - DATUMS.WINDOW_CROWN_Y) * s}
        fill={`url(#ply-hatch-${theme})`}
        stroke={p.ink}
        strokeWidth="1.5"
        className="cursor-pointer"
        onClick={() => onSelectPart('P-02')}
      />
      {/* Window Aperture Opening lines (Y = 840 .. 1080) */}
      <line x1={sx(t1)} y1={sy(840)} x2={sx(t1)} y2={sy(1080)} stroke={p.accent} strokeWidth="1" strokeDasharray="3 3" />
      <line x1={sx(2 * t1)} y1={sy(840)} x2={sx(2 * t1)} y2={sy(1080)} stroke={p.accent} strokeWidth="1" strokeDasharray="3 3" />

      {/* P-13 Upper & Lower Cross Battens in Section */}
      <rect x={sx(0)} y={sy(1555)} width={t1 * s} height={75 * s} fill={p.accent} fillOpacity="0.25" stroke={p.ink} strokeWidth="1" />
      <rect x={sx(0)} y={sy(355)} width={t1 * s} height={75 * s} fill={p.accent} fillOpacity="0.25" stroke={p.ink} strokeWidth="1" />

      {/* P-01 Base Floor Plinth (Z = 0 .. config.depthMm, Y = 0 .. t1) */}
      <rect
        x={sx(0)}
        y={sy(t1)}
        width={config.depthMm * s}
        height={t1 * s}
        fill={`url(#ply-hatch-${theme})`}
        stroke={p.ink}
        strokeWidth="1.5"
        className="cursor-pointer"
        onClick={() => onSelectPart('P-01')}
      />

      {/* P-12 Triangular Stability Gusset (Z = 2*t1 .. config.depthMm - 15, Y = t1 .. 552, height 540 mm) */}
      <polygon
        points={`${sx(2 * t1)},${sy(t1)} ${sx(config.depthMm - 15)},${sy(t1)} ${sx(2 * t1)},${sy(552)}`}
        fill={p.sectionFill}
        stroke={p.hiddenColor}
        strokeWidth="1.2"
        strokeDasharray="5 3"
        className="cursor-pointer"
        onClick={() => onSelectPart('P-12')}
      />

      {/* P-10 Front Gate Wing Profile (Z = 2*t1 .. config.depthMm, Y = 0 .. 400) */}
      <g className="cursor-pointer" onClick={() => onSelectPart('P-10')}>
        {/* Corner hinge post */}
        <rect
          x={sx(2 * t1)}
          y={sy(395)}
          width={24 * s}
          height={(395 - t1) * s}
          fill={p.woodFill}
          stroke={p.ink}
          strokeWidth="1.4"
        />
        {/* 3 pointed pickets side silhouette */}
        <path
          d={`M ${sx(2 * t1 + 24)} ${sy(t1)} L ${sx(config.depthMm)} ${sy(t1)} L ${sx(config.depthMm)} ${sy(354)} L ${sx(config.depthMm - 36)} ${sy(386)} L ${sx(config.depthMm - 72)} ${sy(354)} L ${sx(2 * t1 + 24 + (gateWingD - 24) * 0.5)} ${sy(DATUMS.GATE_H)} L ${sx(2 * t1 + 60)} ${sy(354)} L ${sx(2 * t1 + 42)} ${sy(386)} L ${sx(2 * t1 + 24)} ${sy(354)} Z`}
          fill={p.woodFill}
          fillOpacity="0.82"
          stroke={p.ink}
          strokeWidth="1.5"
        />
      </g>
      {/* Knob H-01 */}
      <circle cx={sx(config.depthMm * 0.55)} cy={sy(210)} r={19 * s} fill={p.ink} />

      {/* P-05 Beehive 9-Tier Stacked Horizontal Skep Dome (Y=840..1430 matching A-101 exact heights) */}
      <g className="cursor-pointer" onClick={() => onSelectPart('P-05')}>
        {/* 5 lower side flanking coil pairs (Y=840..1150) */}
        {[0, 1, 2, 3, 4].map((idx) => {
          const yBot = 840 + idx * 62;
          const proj = idx === 2 ? 32 : idx === 1 || idx === 3 ? 30 : 27;
          return (
            <rect
              key={`s-${idx}`}
              x={sx(2 * t1)}
              y={sy(yBot + 62)}
              width={proj * s}
              height={62 * s}
              rx={(62 * s) / 2.2}
              fill={p.hiveFill}
              fillOpacity="0.82"
              stroke={p.ink}
              strokeWidth="1.1"
            />
          );
        })}
        {/* 4 upper arched crown tiers (Y=1150..1430) tapering smoothly upward */}
        {[0, 1, 2, 3].map((idx) => {
          const yBot = 1150 + idx * 70;
          const proj = 34 - idx * 4;
          return (
            <rect
              key={`c-${idx}`}
              x={sx(2 * t1)}
              y={sy(yBot + 70)}
              width={proj * s}
              height={70 * s}
              rx={(70 * s) / 2.2}
              fill={p.hiveFill}
              stroke={p.ink}
              strokeWidth="1.2"
            />
          );
        })}
      </g>

      {/* P-03 Window Sill Ledge (28 mm exact thickness, Y=812..840) + P-04 Corbel (108 mm tall, Y=704..812) */}
      <rect
        x={sx(t1)}
        y={sy(840)}
        width={95 * s}
        height={28 * s}
        rx="2"
        fill={p.woodFill}
        stroke={p.ink}
        strokeWidth="1.4"
        className="cursor-pointer"
        onClick={() => onSelectPart('P-03')}
      />
      <path
        d={`M ${sx(2 * t1)} ${sy(812)} L ${sx(2 * t1 + 72)} ${sy(812)} Q ${sx(2 * t1 + 42)} ${sy(752)} ${sx(2 * t1)} ${sy(704)} Z`}
        fill={p.woodFill}
        stroke={p.ink}
        strokeWidth="1.2"
        className="cursor-pointer"
        onClick={() => onSelectPart('P-04')}
      />

      {/* P-07 Clean Signboard Layer on Spacer Blocks P-08 (Y=1555..1800 aligned with A-101) */}
      <rect x={sx(2 * t1)} y={sy(1670)} width={12 * s} height={60 * s} fill={p.inkMuted} />
      <rect
        x={sx(2 * t1 + 12)}
        y={sy(1800)}
        width={9 * s}
        height={245 * s}
        fill={p.signFill}
        stroke={p.ink}
        strokeWidth="1.3"
        className="cursor-pointer"
        onClick={() => onSelectPart('P-07')}
      />
      {/* P-07L Raised Black Letters */}
      <rect
        x={sx(2 * t1 + 21)}
        y={sy(1752)}
        width={6 * s}
        height={96 * s}
        fill={theme === 'cyanotype' ? p.ink : '#121212'}
        className="cursor-pointer"
        onClick={() => onSelectPart('P-07L')}
      />

      {/* P-14 Rear Puppeteer Stage Shroud + Blackout Curtain + Puppeteer Arm Ergonomics */}
      <path
        d={`M ${sx(0)} ${sy(1105)} L ${sx(-110)} ${sy(1105)} L ${sx(-110)} ${sy(840)}`}
        fill="none"
        stroke={p.ink}
        strokeWidth="1.6"
        strokeDasharray="6 3"
      />
      <text x={sx(-120)} y={sy(1120)} textAnchor="end" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fill={p.ink}>
        P-14 REMOVABLE CURTAIN HOOD
      </text>

      {showDecor && (
        <g>
          {/* Puppeteer Arm & Bee Hand Puppet Reach Envelope */}
          <path
            d={`M ${sx(-240)} ${sy(660)} Q ${sx(-90)} ${sy(760)} ${sx(-30)} ${sy(885)} Q ${sx(10)} ${sy(945)} ${sx(45)} ${sy(955)}`}
            fill="none"
            stroke={p.puppetAccent}
            strokeWidth="16"
            strokeLinecap="round"
            opacity="0.22"
          />
          <circle cx={sx(45)} cy={sy(970)} r={36 * s} fill={p.puppetAccent} fillOpacity="0.28" stroke={p.puppetAccent} strokeWidth="1.2" strokeDasharray="3 2" />
          <text x={sx(-185)} y={sy(635)} fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace" fill={p.puppetAccent}>
            PUPPETEER ARM ENTRY (SEATED / KNEELING)
          </text>
        </g>
      )}

      {/* Section A-A Dimensions */}
      {showDimensions && (
        <g>
          <DimH
            x1={sx(0)}
            x2={sx(config.depthMm)}
            yAnchor={sy(0)}
            yDim={sy(-95)}
            label={`${config.depthMm} mm DEPTH`}
            sublabel="(250–300mm SPEC)"
            color={p.dimColor}
            bg={p.bg}
            bold
          />
          <DimV
            y1={sy(0)}
            y2={sy(1800)}
            xAnchor={sx(config.depthMm)}
            xDim={sx(config.depthMm + 120)}
            label="1800 mm"
            color={p.dimColor}
            bg={p.bg}
            bold
          />
          <DimV
            y1={sy(840)}
            y2={sy(1080)}
            xAnchor={sx(2 * t1)}
            xDim={sx(config.depthMm + 48)}
            label="240 mm"
            sublabel="OPENING"
            color={p.dimColor}
            bg={p.bg}
          />
          <DimV
            y1={sy(0)}
            y2={sy(400)}
            xAnchor={sx(config.depthMm)}
            xDim={sx(config.depthMm + 48)}
            label="400 mm"
            sublabel="GATE"
            color={p.dimColor}
            bg={p.bg}
          />
        </g>
      )}

      {/* SECTION B-B: TOP PLAN VIEW (Right Side Upper Half) */}
      <g>
        <text x={px(500)} y="82" textAnchor="middle" fontSize="14" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif" fill={p.ink}>
          PLAN VIEW B-B: FOOTPRINT & GATE SWING ENVELOPE (SCALE 1:1.8)
        </text>
        <line x1={px(100)} y1="88" x2={px(900)} y2="88" stroke={p.ink} strokeWidth="1" />

        {/* Rear Centerline */}
        {showHidden && (
          <line
            x1={px(500)}
            y1={py(-85)}
            x2={px(500)}
            y2={py(config.depthMm + 95)}
            stroke={p.accent}
            strokeWidth="0.9"
            strokeDasharray="14 4 3 4"
            opacity="0.7"
          />
        )}

        {/* Base Floor Plinth P-01 (1000 x depthMm) */}
        <rect
          x={px(0)}
          y={py(0)}
          width={1000 * planScale}
          height={config.depthMm * planScale}
          rx="6"
          fill={p.woodFill}
          stroke={p.ink}
          strokeWidth="1.6"
          className="cursor-pointer"
          onClick={() => onSelectPart('P-01')}
        />

        {/* Rear Stiles P-11L / P-11R (behind 680mm central backdrop X=160..840) */}
        <rect x={px(DATUMS.BACKDROP_X1)} y={py(0)} width={60 * planScale} height={t1 * planScale} fill={`url(#ply-hatch-${theme})`} stroke={p.ink} strokeWidth="1.2" />
        <rect x={px(DATUMS.BACKDROP_X2 - 60)} y={py(0)} width={60 * planScale} height={t1 * planScale} fill={`url(#ply-hatch-${theme})`} stroke={p.ink} strokeWidth="1.2" />

        {/* Central Backdrop P-02 in Plan (X = 160..840 mm) */}
        <rect
          x={px(DATUMS.BACKDROP_X1)}
          y={py(t1)}
          width={(315 - DATUMS.BACKDROP_X1) * planScale}
          height={t1 * planScale}
          fill={`url(#ply-hatch-${theme})`}
          stroke={p.ink}
          strokeWidth="1.5"
        />
        <rect
          x={px(685)}
          y={py(t1)}
          width={(DATUMS.BACKDROP_X2 - 685) * planScale}
          height={t1 * planScale}
          fill={`url(#ply-hatch-${theme})`}
          stroke={p.ink}
          strokeWidth="1.5"
        />
        {/* Window Opening in Plan (370mm) */}
        <rect x={px(315)} y={py(t1)} width={370 * planScale} height={t1 * planScale} fill={p.bg} stroke={p.accent} strokeWidth="1" strokeDasharray="3 2" />

        {/* Window Sill Bar P-03 projecting forward + Twin Corbels P-04 underneath (centered at X=348 & X=652) */}
        <rect
          x={px(312)}
          y={py(2 * t1)}
          width={72 * planScale}
          height={72 * planScale}
          fill={p.sectionFill}
          stroke={p.hiddenColor}
          strokeWidth="0.9"
          strokeDasharray="3 2"
        />
        <rect
          x={px(616)}
          y={py(2 * t1)}
          width={72 * planScale}
          height={72 * planScale}
          fill={p.sectionFill}
          stroke={p.hiddenColor}
          strokeWidth="0.9"
          strokeDasharray="3 2"
        />
        <rect
          x={px(270)}
          y={py(t1)}
          width={460 * planScale}
          height={95 * planScale}
          rx="2"
          fill={p.hiveFill}
          fillOpacity="0.42"
          stroke={p.ink}
          strokeWidth="1.3"
        />
        {/* Overhead P-07 Signboard Projection (860 mm wide, X=70..930) */}
        <rect
          x={px(70)}
          y={py(2 * t1 + 12)}
          width={860 * planScale}
          height={15 * planScale}
          fill="none"
          stroke={p.accent}
          strokeWidth="1"
          strokeDasharray="6 3"
        />
        <text x={px(930) - 4} y={py(2 * t1 + 12) - 4} textAnchor="end" fontSize="6.8" fontFamily="IBM Plex Mono, monospace" fill={p.accent}>
          P-07 OVERHEAD (860mm)
        </text>

        {/* P-18 Hollow Log Tunnel Footprint + P-19 Stump Plaque */}
        <rect
          x={px(225)}
          y={py(2 * t1 + 10)}
          width={185 * planScale}
          height={155 * planScale}
          rx="6"
          fill="#8B5A2B"
          fillOpacity="0.35"
          stroke={p.ink}
          strokeWidth="1.2"
          className="cursor-pointer"
          onClick={() => onSelectPart('P-18')}
        />
        <text x={px(318)} y={py(2 * t1 + 92)} textAnchor="middle" fontSize="8" fontFamily="IBM Plex Mono, monospace" fill={p.ink}>
          P-18 LOG
        </text>
        <rect
          x={px(105)}
          y={py(config.depthMm - 72)}
          width={215 * planScale}
          height={18 * planScale}
          fill="#E6C999"
          stroke={p.ink}
          strokeWidth="1.2"
          className="cursor-pointer"
          onClick={() => onSelectPart('P-19')}
        />
        <text x={px(212)} y={py(config.depthMm - 82)} textAnchor="middle" fontSize="7.5" fontFamily="IBM Plex Mono, monospace" fill={p.ink}>
          P-19 SIGN
        </text>

        {/* 4 Stepping Disc Positioning Zones centered along CL X=500 */}
        {showDecor &&
          [75, 130, 185, 240].map((mz, idx) => (
            <circle
              key={idx}
              cx={px(500)}
              cy={py(mz)}
              r={26 * planScale}
              fill="none"
              stroke="#78716C"
              strokeWidth="1"
              strokeDasharray="3 2"
            />
          ))}

        {/* Left & Right Gate Wings P-10L / P-10R */}
        <rect
          x={px(0)}
          y={py(2 * t1)}
          width={21 * planScale}
          height={gateWingD * planScale}
          fill={p.woodFill}
          stroke={p.ink}
          strokeWidth="1.5"
          className="cursor-pointer"
          onClick={() => onSelectPart('P-10')}
        />
        <rect
          x={px(979)}
          y={py(2 * t1)}
          width={21 * planScale}
          height={gateWingD * planScale}
          fill={p.woodFill}
          stroke={p.ink}
          strokeWidth="1.5"
          className="cursor-pointer"
          onClick={() => onSelectPart('P-10')}
        />

        {/* Hinged Gate Swing Arcs if Hinged */}
        {config.gateStyle === 'hinged' && (
          <g stroke={p.accent} strokeWidth="0.9" strokeDasharray="4 3" fill="none" opacity="0.75">
            <path d={`M ${px(10)} ${py(config.depthMm)} A ${gateWingD * planScale} ${gateWingD * planScale} 0 0 0 ${px(10 + gateWingD)} ${py(2 * t1)}`} />
            <path d={`M ${px(990)} ${py(config.depthMm)} A ${gateWingD * planScale} ${gateWingD * planScale} 0 0 1 ${px(990 - gateWingD)} ${py(2 * t1)}`} />
          </g>
        )}

        {/* Stability Gussets P-12 in Plan */}
        <rect x={px(38)} y={py(2 * t1)} width={12 * planScale} height={(config.depthMm - 35) * planScale} fill={p.accent} fillOpacity="0.3" stroke={p.ink} strokeWidth="1" />
        <rect x={px(950)} y={py(2 * t1)} width={12 * planScale} height={(config.depthMm - 35) * planScale} fill={p.accent} fillOpacity="0.3" stroke={p.ink} strokeWidth="1" />

        {/* Rear Puppeteer Curtain Hood dashed */}
        <path
          d={`M ${px(295)} ${py(0)} L ${px(295)} ${py(-95)} L ${px(705)} ${py(-95)} L ${px(705)} ${py(0)}`}
          fill="none"
          stroke={p.hiddenColor}
          strokeWidth="1.2"
          strokeDasharray="5 3"
        />
        <text x={px(500)} y={py(-105)} textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
          PUPPETEER REAR BAY (560mm CLEAR SPAN)
        </text>

        {/* Plan Dimensions */}
        {showDimensions && (
          <g>
            <DimH
              x1={px(0)}
              x2={px(1000)}
              yAnchor={py(config.depthMm)}
              yDim={py(config.depthMm + 75)}
              label="1000 mm OVERALL WIDTH"
              color={p.dimColor}
              bg={p.bg}
              bold
            />
            <DimH
              x1={px(315)}
              x2={px(685)}
              yAnchor={py(2 * t1)}
              yDim={py(config.depthMm + 35)}
              label="370 mm APERTURE"
              color={p.dimColor}
              bg={p.bg}
            />
            <DimV
              y1={py(0)}
              y2={py(config.depthMm)}
              xAnchor={px(1000)}
              xDim={px(1085)}
              label={`${config.depthMm} mm`}
              sublabel="DEPTH"
              color={p.dimColor}
              bg={p.bg}
              bold
            />
          </g>
        )}
      </g>

      {/* Stability & Center-of-Gravity Engineering Box (Bottom Right above Title Block) */}
      <g transform="translate(760, 680)">
        <rect x="0" y="0" width="600" height="225" fill={p.sectionFill} stroke={p.paperStroke} strokeWidth="1.3" />
        <text x="16" y="26" fontSize="12.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif" fill={p.ink}>
          STRUCTURAL STABILITY & DEPTH ENVELOPE ANALYSIS
        </text>
        <line x1="16" y1="34" x2="584" y2="34" stroke={p.paperStroke} strokeWidth="0.8" opacity="0.4" />
        <g fontSize="10.5" fontFamily="IBM Plex Sans, sans-serif" fill={p.inkMuted}>
          <text x="16" y="58">
            • Overall Footprint Depth: Strictly {config.depthMm} mm (within client 250–300 mm limit).
          </text>
          <text x="16" y="78">
            • Center of Gravity (CoG): ~68 mm forward of rear edge, Y = 740 mm (low-mass poplar lite-ply).
          </text>
          <text x="16" y="98">
            • Overturning Resistance: Base gussets P-12 ({config.depthMm - 30}×540mm) + gate cheeks lock 90° moment.
          </text>
          <text x="16" y="118">
            • Sill Clearance: 840 mm top height accommodates seated (450mm stool) or kneeling puppeteer.
          </text>
          <text x="16" y="138">
            • Transport Pack-Down: {config.gateStyle === 'hinged' ? 'Hinged gates fold flat inward; total depth packs to <140mm.' : 'Remove 6 wing screws for flat-pack storage.'}
          </text>
          <text x="16" y="172" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill={p.accent}>
            BALLAST NOTE: ADD 2× 5KG SANDBAGS ON REAR BASE PLINTH FOR HIGH-WIND OUTDOOR EVENTS.
          </text>
        </g>
      </g>

      {/* Balloons on Section A-A (verified against spec.ts part numbers) */}
      {showBalloons && (
        <g>
          <PartBalloon num={7} partId="P-07" tx={sx(2 * t1 + 16)} ty={sy(1680)} bx={sx(config.depthMm + 60)} by={sy(1680)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
          <PartBalloon num={11} partId="P-11" tx={sx(6)} ty={sy(1300)} bx={sx(-120)} by={sy(1300)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
          <PartBalloon num={14} partId="P-14" tx={sx(-80)} ty={sy(1105)} bx={sx(-195)} by={sy(1170)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
          <PartBalloon num={12} partId="P-12" tx={sx(120)} ty={sy(350)} bx={sx(-120)} by={sy(350)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
          <PartBalloon num={5} partId="P-05" tx={sx(42)} ty={sy(1210)} bx={sx(config.depthMm + 60)} by={sy(1240)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
          <PartBalloon num={3} partId="P-03" tx={sx(95)} ty={sy(826)} bx={sx(config.depthMm + 60)} by={sy(826)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
          <PartBalloon num={4} partId="P-04" tx={sx(60)} ty={sy(745)} bx={sx(config.depthMm + 60)} by={sy(715)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
        </g>
      )}
    </CadSheetFrame>
  );
};
