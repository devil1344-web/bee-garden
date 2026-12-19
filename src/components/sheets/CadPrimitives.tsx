import React from 'react';
import { BoothConfig, SheetTheme } from '../../cad/spec';

export interface CadPalette {
  bg: string;
  paperStroke: string;
  gridLine: string;
  ink: string;
  inkMuted: string;
  accent: string;
  dimColor: string;
  hiddenColor: string;
  sectionFill: string;
  woodFill: string;
  woodGrain: string;
  hiveFill: string;
  signFill: string;
  greenAccent: string;
  floralFill: string;
  puppetAccent: string;
  balloonBg: string;
  balloonText: string;
}

export function getCadPalette(theme: SheetTheme): CadPalette {
  if (theme === 'cyanotype') {
    return {
      bg: '#0C2D4D',
      paperStroke: '#7DD3FC',
      gridLine: 'rgba(125, 211, 252, 0.16)',
      ink: '#F0F9FF',
      inkMuted: '#93C5FD',
      accent: '#38BDF8',
      dimColor: '#FDE047',
      hiddenColor: '#7DD3FC',
      sectionFill: 'rgba(56, 189, 248, 0.18)',
      woodFill: 'rgba(255, 255, 255, 0.06)',
      woodGrain: 'rgba(147, 197, 253, 0.25)',
      hiveFill: 'rgba(250, 204, 21, 0.16)',
      signFill: 'rgba(255, 255, 255, 0.10)',
      greenAccent: '#86EFAC',
      floralFill: 'rgba(244, 114, 182, 0.16)',
      puppetAccent: '#FBBF24',
      balloonBg: '#0C2D4D',
      balloonText: '#FDE047',
    };
  }
  return {
    bg: '#FFFFFF',
    paperStroke: '#0F172A',
    gridLine: '#E2E8F0',
    ink: '#0F172A',
    inkMuted: '#475569',
    accent: '#1D4ED8',
    dimColor: '#1D4ED8',
    hiddenColor: '#64748B',
    sectionFill: '#F1F5F9',
    woodFill: '#FEF9EE',
    woodGrain: '#D9B98C',
    hiveFill: '#FEF08A',
    signFill: '#FFFBEB',
    greenAccent: '#166534',
    floralFill: '#FCE7F3',
    puppetAccent: '#D97706',
    balloonBg: '#FFFFFF',
    balloonText: '#1D4ED8',
  };
}

interface SheetFrameProps {
  theme: SheetTheme;
  drawingNo: string;
  sheetTitle: string;
  sheetIndex: string;
  scaleLabel: string;
  config: BoothConfig;
  children: React.ReactNode;
}

