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

export const SheetFrontElevation: React.FC<Props> = ({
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
  const s = 0.45;
  const originX = 255;
  const originY = 930;

  const fx = (mmX: number) => originX + mmX * s;
  const fy = (mmY: number) => originY - mmY * s;

  const t1 = config.primaryPlyMm;
  const winR = DATUMS.WINDOW_ARCH_R * s;
  const topArchR = 560 * s;

  // Centered 680mm Backdrop Panel (X = 160..840 mm, leaving outer flanks open behind flora zones)
  const backdropPath = `
    M ${fx(DATUMS.BACKDROP_X1)} ${fy(t1)}
    L ${fx(DATUMS.BACKDROP_X2)} ${fy(t1)}
    L ${fx(DATUMS.BACKDROP_X2)} ${fy(DATUMS.BACKDROP_EDGE_Y)}
    A ${topArchR} ${topArchR} 0 0 0 ${fx(DATUMS.BACKDROP_X1)} ${fy(DATUMS.BACKDROP_EDGE_Y)}
    Z
  `;

  const windowPath = `
    M ${fx(315)} ${fy(DATUMS.SILL_TOP_Y)}
    L ${fx(315)} ${fy(DATUMS.WINDOW_JAMB_TOP_Y)}
    A ${winR} ${winR} 0 0 1 ${fx(685)} ${fy(DATUMS.WINDOW_JAMB_TOP_Y)}
    L ${fx(685)} ${fy(DATUMS.SILL_TOP_Y)}
    Z
  `;

  const highlightStroke = (id: string, defaultStroke: string, defaultW = 1.4) =>
    selectedPartId === id ? { stroke: p.puppetAccent, strokeWidth: defaultW + 1.4 } : { stroke: defaultStroke, strokeWidth: defaultW };

  // 4 upper arched beehive coils + 5 horizontal flanking roll pairs = 9 tiers
  const crownTiers = [
    { yBot: 1320, h: 52, w: 205, dip: 10 },
    { yBot: 1266, h: 56, w: 345, dip: 15 },
    { yBot: 1210, h: 58, w: 465, dip: 20 },
    { yBot: 1152, h: 60, w: 560, dip: 24 },
  ];

  const sidePairs = [
    { yBot: 1094, h: 58, w: 128 },
    { yBot: 1034, h: 58, w: 134 },
    { yBot: 974, h: 58, w: 136 },
    { yBot: 914, h: 58, w: 132 },
    { yBot: 854, h: 58, w: 124 },
  ];

  // 7 silver dome bolts evenly around window arch reveal rim
  const archBoltAngles = [180, 145, 115, 90, 65, 35, 0];

  return (
    <CadSheetFrame
      theme={theme}
      drawingNo="A-101"
      sheetTitle="FRONT ELEVATION & PLACEMENT ZONES"
      sheetIndex="1 OF 4"
      scaleLabel="1 : 2.2 (A3)"
      config={config}
    >
      <text x={fx(500)} y="82" textAnchor="middle" fontSize="14" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif" fill={p.ink}>
        FRONT ORTHOGRAPHIC ELEVATION — EXACT CLIENT STRUCTURE (SCALE 1:2.2)
      </text>
      <line x1={fx(150)} y1="88" x2={fx(850)} y2="88" stroke={p.ink} strokeWidth="1" />

      {/* Floor Datum Line */}
      <line x1={fx(-110)} y1={fy(0)} x2={fx(1110)} y2={fy(0)} stroke={p.ink} strokeWidth="1.5" />
      <text x={fx(-105)} y={fy(0) - 6} fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
        FLOOR DATUM +0.0 mm
      </text>

      {/* Subtle Positioning-Only Zones (behind sign/panel edges so structure stays hero) */}
      {showDecor && (
        <g opacity="0.88">
          {/* Top L & R Red Bottlebrush & Fern Mounting Zones */}
          <ellipse cx={fx(82)} cy={fy(1595)} rx={105 * s} ry={130 * s} transform={`rotate(28 ${fx(82)} ${fy(1595)})`} fill="none" stroke="#DC2626" strokeWidth="1" strokeDasharray="5 4" />
          <text x={fx(25)} y={fy(1715)} fontSize="7.5" fontFamily="IBM Plex Mono, monospace" fill="#DC2626">
            ZONE: FERN/BRUSH
          </text>
          <ellipse cx={fx(918)} cy={fy(1595)} rx={105 * s} ry={130 * s} transform={`rotate(-28 ${fx(918)} ${fy(1595)})`} fill="none" stroke="#DC2626" strokeWidth="1" strokeDasharray="5 4" />
          <text x={fx(850)} y={fy(1715)} fontSize="7.5" fontFamily="IBM Plex Mono, monospace" fill="#DC2626">
            ZONE: FERN/BRUSH
          </text>

          {/* Upper L & R Sunflower Position Discs */}
          <circle cx={fx(130)} cy={fy(1235)} r={120 * s} fill="#FACC15" fillOpacity="0.1" stroke="#D97706" strokeWidth="1.2" strokeDasharray="6 4" />
          <circle cx={fx(130)} cy={fy(1235)} r={45 * s} fill="none" stroke="#D97706" strokeWidth="0.9" />
          <text x={fx(130)} y={fy(1235) + 3} textAnchor="middle" fontSize="8" fontFamily="IBM Plex Mono, monospace" fill="#B45309">
            SUNFLOWER
          </text>
          <circle cx={fx(870)} cy={fy(1235)} r={120 * s} fill="#FACC15" fillOpacity="0.1" stroke="#D97706" strokeWidth="1.2" strokeDasharray="6 4" />
          <circle cx={fx(870)} cy={fy(1235)} r={45 * s} fill="none" stroke="#D97706" strokeWidth="0.9" />
          <text x={fx(870)} y={fy(1235) + 3} textAnchor="middle" fontSize="8" fontFamily="IBM Plex Mono, monospace" fill="#B45309">
            SUNFLOWER
          </text>

          {/* Mid L & R Pink Cosmos & Daisy Placement Zones */}
          <rect x={fx(10)} y={fy(975)} width={215 * s} height={260 * s} rx="8" fill="#EC4899" fillOpacity="0.06" stroke="#BE185D" strokeWidth="1" strokeDasharray="5 4" />
          <text x={fx(115)} y={fy(855)} textAnchor="middle" fontSize="7.5" fontFamily="IBM Plex Mono, monospace" fill="#BE185D">
            COSMOS / DAISY
          </text>
          <rect x={fx(775)} y={fy(975)} width={215 * s} height={260 * s} rx="8" fill="#EC4899" fillOpacity="0.06" stroke="#BE185D" strokeWidth="1" strokeDasharray="5 4" />
          <text x={fx(882)} y={fy(855)} textAnchor="middle" fontSize="7.5" fontFamily="IBM Plex Mono, monospace" fill="#BE185D">
            COSMOS / DAISY
          </text>

          {/* Mid-Right Butterfly Accent Position */}
          <circle cx={fx(915)} cy={fy(655)} r={46 * s} fill="none" stroke="#EA580C" strokeWidth="1" strokeDasharray="3 3" />
          <text x={fx(915)} y={fy(655) + 3} textAnchor="middle" fontSize="6.5" fontFamily="IBM Plex Mono, monospace" fill="#EA580C">
            B-FLY
          </text>

          {/* Lower L & R Shrub / Foliage Zones */}
          <ellipse cx={fx(155)} cy={fy(520)} rx={95 * s} ry={75 * s} fill="#16A34A" fillOpacity="0.07" stroke="#15803D" strokeWidth="1" strokeDasharray="4 4" />
          <ellipse cx={fx(835)} cy={fy(520)} rx={105 * s} ry={85 * s} fill="#16A34A" fillOpacity="0.07" stroke="#15803D" strokeWidth="1" strokeDasharray="4 4" />
          <text x={fx(835)} y={fy(520) + 3} textAnchor="middle" fontSize="7.5" fontFamily="IBM Plex Mono, monospace" fill="#15803D">
            SHRUB ZONE
          </text>
        </g>
      )}

      {/* P-02 Centered Vertical Backdrop Panel (680 mm Wide, X = 160..840) */}
      <path
        d={backdropPath}
        fill={p.woodFill}
        {...highlightStroke('P-02', p.ink, 1.8)}
        className="cursor-pointer"
        onClick={() => onSelectPart('P-02')}
      />

      {/* Subtle wood grain lines inside P-02 */}
      {[280, 390, 500, 610, 720].map((gx) => (
        <line key={gx} x1={fx(gx)} y1={fy(t1)} x2={fx(gx)} y2={fy(DATUMS.BACKDROP_EDGE_Y - 10)} stroke={p.woodGrain} strokeWidth="0.6" opacity="0.5" />
      ))}

      {/* Hidden Rear Framing & Centerline */}
      {showHidden && (
        <g>
          <line x1={fx(500)} y1={fy(-30)} x2={fx(500)} y2={fy(1840)} stroke={p.accent} strokeWidth="0.9" strokeDasharray="16 4 3 4" opacity="0.7" />
          <text x={fx(500) + 5} y={fy(1830)} fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fill={p.accent}>
            CL
          </text>
          <rect x={fx(DATUMS.BACKDROP_X1)} y={fy(1620)} width={60 * s} height={1608 * s} fill="none" stroke={p.hiddenColor} strokeWidth="1" strokeDasharray="5 4" />
          <rect x={fx(DATUMS.BACKDROP_X2 - 60)} y={fy(1620)} width={60 * s} height={1608 * s} fill="none" stroke={p.hiddenColor} strokeWidth="1" strokeDasharray="5 4" />
          <rect x={fx(220)} y={fy(1555)} width={560 * s} height={75 * s} fill="none" stroke={p.hiddenColor} strokeWidth="1" strokeDasharray="5 4" />
          <rect x={fx(220)} y={fy(355)} width={560 * s} height={75 * s} fill="none" stroke={p.hiddenColor} strokeWidth="1" strokeDasharray="5 4" />
        </g>
      )}

      {/* P-05 9-Tier Stacked Horizontal Yellow Beehive Dome */}
      <g className="cursor-pointer" onClick={() => onSelectPart('P-05')}>
        {/* 5 Side Horizontal Flanking Roll Pairs */}
        {sidePairs.map((row, idx) => {
          const rCap = (row.h * s) / 2;
          return (
            <g key={`side-${idx}`}>
              <rect
                x={fx(315 - row.w)}
                y={fy(row.yBot + row.h)}
                width={row.w * s}
                height={row.h * s}
                rx={rCap}
                fill={p.hiveFill}
                {...highlightStroke('P-05', p.ink, 1.2)}
              />
              <rect
                x={fx(685)}
                y={fy(row.yBot + row.h)}
                width={row.w * s}
                height={row.h * s}
                rx={rCap}
                fill={p.hiveFill}
                {...highlightStroke('P-05', p.ink, 1.2)}
              />
            </g>
          );
        })}

        {/* 4 Upper Arched Crown Tiers */}
        {[...crownTiers].reverse().map((tier, idx) => {
          const halfW = (tier.w / 2) * s;
          const rCap = (tier.h * s) / 2;
          const yTop = fy(tier.yBot + tier.h);
          const yBot = fy(tier.yBot);
          const dip = tier.dip * s;
          const d = `
            M ${fx(500) - halfW + rCap} ${yBot}
            Q ${fx(500)} ${yBot - dip * 1.4} ${fx(500) + halfW - rCap} ${yBot}
            A ${rCap} ${rCap} 0 0 0 ${fx(500) + halfW - rCap} ${yTop}
            Q ${fx(500)} ${yTop - dip * 1.5} ${fx(500) - halfW + rCap} ${yTop}
            A ${rCap} ${rCap} 0 0 0 ${fx(500) - halfW + rCap} ${yBot}
            Z
          `;
          return <path key={`crown-${idx}`} d={d} fill={p.hiveFill} {...highlightStroke('P-05', p.ink, 1.25)} />;
        })}
      </g>

      {/* P-06 Window Inner Arch Reveal Frame with 7 Silver Bolts */}
      <path
        d={`
          M ${fx(287)} ${fy(DATUMS.SILL_TOP_Y)}
          L ${fx(287)} ${fy(DATUMS.WINDOW_JAMB_TOP_Y)}
          A ${213 * s} ${213 * s} 0 0 1 ${fx(713)} ${fy(DATUMS.WINDOW_JAMB_TOP_Y)}
          L ${fx(713)} ${fy(DATUMS.SILL_TOP_Y)}
          Z
        `}
        fill={p.woodFill}
        {...highlightStroke('P-06', p.ink, 1.4)}
        className="cursor-pointer"
        onClick={() => onSelectPart('P-06')}
      />
      {/* 7 Silver Carriage Bolts along Arch Rim */}
      {archBoltAngles.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const bx = 500 + Math.cos(rad) * 199;
        const by = DATUMS.WINDOW_JAMB_TOP_Y + Math.sin(rad) * 199;
        return (
          <g key={deg}>
            <circle cx={fx(bx)} cy={fy(by)} r="3.6" fill="#E2E8F0" stroke="#475569" strokeWidth="0.9" />
            <circle cx={fx(bx) - 0.8} cy={fy(by) - 0.8} r="1.2" fill="#FFFFFF" />
          </g>
        );
      })}

      {/* Puppet Window Clear Aperture (370 × 240 mm) */}
      <path d={windowPath} fill={theme === 'cyanotype' ? '#071B30' : '#D98E34'} fillOpacity={theme === 'cyanotype' ? '1' : '0.32'} stroke={p.ink} strokeWidth="1.8" />
      <path d={windowPath} fill={`url(#curtain-hatch-${theme})`} opacity="0.45" />

      {/* P-03 Clean Straight Sill Bar + 2 Silver Bolts + P-04 Corbels */}
      <g className="cursor-pointer" onClick={() => onSelectPart('P-04')}>
        <path d={`M ${fx(320)} ${fy(812)} L ${fx(375)} ${fy(812)} L ${fx(375)} ${fy(725)} Q ${fx(365)} ${fy(705)} ${fx(330)} ${fy(705)} Z`} fill={p.woodFill} {...highlightStroke('P-04', p.ink, 1.3)} />
        <path d={`M ${fx(680)} ${fy(812)} L ${fx(625)} ${fy(812)} L ${fx(625)} ${fy(725)} Q ${fx(635)} ${fy(705)} ${fx(670)} ${fy(705)} Z`} fill={p.woodFill} {...highlightStroke('P-04', p.ink, 1.3)} />
      </g>
      <g className="cursor-pointer" onClick={() => onSelectPart('P-03')}>
        <rect x={fx(270)} y={fy(840)} width={460 * s} height={28 * s} rx="2" fill={p.woodFill} {...highlightStroke('P-03', p.ink, 1.5)} />
        {/* 2 Silver Carriage Bolts over corbels */}
        <circle cx={fx(348)} cy={fy(826)} r="4" fill="#E2E8F0" stroke="#475569" strokeWidth="1" />
        <circle cx={fx(652)} cy={fy(826)} r="4" fill="#E2E8F0" stroke="#475569" strokeWidth="1" />
      </g>

      {/* P-07 Clean Curved "BEE GARDEN" Arch Header (NO Bee Kind plaque, NO cartoon bees, 4 silver bolts) */}
      <g className="cursor-pointer" onClick={() => onSelectPart('P-07')}>
        <path
          d={`
            M ${fx(85)} ${fy(1545)}
            A ${640 * s} ${640 * s} 0 0 1 ${fx(915)} ${fy(1545)}
            L ${fx(835)} ${fy(1445)}
            A ${505 * s} ${505 * s} 0 0 0 ${fx(165)} ${fy(1445)}
            Z
          `}
          fill={p.signFill}
          {...highlightStroke('P-07', p.ink, 1.8)}
        />
        <defs>
          <path id="cleanBeeGardenArc" d={`M ${fx(145)} ${fy(1522)} A ${555 * s} ${555 * s} 0 0 1 ${fx(855)} ${fy(1522)}`} />
        </defs>
        <text
          fontSize="36"
          fontWeight="800"
          letterSpacing="3"
          fontFamily="Plus Jakarta Sans, sans-serif"
          fill={p.greenAccent}
          className="cursor-pointer"
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart('P-07L');
          }}
        >
          <textPath href="#cleanBeeGardenArc" startOffset="50%" textAnchor="middle">
            BEE GARDEN
          </textPath>
        </text>
        {/* 4 Silver Mounting Bolts at sign corners */}
        {[
          [116, 1552],
          [175, 1482],
          [884, 1552],
          [825, 1482],
        ].map(([bx, by], i) => (
          <g key={i}>
            <circle cx={fx(bx)} cy={fy(by)} r="4.5" fill="#E2E8F0" stroke="#475569" strokeWidth="1" />
            <circle cx={fx(bx) - 1} cy={fy(by) - 1} r="1.4" fill="#FFFFFF" />
          </g>
        ))}
      </g>

      {/* P-18 Hollow Bark-Textured Log Tunnel (Left Side Structural Prop) */}
      <g className="cursor-pointer" onClick={() => onSelectPart('P-18')}>
        <ellipse cx={fx(315)} cy={fy(290)} rx={95 * s} ry={108 * s} fill="#8B5A2B" fillOpacity="0.82" {...highlightStroke('P-18', p.ink, 1.6)} />
        <ellipse cx={fx(358)} cy={fy(275)} rx={92 * s} ry={104 * s} fill="#6F4420" {...highlightStroke('P-18', p.ink, 1.6)} />
        {/* Dark Hollow Cavity Opening */}
        <ellipse cx={fx(365)} cy={fy(275)} rx={66 * s} ry={78 * s} fill="#1E140B" stroke="#A07040" strokeWidth="1.2" />
        <text x={fx(365)} y={fy(275) + 3} textAnchor="middle" fontSize="8" fontFamily="IBM Plex Mono, monospace" fill="#FDE68A">
          P-18 LOG
        </text>
      </g>

      {/* P-19 "Stop Smell and Notice" Stump Sign Plaque (Left Front) */}
      <g className="cursor-pointer" onClick={() => onSelectPart('P-19')}>
        <ellipse cx={fx(205)} cy={fy(198)} rx={98 * s} ry={136 * s} fill="#E6C999" stroke="#78471E" strokeWidth="5.5" />
        <ellipse cx={fx(205)} cy={fy(198)} rx={90 * s} ry={128 * s} fill="none" stroke={selectedPartId === 'P-19' ? p.puppetAccent : '#78471E'} strokeWidth="1.2" />
        <text x={fx(205)} y={fy(252)} textAnchor="middle" fontSize="11.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif" fill="#256630">
          Stop
        </text>
        <text x={fx(205)} y={fy(220)} textAnchor="middle" fontSize="11.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif" fill="#256630">
          Smell
        </text>
        <text x={fx(205)} y={fy(188)} textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif" fill="#256630">
          and Notice
        </text>
        {/* Green 2-leaf sprout graphic */}
        <line x1={fx(205)} y1={fy(110)} x2={fx(205)} y2={fy(158)} stroke="#256630" strokeWidth="2" />
        <ellipse cx={fx(190)} cy={fy(146)} rx="7" ry="3.5" transform={`rotate(30 ${fx(190)} ${fy(146)})`} fill="#256630" />
        <ellipse cx={fx(220)} cy={fy(146)} rx="7" ry="3.5" transform={`rotate(-30 ${fx(220)} ${fy(146)})`} fill="#256630" />
      </g>

      {/* Center Walkway 4 Stepping Disc Positioning Zones */}
      {showDecor && (
        <g opacity="0.9">
          {[56, 98, 140, 182].map((ym, i) => (
            <ellipse key={i} cx={fx(535)} cy={fy(ym)} rx={74 * s} ry={16 * s} fill={p.sectionFill} stroke="#78716C" strokeWidth="1.1" strokeDasharray="4 3" />
          ))}
          <text x={fx(535)} y={fy(32)} textAnchor="middle" fontSize="7" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
            4× STEPPING DISC POSITIONS
          </text>
          {/* Minor Bug Accent Markers */}
          <circle cx={fx(315)} cy={fy(408)} r="8" fill="#DC2626" fillOpacity="0.2" stroke="#DC2626" strokeWidth="0.9" strokeDasharray="2 2" />
          <circle cx={fx(385)} cy={fy(115)} r="10" fill="#D97706" fillOpacity="0.2" stroke="#D97706" strokeWidth="0.9" strokeDasharray="2 2" />
          <circle cx={fx(725)} cy={fy(105)} r="8" fill="#059669" fillOpacity="0.2" stroke="#059669" strokeWidth="0.9" strokeDasharray="2 2" />
          <circle cx={fx(815)} cy={fy(105)} r="8" fill="#DC2626" fillOpacity="0.2" stroke="#DC2626" strokeWidth="0.9" strokeDasharray="2 2" />
        </g>
      )}

      {/* P-01 Base Floor Plinth + Front Threshold Beam (Full 1000 mm Width) */}
      <g className="cursor-pointer" onClick={() => onSelectPart('P-01')}>
        <rect x={fx(0)} y={fy(34)} width={1000 * s} height={34 * s} fill={p.woodFill} {...highlightStroke('P-01', p.ink, 1.8)} />
        <line x1={fx(0)} y1={fy(t1)} x2={fx(1000)} y2={fy(t1)} stroke={p.ink} strokeWidth="0.8" opacity="0.5" />
      </g>

      {/* P-10 Front 3-Picket Gate Wings & Corner Posts (Exact 400mm Height, Dark Hinges, Black Knobs, Bottom Silver Bolt) */}
      <g className="cursor-pointer" onClick={() => onSelectPart('P-10')}>
        {/* Left Gate */}
        <rect x={fx(0)} y={fy(392)} width={34 * s} height={392 * s} rx="2" fill={p.woodFill} {...highlightStroke('P-10', p.ink, 1.6)} />
        <path
          d={`M ${fx(34)} ${fy(12)} L ${fx(128)} ${fy(12)} L ${fx(128)} ${fy(362)} L ${fx(112)} ${fy(384)} L ${fx(96)} ${fy(362)} L ${fx(81)} ${fy(400)} L ${fx(65)} ${fy(362)} L ${fx(49)} ${fy(384)} L ${fx(34)} ${fy(362)} Z`}
          fill={p.woodFill}
          {...highlightStroke('P-10', p.ink, 1.4)}
        />
        {/* 2 Dark Vertical Strap Hinges */}
        <rect x={fx(22)} y={fy(330)} width="5" height="24" fill="#1E293B" />
        <rect x={fx(22)} y={fy(125)} width="5" height="24" fill="#1E293B" />
        {/* Black Door Knob + Lower Silver Bolt */}
        <circle cx={fx(82)} cy={fy(215)} r={16 * s} fill={p.ink} />
        <circle cx={fx(105)} cy={fy(46)} r="3" fill="#E2E8F0" stroke="#475569" strokeWidth="0.8" />

        {/* Right Gate */}
        <rect x={fx(966)} y={fy(392)} width={34 * s} height={392 * s} rx="2" fill={p.woodFill} {...highlightStroke('P-10', p.ink, 1.6)} />
        <path
          d={`M ${fx(966)} ${fy(12)} L ${fx(872)} ${fy(12)} L ${fx(872)} ${fy(362)} L ${fx(888)} ${fy(384)} L ${fx(904)} ${fy(362)} L ${fx(919)} ${fy(400)} L ${fx(935)} ${fy(362)} L ${fx(951)} ${fy(384)} L ${fx(966)} ${fy(362)} Z`}
          fill={p.woodFill}
          {...highlightStroke('P-10', p.ink, 1.4)}
        />
        <rect x={fx(966)} y={fy(330)} width="5" height="24" fill="#1E293B" />
        <rect x={fx(966)} y={fy(125)} width="5" height="24" fill="#1E293B" />
        <circle cx={fx(918)} cy={fy(215)} r={16 * s} fill={p.ink} />
        <circle cx={fx(895)} cy={fy(46)} r="3" fill="#E2E8F0" stroke="#475569" strokeWidth="0.8" />
      </g>

      {/* Orthographic Dimensions */}
      {showDimensions && (
        <g>
          <DimH x1={fx(0)} x2={fx(1000)} yAnchor={fy(0)} yDim={fy(-115)} label="1000 mm (100 cm)" sublabel="OVERALL WIDTH" color={p.dimColor} bg={p.bg} bold />
          <DimH x1={fx(DATUMS.BACKDROP_X1)} x2={fx(DATUMS.BACKDROP_X2)} yAnchor={fy(1800)} yDim={fy(1885)} label="680 mm PANEL" color={p.dimColor} bg={p.bg} />
          <DimH x1={fx(315)} x2={fx(685)} yAnchor={fy(915)} yDim={fy(1010)} label="370 mm" color="#FFFFFF" bg="#1E293B" bold />
          <DimV y1={fy(0)} y2={fy(1800)} xAnchor={fx(1000)} xDim={fx(1210)} label="1800 mm" sublabel="OVERALL HEIGHT" color={p.dimColor} bg={p.bg} bold />
          <DimV y1={fy(0)} y2={fy(DATUMS.SILL_TOP_Y)} xAnchor={fx(1000)} xDim={fx(1095)} label="840 mm" sublabel="SILL TOP" color={p.dimColor} bg={p.bg} />
          <DimV y1={fy(DATUMS.SILL_TOP_Y)} y2={fy(DATUMS.WINDOW_CROWN_Y)} xAnchor={fx(590)} xDim={fx(615)} label="240 mm" color="#FFFFFF" bg="#1E293B" bold />
          <DimV y1={fy(0)} y2={fy(DATUMS.GATE_H)} xAnchor={fx(0)} xDim={fx(-115)} label="400 mm" sublabel="GATE HEIGHT" color={p.dimColor} bg={p.bg} bold />
        </g>
      )}

      {/* Part Balloons */}
      {showBalloons && (
        <g>
          <PartBalloon num={7} partId="P-07" tx={fx(185)} ty={fy(1585)} bx={fx(-75)} by={fy(1615)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
          <PartBalloon num={5} partId="P-05" tx={fx(660)} ty={fy(1210)} bx={fx(1080)} by={fy(1225)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
          <PartBalloon num={2} partId="P-02" tx={fx(225)} ty={fy(1355)} bx={fx(-75)} by={fy(1355)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
          <PartBalloon num={6} partId="P-06" tx={fx(298)} ty={fy(965)} bx={fx(-75)} by={fy(965)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
          <PartBalloon num={3} partId="P-03" tx={fx(275)} ty={fy(826)} bx={fx(-75)} by={fy(826)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
          <PartBalloon num={4} partId="P-04" tx={fx(348)} ty={fy(745)} bx={fx(-75)} by={fy(725)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
          <PartBalloon num={15} partId="P-18" tx={fx(355)} ty={fy(340)} bx={fx(-75)} by={fy(465)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
          <PartBalloon num={16} partId="P-19" tx={fx(165)} ty={fy(220)} bx={fx(-115)} by={fy(280)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
          <PartBalloon num={10} partId="P-10" tx={fx(18)} ty={fy(180)} bx={fx(-115)} by={fy(110)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
          <PartBalloon num={1} partId="P-01" tx={fx(860)} ty={fy(16)} bx={fx(1080)} by={fy(75)} palette={p} selectedPartId={selectedPartId} onSelectPart={onSelectPart} />
        </g>
      )}

      {/* Right Column: Auxiliary Gate Leaf View & Key Structural Changes */}
      <g transform="translate(945, 76)">
        <rect x="0" y="0" width="590" height="395" fill={p.sectionFill} stroke={p.paperStroke} strokeWidth="1.3" />
        <text x="18" y="28" fontSize="13" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif" fill={p.ink}>
          AUXILIARY VIEW: P-10 POINTED-PICKET GATE LEAF (SCALE 1:2)
        </text>
        <line x1="18" y1="36" x2="572" y2="36" stroke={p.paperStroke} strokeWidth="0.8" opacity="0.4" />

        {(() => {
          const gs = 0.65;
          const gateW = config.depthMm - 2 * t1 - 24;
          const gx = 95;
          const gy = 335;
          const pw = (gateW - 16) / 3;
          return (
            <g className="cursor-pointer" onClick={() => onSelectPart('P-10')}>
              <rect x={gx - 28 * gs} y={gy - 392 * gs} width={28 * gs} height={392 * gs} rx="2" fill={p.woodFill} stroke={p.ink} strokeWidth="1.4" />
              {/* 2 Dark Strap Hinges on Corner Post */}
              <rect x={gx - 22 * gs} y={gy - 335 * gs} width={16 * gs} height={58 * gs} fill="#1E293B" />
              <rect x={gx - 22 * gs} y={gy - 135 * gs} width={16 * gs} height={58 * gs} fill="#1E293B" />
              <rect x={gx} y={gy - 58 * gs} width={gateW * gs} height={38 * gs} fill={p.woodGrain} fillOpacity="0.35" stroke={p.ink} strokeWidth="1" />
              {[0, 1, 2].map((i) => {
                const px = gx + (4 + i * (pw + 4)) * gs;
                const pws = pw * gs;
                const peakMm = i === 1 ? 400 : 382;
                const pyPeak = gy - peakMm * gs;
                const pyShoulder = pyPeak + 32 * gs;
                return (
                  <path
                    key={i}
                    d={`M ${px} ${gy} L ${px} ${pyShoulder} L ${px + pws / 2} ${pyPeak} L ${px + pws} ${pyShoulder} L ${px + pws} ${gy} Z`}
                    fill={p.woodFill}
                    stroke={p.ink}
                    strokeWidth="1.4"
                  />
                );
              })}
              <circle cx={gx + gateW * 0.5 * gs} cy={gy - 215 * gs} r={19 * gs} fill={p.ink} />
              <circle cx={gx + (gateW - 22) * gs} cy={gy - 42 * gs} r={7 * gs} fill="#E2E8F0" stroke="#475569" strokeWidth="1" />
              <DimH x1={gx} x2={gx + gateW * gs} yAnchor={gy} yDim={gy + 28} label={`${gateW} mm LEAF`} color={p.dimColor} bg={p.sectionFill} />
              <DimV y1={gy - 400 * gs} y2={gy} xAnchor={gx - 28 * gs} xDim={gx - 68} label="400 mm" color={p.dimColor} bg={p.sectionFill} bold />
            </g>
          );
        })()}

        <g transform="translate(330, 68)">
          <text x="0" y="16" fontSize="11.5" fontWeight="700" fontFamily="IBM Plex Sans, sans-serif" fill={p.ink}>
            EXACT GATE LEAF SPECIFICATION
          </text>
          <text x="0" y="40" fontSize="10.5" fontFamily="IBM Plex Sans, sans-serif" fill={p.inkMuted}>
            • Peak Height: 400 mm from floor datum
          </text>
          <text x="0" y="58" fontSize="10.5" fontFamily="IBM Plex Sans, sans-serif" fill={p.inkMuted}>
            • Pickets: 3× pointed pickets per wing
          </text>
          <text x="0" y="76" fontSize="10.5" fontFamily="IBM Plex Sans, sans-serif" fill={p.inkMuted}>
            • Hinges: 2× vertical matte black strap hinges
          </text>
          <text x="0" y="94" fontSize="10.5" fontFamily="IBM Plex Sans, sans-serif" fill={p.inkMuted}>
            • Hardware: Ø38mm black knob + corner bolt
          </text>
          <text x="0" y="112" fontSize="10.5" fontFamily="IBM Plex Sans, sans-serif" fill={p.inkMuted}>
            • Base Rail: Front beam links L &amp; R posts
          </text>
        </g>
      </g>

      <g transform="translate(945, 495)">
        <rect x="0" y="0" width="590" height="415" fill={p.bg} stroke={p.paperStroke} strokeWidth="1.3" />
        <text x="18" y="28" fontSize="13" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif" fill={p.ink}>
          STRUCTURE-FIRST COMPLIANCE (NEW CLIENT IMAGE)
        </text>
        <line x1="18" y1="36" x2="572" y2="36" stroke={p.paperStroke} strokeWidth="0.8" opacity="0.4" />
        <g fontSize="10.8" fontFamily="IBM Plex Sans, sans-serif" fill={p.inkMuted}>
          <text x="18" y="64" fontWeight="700" fill={p.accent}>
            1. PRIMARY WOOD STRUCTURE
          </text>
          <text x="28" y="83">• Centered 680 × 1788 mm honey-oak backdrop (X=160–840 mm).</text>
          <text x="28" y="101">• Full 1000 × {config.depthMm} mm plinth deck with raised front threshold beam.</text>
          <text x="28" y="119">• Clean curved &quot;BEE GARDEN&quot; banner with 4 silver corner bolts.</text>
          <text x="28" y="137">• Removed: &quot;Bee Kind&quot; sub-banner, corner bees &amp; flight trails.</text>

          <text x="18" y="168" fontWeight="700" fill={p.accent}>
            2. PUPPET STAGE &amp; 9-TIER BEEHIVE DOME
          </text>
          <text x="28" y="187">• 4 arched upper yellow tiers + 5 horizontal flanking coil pairs.</text>
          <text x="28" y="205">• Window arch reveal (P-06) with 7 silver dome bolts (370×240 clear).</text>
          <text x="28" y="223">• Clean straight sill bar (P-03) with 2 silver bolts + twin corbels.</text>

          <text x="18" y="254" fontWeight="700" fill={p.accent}>
            3. LEFT STRUCTURAL PROPS
          </text>
          <text x="28" y="273">• P-18: Hollow kerf-bent bark log tunnel (Ø210 × 220 mm).</text>
          <text x="28" y="291">• P-19: &quot;Stop Smell and Notice&quot; vertical stump sign (215 × 275 mm).</text>

          <text x="18" y="322" fontWeight="700" fill={p.accent}>
            4. MINOR DRESSING ITEMS (POSITIONING ZONES ONLY)
          </text>
          <text x="28" y="341">• Dashed markers locate sunflowers, cosmos, daisies, bottlebrush,</text>
          <text x="28" y="359">shrubs, 4 stepping discs, butterfly &amp; bug accents for installation.</text>
        </g>
        <rect x="18" y="370" width="554" height="32" fill={p.sectionFill} stroke={p.paperStroke} strokeWidth="0.9" />
        <text x="30" y="390" fontSize="9.8" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill={p.greenAccent}>
          VERIFIED: W=1000mm · H=1800mm · D={config.depthMm}mm · WINDOW=370×240mm · GATE=400mm
        </text>
      </g>
    </CadSheetFrame>
  );
};
