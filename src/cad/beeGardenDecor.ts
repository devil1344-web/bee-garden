import * as THREE from 'three';

export interface DecorBuildResult {
  group: THREE.Group;
  dispose: () => void;
}

interface RawAnchor {
  cx: number;
  floorY: number;
  zBack: number;
  zFront: number;
}

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// =============================================================================
// Procedural Canvas Textures (Color + Bump maps)
// =============================================================================

function createMulchTexture(anisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  const rng = makeRng(42);
  ctx.fillStyle = '#381508';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#181818';
  bCtx.fillRect(0, 0, size, size);

  const palette = ['#7b3113', '#a6451b', '#52200c', '#c25e28', '#3d1608', '#8f3916', '#69280f', '#cf7036'];
  for (let i = 0; i < 3200; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rx = 3.5 + rng() * 8.5;
    const ry = 2.2 + rng() * 5.2;
    const rot = rng() * Math.PI;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(26, 9, 4, 0.42)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();

    const gVal = Math.floor(110 + rng() * 140);
    bCtx.save();
    bCtx.translate(x, y);
    bCtx.rotate(rot);
    bCtx.fillStyle = `rgb(${gVal},${gVal},${gVal})`;
    bCtx.beginPath();
    bCtx.ellipse(0, 0, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.restore();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2.2, 1.3);
  map.anisotropy = anisotropy;

  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2.2, 1.3);
  bump.anisotropy = anisotropy;
  return { map, bump };
}

function createWoodDiscTexture(anisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 512;
  const bCtx = b.getContext('2d')!;

  ctx.fillStyle = '#b88438';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, 512, 512);

  // Crisp weathered grain planks matching darkened golden booth palette
  for (let i = 0; i < 120; i++) {
    const y = (i / 120) * 512;
    const h = 2 + (i % 4);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(98, 56, 16, 0.24)' : 'rgba(232, 186, 102, 0.18)';
    ctx.fillRect(0, y, 512, h);
    bCtx.fillStyle = i % 2 === 0 ? '#787878' : '#b2b2b2';
    bCtx.fillRect(0, y, 512, h * 0.7);
  }

  // Slight organic edge darkening
  const grad = ctx.createRadialGradient(256, 256, 60, 256, 256, 256);
  grad.addColorStop(0, 'rgba(250, 228, 198, 0.12)');
  grad.addColorStop(0.82, 'rgba(125, 82, 42, 0.08)');
  grad.addColorStop(1, 'rgba(72, 44, 20, 0.45)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;

  const bump = new THREE.CanvasTexture(b);
  bump.anisotropy = anisotropy;
  return { map, bump };
}

function createBarkTexture(anisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 512;
  const bCtx = b.getContext('2d')!;

  const rng = makeRng(108);
  ctx.fillStyle = '#5f3b1f';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#303030';
  bCtx.fillRect(0, 0, 512, 512);

  const shades = ['#472b15', '#8d5e36', '#613c20', '#a67448', '#38200f', '#7a4f2c'];
  for (let i = 0; i < 420; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const w = 14 + rng() * 34;
    const h = 4 + rng() * 10;
    ctx.fillStyle = shades[Math.floor(rng() * shades.length)];
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(24, 11, 4, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x, y, w, h);

    const gVal = Math.floor(110 + rng() * 140);
    bCtx.fillStyle = `rgb(${gVal},${gVal},${gVal})`;
    bCtx.fillRect(x + 1, y + 1, w - 2, h - 2);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = anisotropy;

  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = anisotropy;
  return { map, bump };
}

function createLogInnerTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#5c3719';
  ctx.fillRect(0, 0, 256, 256);

  // Brick-like staggered wood blocks matching photo interior of hollow log
  ctx.strokeStyle = '#241206';
  ctx.lineWidth = 3.5;
  const rows = 8;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
    const offset = r % 2 === 0 ? 0 : 21;
    for (let x = offset; x < 256; x += 42) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rh);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

function createStumpSignTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1280;
  const ctx = c.getContext('2d')!;
  ctx.scale(2, 2);

  ctx.fillStyle = '#5f3a1c';
  ctx.fillRect(0, 0, 512, 640);

  // Crisp bright warm oval cut-wood face matching client photo
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(256, 320, 232, 294, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#cfa046';
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#8b5a2b';
  ctx.stroke();
  ctx.clip();

  // Warm vertical wood grain
  for (let i = 0; i < 128; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(155, 102, 42, 0.1)' : 'rgba(255, 250, 230, 0.12)';
    ctx.fillRect(i * 4.1, 0, 2, 640);
  }
  const vignette = ctx.createRadialGradient(256, 320, 115, 256, 320, 292);
  vignette.addColorStop(0, 'rgba(255, 246, 216, 0)');
  vignette.addColorStop(1, 'rgba(152, 98, 36, 0.28)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, 512, 640);

  // Razor-sharp forest-emerald ink matching client photo
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#155624';
  ctx.font = '800 94px "Plus Jakarta Sans", "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Stop', 256, 174);
  ctx.fillText('Smell', 256, 268);
  ctx.font = '800 66px "Plus Jakarta Sans", "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  ctx.fillText('and Notice', 256, 356);

  // Crisp two-leaf sprout icon with center vein highlights
  ctx.strokeStyle = '#1c632b';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(256, 548);
  ctx.lineTo(256, 410);
  ctx.stroke();

  [-1, 1].forEach((side) => {
    ctx.save();
    ctx.translate(256 + side * 52, 468);
    ctx.rotate(side * 0.6);
    ctx.fillStyle = '#257d35';
    ctx.beginPath();
    ctx.moveTo(-side * 52, 0);
    ctx.quadraticCurveTo(0, -40, side * 54, 0);
    ctx.quadraticCurveTo(0, 40, -side * 52, 0);
    ctx.fill();
    ctx.strokeStyle = '#14421d';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-side * 44, 0);
    ctx.lineTo(side * 48, 0);
    ctx.stroke();
    ctx.restore();
  });

  ctx.fillStyle = '#40a846';
  ctx.beginPath();
  ctx.moveTo(256, 392);
  ctx.quadraticCurveTo(238, 422, 256, 446);
  ctx.quadraticCurveTo(274, 422, 256, 392);
  ctx.fill();

  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createSunflowerCenterTexture(anisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 512;
  const bCtx = b.getContext('2d')!;

  const grad = ctx.createRadialGradient(256, 256, 15, 256, 256, 256);
  grad.addColorStop(0, '#140602');
  grad.addColorStop(0.56, '#2d1104');
  grad.addColorStop(0.84, '#5a2508');
  grad.addColorStop(1, '#d9880c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, 512, 512);

  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < 820; i++) {
    const r = Math.sqrt(i / 820) * 244;
    const th = i * golden;
    const x = 256 + Math.cos(th) * r;
    const y = 256 + Math.sin(th) * r;
    const sr = 3.8 + (r / 256) * 2.5;
    ctx.fillStyle = r > 205 ? '#f5b822' : r > 155 ? '#9c5416' : i % 3 === 0 ? '#5c2c0e' : '#190a03';
    ctx.beginPath();
    ctx.arc(x, y, sr, 0, Math.PI * 2);
    ctx.fill();

    bCtx.fillStyle = r > 180 ? '#ffffff' : '#bcbcbc';
    bCtx.beginPath();
    bCtx.arc(x, y, sr * 0.9, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  const bump = new THREE.CanvasTexture(b);
  bump.anisotropy = anisotropy;
  return { map, bump };
}

function createSunflowerPetalTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0, '#a85202');
  grad.addColorStop(0.28, '#d47b04');
  grad.addColorStop(0.75, '#e5a408');
  grad.addColorStop(1, '#edbb0c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  // Fine longitudinal veins
  for (let i = 0; i < 16; i++) {
    const x = 10 + (i / 15) * 108;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(180, 100, 0, 0.22)' : 'rgba(255, 248, 175, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(64 + (x - 64) * 0.4, 256);
    ctx.quadraticCurveTo(x, 128, 64 + (x - 64) * 0.25, 0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createCosmosPetalTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0, '#9e0d4d');
  grad.addColorStop(0.32, '#eb1f77');
  grad.addColorStop(0.8, '#ff59a2');
  grad.addColorStop(1, '#ff8cc2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  for (let i = 0; i < 14; i++) {
    const x = 8 + (i / 13) * 112;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(165, 16, 82, 0.26)' : 'rgba(255, 210, 234, 0.25)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(64 + (x - 64) * 0.2, 256);
    ctx.lineTo(x, 0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createLeafTexture(anisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bCtx = b.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0, '#225114');
  grad.addColorStop(0.5, '#387621');
  grad.addColorStop(1, '#589b32');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);

  // Center midrib
  ctx.strokeStyle = '#7bb44a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 256);
  ctx.lineTo(128, 8);
  ctx.stroke();

  bCtx.strokeStyle = '#e8e8e8';
  bCtx.lineWidth = 6;
  bCtx.beginPath();
  bCtx.moveTo(128, 256);
  bCtx.lineTo(128, 8);
  bCtx.stroke();

  // Diagonal side veins
  ctx.strokeStyle = 'rgba(130, 192, 82, 0.55)';
  ctx.lineWidth = 2.5;
  bCtx.strokeStyle = '#c8c8c8';
  bCtx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const y = 230 - i * 26;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(128, y);
      ctx.quadraticCurveTo(128 + side * 48, y - 16, 128 + side * 110, y - 42);
      ctx.stroke();
      bCtx.beginPath();
      bCtx.moveTo(128, y);
      bCtx.quadraticCurveTo(128 + side * 48, y - 16, 128 + side * 110, y - 42);
      bCtx.stroke();
    });
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  const bump = new THREE.CanvasTexture(b);
  bump.anisotropy = anisotropy;
  return { map, bump };
}

function createRockTexture(anisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 512;
  const bCtx = b.getContext('2d')!;
  const rng = makeRng(77);

  ctx.fillStyle = '#c2a68a';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2000; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 1.2 + rng() * 5.2;
    const colors = ['#9a7e63', '#d9c5ae', '#7a6047', '#ab8f74', '#cbb39a', '#654f3a'];
    ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
    ctx.globalAlpha = 0.25 + rng() * 0.4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const gVal = Math.floor(80 + rng() * 140);
    bCtx.fillStyle = `rgb(${gVal},${gVal},${gVal})`;
    bCtx.globalAlpha = 0.35;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }
  ctx.globalAlpha = 1;
  bCtx.globalAlpha = 1;

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  const bump = new THREE.CanvasTexture(b);
  bump.anisotropy = anisotropy;
  return { map, bump };
}

function createMonarchWingTexture(anisotropy: number, isHind: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  ctx.fillStyle = '#120f0d';
  if (!isHind) {
    // Sculpted upper forewing
    ctx.beginPath();
    ctx.moveTo(20, 390);
    ctx.bezierCurveTo(60, 140, 290, 18, 480, 95);
    ctx.bezierCurveTo(505, 170, 445, 315, 315, 375);
    ctx.bezierCurveTo(195, 420, 75, 420, 20, 390);
    ctx.fill();
    const cells = [
      [62, 355, 175, 160, 275, 155, 155, 345],
      [98, 368, 285, 162, 415, 152, 188, 362],
      [148, 382, 330, 215, 435, 222, 232, 370],
      [120, 310, 140, 128, 225, 98, 210, 275],
      [235, 145, 335, 86, 412, 118, 315, 158],
      [345, 255, 435, 232, 415, 305, 325, 318],
    ];
    ctx.fillStyle = '#f58416';
    cells.forEach(([x0, y0, x1, y1, x2, y2, x3, y3]) => {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x1, y1, x2, y2);
      ctx.lineTo(x3, y3);
      ctx.closePath();
      ctx.fill();
    });
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      const x = 460 - t * 145;
      const y = 115 + t * 235;
      ctx.beginPath();
      ctx.arc(x, y, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x - 18, y - 5, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Sculpted rounded lower hindwing
    ctx.beginPath();
    ctx.moveTo(22, 120);
    ctx.bezierCurveTo(160, 70, 380, 115, 420, 245);
    ctx.bezierCurveTo(445, 355, 310, 455, 170, 415);
    ctx.bezierCurveTo(60, 375, 10, 245, 22, 120);
    ctx.fill();
    ctx.fillStyle = '#f58416';
    for (let i = 0; i < 6; i++) {
      const a = -0.35 + i * 0.25;
      ctx.beginPath();
      ctx.moveTo(55, 175);
      ctx.lineTo(55 + Math.cos(a) * 290, 175 + Math.sin(a) * 220);
      ctx.lineTo(55 + Math.cos(a + 0.19) * 275, 175 + Math.sin(a + 0.19) * 220);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 7; i++) {
      const a = -0.35 + i * 0.22;
      ctx.beginPath();
      ctx.arc(55 + Math.cos(a) * 335, 175 + Math.sin(a) * 255, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createBeeWingTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 128);

  const grad = ctx.createLinearGradient(0, 64, 256, 64);
  grad.addColorStop(0, 'rgba(235, 242, 255, 0.72)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0.35)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(6, 64);
  ctx.bezierCurveTo(60, 12, 210, 8, 248, 52);
  ctx.bezierCurveTo(252, 92, 180, 122, 6, 74);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(55, 42, 28, 0.55)';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.lineWidth = 1.6;
  const veins = [
    [12, 66, 120, 34, 228, 44],
    [18, 69, 130, 64, 232, 68],
    [22, 72, 118, 92, 195, 92],
  ];
  veins.forEach(([x0, y0, x1, y1, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(x1, y1, x2, y2);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

// =============================================================================
// Sculpted Procedural Geometries
// =============================================================================

function createPetalGeometry(length: number, width: number, curveBack = 0.035, cup = 0.018, notched = false): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, length, 6, 9);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i) + length / 2;
    const t = Math.max(0, Math.min(1, y / length));
    if (notched) {
      const profile = Math.pow(t, 0.55) * (0.4 + 0.85 * Math.sin(t * Math.PI * 0.88));
      x *= Math.max(0.2, profile);
      if (t > 0.92) {
        const xn = Math.abs(x) / (width * 0.5 + 0.001);
        y -= Math.cos(xn * Math.PI * 1.5) * 0.006 * ((t - 0.92) / 0.08);
      }
    } else {
      const profile = Math.sin(Math.pow(t, 0.68) * Math.PI);
      x *= 0.25 + 0.98 * profile;
    }
    const z = Math.sin(t * Math.PI) * cup - Math.pow(t, 2.05) * curveBack;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createLeafGeometry(length: number, width: number, arch = 0.055): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, length, 6, 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i) + length / 2;
    const t = Math.max(0, Math.min(1, y / length));
    const profile = Math.sin(Math.pow(t, 0.58) * Math.PI);
    x *= profile * (1 - 0.08 * t);
    const midribFold = Math.abs(x / (width * 0.5 + 0.001)) * 0.018;
    const z = -Math.pow(t, 1.75) * arch + midribFold;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSculptedRockGeo(seed: number, sx: number, sy: number, sz: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n =
      1 +
      0.11 * Math.sin(vx * 3.1 + seed) * Math.cos(vz * 2.7 - seed) +
      0.06 * Math.sin(vy * 4.5 + vx * 2.2 + seed * 1.7);
    let ny = vy * sy * n;
    if (ny < -sy * 0.35) ny = -sy * 0.35 + (ny + sy * 0.35) * 0.22;
    pos.setXYZ(i, vx * sx * n, ny, vz * sz * n);
  }
  geo.computeBoundingBox();
  geo.translate(0, -geo.boundingBox!.min.y, 0);
  geo.computeVertexNormals();
  return geo;
}

function createBeveledDiscGeometry(radius: number, height: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 1.03, 0),
    new THREE.Vector2(radius * 1.04, height * 0.45),
    new THREE.Vector2(radius * 0.99, height * 0.85),
    new THREE.Vector2(radius * 0.92, height),
    new THREE.Vector2(0, height),
  ];
  return new THREE.LatheGeometry(pts, 32);
}

// =============================================================================
// Main Builder
// =============================================================================

export function buildBeeGardenDecor(anisotropy: number, anchor: RawAnchor): DecorBuildResult {
  const { cx, floorY, zBack, zFront } = anchor;
  const group = new THREE.Group();
  group.name = 'BeeGardenClientDecor';
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Textures & Bump maps
  const mulchMaps = createMulchTexture(anisotropy);
  track(mulchMaps.map);
  track(mulchMaps.bump);

  const woodDiscMaps = createWoodDiscTexture(anisotropy);
  track(woodDiscMaps.map);
  track(woodDiscMaps.bump);

  const barkMaps = createBarkTexture(anisotropy);
  track(barkMaps.map);
  track(barkMaps.bump);

  const logInnerTex = track(createLogInnerTexture(anisotropy));
  const stumpSignTex = track(createStumpSignTexture(anisotropy));

  const sunCenterMaps = createSunflowerCenterTexture(anisotropy);
  track(sunCenterMaps.map);
  track(sunCenterMaps.bump);

  const sunPetalTex = track(createSunflowerPetalTexture(anisotropy));
  const cosmosPetalTex = track(createCosmosPetalTexture(anisotropy));

  const leafMaps = createLeafTexture(anisotropy);
  track(leafMaps.map);
  track(leafMaps.bump);

  const rockMaps = createRockTexture(anisotropy);
  track(rockMaps.map);
  track(rockMaps.bump);

  const monarchForeTex = track(createMonarchWingTexture(anisotropy, false));
  const monarchHindTex = track(createMonarchWingTexture(anisotropy, true));
  const beeWingTex = track(createBeeWingTexture(anisotropy));

  // PBR Materials
  const matMulchBase = track(
    new THREE.MeshStandardMaterial({ map: mulchMaps.map, bumpMap: mulchMaps.bump, bumpScale: 0.018, roughness: 0.96, metalness: 0 })
  );
  const matWoodDisc = track(
    new THREE.MeshStandardMaterial({ map: woodDiscMaps.map, bumpMap: woodDiscMaps.bump, bumpScale: 0.008, roughness: 0.85, metalness: 0.02 })
  );
  const matBark = track(
    new THREE.MeshStandardMaterial({ map: barkMaps.map, bumpMap: barkMaps.bump, bumpScale: 0.022, roughness: 0.93, metalness: 0 })
  );
  const matLogInner = track(new THREE.MeshStandardMaterial({ map: logInnerTex, roughness: 0.95, side: THREE.BackSide }));
  const matLogRim = track(new THREE.MeshStandardMaterial({ color: 0xa67647, roughness: 0.86 }));
  const matStumpFace = track(new THREE.MeshStandardMaterial({ map: stumpSignTex, roughness: 0.72 }));
  const matRock = track(
    new THREE.MeshStandardMaterial({ map: rockMaps.map, bumpMap: rockMaps.bump, bumpScale: 0.012, roughness: 0.88, metalness: 0.02 })
  );

  const matStem = track(new THREE.MeshStandardMaterial({ color: 0x3b6f23, roughness: 0.72 }));
  const matLeafDark = track(
    new THREE.MeshStandardMaterial({
      map: leafMaps.map,
      bumpMap: leafMaps.bump,
      bumpScale: 0.006,
      color: 0xd0e4c8,
      roughness: 0.56,
      side: THREE.DoubleSide,
    })
  );
  const matLeafMid = track(
    new THREE.MeshStandardMaterial({
      map: leafMaps.map,
      bumpMap: leafMaps.bump,
      bumpScale: 0.005,
      color: 0xe6f8d0,
      roughness: 0.58,
      side: THREE.DoubleSide,
    })
  );
  const matSunCenter = track(
    new THREE.MeshStandardMaterial({ map: sunCenterMaps.map, bumpMap: sunCenterMaps.bump, bumpScale: 0.014, roughness: 0.94 })
  );
  const matSunPetal = track(new THREE.MeshStandardMaterial({ map: sunPetalTex, roughness: 0.58, envMapIntensity: 0.72, side: THREE.DoubleSide }));
  const matSunPetalInner = track(
    new THREE.MeshStandardMaterial({ map: sunPetalTex, color: 0xffe4a0, roughness: 0.60, envMapIntensity: 0.72, side: THREE.DoubleSide })
  );
  const matCosmosPink = track(new THREE.MeshStandardMaterial({ map: cosmosPetalTex, roughness: 0.48, side: THREE.DoubleSide }));
  const matCosmosCenter = track(new THREE.MeshStandardMaterial({ color: 0xd49206, roughness: 0.76 }));
  const matDaisyWhite = track(new THREE.MeshStandardMaterial({ color: 0xf7f2e3, roughness: 0.60, side: THREE.DoubleSide }));

  const matBlackGloss = track(new THREE.MeshStandardMaterial({ color: 0x0f0d0c, roughness: 0.2, metalness: 0.16 }));
  const matBlackMatte = track(new THREE.MeshStandardMaterial({ color: 0x161311, roughness: 0.72 }));
  const matBeeYellow = track(new THREE.MeshStandardMaterial({ color: 0xd99b06, roughness: 0.52 }));
  const matBeeWing = track(
    new THREE.MeshPhysicalMaterial({
      map: beeWingTex,
      transparent: true,
      depthWrite: false,
      roughness: 0.1,
      metalness: 0.08,
      side: THREE.DoubleSide,
    })
  );
  const matLadybugRed = track(
    new THREE.MeshPhysicalMaterial({ color: 0xe60d15, roughness: 0.1, metalness: 0.05, clearcoat: 1.0, clearcoatRoughness: 0.06 })
  );
  const matBeetleGreen = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x00a850,
      emissive: 0x03381c,
      emissiveIntensity: 0.3,
      roughness: 0.12,
      metalness: 0.94,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    })
  );
  const matMonarchFore = track(
    new THREE.MeshStandardMaterial({ map: monarchForeTex, transparent: true, alphaTest: 0.2, roughness: 0.54, side: THREE.DoubleSide })
  );
  const matMonarchHind = track(
    new THREE.MeshStandardMaterial({ map: monarchHindTex, transparent: true, alphaTest: 0.2, roughness: 0.54, side: THREE.DoubleSide })
  );

  // =========================================================================
  // 1. Mulch / Gravel Bed & 520 Dense Instanced Pebbles
  // =========================================================================
  const bedW = 1.42;
  const bedD = zFront - zBack - 0.01;
  const bedGeo = track(new THREE.BoxGeometry(bedW, 0.016, bedD));
  const bedMesh = new THREE.Mesh(bedGeo, matMulchBase);
  bedMesh.position.set(cx, floorY + 0.008, (zBack + zFront) / 2);
  bedMesh.receiveShadow = true;
  group.add(bedMesh);

  // 4 Dead-Centered Oval Wooden Stepping Stones with EXACT equal 33.6mm mulch gaps
  // Floor span: zBack (-0.365) .. zFront (+0.355) = 0.720 total
  // Sum of stone depths = 2*(0.060 + 0.066 + 0.072 + 0.078) = 0.552
  // 5 equal gaps (wall→0, 0→1, 1→2, 2→3, 3→rail) = 0.168 / 5 = 0.0336 each!
  const discDefs = [
    { x: cx, z: -0.271, rx: 0.118, rz: 0.060 },
    { x: cx, z: -0.112, rx: 0.128, rz: 0.066 },
    { x: cx, z: +0.060, rx: 0.140, rz: 0.072 },
    { x: cx, z: +0.244, rx: 0.154, rz: 0.078 },
  ];

  const chipGeo = track(new THREE.DodecahedronGeometry(0.0175, 0));
  const chipMat = track(new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 }));
  const chipCount = 620;
  const chips = new THREE.InstancedMesh(chipGeo, chipMat, chipCount);
  chips.receiveShadow = true;
  const rng = makeRng(2026);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const chipColors = [0x8c3412, 0x5c200a, 0xb84e20, 0x421506, 0xd1682e, 0x73290e, 0xa14118];
  let placed = 0;
  for (let tries = 0; tries < 1300 && placed < chipCount; tries++) {
    const px = cx + (rng() - 0.5) * (bedW - 0.05);
    const pz = zBack + 0.02 + rng() * (bedD - 0.035);
    // Exact elliptical clearance so mulch neatly fills the 33.6mm channels between every stone
    if (
      discDefs.some((d) => {
        const dx = (px - d.x) / (d.rx * 1.03);
        const dz = (pz - d.z) / (d.rz * 1.04);
        return dx * dx + dz * dz < 1.0;
      })
    ) {
      continue;
    }
    dummy.position.set(px, floorY + 0.016 + rng() * 0.008, pz);
    dummy.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
    dummy.scale.set(0.75 + rng() * 1.0, 0.34 + rng() * 0.32, 0.72 + rng() * 0.85);
    dummy.updateMatrix();
    chips.setMatrixAt(placed, dummy.matrix);
    color.setHex(chipColors[Math.floor(rng() * chipColors.length)]);
    chips.setColorAt(placed, color);
    placed++;
  }
  chips.count = placed;
  chips.instanceMatrix.needsUpdate = true;
  if (chips.instanceColor) chips.instanceColor.needsUpdate = true;
  chips.computeBoundingSphere();
  group.add(chips);

  // =========================================================================
  // 2. Four Centered, Equally Spaced Beveled Wooden Stepping Stones
  // =========================================================================
  discDefs.forEach((d, i) => {
    const dg = track(createBeveledDiscGeometry(1.0, 0.034));
    const dm = new THREE.Mesh(dg, matWoodDisc);
    dm.scale.set(d.rx, 1.0, d.rz);
    dm.position.set(d.x, floorY + 0.015, d.z);
    // Perfectly flat & aligned down the exact centerline (varying wood grain orientation cleanly)
    dm.rotation.set(0, (i % 2) * Math.PI, 0);
    dm.castShadow = true;
    dm.receiveShadow = true;
    group.add(dm);
  });

  // =========================================================================
  // 3. Sculpted Hollow Bark Log Tunnel (lower-left, angled toward viewer)
  // =========================================================================
  const logGroup = new THREE.Group();
  const logR = 0.178;
  const logLen = 0.35;
  const logOuterGeo = track(new THREE.CylinderGeometry(logR, logR * 1.04, logLen, 28, 6, true));
  // Subtle organic bark wobble along cylinder vertices
  const lp = logOuterGeo.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const vx = lp.getX(i);
    const vy = lp.getY(i);
    const vz = lp.getZ(i);
    const ang = Math.atan2(vz, vx);
    const rWobble = 1 + 0.035 * Math.sin(ang * 9 + vy * 12) + 0.02 * Math.cos(ang * 15 - vy * 8);
    lp.setXYZ(i, vx * rWobble, vy, vz * rWobble);
  }
  logOuterGeo.computeVertexNormals();

  const logInnerGeo = track(new THREE.CylinderGeometry(logR * 0.85, logR * 0.87, logLen, 28, 1, true));
  const logRimGeo = track(new THREE.RingGeometry(logR * 0.85, logR * 1.01, 28));
  const logLipGeo = track(new THREE.TorusGeometry(logR * 0.93, 0.014, 10, 28));

  const logOuter = new THREE.Mesh(logOuterGeo, matBark);
  const logInner = new THREE.Mesh(logInnerGeo, matLogInner);
  const logRimF = new THREE.Mesh(logRimGeo, matLogRim);
  const logRimB = new THREE.Mesh(logRimGeo, matLogRim);
  const logLipF = new THREE.Mesh(logLipGeo, matLogRim);
  logOuter.rotation.x = Math.PI / 2;
  logInner.rotation.x = Math.PI / 2;
  logRimF.position.z = logLen / 2;
  logLipF.position.z = logLen / 2;
  logRimB.position.z = -logLen / 2;
  logRimB.rotation.y = Math.PI;
  logOuter.castShadow = true;
  logOuter.receiveShadow = true;
  logGroup.add(logOuter, logInner, logRimF, logRimB, logLipF);
  logGroup.position.set(cx - 0.31, floorY + logR * 0.94, -0.14);
  logGroup.rotation.set(0.04, 0.42, 0.03);
  group.add(logGroup);

  // =========================================================================
  // 4. "Stop Smell and Notice" Complete Oval Tree-Stump Board (front-left)
  // =========================================================================
  const stumpGroup = new THREE.Group();

  // Grounded oval bark base stump anchored flush in mulch
  const stumpBaseGeo = track(new THREE.CylinderGeometry(0.165, 0.19, 0.42, 32));
  const stumpBase = new THREE.Mesh(stumpBaseGeo, [matBark, matLogRim, matBark]);
  stumpBase.scale.set(1.02, 1.0, 0.62);
  stumpBase.position.set(0, 0.21, -0.02);
  stumpBase.castShadow = true;
  stumpBase.receiveShadow = true;
  stumpGroup.add(stumpBase);

  // Unified tilted oval plaque (extruded bark collar + proud wood-cut face)
  // Built in one sub-group so the oval face can NEVER sink or clip into the trunk.
  const plaqueGroup = new THREE.Group();
  const ovalShape = new THREE.Shape();
  const oRx = 0.162;
  const oRy = 0.206;
  ovalShape.absellipse(0, 0, oRx, oRy, 0, Math.PI * 2, false, 0);

  const plaqueBackGeo = track(
    new THREE.ExtrudeGeometry(ovalShape, {
      depth: 0.046,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 4,
      curveSegments: 36,
    })
  );
  const plaqueBack = new THREE.Mesh(plaqueBackGeo, [matLogRim, matBark]);
  plaqueBack.position.set(0, 0, 0);
  plaqueBack.castShadow = true;
  plaqueBack.receiveShadow = true;
  plaqueGroup.add(plaqueBack);

  // Dedicated high-contrast oval front face mapped 0..1 across full texture
  const faceGeo = track(new THREE.CircleGeometry(1, 48));
  const faceMat = track(
    new THREE.MeshStandardMaterial({
      map: stumpSignTex,
      roughness: 0.68,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    })
  );
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.scale.set(oRx * 0.99, oRy * 0.99, 1);
  // Placed cleanly proud of extruded front bevel (depth 0.046 + bevel 0.012 = 0.058)
  faceMesh.position.set(0, 0, 0.0605);
  plaqueGroup.add(faceMesh);

  plaqueGroup.position.set(0, 0.228, 0.072);
  plaqueGroup.rotation.x = -0.1;
  stumpGroup.add(plaqueGroup);

  stumpGroup.position.set(cx - 0.49, floorY + 0.01, +0.20);
  stumpGroup.rotation.y = 0.22;
  group.add(stumpGroup);

  // =========================================================================
  // 5. Ultra-Lush Boxwood Bushes (150 instanced leaves per bush)
  // =========================================================================
  const bushDefs = [
    { x: cx - 0.56, z: -0.15, r: 0.175, h: 0.18 },
    { x: cx - 0.21, z: -0.24, r: 0.135, h: 0.15 },
    { x: cx - 0.30, z: +0.08, r: 0.138, h: 0.135 },
    { x: cx - 0.61, z: +0.24, r: 0.105, h: 0.095 },
    { x: cx - 0.36, z: +0.29, r: 0.098, h: 0.088 },
    { x: cx + 0.33, z: -0.20, r: 0.165, h: 0.155 },
    { x: cx + 0.57, z: -0.09, r: 0.165, h: 0.16 },
    { x: cx + 0.52, z: +0.12, r: 0.152, h: 0.14 },
    { x: cx + 0.35, z: +0.29, r: 0.095, h: 0.08 },
    { x: cx + 0.61, z: +0.28, r: 0.115, h: 0.1 },
  ];

  const leafBladeGeo = track(createLeafGeometry(0.058, 0.029, 0.014));
  const leafBladeMat = track(new THREE.MeshStandardMaterial({ roughness: 0.58, side: THREE.DoubleSide }));
  const leavesPerBush = 150;
  const bushLeaves = new THREE.InstancedMesh(leafBladeGeo, leafBladeMat, bushDefs.length * leavesPerBush);
  bushLeaves.castShadow = true;
  bushLeaves.receiveShadow = true;
  const leafPalette = [0x245214, 0x326d1e, 0x458926, 0x5ea130, 0x1b3f0e, 0x70ad36];
  let bIdx = 0;

  const bushCoreGeo = track(new THREE.SphereGeometry(1, 14, 12));
  const bushCoreMat = track(new THREE.MeshStandardMaterial({ color: 0x1a3b10, roughness: 0.94 }));

  bushDefs.forEach((b) => {
    const core = new THREE.Mesh(bushCoreGeo, bushCoreMat);
    core.scale.set(b.r * 0.84, b.h * 0.78, b.r * 0.84);
    core.position.set(b.x, floorY + b.h * 0.52, b.z);
    group.add(core);

    for (let j = 0; j < leavesPerBush; j++) {
      const phi = Math.acos(1 - rng() * 0.86);
      const theta = rng() * Math.PI * 2;
      const rr = 0.72 + rng() * 0.27;
      const lx = b.x + Math.sin(phi) * Math.cos(theta) * b.r * rr;
      const ly = floorY + b.h * 0.32 + Math.cos(phi) * b.h * rr;
      const lz = b.z + Math.sin(phi) * Math.sin(theta) * b.r * rr;
      dummy.position.set(lx, Math.max(floorY + 0.02, ly), lz);
      dummy.lookAt(b.x + (lx - b.x) * 3, ly + 0.16, b.z + (lz - b.z) * 3);
      dummy.rotateZ((rng() - 0.5) * 1.5);
      dummy.scale.setScalar(0.72 + rng() * 0.68);
      dummy.updateMatrix();
      bushLeaves.setMatrixAt(bIdx, dummy.matrix);
      // Brighter lime tips near top, deeper emerald lower down
      const isTop = Math.cos(phi) > 0.65;
      color.setHex(
        isTop
          ? [0x458926, 0x5ea130, 0x70ad36][Math.floor(rng() * 3)]
          : leafPalette[Math.floor(rng() * 4)]
      );
      bushLeaves.setColorAt(bIdx, color);
      bIdx++;
    }
  });
  bushLeaves.instanceMatrix.needsUpdate = true;
  if (bushLeaves.instanceColor) bushLeaves.instanceColor.needsUpdate = true;
  bushLeaves.computeBoundingSphere();
  group.add(bushLeaves);

  // =========================================================================
  // 6. Sculpted River Boulders (bump-mapped granite cobbles)
  // =========================================================================
  const rockDefs = [
    { x: cx - 0.22, z: +0.22, sx: 0.158, sy: 0.095, sz: 0.128, seed: 1.2 }, // bee rock
    { x: cx - 0.16, z: -0.05, sx: 0.118, sy: 0.088, sz: 0.102, seed: 3.4 },
    { x: cx - 0.19, z: +0.32, sx: 0.048, sy: 0.032, sz: 0.042, seed: 5.1 },
    { x: cx + 0.28, z: +0.17, sx: 0.138, sy: 0.088, sz: 0.114, seed: 7.8 }, // beetle rock
    { x: cx + 0.48, z: +0.24, sx: 0.128, sy: 0.082, sz: 0.106, seed: 9.2 }, // ladybug rock
    { x: cx + 0.26, z: -0.05, sx: 0.122, sy: 0.085, sz: 0.106, seed: 11.4 },
    { x: cx + 0.41, z: +0.32, sx: 0.046, sy: 0.03, sz: 0.04, seed: 13.7 },
  ];
  const rockTopY: number[] = [];
  rockDefs.forEach((rk) => {
    const rGeo = track(createSculptedRockGeo(rk.seed, rk.sx, rk.sy, rk.sz));
    const rMesh = new THREE.Mesh(rGeo, matRock);
    rMesh.position.set(rk.x, floorY + 0.01, rk.z);
    rMesh.castShadow = true;
    rMesh.receiveShadow = true;
    group.add(rMesh);
    rGeo.computeBoundingBox();
    rockTopY.push(floorY + 0.01 + rGeo.boundingBox!.max.y);
  });

  // =========================================================================
  // 7. Giant Sunflowers (Left & Right, hugging beehive)
  // =========================================================================
  const sunPetalGeo = track(createPetalGeometry(0.155, 0.05, 0.026, 0.016));
  const stemLeafGeo = track(createLeafGeometry(0.26, 0.128, 0.075));
  const smLeafGeo = track(createLeafGeometry(0.18, 0.088, 0.05));

  const buildSunflower = (side: -1 | 1) => {
    const fg = new THREE.Group();
    const headX = cx + side * 0.60;
    const headY = 0.36;
    const headZ = -0.20;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx + side * 0.56, floorY + 0.06, -0.25),
      new THREE.Vector3(cx + side * 0.59, -0.32, -0.25),
      new THREE.Vector3(cx + side * 0.62, +0.05, -0.23),
      new THREE.Vector3(headX, headY - 0.02, headZ - 0.03),
    ]);
    const stGeo = track(new THREE.TubeGeometry(curve, 20, 0.018, 8, false));
    const stMesh = new THREE.Mesh(stGeo, matStem);
    stMesh.castShadow = true;
    fg.add(stMesh);

    const leafSpots = [
      { t: 0.44, dir: -side, rotY: side * 0.32, pitch: 0.58 },
      { t: 0.60, dir: side, rotY: -side * 0.38, pitch: 0.68 },
      { t: 0.74, dir: -side, rotY: side * 0.25, pitch: 0.52 },
      { t: 0.85, dir: side, rotY: -side * 0.22, pitch: 0.42 },
    ];
    leafSpots.forEach((ls) => {
      const pt = curve.getPoint(ls.t);
      const lf = new THREE.Mesh(stemLeafGeo, matLeafDark);
      lf.position.copy(pt);
      lf.rotation.set(0.32, ls.rotY, ls.dir * ls.pitch + Math.PI * 0.1 * ls.dir);
      lf.castShadow = true;
      fg.add(lf);
    });

    const head = new THREE.Group();
    const centerGeo = track(new THREE.SphereGeometry(0.114, 28, 18));
    const center = new THREE.Mesh(centerGeo, matSunCenter);
    center.scale.set(1, 1, 0.36);
    head.add(center);

    for (let ring = 0; ring < 2; ring++) {
      const count = 20;
      const mat = ring === 0 ? matSunPetal : matSunPetalInner;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + ring * (Math.PI / count);
        const pm = new THREE.Mesh(sunPetalGeo, mat);
        pm.position.set(Math.cos(a) * 0.096, Math.sin(a) * 0.096, ring === 0 ? -0.008 : 0.004);
        pm.rotation.z = a - Math.PI / 2;
        pm.rotation.x = ring === 0 ? 0.14 : -0.04;
        pm.scale.setScalar(ring === 0 ? 1.0 : 0.88);
        pm.castShadow = true;
        head.add(pm);
      }
    }

    head.position.set(headX, headY, headZ);
    head.rotation.set(-0.08, -side * 0.16, 0);
    fg.add(head);
    group.add(fg);
  };
  buildSunflower(-1);
  buildSunflower(1);

  // =========================================================================
  // 8. Pink Cosmos (notched veined petals), White Daisies & Lush Fans
  // =========================================================================
  const cosmosPetalGeo = track(createPetalGeometry(0.104, 0.056, 0.015, 0.016, true));
  const daisyPetalGeo = track(createPetalGeometry(0.072, 0.023, 0.006, 0.009));

  const buildCosmos = (x: number, y: number, z: number, scale = 1, rotY = 0) => {
    const cg = new THREE.Group();
    const ctr = new THREE.Mesh(track(new THREE.SphereGeometry(0.036, 16, 12)), matCosmosCenter);
    ctr.scale.set(1, 1, 0.5);
    cg.add(ctr);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pm = new THREE.Mesh(cosmosPetalGeo, matCosmosPink);
      pm.position.set(Math.cos(a) * 0.021, Math.sin(a) * 0.021, i % 2 === 0 ? -0.003 : 0.002);
      pm.rotation.z = a - Math.PI / 2;
      pm.rotation.x = 0.2;
      pm.castShadow = true;
      cg.add(pm);
    }
    cg.position.set(x, y, z);
    cg.scale.setScalar(scale);
    cg.rotation.set(-0.09, rotY, 0);
    group.add(cg);
  };

  const buildDaisy = (x: number, y: number, z: number, scale = 1, rotY = 0) => {
    const dg = new THREE.Group();
    const ctr = new THREE.Mesh(track(new THREE.SphereGeometry(0.025, 14, 10)), matCosmosCenter);
    ctr.scale.set(1, 1, 0.5);
    dg.add(ctr);

    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const pm = new THREE.Mesh(daisyPetalGeo, matDaisyWhite);
      pm.position.set(Math.cos(a) * 0.015, Math.sin(a) * 0.015, -0.002);
      pm.rotation.z = a - Math.PI / 2;
      pm.rotation.x = 0.14;
      dg.add(pm);
    }
    dg.position.set(x, y, z);
    dg.scale.setScalar(scale);
    dg.rotation.set(-0.1, rotY, 0);
    group.add(dg);
  };

  const addFlowerStem = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, leaves = 3) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x0, y0, z0),
      new THREE.Vector3((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 0.04, (z0 + z1) * 0.5 - 0.02),
      new THREE.Vector3(x1, y1, z1),
    ]);
    group.add(new THREE.Mesh(track(new THREE.TubeGeometry(curve, 12, 0.009, 6, false)), matStem));
    for (let i = 0; i < leaves; i++) {
      const pt = curve.getPoint(0.24 + i * 0.25);
      const lf = new THREE.Mesh(smLeafGeo, i % 2 === 0 ? matLeafDark : matLeafMid);
      lf.position.copy(pt);
      lf.rotation.set(0.28, (i % 2 === 0 ? 1 : -1) * 0.35, (i % 2 === 0 ? -1 : 1) * 0.92);
      group.add(lf);
    }
  };

  const leftFlowers = [
    { fn: 'cosmos', x: cx - 0.80, y: -0.09, z: -0.14, s: 1.08, r: 0.26 },
    { fn: 'cosmos', x: cx - 0.50, y: -0.05, z: -0.09, s: 1.12, r: 0.1 },
    { fn: 'daisy', x: cx - 0.68, y: -0.19, z: -0.08, s: 0.95, r: 0.2 },
    { fn: 'daisy', x: cx - 0.59, y: -0.31, z: -0.07, s: 0.96, r: 0.14 },
    { fn: 'daisy', x: cx - 0.41, y: -0.28, z: -0.06, s: 0.98, r: 0.05 },
  ] as const;
  leftFlowers.forEach((f) => {
    addFlowerStem(cx - 0.56, floorY + 0.16, -0.16, f.x, f.y, f.z - 0.02, 3);
    if (f.fn === 'cosmos') buildCosmos(f.x, f.y, f.z, f.s, f.r);
    else buildDaisy(f.x, f.y, f.z, f.s, f.r);
  });

  const rightFlowers = [
    { fn: 'cosmos', x: cx + 0.52, y: -0.08, z: -0.10, s: 1.14, r: -0.12 },
    { fn: 'cosmos', x: cx + 0.81, y: -0.06, z: -0.15, s: 0.96, r: -0.32 },
    { fn: 'daisy', x: cx + 0.46, y: -0.29, z: -0.06, s: 0.98, r: -0.08 },
    { fn: 'daisy', x: cx + 0.61, y: -0.36, z: -0.06, s: 0.96, r: -0.16 },
  ] as const;
  rightFlowers.forEach((f) => {
    addFlowerStem(cx + 0.55, floorY + 0.16, -0.14, f.x, f.y, f.z - 0.02, 3);
    if (f.fn === 'cosmos') buildCosmos(f.x, f.y, f.z, f.s, f.r);
    else buildDaisy(f.x, f.y, f.z, f.s, f.r);
  });

  // Dense arching greenery fans framing lower left & right stems
  [
    { x: cx - 0.58, y: -0.52, z: -0.14, side: -1 },
    { x: cx + 0.56, y: -0.50, z: -0.12, side: 1 },
  ].forEach((fd) => {
    for (let i = 0; i < 14; i++) {
      const a = fd.side * (0.2 + (i / 13) * 1.25);
      const lf = new THREE.Mesh(stemLeafGeo, i % 2 === 0 ? matLeafDark : matLeafMid);
      lf.position.set(fd.x + fd.side * (rng() * 0.09), fd.y + (rng() - 0.25) * 0.18, fd.z + rng() * 0.06);
      lf.rotation.set(0.2 + rng() * 0.25, -fd.side * 0.3, -a);
      lf.scale.setScalar(0.8 + rng() * 0.55);
      group.add(lf);
    }
  });

  // =========================================================================
  // 9. Silky Instanced Red Bottlebrush Plumes & Dense Fern Fronds
  // =========================================================================
  const frondLeafletGeo = track(createLeafGeometry(0.115, 0.026, 0.015));
  const bristleGeo = track(new THREE.CylinderGeometry(0.0022, 0.0036, 0.095, 4));
  const bristleMat = track(new THREE.MeshStandardMaterial({ roughness: 0.58 }));
  const bristleTransforms: Array<{ pos: THREE.Vector3; rot: THREE.Euler; scale: number; hex: number }> = [];

  const buildTopSpray = (side: -1 | 1) => {
    const sg = new THREE.Group();
    const ox = cx + side * 0.64;
    const oy = 0.72;
    // Recessed cleanly behind the BEE GARDEN curved arch board (front Z ~ -0.249)
    const oz = -0.39;

    // 7 arching emerald fern fronds with 13 pairs of leaflets each
    const frondAngles = [0.08, 0.42, 0.78, 1.16, 1.54, 1.94, 2.34];
    frondAngles.forEach((ang, idx) => {
      const len = 0.38 + (idx % 2) * 0.09;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * Math.sin(ang) * len * 0.55, Math.cos(ang) * len * 0.55 + 0.07, 0.015),
        new THREE.Vector3(side * Math.sin(ang) * len, Math.cos(ang) * len - 0.08, 0.03),
      ]);
      sg.add(new THREE.Mesh(track(new THREE.TubeGeometry(curve, 12, 0.006, 5, false)), matStem));

      for (let k = 2; k <= 14; k++) {
        const t = k / 15;
        const p = curve.getPoint(t);
        const sc = (1 - t * 0.52) * 0.88;
        [-1, 1].forEach((lr) => {
          const lf = new THREE.Mesh(frondLeafletGeo, k % 2 === 0 ? matLeafDark : matLeafMid);
          lf.position.copy(p);
          lf.scale.setScalar(sc);
          lf.rotation.set(0.18, 0, side * -ang + lr * 0.95);
          sg.add(lf);
        });
      }
    });

    // 7 drooping velvety crimson bottlebrush plumes built with InstancedMesh filaments
    const plumeAngles = [0.65, 0.95, 1.25, 1.56, 1.85, 2.1, 2.36];
    plumeAngles.forEach((ang, pIdx) => {
      const len = 0.33 + (pIdx % 2) * 0.07;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.03, -0.02, 0.02),
        new THREE.Vector3(side * Math.sin(ang) * len * 0.58, Math.cos(ang) * len * 0.58 + 0.02, 0.045),
        new THREE.Vector3(side * Math.sin(ang) * len, Math.cos(ang) * len - 0.11, 0.06),
      ]);
      sg.add(new THREE.Mesh(track(new THREE.TubeGeometry(curve, 10, 0.006, 5, false)), matStem));

      for (let s = 3; s <= 22; s++) {
        const t = s / 23;
        const p = curve.getPoint(t);
        const radScale = Math.sin(t * Math.PI) * 0.95 + 0.25;
        for (let b = 0; b < 9; b++) {
          const ba = (b / 9) * Math.PI * 2 + s * 0.72;
          const worldP = new THREE.Vector3(p.x + ox, p.y + oy, p.z + oz);
          const hex = b % 3 === 0 ? 0xe60d1c : b % 3 === 1 ? 0xff2b38 : 0xad0c16;
          bristleTransforms.push({
            pos: worldP,
            rot: new THREE.Euler(Math.cos(ba) * 1.2, 0, Math.sin(ba) * 1.2),
            scale: radScale * (0.72 + rng() * 0.24),
            hex,
          });
        }
      }
    });

    sg.position.set(ox, oy, oz);
    group.add(sg);
  };
  buildTopSpray(-1);
  buildTopSpray(1);

  const bristles = new THREE.InstancedMesh(bristleGeo, bristleMat, bristleTransforms.length);
  bristleTransforms.forEach((bt, i) => {
    dummy.position.copy(bt.pos);
    dummy.rotation.copy(bt.rot);
    dummy.scale.set(0.9, bt.scale, 0.9);
    dummy.updateMatrix();
    bristles.setMatrixAt(i, dummy.matrix);
    color.setHex(bt.hex);
    bristles.setColorAt(i, color);
  });
  bristles.instanceMatrix.needsUpdate = true;
  if (bristles.instanceColor) bristles.instanceColor.needsUpdate = true;
  bristles.computeBoundingSphere();
  group.add(bristles);

  // =========================================================================
  // 10. Showpiece 3D Insects (exact client photo placements!)
  // =========================================================================
  const legGeo = track(new THREE.CylinderGeometry(0.0028, 0.0018, 0.056, 5));

  // 10a. Honeybee on front-left boulder (#0)
  const bee = new THREE.Group();
  const abd = new THREE.Mesh(track(new THREE.SphereGeometry(0.044, 18, 14)), matBeeYellow);
  abd.scale.set(1.42, 0.9, 0.9);
  abd.position.set(-0.048, 0.042, 0);
  abd.castShadow = true;
  bee.add(abd);

  const stripeGeo = track(new THREE.TorusGeometry(0.036, 0.008, 8, 20));
  [-0.022, -0.046, -0.072, -0.094].forEach((sx, i) => {
    const st = new THREE.Mesh(stripeGeo, matBlackMatte);
    st.rotation.y = Math.PI / 2;
    st.position.set(sx, 0.042, 0);
    st.scale.setScalar(i === 3 ? 0.58 : i === 2 ? 0.8 : i === 0 ? 0.92 : 1.0);
    bee.add(st);
  });

  const thoraxCollar = new THREE.Mesh(track(new THREE.SphereGeometry(0.031, 16, 12)), matBeeYellow);
  thoraxCollar.position.set(0.015, 0.047, 0);
  thoraxCollar.scale.set(0.95, 0.95, 0.95);
  bee.add(thoraxCollar);

  const thorax = new THREE.Mesh(track(new THREE.SphereGeometry(0.028, 14, 12)), matBlackMatte);
  thorax.position.set(0.03, 0.048, 0);
  bee.add(thorax);

  const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.022, 14, 10)), matBlackGloss);
  head.position.set(0.06, 0.045, 0);
  bee.add(head);

  // Antennae
  const antGeo = track(new THREE.CylinderGeometry(0.0018, 0.0012, 0.034, 4));
  [-1, 1].forEach((lr) => {
    const ant = new THREE.Mesh(antGeo, matBlackGloss);
    ant.position.set(0.078, 0.058, lr * 0.012);
    ant.rotation.set(lr * 0.45, 0, -0.78);
    bee.add(ant);
  });

  // 4 veined translucent wings
  const wingGeoFore = track(new THREE.PlaneGeometry(0.115, 0.058));
  const wingGeoHind = track(new THREE.PlaneGeometry(0.082, 0.042));
  [-1, 1].forEach((lr) => {
    const w1 = new THREE.Mesh(wingGeoFore, matBeeWing);
    w1.position.set(-0.006, 0.082, lr * 0.022);
    w1.rotation.set(lr * 0.42, lr * 0.25 + Math.PI, 0.42);
    bee.add(w1);

    const w2 = new THREE.Mesh(wingGeoHind, matBeeWing);
    w2.position.set(-0.018, 0.074, lr * 0.028);
    w2.rotation.set(lr * 0.55, lr * 0.4 + Math.PI, 0.22);
    bee.add(w2);
  });

  [-0.016, 0.012, 0.038].forEach((lx) => {
    [-1, 1].forEach((lr) => {
      const leg = new THREE.Mesh(legGeo, matBlackGloss);
      leg.position.set(lx, 0.022, lr * 0.033);
      leg.rotation.x = lr * 0.78;
      bee.add(leg);
    });
  });

  bee.position.set(rockDefs[0].x + 0.01, rockTopY[0] - 0.004, rockDefs[0].z + 0.01);
  bee.rotation.set(0.12, -0.32, 0.05);
  bee.scale.setScalar(1.34);
  group.add(bee);

  // 10b. Two Showpiece Ladybugs (log top + front-right outer boulder)
  const buildLadybug = (px: number, py: number, pz: number, rotY: number, scale = 1) => {
    const lb = new THREE.Group();
    const shell = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.046, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2)),
      matLadybugRed
    );
    shell.scale.set(1.24, 0.92, 1.0);
    shell.castShadow = true;
    lb.add(shell);

    const lbHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.022, 14, 10)), matBlackGloss);
    lbHead.position.set(0.048, 0.013, 0);
    lb.add(lbHead);

    // Classic white pronotum cheek spots
    const cheekGeo = track(new THREE.SphereGeometry(0.0055, 8, 8));
    [-1, 1].forEach((lr) => {
      const ch = new THREE.Mesh(cheekGeo, matDaisyWhite);
      ch.position.set(0.052, 0.022, lr * 0.014);
      lb.add(ch);
    });

    const seam = new THREE.Mesh(track(new THREE.BoxGeometry(0.106, 0.008, 0.005)), matBlackGloss);
    seam.position.set(0, 0.04, 0);
    lb.add(seam);

    const spotGeo = track(new THREE.SphereGeometry(0.0095, 8, 8));
    [
      [-0.02, 0.034, 0.02],
      [-0.02, 0.034, -0.02],
      [0.012, 0.035, 0.022],
      [0.012, 0.035, -0.022],
      [-0.004, 0.022, 0.039],
      [-0.004, 0.022, -0.039],
      [-0.042, 0.021, 0],
    ].forEach(([sx, sy, sz]) => {
      const sp = new THREE.Mesh(spotGeo, matBlackGloss);
      sp.position.set(sx, sy, sz);
      lb.add(sp);
    });

    [-0.02, 0.004, 0.028].forEach((lx) => {
      [-1, 1].forEach((lr) => {
        const leg = new THREE.Mesh(legGeo, matBlackGloss);
        leg.scale.setScalar(0.55);
        leg.position.set(lx, 0.008, lr * 0.042);
        leg.rotation.x = lr * 1.15;
        lb.add(leg);
      });
    });

    lb.position.set(px, py, pz);
    lb.rotation.y = rotY;
    lb.scale.setScalar(scale);
    group.add(lb);
  };
  buildLadybug(cx - 0.35, floorY + logR * 1.93, -0.14, 0.38, 1.14);
  buildLadybug(rockDefs[4].x + 0.0, rockTopY[4] - 0.003, rockDefs[4].z + 0.02, -2.15, 1.16);

  // 10c. Iridescent Emerald Beetle (front-right inner boulder)
  const beetle = new THREE.Group();
  const btBody = new THREE.Mesh(track(new THREE.SphereGeometry(0.043, 20, 14)), matBeetleGreen);
  btBody.scale.set(1.48, 0.64, 0.86);
  btBody.position.y = 0.025;
  btBody.castShadow = true;
  beetle.add(btBody);

  const btHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.019, 12, 10)), matBeetleGreen);
  btHead.position.set(-0.056, 0.021, 0);
  beetle.add(btHead);

  const btSeam = new THREE.Mesh(track(new THREE.BoxGeometry(0.095, 0.005, 0.004)), matBlackGloss);
  btSeam.position.set(0.008, 0.052, 0);
  beetle.add(btSeam);

  [-0.024, 0, 0.024].forEach((lx) => {
    [-1, 1].forEach((lr) => {
      const leg = new THREE.Mesh(legGeo, matBlackGloss);
      leg.position.set(lx, 0.014, lr * 0.032);
      leg.rotation.x = lr * 1.05;
      beetle.add(leg);
    });
  });
  beetle.position.set(rockDefs[3].x - 0.01, rockTopY[3] - 0.002, rockDefs[3].z + 0.01);
  beetle.rotation.y = -0.32;
  beetle.scale.setScalar(1.24);
  group.add(beetle);

  // 10d. Monarch Butterfly (4 distinct curved forewings & hindwings!)
  const butterfly = new THREE.Group();
  const bfBody = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.0085, 0.092, 6, 8)), matBlackGloss);
  bfBody.rotation.z = 0.3;
  butterfly.add(bfBody);

  [-1, 1].forEach((lr) => {
    const ant = new THREE.Mesh(antGeo, matBlackGloss);
    ant.position.set(-0.012 + lr * 0.009, 0.056, 0.008);
    ant.rotation.set(0.3, 0, -lr * 0.45);
    butterfly.add(ant);
  });

  const foreGeo = track(new THREE.PlaneGeometry(0.14, 0.135));
  const hindGeo = track(new THREE.PlaneGeometry(0.11, 0.11));

  // Right pair
  const fwR = new THREE.Mesh(foreGeo, matMonarchFore);
  fwR.position.set(0.068, 0.042, 0.012);
  fwR.rotation.set(0.06, -0.34, 0.2);
  const hwR = new THREE.Mesh(hindGeo, matMonarchHind);
  hwR.position.set(0.052, -0.028, 0.008);
  hwR.rotation.set(0.08, -0.34, 0.04);

  // Left pair
  const fwL = new THREE.Mesh(foreGeo, matMonarchFore);
  fwL.position.set(-0.068, 0.042, 0.012);
  fwL.rotation.set(0.06, Math.PI + 0.34, -0.2);
  const hwL = new THREE.Mesh(hindGeo, matMonarchHind);
  hwL.position.set(-0.052, -0.028, 0.008);
  hwL.rotation.set(0.08, Math.PI + 0.34, -0.04);

  butterfly.add(fwR, hwR, fwL, hwL);
  butterfly.position.set(cx + 0.72, -0.24, -0.05);
  butterfly.rotation.set(-0.14, -0.36, 0.38);
  butterfly.scale.setScalar(1.16);
  group.add(butterfly);

  return {
    group,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
