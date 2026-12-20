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

  ctx.fillStyle = '#c9910c';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, 512, 512);

  // Clean darkened golden-yellow grain matched to booth floor plank & hinges
  for (let i = 0; i < 120; i++) {
    const y = (i / 120) * 512;
    const h = 2 + (i % 4);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(116, 82, 6, 0.14)' : 'rgba(232, 178, 36, 0.12)';
    ctx.fillRect(0, y, 512, h);
    bCtx.fillStyle = i % 2 === 0 ? '#7c7c7c' : '#aeaeae';
    bCtx.fillRect(0, y, 512, h * 0.7);
  }

  // Soft tidy rim vignette in same hue family
  const grad = ctx.createRadialGradient(256, 256, 70, 256, 256, 256);
  grad.addColorStop(0, 'rgba(238, 186, 46, 0.10)');
  grad.addColorStop(0.84, 'rgba(124, 88, 7, 0.05)');
  grad.addColorStop(1, 'rgba(104, 72, 6, 0.22)');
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
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const rng = makeRng(311);
  ctx.fillStyle = '#3e220e';
  ctx.fillRect(0, 0, 512, 512);

  // Brick-like staggered wood blocks matching photo interior of hollow log
  const blockShades = ['#693d1b', '#5a3316', '#744520', '#4f2c12', '#7e4c24', '#633818'];
  const rows = 8;
  const rh = 512 / rows;
  const bw = 84;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    const offset = r % 2 === 0 ? 0 : bw / 2;
    for (let x = -bw; x < 512 + bw; x += bw) {
      ctx.fillStyle = blockShades[Math.floor(rng() * blockShades.length)];
      ctx.fillRect(x + offset + 2.5, y + 2.5, bw - 5, rh - 5);
      // Fine horizontal wood grain per block
      for (let g = 0; g < 6; g++) {
        ctx.fillStyle = g % 2 === 0 ? 'rgba(30, 14, 4, 0.16)' : 'rgba(195, 136, 74, 0.12)';
        ctx.fillRect(x + offset + 3, y + 6 + g * 9, bw - 6, 2.2);
      }
      ctx.strokeStyle = '#1f0e04';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + offset + 1.5, y + 1.5, bw - 3, rh - 3);
    }
  }

  // Soft depth AO darkening across the tunnel
  const depthGrad = ctx.createLinearGradient(0, 0, 0, 512);
  depthGrad.addColorStop(0, 'rgba(12, 6, 2, 0.28)');
  depthGrad.addColorStop(0.5, 'rgba(12, 6, 2, 0.08)');
  depthGrad.addColorStop(1, 'rgba(12, 6, 2, 0.28)');
  ctx.fillStyle = depthGrad;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

function createWoodRingTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#b47d3d';
  ctx.fillRect(0, 0, 256, 256);

  for (let r = 126; r >= 8; r -= 5) {
    ctx.strokeStyle = r % 10 === 0 ? 'rgba(92, 54, 18, 0.34)' : 'rgba(232, 188, 118, 0.24)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(128, 128, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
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

  // Crisp warm honey-cream cut-wood face for high legibility
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(256, 320, 232, 294, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#dfb45a';
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#7d4d21';
  ctx.stroke();
  ctx.clip();

  // Subtle clean vertical wood grain + delicate concentric growth rings
  for (let i = 0; i < 128; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(148, 96, 34, 0.08)' : 'rgba(255, 248, 220, 0.11)';
    ctx.fillRect(i * 4.1, 0, 2, 640);
  }
  for (let ring = 0; ring < 14; ring++) {
    const rx = 56 + ring * 13.5;
    const ry = 72 + ring * 16.8;
    ctx.strokeStyle = ring % 2 === 0 ? 'rgba(132, 82, 24, 0.10)' : 'rgba(255, 246, 212, 0.10)';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.ellipse(256, 320, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const vignette = ctx.createRadialGradient(256, 320, 118, 256, 320, 294);
  vignette.addColorStop(0, 'rgba(255, 248, 222, 0)');
  vignette.addColorStop(0.85, 'rgba(142, 88, 26, 0.14)');
  vignette.addColorStop(1, 'rgba(110, 62, 16, 0.30)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, 512, 640);

  // Razor-sharp forest-emerald ink
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#135121';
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
  const size = 1024;
  const half = size / 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  // Rich velvety radial base matching photo: espresso pit -> chocolate -> mahogany -> golden collar
  const grad = ctx.createRadialGradient(half, half, 12, half, half, half);
  grad.addColorStop(0.0, '#120502');
  grad.addColorStop(0.30, '#1e0903');
  grad.addColorStop(0.62, '#3a1406');
  grad.addColorStop(0.82, '#692a09');
  grad.addColorStop(0.93, '#c46c0a');
  grad.addColorStop(1.0, '#d98a0c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#242424';
  bCtx.fillRect(0, 0, size, size);

  // Tight geometric Fibonacci phyllotaxis lattice (exact starry woven pattern of reference photo)
  const golden = Math.PI * (3 - Math.sqrt(5));
  const total = 1850;
  for (let i = 0; i < total; i++) {
    const rn = Math.sqrt((i + 0.5) / total);
    const r = rn * (half - 10);
    const th = i * golden;
    const x = half + Math.cos(th) * r;
    const y = half + Math.sin(th) * r;
    const sr = 5.0 + rn * 6.8;

    // Dark diamond floret seed socket
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(th);
    ctx.fillStyle =
      rn < 0.30 ? '#160602' : rn < 0.68 ? '#2b0e04' : rn < 0.86 ? '#461806' : '#6e2d08';
    ctx.beginPath();
    ctx.moveTo(sr * 1.15, 0);
    ctx.lineTo(0, sr * 0.72);
    ctx.lineTo(-sr * 0.95, 0);
    ctx.lineTo(0, -sr * 0.72);
    ctx.closePath();
    ctx.fill();

    // Crisp tiny starry tip speck (subtle cream-tan mid ring, vivid gold outer ring)
    if (rn > 0.24) {
      const tipColor =
        rn > 0.86
          ? '#ffd13a'
          : rn > 0.74
            ? '#f0a630'
            : rn > 0.54
              ? '#c98e54'
              : '#7d4a26';
      ctx.fillStyle = tipColor;
      ctx.beginPath();
      ctx.arc(sr * 0.22, 0, rn > 0.76 ? sr * 0.42 : sr * 0.26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Matching high-contrast bump ridge
    const gVal = Math.min(255, Math.floor(100 + rn * 135));
    bCtx.save();
    bCtx.translate(x, y);
    bCtx.rotate(th);
    bCtx.fillStyle = `rgb(${gVal},${gVal},${gVal})`;
    bCtx.beginPath();
    bCtx.ellipse(0, 0, sr * 0.85, sr * 0.62, 0, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.restore();
  }

  // Deep soft ambient occlusion right inside the center pit
  const pitAo = ctx.createRadialGradient(half, half, 4, half, half, half * 0.42);
  pitAo.addColorStop(0.0, 'rgba(8, 2, 1, 0.72)');
  pitAo.addColorStop(0.6, 'rgba(18, 5, 2, 0.28)');
  pitAo.addColorStop(1.0, 'rgba(18, 5, 2, 0.0)');
  ctx.fillStyle = pitAo;
  ctx.fillRect(0, 0, size, size);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  const bump = new THREE.CanvasTexture(b);
  bump.anisotropy = anisotropy;
  return { map, bump };
}

function createSunflowerPetalTextures(anisotropy: number): {
  back: THREE.CanvasTexture;
  front: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const w = 256;
  const h = 512;

  const makePetalColor = (isFront: boolean) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, h, 0, 0);
    if (isFront) {
      grad.addColorStop(0.0, '#d97a02');
      grad.addColorStop(0.11, '#f7ae08');
      grad.addColorStop(0.32, '#ffd016');
      grad.addColorStop(0.72, '#ffe228');
      grad.addColorStop(1.0, '#ffee44');
    } else {
      grad.addColorStop(0.0, '#b85c01');
      grad.addColorStop(0.13, '#e59204');
      grad.addColorStop(0.38, '#f5b80a');
      grad.addColorStop(0.78, '#ffcf18');
      grad.addColorStop(1.0, '#ffe028');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle sunlit center sheen + twin longitudinal creases matching real sunflower petals
    const sheen = ctx.createLinearGradient(0, 0, w, 0);
    sheen.addColorStop(0.0, 'rgba(180, 102, 0, 0.14)');
    sheen.addColorStop(0.28, 'rgba(255, 248, 175, 0.16)');
    sheen.addColorStop(0.5, 'rgba(195, 118, 0, 0.14)');
    sheen.addColorStop(0.72, 'rgba(255, 248, 175, 0.16)');
    sheen.addColorStop(1.0, 'rgba(180, 102, 0, 0.14)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 18; i++) {
      const x = 14 + (i / 17) * (w - 28);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(165, 90, 0, 0.16)' : 'rgba(255, 250, 195, 0.22)';
      ctx.lineWidth = i === 8 || i === 9 ? 3.2 : 1.8;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + (x - w * 0.5) * 0.35, h);
      ctx.quadraticCurveTo(x, h * 0.48, w * 0.5 + (x - w * 0.5) * 0.2, 0);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = anisotropy;
    return tex;
  };

  const b = document.createElement('canvas');
  b.width = w;
  b.height = h;
  const bCtx = b.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);
  for (let i = 0; i < 18; i++) {
    const x = 14 + (i / 17) * (w - 28);
    bCtx.strokeStyle = i % 2 === 0 ? '#5a5a5a' : '#b8b8b8';
    bCtx.lineWidth = 4;
    bCtx.beginPath();
    bCtx.moveTo(w * 0.5 + (x - w * 0.5) * 0.35, h);
    bCtx.quadraticCurveTo(x, h * 0.48, w * 0.5 + (x - w * 0.5) * 0.2, 0);
    bCtx.stroke();
  }
  const bump = new THREE.CanvasTexture(b);
  bump.anisotropy = anisotropy;

  return {
    back: makePetalColor(false),
    front: makePetalColor(true),
    bump,
  };
}

function createCosmosPetalTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0, '#8f0a44');
  grad.addColorStop(0.24, '#d9196a');
  grad.addColorStop(0.68, '#f64d94');
  grad.addColorStop(1, '#ff89c0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  for (let i = 0; i < 18; i++) {
    const x = 6 + (i / 17) * 116;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(138, 10, 68, 0.30)' : 'rgba(255, 224, 240, 0.28)';
    ctx.lineWidth = i % 3 === 0 ? 2.4 : 1.5;
    ctx.beginPath();
    ctx.moveTo(64 + (x - 64) * 0.16, 256);
    ctx.quadraticCurveTo(x * 0.92 + 5, 130, x, 0);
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
    const wingGrad = ctx.createLinearGradient(40, 380, 440, 120);
    wingGrad.addColorStop(0, '#df6406');
    wingGrad.addColorStop(0.55, '#f68a14');
    wingGrad.addColorStop(1, '#ffb02a');
    ctx.fillStyle = wingGrad;
    cells.forEach(([x0, y0, x1, y1, x2, y2, x3, y3]) => {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x1, y1, x2, y2);
      ctx.lineTo(x3, y3);
      ctx.closePath();
      ctx.fill();
    });
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const x = 468 - t * 158;
      const y = 110 + t * 245;
      ctx.beginPath();
      ctx.arc(x, y, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x - 19, y - 5, 4.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Warm cream apical accent spots matching reference
    ctx.fillStyle = '#ffe5b0';
    ctx.beginPath();
    ctx.arc(385, 86, 8, 0, Math.PI * 2);
    ctx.arc(412, 96, 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Sculpted rounded lower hindwing
    ctx.beginPath();
    ctx.moveTo(22, 120);
    ctx.bezierCurveTo(160, 70, 380, 115, 420, 245);
    ctx.bezierCurveTo(445, 355, 310, 455, 170, 415);
    ctx.bezierCurveTo(60, 375, 10, 245, 22, 120);
    ctx.fill();
    const hindGrad = ctx.createRadialGradient(85, 195, 20, 120, 230, 310);
    hindGrad.addColorStop(0, '#e86f09');
    hindGrad.addColorStop(0.7, '#f8941e');
    hindGrad.addColorStop(1, '#ffb336');
    ctx.fillStyle = hindGrad;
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
    for (let i = 0; i < 8; i++) {
      const a = -0.36 + i * 0.21;
      ctx.beginPath();
      ctx.arc(55 + Math.cos(a) * 336, 175 + Math.sin(a) * 255, 6.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(55 + Math.cos(a) * 314, 175 + Math.sin(a) * 238, 4.2, 0, Math.PI * 2);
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
  grad.addColorStop(0, 'rgba(248, 240, 224, 0.80)');
  grad.addColorStop(0.5, 'rgba(235, 244, 255, 0.56)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0.30)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(6, 64);
  ctx.bezierCurveTo(60, 12, 210, 8, 248, 52);
  ctx.bezierCurveTo(252, 92, 180, 122, 6, 74);
  ctx.closePath();
  ctx.fill();

  // Warm amber costal leading edge
  ctx.strokeStyle = 'rgba(130, 82, 28, 0.78)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(8, 62);
  ctx.bezierCurveTo(62, 16, 196, 12, 242, 48);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(55, 42, 28, 0.52)';
  ctx.lineWidth = 1.9;
  ctx.stroke();

  ctx.lineWidth = 1.5;
  const veins = [
    [12, 66, 120, 34, 228, 44],
    [18, 69, 130, 64, 232, 68],
    [22, 72, 118, 92, 195, 92],
    [82, 46, 98, 66, 94, 84],
    [136, 36, 152, 62, 146, 86],
    [186, 40, 194, 62, 186, 78],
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

function createCamberedWingGeometry(width: number, height: number, camber = 0.016, sweepBack = 0.012): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 8, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = (x + width / 2) / width; // 0 = root, 1 = tip
    const v = (y + height / 2) / height;
    const z = Math.sin(u * Math.PI) * camber - u * u * sweepBack + Math.sin(v * Math.PI) * camber * 0.35;
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  return geo;
}

// Sculpted sunflower disc facing +Z with EXACT planar polar UVs so the circular phyllotaxis map centers cleanly!
function createSunflowerDiscGeometry(radius: number): THREE.LatheGeometry {
  // Ordered bottom -> top so LatheGeometry outward normals point along +Y (which rotateX maps to +Z facing viewer)
  const pts = [
    new THREE.Vector2(0.0, -0.016),
    new THREE.Vector2(radius * 0.98, -0.012),
    new THREE.Vector2(radius * 1.0, 0.005),
    new THREE.Vector2(radius * 0.96, 0.017),
    new THREE.Vector2(radius * 0.84, 0.030),
    new THREE.Vector2(radius * 0.65, 0.036), // lush raised seed cushion ring
    new THREE.Vector2(radius * 0.42, 0.029),
    new THREE.Vector2(radius * 0.20, 0.016),
    new THREE.Vector2(0.0, 0.012), // sunken dark central pit
  ];
  const geo = new THREE.LatheGeometry(pts, 48);
  // Rotate so Lathe +Y axis points out toward +Z (facing the viewer)
  geo.rotateX(Math.PI / 2);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, 0.5 + (x / (radius * 2)), 0.5 + (y / (radius * 2)));
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

// Broad boat-shaped sunflower petal with twin sculpted longitudinal ridges & graceful pointed tip
function createSunflowerPetalGeometry(length: number, width: number, curveBack = 0.02, cup = 0.016): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, length, 8, 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i) + length / 2;
    const t = Math.max(0, Math.min(1, y / length));
    // Broad rounded belly peaking around t=0.45, tapering cleanly to a crisp tip
    const profile = Math.pow(Math.sin(Math.pow(t, 0.72) * Math.PI), 0.78);
    x *= 0.24 + 0.94 * profile;
    const xn = x / (width * 0.5 + 0.001);
    // Gentle center groove + raised mid-blade ribs (pleated sunflower look)
    const pleat = Math.sin(Math.abs(xn) * Math.PI) * 0.007 - Math.exp(-xn * xn * 9) * 0.005;
    const z = Math.sin(t * Math.PI) * cup - Math.pow(t, 2.2) * curveBack + pleat * Math.sin(t * Math.PI);
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

// Broad heart-ovate serrated sunflower leaf
function createSunflowerLeafGeometry(length: number, width: number, arch = 0.065): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, length, 8, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i) + length / 2;
    const t = Math.max(0, Math.min(1, y / length));
    const baseHeart = Math.sin(Math.pow(t, 0.52) * Math.PI);
    const tooth = 1 + 0.055 * Math.sin(t * Math.PI * 12) * Math.sin(t * Math.PI);
    x *= baseHeart * tooth * (1 - 0.14 * t);
    const midribFold = Math.abs(x / (width * 0.5 + 0.001)) * 0.022;
    const z = -Math.pow(t, 1.65) * arch + midribFold;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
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
  const woodRingTex = track(createWoodRingTexture(anisotropy));
  const stumpSignTex = track(createStumpSignTexture(anisotropy));

  const sunCenterMaps = createSunflowerCenterTexture(anisotropy);
  track(sunCenterMaps.map);
  track(sunCenterMaps.bump);

  const sunPetalMaps = createSunflowerPetalTextures(anisotropy);
  track(sunPetalMaps.back);
  track(sunPetalMaps.front);
  track(sunPetalMaps.bump);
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
    new THREE.MeshStandardMaterial({ map: mulchMaps.map, bumpMap: mulchMaps.bump, bumpScale: 0.022, roughness: 0.96, metalness: 0 })
  );
  const matWoodDisc = track(
    new THREE.MeshStandardMaterial({ map: woodDiscMaps.map, bumpMap: woodDiscMaps.bump, bumpScale: 0.006, roughness: 0.74, metalness: 0.02, envMapIntensity: 0.42 })
  );
  const matBark = track(
    new THREE.MeshStandardMaterial({ map: barkMaps.map, bumpMap: barkMaps.bump, bumpScale: 0.030, roughness: 0.93, metalness: 0 })
  );
  const matLogInner = track(new THREE.MeshStandardMaterial({ map: logInnerTex, roughness: 0.95, side: THREE.BackSide }));
  const matLogRim = track(new THREE.MeshStandardMaterial({ map: woodRingTex, roughness: 0.80 }));
  const matStumpFace = track(new THREE.MeshStandardMaterial({ map: stumpSignTex, roughness: 0.68 }));
  const matRock = track(
    new THREE.MeshStandardMaterial({ map: rockMaps.map, bumpMap: rockMaps.bump, bumpScale: 0.011, roughness: 0.86, metalness: 0.02 })
  );

  const matStem = track(new THREE.MeshStandardMaterial({ color: 0x356b1f, roughness: 0.70 }));
  const matLeafDark = track(
    new THREE.MeshStandardMaterial({
      map: leafMaps.map,
      bumpMap: leafMaps.bump,
      bumpScale: 0.005,
      color: 0xcbe3c2,
      roughness: 0.56,
      side: THREE.DoubleSide,
    })
  );
  const matLeafMid = track(
    new THREE.MeshStandardMaterial({
      map: leafMaps.map,
      bumpMap: leafMaps.bump,
      bumpScale: 0.004,
      color: 0xe2f6c8,
      roughness: 0.56,
      side: THREE.DoubleSide,
    })
  );
  const matSunCenter = track(
    new THREE.MeshStandardMaterial({
      map: sunCenterMaps.map,
      bumpMap: sunCenterMaps.bump,
      bumpScale: 0.020,
      roughness: 0.96,
      metalness: 0.0,
      envMapIntensity: 0.28,
    })
  );
  const matSunPetal = track(
    new THREE.MeshStandardMaterial({
      map: sunPetalMaps.back,
      bumpMap: sunPetalMaps.bump,
      bumpScale: 0.007,
      roughness: 0.44,
      metalness: 0.0,
      envMapIntensity: 0.42,
      side: THREE.DoubleSide,
    })
  );
  const matSunPetalInner = track(
    new THREE.MeshStandardMaterial({
      map: sunPetalMaps.front,
      bumpMap: sunPetalMaps.bump,
      bumpScale: 0.007,
      roughness: 0.42,
      metalness: 0.0,
      envMapIntensity: 0.45,
      side: THREE.DoubleSide,
    })
  );
  const matCosmosPink = track(new THREE.MeshStandardMaterial({ map: cosmosPetalTex, roughness: 0.46, envMapIntensity: 0.46, side: THREE.DoubleSide }));
  const matCosmosCenter = track(new THREE.MeshStandardMaterial({ color: 0xdc9806, roughness: 0.72 }));
  const matPollenGold = track(new THREE.MeshStandardMaterial({ color: 0xffd02c, roughness: 0.78 }));
  const matCalyx = track(new THREE.MeshStandardMaterial({ color: 0x2c6118, roughness: 0.66, side: THREE.DoubleSide }));
  const matDaisyWhite = track(new THREE.MeshStandardMaterial({ color: 0xfbf8f1, roughness: 0.52, side: THREE.DoubleSide }));

  const matBlackGloss = track(new THREE.MeshStandardMaterial({ color: 0x101010, roughness: 0.18, metalness: 0.22 }));
  const matBlackMatte = track(new THREE.MeshStandardMaterial({ color: 0x181513, roughness: 0.74 }));
  const matBeeYellow = track(new THREE.MeshStandardMaterial({ color: 0xe8a80a, roughness: 0.56, envMapIntensity: 0.46 }));
  const matBeeWing = track(
    new THREE.MeshPhysicalMaterial({
      map: beeWingTex,
      transparent: true,
      depthWrite: false,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 0.6,
      side: THREE.DoubleSide,
    })
  );
  const matLadybugRed = track(
    new THREE.MeshPhysicalMaterial({ color: 0xd91018, roughness: 0.09, metalness: 0.06, clearcoat: 1.0, clearcoatRoughness: 0.05 })
  );
  const matBeetleGreen = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x05964c,
      emissive: 0x024a1c,
      emissiveIntensity: 0.2,
      roughness: 0.12,
      metalness: 0.92,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    })
  );
  const matMonarchFore = track(
    new THREE.MeshStandardMaterial({ map: monarchForeTex, transparent: true, alphaTest: 0.2, roughness: 0.52, side: THREE.DoubleSide })
  );
  const matMonarchHind = track(
    new THREE.MeshStandardMaterial({ map: monarchHindTex, transparent: true, alphaTest: 0.2, roughness: 0.52, side: THREE.DoubleSide })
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

  const chipGeo = track(new THREE.DodecahedronGeometry(0.0165, 0));
  const chipMat = track(new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 }));
  const chipCount = 920;
  const chips = new THREE.InstancedMesh(chipGeo, chipMat, chipCount);
  chips.receiveShadow = true;
  const rng = makeRng(2026);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const chipColors = [0x8c3412, 0x5c200a, 0xb84e20, 0x421506, 0xd1682e, 0x73290e, 0xa14118, 0x6b260c];
  let placed = 0;
  for (let tries = 0; tries < 2200 && placed < chipCount; tries++) {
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
  const leavesPerBush = 190;
  const bushLeaves = new THREE.InstancedMesh(leafBladeGeo, leafBladeMat, bushDefs.length * leavesPerBush);
  bushLeaves.castShadow = true;
  bushLeaves.receiveShadow = true;
  const leafPalette = [0x245214, 0x326d1e, 0x458926, 0x5ea130, 0x1b3f0e, 0x72b03a];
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

  // Subtle emerald moss tufts tucked around stump base, log base, and boulders
  const mossTuftGeo = track(new THREE.DodecahedronGeometry(0.015, 0));
  const mossTuftMat = track(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 }));
  const mossAnchors = [
    { x: cx - 0.49, z: +0.28, r: 0.14, n: 18 },
    { x: cx - 0.34, z: -0.02, r: 0.16, n: 16 },
    { x: rockDefs[0].x, z: rockDefs[0].z, r: 0.15, n: 14 },
    { x: rockDefs[3].x, z: rockDefs[3].z, r: 0.13, n: 12 },
    { x: rockDefs[4].x, z: rockDefs[4].z, r: 0.12, n: 12 },
  ];
  const mossCount = mossAnchors.reduce((acc, m) => acc + m.n, 0);
  const mossTufts = new THREE.InstancedMesh(mossTuftGeo, mossTuftMat, mossCount);
  let mIdx = 0;
  const mossColors = [0x2f681c, 0x408024, 0x549830, 0x265214];
  mossAnchors.forEach((ma) => {
    for (let i = 0; i < ma.n; i++) {
      const a = (i / ma.n) * Math.PI * 2 + rng() * 0.4;
      const rad = ma.r * (0.85 + rng() * 0.25);
      dummy.position.set(ma.x + Math.cos(a) * rad, floorY + 0.022 + rng() * 0.014, ma.z + Math.sin(a) * rad);
      dummy.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
      dummy.scale.set(1.0 + rng() * 0.8, 0.5 + rng() * 0.5, 0.9 + rng() * 0.7);
      dummy.updateMatrix();
      mossTufts.setMatrixAt(mIdx, dummy.matrix);
      color.setHex(mossColors[Math.floor(rng() * mossColors.length)]);
      mossTufts.setColorAt(mIdx, color);
      mIdx++;
    }
  });
  mossTufts.instanceMatrix.needsUpdate = true;
  if (mossTufts.instanceColor) mossTufts.instanceColor.needsUpdate = true;
  mossTufts.computeBoundingSphere();
  group.add(mossTufts);

  // =========================================================================
  // 7. Giant Sunflowers (Left & Right, sculpted planar-UV disc & broad golden petals)
  // =========================================================================
  const sunDiscRadius = 0.114;
  const sunDiscGeo = track(createSunflowerDiscGeometry(sunDiscRadius));
  const sunPetalBackGeo = track(createSunflowerPetalGeometry(0.146, 0.068, 0.018, 0.015));
  const sunPetalFrontGeo = track(createSunflowerPetalGeometry(0.132, 0.062, 0.012, 0.018));
  const sunSepalGeo = track(createPetalGeometry(0.088, 0.04, -0.018, 0.008));
  const sunLeafGeo = track(createSunflowerLeafGeometry(0.255, 0.136, 0.068));
  const sunLeafSmGeo = track(createSunflowerLeafGeometry(0.205, 0.112, 0.052));
  const pollenRimGeo = track(new THREE.SphereGeometry(0.0036, 6, 5));
  const pollenRimMat = track(new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0 }));
  const stemLeafGeo = track(createLeafGeometry(0.26, 0.128, 0.075));
  const smLeafGeo = track(createLeafGeometry(0.18, 0.088, 0.05));

  const buildSunflower = (side: -1 | 1) => {
    const fg = new THREE.Group();
    const headX = cx + side * 0.60;
    const headY = 0.36;
    const headZ = -0.20;
    const sunRng = makeRng(side < 0 ? 701 : 709);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx + side * 0.56, floorY + 0.06, -0.25),
      new THREE.Vector3(cx + side * 0.59, -0.32, -0.25),
      new THREE.Vector3(cx + side * 0.62, +0.05, -0.23),
      new THREE.Vector3(headX, headY - 0.04, headZ - 0.036),
    ]);
    const stGeo = track(new THREE.TubeGeometry(curve, 22, 0.020, 8, false));
    const stMesh = new THREE.Mesh(stGeo, matStem);
    stMesh.castShadow = true;
    fg.add(stMesh);

    // Sweeping serrated sunflower leaves angled face-on to viewer, matching reference photo
    const leafSpots = [
      { t: 0.42, dir: side, scale: 0.92, rotX: 0.18, rotY: -side * 0.18, rotZ: -side * 1.18 },
      { t: 0.56, dir: -side, scale: 0.96, rotX: 0.22, rotY: side * 0.18, rotZ: side * 1.12 },
      { t: 0.70, dir: side, scale: 1.08, rotX: 0.16, rotY: -side * 0.14, rotZ: -side * 1.28 },
      { t: 0.82, dir: -side, scale: 0.92, rotX: 0.20, rotY: side * 0.20, rotZ: side * 1.04 },
      { t: 0.87, dir: side, scale: 1.04, rotX: 0.14, rotY: -side * 0.16, rotZ: -side * 1.38 },
    ];
    leafSpots.forEach((ls, idx) => {
      const pt = curve.getPoint(ls.t);
      const lf = new THREE.Mesh(idx % 2 === 0 ? sunLeafGeo : sunLeafSmGeo, idx === 2 || idx === 4 ? matLeafMid : matLeafDark);
      lf.position.set(pt.x, pt.y, pt.z + 0.01);
      lf.rotation.set(ls.rotX, ls.rotY, ls.rotZ);
      lf.scale.setScalar(ls.scale);
      lf.castShadow = true;
      fg.add(lf);
    });

    const head = new THREE.Group();
    // Sculpted planar-UV disc with sunken espresso pit & raised seed cushion ring
    const center = new THREE.Mesh(sunDiscGeo, matSunCenter);
    head.add(center);

    // Delicate 3D golden-amber pollen rim florets ONLY around the outer collar (rn 0.78..0.96)
    const rimCount = 148;
    const rimFlorets = new THREE.InstancedMesh(pollenRimGeo, pollenRimMat, rimCount);
    const goldenAng = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < rimCount; i++) {
      const rn = 0.77 + Math.sqrt((i + 0.5) / rimCount) * 0.19;
      const rad = rn * sunDiscRadius;
      const th = i * goldenAng * 1.7 + i * 0.13;
      const dz = rn < 0.86 ? 0.031 : 0.022;
      dummy.position.set(Math.cos(th) * rad, Math.sin(th) * rad, dz);
      dummy.rotation.set(0, 0, th);
      const sc = 0.78 + sunRng() * 0.48;
      dummy.scale.set(sc, sc, sc * 1.25);
      dummy.updateMatrix();
      rimFlorets.setMatrixAt(i, dummy.matrix);
      color.setHex(rn > 0.89 ? 0xffc624 : rn > 0.82 ? 0xd98412 : 0x733008);
      rimFlorets.setColorAt(i, color);
    }
    rimFlorets.instanceMatrix.needsUpdate = true;
    if (rimFlorets.instanceColor) rimFlorets.instanceColor.needsUpdate = true;
    rimFlorets.computeBoundingSphere();
    head.add(rimFlorets);

    // Green calyx/sepal ring backing the bloom
    for (let s = 0; s < 14; s++) {
      const a = (s / 14) * Math.PI * 2;
      const sp = new THREE.Mesh(sunSepalGeo, matCalyx);
      sp.position.set(Math.cos(a) * 0.088, Math.sin(a) * 0.088, -0.022);
      sp.rotation.z = a - Math.PI / 2;
      sp.rotation.x = 0.38;
      head.add(sp);
    }

    // Back petal ring (17 broad golden-amber petals overlapping tightly shoulder-to-shoulder)
    const petalCount = 17;
    for (let i = 0; i < petalCount; i++) {
      const a = (i / petalCount) * Math.PI * 2 + (sunRng() - 0.5) * 0.04;
      const pm = new THREE.Mesh(sunPetalBackGeo, matSunPetal);
      pm.position.set(Math.cos(a) * 0.094, Math.sin(a) * 0.094, -0.004);
      pm.rotation.z = a - Math.PI / 2 + (sunRng() - 0.5) * 0.04;
      pm.rotation.x = 0.11 + (sunRng() - 0.5) * 0.05;
      pm.scale.set(0.98 + sunRng() * 0.08, 0.96 + sunRng() * 0.1, 1);
      pm.castShadow = true;
      head.add(pm);
    }

    // Front petal ring (17 brighter sunlit yellow petals staggered cleanly in front)
    for (let i = 0; i < petalCount; i++) {
      const a = ((i + 0.5) / petalCount) * Math.PI * 2 + (sunRng() - 0.5) * 0.045;
      const pm = new THREE.Mesh(sunPetalFrontGeo, matSunPetalInner);
      pm.position.set(Math.cos(a) * 0.095, Math.sin(a) * 0.095, 0.007);
      pm.rotation.z = a - Math.PI / 2 + (sunRng() - 0.5) * 0.045;
      pm.rotation.x = -0.04 + (sunRng() - 0.5) * 0.06;
      pm.scale.set(0.96 + sunRng() * 0.09, 0.94 + sunRng() * 0.11, 1);
      pm.castShadow = true;
      head.add(pm);
    }

    head.position.set(headX, headY, headZ);
    head.rotation.set(-0.07, -side * 0.14, 0);
    fg.add(head);
    group.add(fg);
  };
  buildSunflower(-1);
  buildSunflower(1);

  // =========================================================================
  // 8. Pink Cosmos (notched veined petals), White Daisies & Lush Fans
  // =========================================================================
  const cosmosPetalGeo = track(createPetalGeometry(0.106, 0.058, 0.015, 0.018, true));
  const daisyPetalGeo = track(createPetalGeometry(0.074, 0.023, 0.007, 0.010));
  const calyxCupGeo = track(new THREE.ConeGeometry(0.028, 0.026, 8));
  const pollenDotGeo = track(new THREE.SphereGeometry(0.0042, 6, 5));

  const buildCosmos = (x: number, y: number, z: number, scale = 1, rotY = 0) => {
    const cg = new THREE.Group();
    const cup = new THREE.Mesh(calyxCupGeo, matCalyx);
    cup.rotation.x = -Math.PI / 2;
    cup.position.z = -0.018;
    cg.add(cup);

    const ctr = new THREE.Mesh(track(new THREE.SphereGeometry(0.036, 16, 12)), matCosmosCenter);
    ctr.scale.set(1, 1, 0.52);
    cg.add(ctr);

    for (let d = 0; d < 10; d++) {
      const da = (d / 10) * Math.PI * 2;
      const dot = new THREE.Mesh(pollenDotGeo, matPollenGold);
      dot.position.set(Math.cos(da) * 0.024, Math.sin(da) * 0.024, 0.015);
      cg.add(dot);
    }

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
    const cup = new THREE.Mesh(calyxCupGeo, matCalyx);
    cup.scale.setScalar(0.75);
    cup.rotation.x = -Math.PI / 2;
    cup.position.z = -0.014;
    dg.add(cup);

    const ctr = new THREE.Mesh(track(new THREE.SphereGeometry(0.026, 14, 10)), matCosmosCenter);
    ctr.scale.set(1, 1, 0.54);
    dg.add(ctr);

    for (let d = 0; d < 8; d++) {
      const da = (d / 8) * Math.PI * 2;
      const dot = new THREE.Mesh(pollenDotGeo, matPollenGold);
      dot.scale.setScalar(0.76);
      dot.position.set(Math.cos(da) * 0.016, Math.sin(da) * 0.016, 0.011);
      dg.add(dot);
    }

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const pm = new THREE.Mesh(daisyPetalGeo, matDaisyWhite);
      pm.position.set(Math.cos(a) * 0.015, Math.sin(a) * 0.015, i % 2 === 0 ? -0.003 : 0.001);
      pm.rotation.z = a - Math.PI / 2;
      pm.rotation.x = i % 2 === 0 ? 0.16 : 0.09;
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
    for (let i = 0; i < 18; i++) {
      const a = fd.side * (0.16 + (i / 17) * 1.32);
      const lf = new THREE.Mesh(stemLeafGeo, i % 2 === 0 ? matLeafDark : matLeafMid);
      lf.position.set(fd.x + fd.side * (rng() * 0.095), fd.y + (rng() - 0.25) * 0.19, fd.z + rng() * 0.065);
      lf.rotation.set(0.2 + rng() * 0.26, -fd.side * 0.3, -a);
      lf.scale.setScalar(0.78 + rng() * 0.58);
      group.add(lf);
    }
  });

  // =========================================================================
  // 9. Silky Instanced Red Bottlebrush Plumes & Dense Fern Fronds
  // =========================================================================
  const frondLeafletGeo = track(createLeafGeometry(0.118, 0.027, 0.016));
  const bristleGeo = track(new THREE.CylinderGeometry(0.0020, 0.0036, 0.098, 4));
  const bristleMat = track(new THREE.MeshStandardMaterial({ roughness: 0.58, envMapIntensity: 0.45 }));
  const antherGeo = track(new THREE.SphereGeometry(0.0032, 5, 4));
  const bristleTransforms: Array<{ pos: THREE.Vector3; rot: THREE.Euler; scale: number; hex: number }> = [];
  const antherPositions: THREE.Vector3[] = [];

  const buildTopSpray = (side: -1 | 1) => {
    const sg = new THREE.Group();
    const ox = cx + side * 0.61;
    const oy = 0.72;
    // Tucked just behind the BEE GARDEN curved arch board so plumes radiate right around the outer rim
    const oz = -0.35;

    // 8 arching emerald fern fronds with 15 pairs of leaflets each
    const frondAngles = [0.06, 0.36, 0.68, 1.02, 1.38, 1.72, 2.06, 2.38];
    frondAngles.forEach((ang, idx) => {
      const len = 0.39 + (idx % 2) * 0.095;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * Math.sin(ang) * len * 0.55, Math.cos(ang) * len * 0.55 + 0.07, 0.022),
        new THREE.Vector3(side * Math.sin(ang) * len, Math.cos(ang) * len - 0.085, 0.042),
      ]);
      sg.add(new THREE.Mesh(track(new THREE.TubeGeometry(curve, 12, 0.006, 5, false)), matStem));

      for (let k = 2; k <= 16; k++) {
        const t = k / 17;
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

    // 8 drooping velvety crimson bottlebrush plumes with dense filaments & golden anther tips
    const plumeAngles = [0.58, 0.84, 1.12, 1.40, 1.68, 1.94, 2.18, 2.40];
    plumeAngles.forEach((ang, pIdx) => {
      const len = 0.34 + (pIdx % 2) * 0.075;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.03, -0.02, 0.02),
        new THREE.Vector3(side * Math.sin(ang) * len * 0.58, Math.cos(ang) * len * 0.58 + 0.02, 0.055),
        new THREE.Vector3(side * Math.sin(ang) * len, Math.cos(ang) * len - 0.115, 0.078),
      ]);
      sg.add(new THREE.Mesh(track(new THREE.TubeGeometry(curve, 10, 0.006, 5, false)), matStem));

      for (let s = 3; s <= 24; s++) {
        const t = s / 25;
        const p = curve.getPoint(t);
        const radScale = Math.sin(t * Math.PI) * 0.98 + 0.24;
        for (let b = 0; b < 11; b++) {
          const ba = (b / 11) * Math.PI * 2 + s * 0.72;
          const worldP = new THREE.Vector3(p.x + ox, p.y + oy, p.z + oz);
          const hex = b % 3 === 0 ? 0xd61020 : b % 3 === 1 ? 0xf22836 : 0x990812;
          const rot = new THREE.Euler(Math.cos(ba) * 1.22, 0, Math.sin(ba) * 1.22);
          const sc = radScale * (0.74 + rng() * 0.25);
          bristleTransforms.push({ pos: worldP, rot, scale: sc, hex });
          if (b % 4 === 0 && s % 2 === 0) {
            const tipOffset = new THREE.Vector3(0, 0.048 * sc, 0).applyEuler(rot);
            antherPositions.push(worldP.clone().add(tipOffset));
          }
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
    dummy.scale.set(0.92, bt.scale, 0.92);
    dummy.updateMatrix();
    bristles.setMatrixAt(i, dummy.matrix);
    color.setHex(bt.hex);
    bristles.setColorAt(i, color);
  });
  bristles.instanceMatrix.needsUpdate = true;
  if (bristles.instanceColor) bristles.instanceColor.needsUpdate = true;
  bristles.computeBoundingSphere();
  group.add(bristles);

  const anthers = new THREE.InstancedMesh(antherGeo, matPollenGold, antherPositions.length);
  antherPositions.forEach((ap, i) => {
    dummy.position.copy(ap);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(0.85 + rng() * 0.35);
    dummy.updateMatrix();
    anthers.setMatrixAt(i, dummy.matrix);
  });
  anthers.instanceMatrix.needsUpdate = true;
  anthers.computeBoundingSphere();
  group.add(anthers);

  // =========================================================================
  // 10. Showpiece 3D Insects (exact client photo placements!)
  // =========================================================================
  const legGeo = track(new THREE.CylinderGeometry(0.0028, 0.0018, 0.036, 5));
  const tibiaGeo = track(new THREE.CylinderGeometry(0.0018, 0.0011, 0.034, 5));
  const addJointedLeg = (parent: THREE.Group, lx: number, ly: number, lz: number, side: number, scale = 1, splay = 0.72) => {
    const legGroup = new THREE.Group();
    const femur = new THREE.Mesh(legGeo, matBlackGloss);
    femur.position.set(0, 0, side * 0.012);
    femur.rotation.x = side * (Math.PI * 0.36);
    const tibia = new THREE.Mesh(tibiaGeo, matBlackGloss);
    tibia.position.set(0, -0.016, side * 0.028);
    tibia.rotation.x = side * (Math.PI * 0.12 * splay);
    legGroup.add(femur, tibia);
    legGroup.position.set(lx, ly, lz);
    legGroup.scale.setScalar(scale);
    parent.add(legGroup);
  };

  // 10a. Honeybee on front-left boulder (#0)
  const bee = new THREE.Group();
  const abd = new THREE.Mesh(track(new THREE.SphereGeometry(0.044, 20, 14)), matBeeYellow);
  abd.scale.set(1.44, 0.9, 0.9);
  abd.position.set(-0.048, 0.042, 0);
  abd.castShadow = true;
  bee.add(abd);

  const stripeGeo = track(new THREE.TorusGeometry(0.0365, 0.0082, 8, 22));
  [-0.020, -0.044, -0.070, -0.094].forEach((sx, i) => {
    const st = new THREE.Mesh(stripeGeo, matBlackMatte);
    st.rotation.y = Math.PI / 2;
    st.position.set(sx, 0.042, 0);
    st.scale.setScalar(i === 3 ? 0.56 : i === 2 ? 0.80 : i === 0 ? 0.92 : 1.0);
    bee.add(st);
  });
  const abdTip = new THREE.Mesh(track(new THREE.ConeGeometry(0.018, 0.028, 12)), matBlackGloss);
  abdTip.rotation.z = Math.PI / 2;
  abdTip.position.set(-0.112, 0.041, 0);
  bee.add(abdTip);

  const thoraxCollar = new THREE.Mesh(track(new THREE.SphereGeometry(0.032, 16, 12)), matBeeYellow);
  thoraxCollar.position.set(0.014, 0.047, 0);
  thoraxCollar.scale.set(0.95, 0.98, 0.98);
  bee.add(thoraxCollar);

  const thorax = new THREE.Mesh(track(new THREE.SphereGeometry(0.028, 14, 12)), matBlackMatte);
  thorax.position.set(0.031, 0.048, 0);
  bee.add(thorax);

  const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.022, 16, 12)), matBlackGloss);
  head.position.set(0.060, 0.045, 0);
  bee.add(head);

  const eyeGeo = track(new THREE.SphereGeometry(0.009, 10, 8));
  [-1, 1].forEach((lr) => {
    const eye = new THREE.Mesh(eyeGeo, matBlackGloss);
    eye.scale.set(0.85, 1.35, 0.68);
    eye.position.set(0.068, 0.049, lr * 0.015);
    bee.add(eye);
  });

  // Curved Antennae
  const antGeo = track(new THREE.CylinderGeometry(0.0018, 0.0011, 0.036, 5));
  [-1, 1].forEach((lr) => {
    const ant = new THREE.Mesh(antGeo, matBlackGloss);
    ant.position.set(0.078, 0.059, lr * 0.012);
    ant.rotation.set(lr * 0.45, 0, -0.78);
    bee.add(ant);
  });

  // 4 veined cambered translucent wings
  const wingGeoFore = track(createCamberedWingGeometry(0.118, 0.06, 0.008, 0.004));
  const wingGeoHind = track(createCamberedWingGeometry(0.084, 0.044, 0.006, 0.003));
  [-1, 1].forEach((lr) => {
    const w1 = new THREE.Mesh(wingGeoFore, matBeeWing);
    w1.position.set(-0.006, 0.083, lr * 0.022);
    w1.rotation.set(lr * 0.42, lr * 0.25 + Math.PI, 0.42);
    bee.add(w1);

    const w2 = new THREE.Mesh(wingGeoHind, matBeeWing);
    w2.position.set(-0.018, 0.074, lr * 0.028);
    w2.rotation.set(lr * 0.55, lr * 0.4 + Math.PI, 0.22);
    bee.add(w2);
  });

  [-0.016, 0.012, 0.038].forEach((lx) => {
    [-1, 1].forEach((lr) => addJointedLeg(bee, lx, 0.031, lr * 0.024, lr, 1.0, 0.72));
  });

  bee.position.set(rockDefs[0].x + 0.01, rockTopY[0] - 0.004, rockDefs[0].z + 0.01);
  bee.rotation.set(0.12, -0.32, 0.05);
  bee.scale.setScalar(1.34);
  group.add(bee);

  // 10b. Two Showpiece Ladybugs (log top + front-right outer boulder)
  const buildLadybug = (px: number, py: number, pz: number, rotY: number, scale = 1) => {
    const lb = new THREE.Group();
    const shell = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.046, 22, 16, 0, Math.PI * 2, 0, Math.PI / 2)),
      matLadybugRed
    );
    shell.scale.set(1.24, 0.92, 1.0);
    shell.castShadow = true;
    lb.add(shell);

    const pronotum = new THREE.Mesh(track(new THREE.SphereGeometry(0.027, 16, 12)), matBlackGloss);
    pronotum.scale.set(0.88, 0.78, 1.08);
    pronotum.position.set(0.043, 0.016, 0);
    lb.add(pronotum);

    const lbHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.016, 12, 10)), matBlackGloss);
    lbHead.position.set(0.060, 0.012, 0);
    lb.add(lbHead);

    // Classic white pronotum cheek spots + tiny antennae
    const cheekGeo = track(new THREE.SphereGeometry(0.006, 8, 8));
    [-1, 1].forEach((lr) => {
      const ch = new THREE.Mesh(cheekGeo, matDaisyWhite);
      ch.position.set(0.052, 0.023, lr * 0.016);
      lb.add(ch);

      const lbAnt = new THREE.Mesh(tibiaGeo, matBlackGloss);
      lbAnt.scale.setScalar(0.55);
      lbAnt.position.set(0.072, 0.017, lr * 0.009);
      lbAnt.rotation.set(lr * 0.42, 0, -1.1);
      lb.add(lbAnt);
    });

    const seam = new THREE.Mesh(track(new THREE.BoxGeometry(0.106, 0.008, 0.0045)), matBlackGloss);
    seam.position.set(0, 0.0405, 0);
    lb.add(seam);

    const spotGeo = track(new THREE.SphereGeometry(0.0095, 10, 8));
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
      [-1, 1].forEach((lr) => addJointedLeg(lb, lx, 0.016, lr * 0.03, lr, 0.62, 1.05));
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
  const btBody = new THREE.Mesh(track(new THREE.SphereGeometry(0.044, 22, 16)), matBeetleGreen);
  btBody.scale.set(1.48, 0.64, 0.86);
  btBody.position.y = 0.025;
  btBody.castShadow = true;
  beetle.add(btBody);

  const btPronotum = new THREE.Mesh(track(new THREE.SphereGeometry(0.027, 16, 12)), matBeetleGreen);
  btPronotum.scale.set(1.02, 0.68, 0.94);
  btPronotum.position.set(-0.042, 0.026, 0);
  beetle.add(btPronotum);

  const btHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.017, 12, 10)), matBeetleGreen);
  btHead.position.set(-0.062, 0.022, 0);
  beetle.add(btHead);

  const btSeam = new THREE.Mesh(track(new THREE.BoxGeometry(0.088, 0.005, 0.0038)), matBlackGloss);
  btSeam.position.set(0.014, 0.0525, 0);
  beetle.add(btSeam);

  [-1, 1].forEach((lr) => {
    const btAnt = new THREE.Mesh(antGeo, matBlackGloss);
    btAnt.scale.setScalar(0.85);
    btAnt.position.set(-0.078, 0.028, lr * 0.013);
    btAnt.rotation.set(lr * 0.5, 0, 1.05);
    beetle.add(btAnt);
  });

  [-0.024, 0, 0.024].forEach((lx) => {
    [-1, 1].forEach((lr) => addJointedLeg(beetle, lx, 0.022, lr * 0.024, lr, 0.85, 0.95));
  });
  beetle.position.set(rockDefs[3].x - 0.01, rockTopY[3] - 0.002, rockDefs[3].z + 0.01);
  beetle.rotation.y = -0.32;
  beetle.scale.setScalar(1.24);
  group.add(beetle);

  // 10d. Monarch Butterfly (4 cambered 3D curved forewings & hindwings!)
  const butterfly = new THREE.Group();
  const bfBody = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.0085, 0.094, 6, 10)), matBlackGloss);
  bfBody.rotation.z = 0.3;
  butterfly.add(bfBody);

  // Subtle white thorax/abdomen side-dots matching monarch detail
  const dotTinyGeo = track(new THREE.SphereGeometry(0.0024, 6, 5));
  [-0.02, -0.004, 0.012, 0.026].forEach((dy) => {
    [-1, 1].forEach((lr) => {
      const sd = new THREE.Mesh(dotTinyGeo, matDaisyWhite);
      sd.position.set(-dy * 0.28, dy, lr * 0.0078);
      butterfly.add(sd);
    });
  });

  const clubGeo = track(new THREE.SphereGeometry(0.0032, 6, 5));
  [-1, 1].forEach((lr) => {
    const ant = new THREE.Mesh(antGeo, matBlackGloss);
    ant.position.set(-0.013 + lr * 0.009, 0.058, 0.008);
    ant.rotation.set(0.3, 0, -lr * 0.45);
    butterfly.add(ant);
    const club = new THREE.Mesh(clubGeo, matBlackGloss);
    club.position.set(-0.013 + lr * 0.017, 0.074, 0.013);
    butterfly.add(club);
  });

  const foreGeo = track(createCamberedWingGeometry(0.144, 0.138, 0.014, 0.012));
  const hindGeo = track(createCamberedWingGeometry(0.114, 0.112, 0.010, 0.008));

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