export const CadSheetFrame: React.FC<SheetFrameProps> = ({
  theme,
  drawingNo,
  sheetTitle,
  sheetIndex,
  scaleLabel,
  config,
  children,
}) => {
  const p = getCadPalette(theme);
  const cols = ['1', '2', '3', '4', '5', '6', '7', '8'];
  const rows = ['F', 'E', 'D', 'C', 'B', 'A'];

  return (
    <>
      <defs>
        <pattern id={`ply-hatch-${theme}`} width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="8" stroke={p.inkMuted} strokeWidth="0.8" opacity="0.55" />
        </pattern>
        <pattern id={`ply-cross-${theme}`} width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M 0 10 L 10 0 M -2 2 L 2 -2 M 8 12 L 12 8" stroke={p.accent} strokeWidth="0.7" opacity="0.4" />
        </pattern>
        <pattern id={`curtain-hatch-${theme}`} width="6" height="6" patternTransform="rotate(-45 0 0)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="6" stroke={p.inkMuted} strokeWidth="0.7" opacity="0.35" />
        </pattern>
      </defs>

      {/* Sheet Paper Background */}
      <rect x="0" y="0" width="1600" height="1120" fill={p.bg} />

      {/* Outer Cut Margin & Inner Neat Border */}
      <rect x="16" y="16" width="1568" height="1088" fill="none" stroke={p.paperStroke} strokeWidth="1" opacity="0.4" />
      <rect x="34" y="34" width="1532" height="1052" fill="none" stroke={p.paperStroke} strokeWidth="2.2" />

      {/* Drawing Zone Index Ticks (1-8, A-F) */}
      {cols.map((col, idx) => {
        const x = 34 + ((idx + 0.5) * 1532) / 8;
        const divX = 34 + (idx * 1532) / 8;
        return (
          <g key={col}>
            {idx > 0 && (
              <>
                <line x1={divX} y1="16" x2={divX} y2="34" stroke={p.paperStroke} strokeWidth="0.8" opacity="0.5" />
                <line x1={divX} y1="1086" x2={divX} y2="1104" stroke={p.paperStroke} strokeWidth="0.8" opacity="0.5" />
              </>
            )}
            <text x={x} y="28" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
              {col}
            </text>
            <text x={x} y="1099" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
              {col}
            </text>
          </g>
        );
      })}
      {rows.map((row, idx) => {
        const y = 34 + ((idx + 0.5) * 1052) / 6;
        const divY = 34 + (idx * 1052) / 6;
        return (
          <g key={row}>
            {idx > 0 && (
              <>
                <line x1="16" y1={divY} x2="34" y2={divY} stroke={p.paperStroke} strokeWidth="0.8" opacity="0.5" />
                <line x1="1566" y1={divY} x2="1584" y2={divY} stroke={p.paperStroke} strokeWidth="0.8" opacity="0.5" />
              </>
            )}
            <text x="25" y={y + 4} textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
              {row}
            </text>
            <text x="1575" y={y + 4} textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
              {row}
            </text>
          </g>
        );
      })}

      {/* Sheet Content */}
      {children}

      {/* Engineering Title Block (Bottom Right: 1126..1566, 932..1086) */}
      <g transform="translate(1126, 932)">
        <rect x="0" y="0" width="440" height="154" fill={p.bg} stroke={p.paperStroke} strokeWidth="2" />
        {/* Horizontal dividers */}
        <line x1="0" y1="34" x2="440" y2="34" stroke={p.paperStroke} strokeWidth="1" />
        <line x1="0" y1="78" x2="440" y2="78" stroke={p.paperStroke} strokeWidth="1" />
        <line x1="0" y1="116" x2="440" y2="116" stroke={p.paperStroke} strokeWidth="1" />
        {/* Vertical dividers */}
        <line x1="255" y1="78" x2="255" y2="154" stroke={p.paperStroke} strokeWidth="1" />
        <line x1="345" y1="116" x2="345" y2="154" stroke={p.paperStroke} strokeWidth="1" />
        <line x1="130" y1="116" x2="130" y2="154" stroke={p.paperStroke} strokeWidth="1" />

        <text x="12" y="14" fontSize="8.5" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
          PROJECT / FABRICATION PACKAGE
        </text>
        <text x="12" y="28" fontSize="12" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif" fill={p.ink}>
          BEE GARDEN PUPPET BOOTH (1000×1800×{config.depthMm}mm)
        </text>

        <text x="12" y="48" fontSize="8.5" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
          SHEET TITLE
        </text>
        <text x="12" y="67" fontSize="13.5" fontWeight="700" fontFamily="IBM Plex Sans, sans-serif" fill={p.accent}>
          {sheetTitle}
        </text>

        <text x="12" y="91" fontSize="8" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
          MATERIAL SPECIFICATION
        </text>
        <text x="12" y="106" fontSize="10.5" fontWeight="600" fontFamily="IBM Plex Sans, sans-serif" fill={p.ink}>
          {config.primaryPlyMm}mm / 9mm / 6mm LITE PLYWOOD
        </text>

        <text x="265" y="91" fontSize="8" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
          TOLERANCE / UNITS
        </text>
        <text x="265" y="106" fontSize="10.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace" fill={p.ink}>
          ±1.0mm · MILLIMETERS
        </text>

        <text x="12" y="129" fontSize="8" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
          PROJECTION (3RD ANGLE)
        </text>
        {/* Third angle projection symbol */}
        <g transform="translate(88, 141)" stroke={p.ink} strokeWidth="1" fill="none">
          <circle cx="0" cy="0" r="7" />
          <circle cx="0" cy="0" r="3.5" />
          <polygon points="14,-4 28,-7 28,7 14,4" />
        </g>

        <text x="140" y="129" fontSize="8" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
          SCALE
        </text>
        <text x="140" y="145" fontSize="11" fontWeight="600" fontFamily="IBM Plex Mono, monospace" fill={p.ink}>
          {scaleLabel}
        </text>

        <text x="265" y="129" fontSize="8" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
          DWG NO.
        </text>
        <text x="265" y="145" fontSize="12" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill={p.accent}>
          {drawingNo}
        </text>

        <text x="355" y="129" fontSize="8" fontFamily="IBM Plex Mono, monospace" fill={p.inkMuted}>
          SHEET / REV
        </text>
        <text x="355" y="145" fontSize="11" fontWeight="600" fontFamily="IBM Plex Mono, monospace" fill={p.ink}>
          {sheetIndex} · A
        </text>
      </g>
    </>
  );
};

interface DimHProps {
  x1: number;
  x2: number;
  yAnchor: number;
  yDim: number;
  label: string;
  sublabel?: string;
  color: string;
  bg: string;
  bold?: boolean;
}

