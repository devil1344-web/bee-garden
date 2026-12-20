import { BoothConfig, DATUMS, getPartsList } from './spec';

export function generateBoothDxf(config: BoothConfig): string {
  const lines: string[] = [];

  const push = (...items: (string | number)[]) => {
    for (const item of items) {
      lines.push(String(item));
    }
  };

  const addLine = (layer: string, x1: number, y1: number, x2: number, y2: number) => {
    push('0', 'LINE', '8', layer, '10', x1.toFixed(3), '20', y1.toFixed(3), '30', '0.0', '11', x2.toFixed(3), '21', y2.toFixed(3), '31', '0.0');
  };

  const addArc = (layer: string, cx: number, cy: number, r: number, startDeg: number, endDeg: number) => {
    push('0', 'ARC', '8', layer, '10', cx.toFixed(3), '20', cy.toFixed(3), '30', '0.0', '40', r.toFixed(3), '50', startDeg.toFixed(3), '51', endDeg.toFixed(3));
  };

  const addCircle = (layer: string, cx: number, cy: number, r: number) => {
    push('0', 'CIRCLE', '8', layer, '10', cx.toFixed(3), '20', cy.toFixed(3), '30', '0.0', '40', r.toFixed(3));
  };

  const addRect = (layer: string, x: number, y: number, w: number, h: number) => {
    addLine(layer, x, y, x + w, y);
    addLine(layer, x + w, y, x + w, y + h);
    addLine(layer, x + w, y + h, x, y + h);
    addLine(layer, x, y + h, x, y);
  };

  const addText = (layer: string, x: number, y: number, height: number, text: string) => {
    push('0', 'TEXT', '8', layer, '10', x.toFixed(3), '20', y.toFixed(3), '30', '0.0', '40', height.toFixed(2), '1', text);
  };

  push('0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC');

  push('0', 'SECTION', '2', 'TABLES', '0', 'TABLE', '2', 'LAYER', '70', '6');
  const layers: [string, number][] = [
    ['CUT_PRIMARY_PLY', 1],
    ['CUT_9MM_PLY', 3],
    ['CUT_6MM_PLY', 5],
    ['KERF_BEND', 2],
    ['POSITION_ZONES', 6],
    ['ANNOTATIONS', 7],
  ];
  for (const [name, color] of layers) {
    push('0', 'LAYER', '2', name, '70', '0', '62', color, '6', 'CONTINUOUS');
  }
  push('0', 'ENDTAB', '0', 'ENDSEC');

  push('0', 'SECTION', '2', 'ENTITIES');

  const t1 = config.primaryPlyMm;
  const gateW = config.depthMm - 2 * t1 - 24;

  // 1. P-02 Central Arched Backdrop Panel (680 x 1788mm, X = 160..840)
  addLine('CUT_PRIMARY_PLY', DATUMS.BACKDROP_X1, t1, DATUMS.BACKDROP_X1, DATUMS.BACKDROP_EDGE_Y);
  addLine('CUT_PRIMARY_PLY', DATUMS.BACKDROP_X1, t1, DATUMS.BACKDROP_X2, t1);
  addLine('CUT_PRIMARY_PLY', DATUMS.BACKDROP_X2, t1, DATUMS.BACKDROP_X2, DATUMS.BACKDROP_EDGE_Y);

  const topR = DATUMS.BACKDROP_ARCH_R;
  const topCy = DATUMS.BACKDROP_TOP_Y - topR;
  const topStartDeg = (Math.atan2(DATUMS.BACKDROP_EDGE_Y - topCy, DATUMS.BACKDROP_X2 - 500) * 180) / Math.PI;
  const topEndDeg = 180 - topStartDeg;
  addArc('CUT_PRIMARY_PLY', 500, topCy, topR, topStartDeg, topEndDeg);

  // Puppet Stage Window Cutout (370mm W x 240mm H)
  addLine('CUT_PRIMARY_PLY', 315, 840, 685, 840);
  addLine('CUT_PRIMARY_PLY', 315, 840, 315, 895);
  addLine('CUT_PRIMARY_PLY', 685, 840, 685, 895);
  addArc('CUT_PRIMARY_PLY', 500, 895, 185, 0, 180);
  addText('ANNOTATIONS', 195, 60, 18, `P-02 CENTRAL BACKDROP ${DATUMS.BACKDROP_W}x${1800 - t1}x${t1}mm`);

  // Position zones on left/right open flanks for client dressing
  addCircle('POSITION_ZONES', 120, 1210, 130);
  addCircle('POSITION_ZONES', 880, 1210, 130);
  addText('ANNOTATIONS', 45, 1365, 14, 'SUNFLOWER MOUNT ZONE');

  // 2. P-01 Base Floor Plinth (1000 x depthMm)
  const baseX = 1150;
  addRect('CUT_PRIMARY_PLY', baseX, 0, 1000, config.depthMm);
  addText('ANNOTATIONS', baseX + 30, 40, 18, `P-01 BASE PLINTH 1000x${config.depthMm}x${t1}mm`);

  // 3. P-10L & P-10R Pointed-Picket Gate Wings (400mm H)
  const drawGate = (gx: number) => {
    addRect('CUT_PRIMARY_PLY', gx, 400, gateW, 385);
    const pw = (gateW - 16) / 3;
    for (let i = 0; i < 3; i++) {
      const px = gx + 4 + i * (pw + 4);
      const peakH = i === 1 ? 400 : 382;
      addLine('CUT_9MM_PLY', px, 400, px, 400 + peakH - 35);
      addLine('CUT_9MM_PLY', px, 400 + peakH - 35, px + pw / 2, 400 + peakH);
      addLine('CUT_9MM_PLY', px + pw / 2, 400 + peakH, px + pw, 400 + peakH - 35);
      addLine('CUT_9MM_PLY', px + pw, 400 + peakH - 35, px + pw, 400);
    }
  };
  drawGate(baseX);
  drawGate(baseX + gateW + 60);
  addText('ANNOTATIONS', baseX, 825, 16, `P-10L/R POINTED PICKET GATES ${gateW}x400mm`);

  // 4. P-12 Stability Gussets
  const gusX = 1850;
  const gusW = config.depthMm - 30;
  addLine('CUT_PRIMARY_PLY', gusX, 400, gusX + gusW, 400);
  addLine('CUT_PRIMARY_PLY', gusX, 400, gusX, 940);
  addLine('CUT_PRIMARY_PLY', gusX + gusW, 400, gusX, 940);
  addText('ANNOTATIONS', gusX, 965, 16, `P-12 GUSSET ${gusW}x540x${t1}mm (QTY 2)`);

  // 5. P-05 Beehive Stacked Skep Tiers (4 Crown + 5 Flanking Pairs = 9 Tiers, 610×590mm envelope)
  const hiveX = 1480;
  const crownWidths = [220, 345, 455, 545];
  crownWidths.forEach((tw, idx) => {
    const ty = 1520 - idx * 70;
    addRect('CUT_PRIMARY_PLY', hiveX - tw / 2, ty, tw, 64);
  });
  const sideWidths = [112, 118, 120, 116, 108];
  sideWidths.forEach((sw, i) => {
    const ty = 1246 - i * 62;
    addRect('CUT_PRIMARY_PLY', hiveX - 185 - sw, ty, sw, 58);
    addRect('CUT_PRIMARY_PLY', hiveX + 185, ty, sw, 58);
  });
  addText('ANNOTATIONS', hiveX - 240, 965, 16, 'P-05 BEEHIVE SKEP TIERS (610x590, 4 CROWN + 5 SIDE PAIRS)');

  // 6. P-07 Curved "BEE GARDEN" Arch Header (860×245mm, R680/R580, 4 corner bolts)
  const signCx = 2780;
  const signCy = 50;
  const signInCy = signCy - 15.75; // keeps inner apex at 1684.25 relative to outer apex 1800
  addArc('CUT_9MM_PLY', signCx, signCy, 680, 50.8, 129.2);
  addArc('CUT_9MM_PLY', signCx, signInCy, 580, 51, 129);
  addLine('CUT_9MM_PLY', signCx - 430, signCy + 527, signCx - 365, signInCy + 450.75);
  addLine('CUT_9MM_PLY', signCx + 430, signCy + 527, signCx + 365, signInCy + 450.75);
  // Corner mounting bolt holes matching A-101 (X=122/158/842/878 => ±378 / ±342)
  addCircle('CUT_9MM_PLY', signCx - 378, signCy + 536, 4);
  addCircle('CUT_9MM_PLY', signCx - 342, signCy + 478, 4);
  addCircle('CUT_9MM_PLY', signCx + 378, signCy + 536, 4);
  addCircle('CUT_9MM_PLY', signCx + 342, signCy + 478, 4);
  addText('ANNOTATIONS', signCx - 165, 340, 18, 'P-07 BEE GARDEN ARCH (860x245x9MM, 4 BOLTS)');

  // 7. P-18 Hollow Log Tunnel Kerf Panel & P-19 Stump Plaque
  addRect('KERF_BEND', 2380, 820, 660, 220);
  addText('ANNOTATIONS', 2380, 1055, 16, 'P-18 HOLLOW LOG TUNNEL KERF WRAP 660x220mm');

  addCircle('CUT_9MM_PLY', 2500, 1280, 110);
  addText('ANNOTATIONS', 2380, 1410, 16, 'P-19 STOP SMELL & NOTICE PLAQUE (9MM)');

  // 8. P-03 Straight Sill Bar (bolts centered over P-04 corbels at ±152mm)
  addRect('CUT_PRIMARY_PLY', 1150, 1680, 460, 95);
  addCircle('CUT_PRIMARY_PLY', 1228, 1728, 4);
  addCircle('CUT_PRIMARY_PLY', 1532, 1728, 4);
  addText('ANNOTATIONS', 1150, 1790, 16, 'P-03 STRAIGHT SILL BAR 460x95x28mm (2 BOLTS @ ±152MM)');

  push('0', 'ENDSEC', '0', 'EOF');
  return lines.join('\n');
}

export function generateBomCsv(config: BoothConfig): string {
  const parts = getPartsList(config);
  const header = ['Part ID', 'Balloon', 'Part Name', 'Category', 'Qty', 'Width (mm)', 'Height (mm)', 'Thickness (mm)', 'Material', 'CNC Operation', 'Finish', 'Notes'];
  const rows = parts.map((p) => [
    p.id,
    p.balloon,
    `"${p.name.replace(/"/g, '""')}"`,
    p.category,
    p.qty,
    p.widthMm,
    p.heightMm,
    p.thicknessMm,
    `"${p.material}"`,
    `"${p.cncOp}"`,
    `"${p.finish}"`,
    `"${p.notes.replace(/"/g, '""')}"`,
  ]);
  return [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

export function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