export const DimH: React.FC<DimHProps> = ({ x1, x2, yAnchor, yDim, label, sublabel, color, bg, bold }) => {
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const midX = (minX + maxX) / 2;
  const dir = yDim >= yAnchor ? 1 : -1;
  const extEnd = yDim + dir * 7;
  const extStart = yAnchor + dir * 4;
  const boxW = Math.max(label.length * 7.5 + 14, sublabel ? sublabel.length * 6.5 + 14 : 44);

  return (
    <g>
      <line x1={x1} y1={extStart} x2={x1} y2={extEnd} stroke={color} strokeWidth="0.85" opacity="0.78" />
      <line x1={x2} y1={extStart} x2={x2} y2={extEnd} stroke={color} strokeWidth="0.85" opacity="0.78" />
      <line x1={minX} y1={yDim} x2={maxX} y2={yDim} stroke={color} strokeWidth={bold ? '1.35' : '1.0'} />
      {/* Arrowheads */}
      <polygon points={`${minX},${yDim} ${minX + 8},${yDim - 3} ${minX + 8},${yDim + 3}`} fill={color} />
      <polygon points={`${maxX},${yDim} ${maxX - 8},${yDim - 3} ${maxX - 8},${yDim + 3}`} fill={color} />
      {/* Text mask */}
      <rect x={midX - boxW / 2} y={yDim - (sublabel ? 10 : 8)} width={boxW} height={sublabel ? 24 : 16} fill={bg} rx="2" />
      <text
        x={midX}
        y={yDim + 4}
        textAnchor="middle"
        fontSize={bold ? '12.5' : '11'}
        fontWeight={bold ? '700' : '600'}
        fontFamily="IBM Plex Mono, monospace"
        fill={color}
      >
        {label}
      </text>
      {sublabel && (
        <text x={midX} y={yDim + 16} textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Sans, sans-serif" fill={color} opacity="0.88">
          {sublabel}
        </text>
      )}
    </g>
  );
};

interface DimVProps {
  y1: number;
  y2: number;
  xAnchor: number;
  xDim: number;
  label: string;
  sublabel?: string;
  color: string;
  bg: string;
  bold?: boolean;
  align?: 'left' | 'right' | 'center';
}

export const DimV: React.FC<DimVProps> = ({ y1, y2, xAnchor, xDim, label, sublabel, color, bg, bold }) => {
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  const midY = (minY + maxY) / 2;
  const dir = xDim >= xAnchor ? 1 : -1;
  const extEnd = xDim + dir * 7;
  const extStart = xAnchor + dir * 4;
  const boxW = Math.max(label.length * 7.6 + 14, sublabel ? sublabel.length * 6.5 + 14 : 52);

  return (
    <g>
      <line x1={extStart} y1={y1} x2={extEnd} y2={y1} stroke={color} strokeWidth="0.85" opacity="0.78" />
      <line x1={extStart} y1={y2} x2={extEnd} y2={y2} stroke={color} strokeWidth="0.85" opacity="0.78" />
      <line x1={xDim} y1={minY} x2={xDim} y2={maxY} stroke={color} strokeWidth={bold ? '1.35' : '1.0'} />
      <polygon points={`${xDim},${minY} ${xDim - 3},${minY + 8} ${xDim + 3},${minY + 8}`} fill={color} />
      <polygon points={`${xDim},${maxY} ${xDim - 3},${maxY - 8} ${xDim + 3},${maxY - 8}`} fill={color} />
      <rect x={xDim - boxW / 2} y={midY - 9} width={boxW} height={sublabel ? 26 : 18} fill={bg} rx="2" />
      <text
        x={xDim}
        y={midY + 4}
        textAnchor="middle"
        fontSize={bold ? '12.5' : '11'}
        fontWeight={bold ? '700' : '600'}
        fontFamily="IBM Plex Mono, monospace"
        fill={color}
      >
        {label}
      </text>
      {sublabel && (
        <text x={xDim} y={midY + 16} textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Sans, sans-serif" fill={color} opacity="0.88">
          {sublabel}
        </text>
      )}
    </g>
  );
};

interface PartBalloonProps {
  num: number;
  partId: string;
  tx: number;
  ty: number;
  bx: number;
  by: number;
  palette: CadPalette;
  selectedPartId: string | null;
  onSelectPart: (id: string) => void;
}

export const PartBalloon: React.FC<PartBalloonProps> = ({
  num,
  partId,
  tx,
  ty,
  bx,
  by,
  palette,
  selectedPartId,
  onSelectPart,
}) => {
  const isSelected = selectedPartId === partId;
  return (
    <g
      className="cursor-pointer"
      onClick={(e) => {
        e.stopPropagation();
        onSelectPart(partId);
      }}
    >
      <line x1={tx} y1={ty} x2={bx} y2={by} stroke={isSelected ? palette.puppetAccent : palette.accent} strokeWidth={isSelected ? '1.8' : '1'} />
      <circle cx={tx} cy={ty} r="2.8" fill={isSelected ? palette.puppetAccent : palette.accent} />
      <circle
        cx={bx}
        cy={by}
        r="11.5"
        fill={isSelected ? palette.puppetAccent : palette.balloonBg}
        stroke={isSelected ? palette.puppetAccent : palette.accent}
        strokeWidth="1.5"
      />
      <text
        x={bx}
        y={by + 4}
        textAnchor="middle"
        fontSize="10.5"
        fontWeight="700"
        fontFamily="IBM Plex Mono, monospace"
        fill={isSelected ? '#FFFFFF' : palette.balloonText}
      >
        {num}
      </text>
    </g>
  );
};
