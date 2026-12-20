import * as THREE from 'three';

export interface BeeCombResult {
  group: THREE.Group;
  dispose: () => void;
}

// Shared symmetry axis & exact GLB coordinates measured from bee garden update.glb
const COMB_CX = -0.02;
const WALL_Z_BACK = -0.348; // anchors cleanly into the booth's flat vertical front wall (-0.33..-0.37)

// Arch sign underside curve (exact circular arc aligned with beeGardenSignFix.ts)
function signInnerY(dx: number): number {
  const rIn = 1.444;
  return -0.700 + Math.sqrt(Math.max(0, rIn * rIn - dx * dx));
}

// Arched window opening geometry (matched to GLB opening)
const ARCH_CENTER_Y = 0.142;
const ARCH_R_IN = 0.232;
const ARCH_R_OUT = 0.286;
const SHELF_TOP_Y = -0.002;
const SHELF_BOT_Y = -0.068;
const SHELF_HALF_W = 0.365;
const SHELF_Z_FRONT = 0.024;
const FRAME_Z_FRONT = -0.004;
const FRAME_Z_BACK = -0.056;
const NICHE_Z_BACK = -0.158;

/**
 * Strips the old low-poly beehive coil, window trim, corbel, and protruding
 * beige plywood side-flange triangles strictly forward of the booth's vertical
 * plywood back wall (z > -0.302) so no different-colored artifacts poke out of
 * either side of the refined 3D bee comb.
 */
export function removeOverlappingCombTriangles(mesh: THREE.Mesh): number {
  const geo = mesh.geometry;
  const posAttr = geo.attributes.position as THREE.BufferAttribute | undefined;
  if (!posAttr) return 0;

  const inCombXY = (x: number, y: number): boolean => {
    const dx = x - COMB_CX;
    const adx = Math.abs(dx);

    // Stay clear of the curved "BEE GARDEN" sign board above
    if (y >= signInnerY(dx) - 0.004) return false;

    // Lower corbel + bottom-corner wing zone
    if (y >= -0.215 && y < -0.085) {
      return adx <= 0.342;
    }

    // Main beehive lower/middle body + protruding side-wall wooden fins
    if (y >= -0.085 && y <= 0.365 && adx <= 0.566) {
      return true;
    }

    // Upper beehive dome zone (smooth taper hugging the booth front wall cleanly)
    if (y > 0.365 && y <= 0.742) {
      if (adx > 0.525) return false;
      const t = (y - 0.365) / (0.742 - 0.365);
      const maxW = 0.525 * Math.pow(Math.max(0, 1 - Math.pow(t, 1.42)), 0.56) + 0.04;
      return adx <= Math.min(0.525, maxW);
    }

    return false;
  };

  const inCombEnvelope = (x: number, y: number, z: number): boolean => {
    if (z <= -0.302) return false;
    return inCombXY(x, y);
  };

  const shouldRemoveTri = (i0: number, i1: number, i2: number): boolean => {
    const x0 = posAttr.getX(i0), y0 = posAttr.getY(i0), z0 = posAttr.getZ(i0);
    const x1 = posAttr.getX(i1), y1 = posAttr.getY(i1), z1 = posAttr.getZ(i1);
    const x2 = posAttr.getX(i2), y2 = posAttr.getY(i2), z2 = posAttr.getZ(i2);

    const cx = (x0 + x1 + x2) / 3;
    const cy = (y0 + y1 + y2) / 3;
    const cz = (z0 + z1 + z2) / 3;
    if (inCombEnvelope(cx, cy, cz)) return true;

    let count = 0;
    if (inCombEnvelope(x0, y0, z0)) count++;
    if (inCombEnvelope(x1, y1, z1)) count++;
    if (inCombEnvelope(x2, y2, z2)) count++;
    if (count >= 2) return true;

    // Also strip razor-sharp boundary fin/spike triangles that bridge from the flat
    // booth back wall (z <= -0.315) forward into the middle/lower sides of the bee comb.
    if (count >= 1 && inCombXY(cx, cy)) {
      const minZ = Math.min(z0, z1, z2);
      const maxZ = Math.max(z0, z1, z2);
      if (maxZ > -0.302 && minZ > -0.40) return true;
    }

    return false;
  };

  const indexAttr = geo.index;
  if (indexAttr) {
    const triCount = Math.floor(indexAttr.count / 3);
    const kept: number[] = [];
    let removed = 0;

    for (let t = 0; t < triCount; t++) {
      const i0 = indexAttr.getX(t * 3);
      const i1 = indexAttr.getX(t * 3 + 1);
      const i2 = indexAttr.getX(t * 3 + 2);
      if (shouldRemoveTri(i0, i1, i2)) {
        removed++;
      } else {
        kept.push(i0, i1, i2);
      }
    }

    if (removed > 0) {
      geo.setIndex(kept);
      geo.computeVertexNormals();
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
    }
    return removed;
  }

  // Non-indexed fallback
  const triCount = Math.floor(posAttr.count / 3);
  const keepTri: boolean[] = new Array(triCount);
  let removed = 0;

  for (let t = 0; t < triCount; t++) {
    const i0 = t * 3;
    const remove = shouldRemoveTri(i0, i0 + 1, i0 + 2);
    keepTri[t] = !remove;
    if (remove) removed++;
  }

  if (removed === 0) return 0;

  const keptVertCount = (triCount - removed) * 3;
  const newGeo = new THREE.BufferGeometry();

  for (const attrName of Object.keys(geo.attributes)) {
    const src = geo.attributes[attrName] as THREE.BufferAttribute;
    const itemSize = src.itemSize;
    const dst = new Float32Array(keptVertCount * itemSize);
    let writeIdx = 0;
    for (let t = 0; t < triCount; t++) {
      if (!keepTri[t]) continue;
      for (let v = 0; v < 3; v++) {
        const srcVert = t * 3 + v;
        for (let k = 0; k < itemSize; k++) {
          dst[writeIdx++] = src.array[srcVert * itemSize + k];
        }
      }
    }
    newGeo.setAttribute(attrName, new THREE.BufferAttribute(dst, itemSize));
  }

  newGeo.computeVertexNormals();
  newGeo.computeBoundingBox();
  newGeo.computeBoundingSphere();
  mesh.geometry = newGeo;
  geo.dispose();
  return removed;
}

/** Deterministic PRNG so procedural wood/honey grain is consistent every load. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates vibrant, high-resolution paired PBR textures (albedo, roughness, bump)
 * for the golden-honey beehive skep coils: luminous sunlit canary-yellow crests
 * grading smoothly into warm glowing tangerine-amber creases with soft wood sheen.
 */
function createHoneyCoilTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const W = 1024;
  const H = 512;
  const rng = mulberry32(4219);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = W;
  colorCanvas.height = H;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = W;
  roughCanvas.height = H;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = W;
  bumpCanvas.height = H;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Rich sculpted darkened golden-yellow coil ramp matching bee_hive_1d824013.jpg
  // Keeps core hue harmonized with booth wood (#c9910c) while adding crisp 3D depth & sheen.
  const colGrad = cCtx.createLinearGradient(0, 0, 0, H);
  colGrad.addColorStop(0.0, '#6a4404');  // deep warm tucked bottom crease
  colGrad.addColorStop(0.08, '#936005'); // warm golden-amber under-roll
  colGrad.addColorStop(0.20, '#b98008'); // rich darkened gold lower belly
  colGrad.addColorStop(0.35, '#cc930b'); // master booth darkened golden-yellow
  colGrad.addColorStop(0.49, '#dea30e'); // vibrant golden mid-body
  colGrad.addColorStop(0.60, '#efc024'); // silky sunlit upper-crest highlight
  colGrad.addColorStop(0.71, '#d89d0c'); // warm golden upper curve
  colGrad.addColorStop(0.84, '#b37a07'); // golden-amber upper tuck
  colGrad.addColorStop(0.93, '#8d5c05'); // tidy recessed shadow crease
  colGrad.addColorStop(1.0, '#623f03');  // deep seam separation
  cCtx.fillStyle = colGrad;
  cCtx.fillRect(0, 0, W, H);

  // Sculptural satin crest (0.36) grading smoothly to soft matte creases (0.84)
  // so studio lighting draws a crisp golden sheen across every single rounded roll.
  const rGrad = rCtx.createLinearGradient(0, 0, 0, H);
  rGrad.addColorStop(0.0, 'rgb(214,214,214)');
  rGrad.addColorStop(0.18, 'rgb(186,186,186)');
  rGrad.addColorStop(0.38, 'rgb(138,138,138)');
  rGrad.addColorStop(0.56, 'rgb(94,94,94)');
  rGrad.addColorStop(0.74, 'rgb(134,134,134)');
  rGrad.addColorStop(0.90, 'rgb(188,188,188)');
  rGrad.addColorStop(1.0, 'rgb(214,214,214)');
  rCtx.fillStyle = rGrad;
  rCtx.fillRect(0, 0, W, H);

  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, W, H);

  // Fine silky horizontal wood-grain sheen lines
  for (let i = 0; i < 200; i++) {
    const y = rng() * H;
    const thickness = 0.9 + rng() * 2.4;
    const alpha = 0.018 + rng() * 0.032;
    const warmDark = rng() > 0.44;
    cCtx.fillStyle = warmDark
      ? `rgba(110, 74, 5, ${alpha})`
      : `rgba(255, 224, 96, ${alpha * 0.72})`;
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    const wave = (rng() - 0.5) * 6;
    cCtx.bezierCurveTo(W * 0.33, y + wave, W * 0.66, y - wave, W, y);
    cCtx.lineTo(W, y + thickness);
    cCtx.bezierCurveTo(W * 0.66, y - wave + thickness, W * 0.33, y + wave + thickness, 0, y + thickness);
    cCtx.closePath();
    cCtx.fill();

    const bVal = warmDark ? 112 + Math.floor(rng() * 12) : 138 + Math.floor(rng() * 12);
    bCtx.fillStyle = `rgba(${bVal},${bVal},${bVal},0.30)`;
    bCtx.fillRect(0, y, W, thickness * 0.65);

    const rVal = warmDark ? 176 : 118;
    rCtx.fillStyle = `rgba(${rVal},${rVal},${rVal},0.16)`;
    rCtx.fillRect(0, y, W, thickness * 0.75);
  }

  // Soft warm ambient occlusion at the rounded outer ends for plump 3D wrap-around
  const sideAO = cCtx.createLinearGradient(0, 0, W, 0);
  sideAO.addColorStop(0.0, 'rgba(98, 60, 3, 0.34)');
  sideAO.addColorStop(0.08, 'rgba(118, 76, 5, 0.14)');
  sideAO.addColorStop(0.22, 'rgba(0, 0, 0, 0)');
  sideAO.addColorStop(0.5, 'rgba(255, 220, 86, 0.10)');
  sideAO.addColorStop(0.78, 'rgba(0, 0, 0, 0)');
  sideAO.addColorStop(0.92, 'rgba(118, 76, 5, 0.14)');
  sideAO.addColorStop(1.0, 'rgba(98, 60, 3, 0.34)');
  cCtx.fillStyle = sideAO;
  cCtx.fillRect(0, 0, W, H);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = anisotropy;
  roughnessMap.wrapS = THREE.ClampToEdgeWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = anisotropy;
  bumpMap.wrapS = THREE.ClampToEdgeWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;

  return { map, roughnessMap, bumpMap };
}

/**
 * Generates warm honey-oak wood grain textures for the arched window frame, shelf,
 * corbel brackets, and recessed window backing panel.
 */
function createHoneyWoodTextures(
  anisotropy: number,
  vertical: boolean,
  withArchShadow: boolean
): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const rng = mulberry32(vertical ? 8821 : 3317);

  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const ctx = colCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const baseGrad = vertical
    ? ctx.createLinearGradient(0, 0, size, 0)
    : ctx.createLinearGradient(0, 0, 0, size);
  baseGrad.addColorStop(0.0, '#bd880b');
  baseGrad.addColorStop(0.5, '#c9910c');
  baseGrad.addColorStop(1.0, '#b6820a');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 170; i++) {
    const pos = rng() * size;
    const w = 1 + rng() * 2.8;
    const dark = rng() > 0.38;
    const alpha = 0.028 + rng() * 0.055;
    ctx.fillStyle = dark
      ? `rgba(124, 88, 7, ${alpha})`
      : `rgba(230, 174, 34, ${alpha * 0.78})`;
    if (vertical) {
      ctx.fillRect(pos, 0, w, size);
    } else {
      ctx.fillRect(0, pos, size, w);
    }
    const bv = dark ? 108 : 146;
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.26)`;
    if (vertical) {
      bCtx.fillRect(pos, 0, w * 0.8, size);
    } else {
      bCtx.fillRect(0, pos, size, w * 0.8);
    }
  }

  if (vertical && withArchShadow) {
    // Rich recessed interior plank shadow matching bee_hive_1d824013.jpg
    ctx.fillStyle = 'rgba(104, 68, 4, 0.18)';
    for (let k = 1; k < 5; k++) {
      ctx.fillRect((k * size) / 5, 0, 2, size);
    }
    const topAO = ctx.createRadialGradient(size * 0.5, size * 0.36, size * 0.08, size * 0.5, size * 0.44, size * 0.58);
    topAO.addColorStop(0, 'rgba(0,0,0,0)');
    topAO.addColorStop(0.55, 'rgba(92,58,4,0.16)');
    topAO.addColorStop(1, 'rgba(68,40,2,0.52)');
    ctx.fillStyle = topAO;
    ctx.fillRect(0, 0, size, size);

    const sideLeft = ctx.createLinearGradient(0, 0, size * 0.24, 0);
    sideLeft.addColorStop(0, 'rgba(72,42,2,0.48)');
    sideLeft.addColorStop(1, 'rgba(72,42,2,0)');
    ctx.fillStyle = sideLeft;
    ctx.fillRect(0, 0, size * 0.24, size);

    const sideRight = ctx.createLinearGradient(size * 0.76, 0, size, 0);
    sideRight.addColorStop(0, 'rgba(72,42,2,0)');
    sideRight.addColorStop(1, 'rgba(72,42,2,0.48)');
    ctx.fillStyle = sideRight;
    ctx.fillRect(size * 0.76, 0, size * 0.24, size);

    const ceiling = ctx.createLinearGradient(0, size * 0.70, 0, size);
    ceiling.addColorStop(0, 'rgba(68,40,2,0)');
    ceiling.addColorStop(1, 'rgba(62,36,2,0.52)');
    ctx.fillStyle = ceiling;
    ctx.fillRect(0, size * 0.70, size, size * 0.30);
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = anisotropy;
  return { map, bumpMap };
}

/** Inner edge radius of the arched window outer trim at height y. */
function archOuterHalfW(y: number): number {
  if (y <= ARCH_CENTER_Y) return ARCH_R_OUT;
  const dy = y - ARCH_CENTER_Y;
  if (dy >= ARCH_R_OUT) return 0;
  return Math.sqrt(Math.max(0, ARCH_R_OUT * ARCH_R_OUT - dy * dy));
}

/**
 * Builds a single plump, silky-smooth, downward-arched 3D beehive skep roll spanning
 * [dxStart .. dxEnd] with full elliptical pillow caps on outer flanks (zero flat chopped
 * cylinder ends!) and a smooth rainbow bow matching bee_hive_1d824013.jpg.
 */
function createSculptedCoilGeometry(params: {
  yCenter: number;
  halfH: number;
  halfW: number;
  arcDrop: number;
  dxStart: number;
  dxEnd: number;
  zPeak: number;
  zBack: number;
  roundLeft: boolean;
  roundRight: boolean;
  segU?: number;
  segV?: number;
}): THREE.BufferGeometry {
  const {
    yCenter,
    halfH,
    halfW,
    arcDrop,
    dxStart,
    dxEnd,
    zPeak,
    zBack,
    roundLeft,
    roundRight,
    segU = 60,
    segV = 34,
  } = params;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const totalDepth = zPeak - zBack;

  for (let iu = 0; iu <= segU; iu++) {
    const u = iu / segU;
    const dx = dxStart + (dxEnd - dxStart) * u;
    const s = Math.min(1, Math.abs(dx) / Math.max(0.001, halfW));

    // Smooth elliptical X-Z bow sweeping gracefully back toward the flat wall
    const domeFactor = Math.pow(Math.max(0, 1 - Math.pow(s, 1.88)), 0.46);
    const zFrontAtX = zBack + totalDepth * domeFactor;
    const coilLocalDepth = Math.max(0.08, zFrontAtX - zBack);

    // True full rounded pillow/hemisphere caps on outer flanks (zero boxy chopped cylinder ends!)
    let capScaleY = 1.0;
    let capScaleZ = 1.0;
    const distFromLeftPx = roundLeft ? Math.max(0, dx - dxStart) : 99;
    const distFromRightPx = roundRight ? Math.max(0, dxEnd - dx) : 99;
    const distFromCap = Math.min(distFromLeftPx, distFromRightPx);
    const capLen = Math.min(0.095, halfH * 1.72);
    if (distFromCap < capLen) {
      const k = Math.max(0, distFromCap / capLen);
      const pillow = Math.sqrt(Math.max(0, 1 - (1 - k) * (1 - k)));
      capScaleY = 0.14 + 0.86 * pillow;
      capScaleZ = 0.18 + 0.82 * pillow;
    }

    const rY = halfH * capScaleY;
    const frontBulge = Math.min(0.115, coilLocalDepth * 0.56) * capScaleZ;

    // Graceful downward rainbow arch across X matching the smiling skep rows in the photo
    const rowY = yCenter - arcDrop * Math.pow(s, 1.82);

    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV; // 0 = bottom tucked crease, 0.5 = plump front crest, 1 = top crease
      const angle = (v - 0.5) * Math.PI * 1.24;

      const sinA = Math.sin(angle);
      const cosA = Math.cos(angle);

      // Plump rounded sausage/bolster cross-section
      const yOffset = Math.sign(sinA) * Math.pow(Math.abs(sinA), 0.94) * rY;
      const zOffset = Math.pow(Math.max(0, cosA), 0.62) * frontBulge;

      const py = rowY + yOffset;
      const baseZ = zFrontAtX - frontBulge * 0.78;
      const pz = Math.max(zBack, baseZ + zOffset);

      const uTex = Math.min(1, Math.max(0, (dx + halfW) / (2 * halfW)));
      positions.push(COMB_CX + dx, py, pz);
      uvs.push(uTex, v);
    }
  }

  const stride = segV + 1;
  for (let iu = 0; iu < segU; iu++) {
    for (let iv = 0; iv < segV; iv++) {
      const a = iu * stride + iv;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, d, a, d, b);
    }
  }

  const pushQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    uv0: [number, number],
    uv1: [number, number]
  ) => {
    const base = positions.length / 3;
    positions.push(...p0, ...p1, ...p2, ...p3);
    uvs.push(uv0[0], uv0[1], uv1[0], uv0[1], uv1[0], uv1[1], uv0[0], uv1[1]);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  // Watertight bottom/top skirts tucked slightly inside the plump front contour so
  // no dark orange edges can ever protrude past the rounded golden coil silhouette.
  for (let iu = 0; iu < segU; iu++) {
    const aBot = iu * stride;
    const cBot = (iu + 1) * stride;
    const ax = positions[aBot * 3], ay = positions[aBot * 3 + 1], az = positions[aBot * 3 + 2];
    const cx = positions[cBot * 3], cy = positions[cBot * 3 + 1], cz = positions[cBot * 3 + 2];
    pushQuad(
      [ax, yCenter + (ay - yCenter) * 0.88, zBack],
      [cx, yCenter + (cy - yCenter) * 0.88, zBack],
      [cx, cy, cz],
      [ax, ay, az],
      [0.48, 0.24],
      [0.52, 0.30]
    );

    const aTop = iu * stride + segV;
    const cTop = (iu + 1) * stride + segV;
    const tax = positions[aTop * 3], tay = positions[aTop * 3 + 1], taz = positions[aTop * 3 + 2];
    const tcx = positions[cTop * 3], tcy = positions[cTop * 3 + 1], tcz = positions[cTop * 3 + 2];
    pushQuad(
      [tcx, yCenter + (tcy - yCenter) * 0.88, zBack],
      [tax, yCenter + (tay - yCenter) * 0.88, zBack],
      [tax, tay, taz],
      [tcx, tcy, tcz],
      [0.52, 0.70],
      [0.48, 0.76]
    );
  }

  // Solid end-caps (outward normals) matched to master darkened golden-yellow
  const buildSideCap = (iu: number, flip: boolean) => {
    const centerBase = positions.length / 3;
    const first = iu * stride;
    const xEdge = positions[first * 3];
    const ySum = (positions[first * 3 + 1] + positions[(first + segV) * 3 + 1]) * 0.5;
    positions.push(xEdge, ySum, zBack);
    uvs.push(0.5, 0.42);
    for (let iv = 0; iv < segV; iv++) {
      const i0 = iu * stride + iv;
      const i1 = i0 + 1;
      if (flip) {
        indices.push(centerBase, i1, i0);
      } else {
        indices.push(centerBase, i0, i1);
      }
    }
  };
  buildSideCap(0, false);
  buildSideCap(segU, true);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the refined, richly coloured, deeply curved 3D beehive comb assembly:
 *  - 9 plump rounded golden-honey coils curving gracefully back into the booth wall
 *  - Clean warm amber inner seam core tucked safely inside the coil silhouette
 *  - Beveled honey-oak arched window trim with 7 chrome dome bolts & rivets
 *  - Deeply recessed vertical-grain honey-wood inner arch niche
 *  - Beveled shelf plank with 2 chrome bolts & 2 scrolled S-curve wood corbels
 */
export function buildRefinedBeeComb(anisotropy: number): BeeCombResult {
  const group = new THREE.Group();
  group.name = 'BeeGardenRefinedBeeComb';

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- Shared PBR Materials ---
  const coilTex = createHoneyCoilTextures(anisotropy);
  track(coilTex.map);
  track(coilTex.roughnessMap);
  track(coilTex.bumpMap);

  const coilMat = track(
    new THREE.MeshStandardMaterial({
      map: coilTex.map,
      roughnessMap: coilTex.roughnessMap,
      roughness: 1.0,
      bumpMap: coilTex.bumpMap,
      bumpScale: 0.0016,
      metalness: 0.02,
      envMapIntensity: 0.42,
    })
  );

  const frameWoodTex = createHoneyWoodTextures(anisotropy, false, false);
  track(frameWoodTex.map);
  track(frameWoodTex.bumpMap);
  const frameWoodMat = track(
    new THREE.MeshStandardMaterial({
      map: frameWoodTex.map,
      bumpMap: frameWoodTex.bumpMap,
      bumpScale: 0.0016,
      roughness: 0.72,
      metalness: 0.02,
      envMapIntensity: 0.42,
    })
  );

  const frameEdgeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xa87809,
      roughness: 0.72,
      metalness: 0.02,
      envMapIntensity: 0.42,
    })
  );

  const nicheWoodTex = createHoneyWoodTextures(anisotropy, true, true);
  track(nicheWoodTex.map);
  track(nicheWoodTex.bumpMap);
  const nicheWoodMat = track(
    new THREE.MeshStandardMaterial({
      map: nicheWoodTex.map,
      bumpMap: nicheWoodTex.bumpMap,
      bumpScale: 0.0016,
      roughness: 0.72,
      metalness: 0.02,
      envMapIntensity: 0.42,
    })
  );

  const washerMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc6cdd6,
      metalness: 0.86,
      roughness: 0.30,
    })
  );
  const boltHeadMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xedf1f6,
      metalness: 0.95,
      roughness: 0.14,
    })
  );

  // --- 0. Clean Solid Flat Backing Wall Plate (hides jagged old GLB scalloped cutouts) ---
  const backWallShape = new THREE.Shape();
  const bwHalf = 0.556;
  const bwBot = -0.22;
  backWallShape.moveTo(COMB_CX - bwHalf, bwBot);
  backWallShape.lineTo(COMB_CX + bwHalf, bwBot);
  backWallShape.lineTo(COMB_CX + bwHalf, signInnerY(bwHalf) + 0.012);
  for (let i = 28; i >= 0; i--) {
    const dx = -bwHalf + (i / 28) * (bwHalf * 2);
    backWallShape.lineTo(COMB_CX + dx, signInnerY(dx) + 0.012);
  }
  backWallShape.closePath();

  const backWallGeo = track(
    new THREE.ExtrudeGeometry(backWallShape, {
      depth: 0.022,
      bevelEnabled: false,
      curveSegments: 24,
    })
  );
  backWallGeo.computeBoundingBox();
  const bwb = backWallGeo.boundingBox!;
  const bwPos = backWallGeo.attributes.position as THREE.BufferAttribute;
  const bwUv = backWallGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < bwPos.count; i++) {
    bwUv.setXY(
      i,
      (bwPos.getX(i) - bwb.min.x) / Math.max(0.001, bwb.max.x - bwb.min.x),
      (bwPos.getY(i) - bwb.min.y) / Math.max(0.001, bwb.max.y - bwb.min.y)
    );
  }
  bwUv.needsUpdate = true;

  const backWallMat = track(
    new THREE.MeshStandardMaterial({
      map: frameWoodTex.map,
      bumpMap: frameWoodTex.bumpMap,
      bumpScale: 0.0012,
      roughness: 0.72,
      metalness: 0.02,
      envMapIntensity: 0.42,
    })
  );
  const backWallMesh = new THREE.Mesh(backWallGeo, [backWallMat, frameEdgeMat]);
  backWallMesh.position.z = WALL_Z_BACK - 0.010;
  backWallMesh.receiveShadow = true;
  backWallMesh.name = 'BeeCombCleanBackingWall';
  group.add(backWallMesh);

  // --- 1. Nine Plump, Smoothly Bowed, Pillow-Ended Golden-Yellow Skep Rolls ---
  interface CoilSpec {
    yCenter: number;
    halfH: number;
    halfW: number;
    arcDrop: number;
    zPeak: number;
    splitAroundArch: boolean;
  }

  const coils: CoilSpec[] = [
    { yCenter: -0.024, halfH: 0.050, halfW: 0.456, arcDrop: 0.012, zPeak: -0.044, splitAroundArch: true },
    { yCenter: +0.058, halfH: 0.052, halfW: 0.492, arcDrop: 0.018, zPeak: -0.026, splitAroundArch: true },
    { yCenter: +0.144, halfH: 0.053, halfW: 0.480, arcDrop: 0.028, zPeak: -0.018, splitAroundArch: true },
    { yCenter: +0.232, halfH: 0.053, halfW: 0.454, arcDrop: 0.040, zPeak: -0.016, splitAroundArch: true },
    { yCenter: +0.320, halfH: 0.053, halfW: 0.420, arcDrop: 0.054, zPeak: -0.020, splitAroundArch: true },
    { yCenter: +0.408, halfH: 0.053, halfW: 0.386, arcDrop: 0.068, zPeak: -0.032, splitAroundArch: false },
    { yCenter: +0.494, halfH: 0.052, halfW: 0.340, arcDrop: 0.064, zPeak: -0.054, splitAroundArch: false },
    { yCenter: +0.580, halfH: 0.050, halfW: 0.278, arcDrop: 0.050, zPeak: -0.084, splitAroundArch: false },
    { yCenter: +0.684, halfH: 0.052, halfW: 0.194, arcDrop: 0.036, zPeak: -0.122, splitAroundArch: false },
  ];

  const coilsGroup = new THREE.Group();
  coilsGroup.name = 'BeeCombSkepCoils';
  group.add(coilsGroup);

  coils.forEach((c, idx) => {
    if (!c.splitAroundArch) {
      const geo = track(
        createSculptedCoilGeometry({
          yCenter: c.yCenter,
          halfH: c.halfH,
          halfW: c.halfW,
          arcDrop: c.arcDrop,
          dxStart: -c.halfW,
          dxEnd: c.halfW,
          zPeak: c.zPeak,
          zBack: WALL_Z_BACK,
          roundLeft: true,
          roundRight: true,
          segU: 64,
          segV: 34,
        })
      );
      const mesh = new THREE.Mesh(geo, coilMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.name = `BeeCombCoil_${idx + 1}`;
      coilsGroup.add(mesh);
    } else {
      // Tuck inner end cleanly INSIDE the arched window trim so no boxy stub or gap ever shows
      const archInnerRefY = Math.max(ARCH_CENTER_Y, c.yCenter + c.halfH * 0.45);
      const innerX = Math.max(0.065, archOuterHalfW(archInnerRefY) - 0.055);

      const leftGeo = track(
        createSculptedCoilGeometry({
          yCenter: c.yCenter,
          halfH: c.halfH,
          halfW: c.halfW,
          arcDrop: c.arcDrop,
          dxStart: -c.halfW,
          dxEnd: -innerX,
          zPeak: c.zPeak,
          zBack: WALL_Z_BACK,
          roundLeft: true,
          roundRight: false,
          segU: 34,
          segV: 34,
        })
      );
      const leftMesh = new THREE.Mesh(leftGeo, coilMat);
      leftMesh.castShadow = true;
      leftMesh.receiveShadow = true;
      leftMesh.name = `BeeCombCoil_${idx + 1}_L`;
      coilsGroup.add(leftMesh);

      const rightGeo = track(
        createSculptedCoilGeometry({
          yCenter: c.yCenter,
          halfH: c.halfH,
          halfW: c.halfW,
          arcDrop: c.arcDrop,
          dxStart: innerX,
          dxEnd: c.halfW,
          zPeak: c.zPeak,
          zBack: WALL_Z_BACK,
          roundLeft: false,
          roundRight: true,
          segU: 34,
          segV: 34,
        })
      );
      const rightMesh = new THREE.Mesh(rightGeo, coilMat);
      rightMesh.castShadow = true;
      rightMesh.receiveShadow = true;
      rightMesh.name = `BeeCombCoil_${idx + 1}_R`;
      coilsGroup.add(rightMesh);
    }
  });

  // --- 2. Recessed Vertical-Grain Honey-Wood Arch Window Niche ---
  const nicheDepth = FRAME_Z_FRONT - NICHE_Z_BACK;
  const nicheShape = new THREE.Shape();
  nicheShape.moveTo(COMB_CX - ARCH_R_IN - 0.01, SHELF_TOP_Y - 0.005);
  nicheShape.lineTo(COMB_CX + ARCH_R_IN + 0.01, SHELF_TOP_Y - 0.005);
  nicheShape.lineTo(COMB_CX + ARCH_R_IN + 0.01, ARCH_CENTER_Y);
  nicheShape.absarc(COMB_CX, ARCH_CENTER_Y, ARCH_R_IN + 0.01, 0, Math.PI, false);
  nicheShape.lineTo(COMB_CX - ARCH_R_IN - 0.01, SHELF_TOP_Y - 0.005);

  const backPanelGeo = track(
    new THREE.ExtrudeGeometry(nicheShape, {
      depth: 0.025,
      bevelEnabled: false,
      curveSegments: 32,
    })
  );
  backPanelGeo.computeBoundingBox();
  const bb = backPanelGeo.boundingBox!;
  const posB = backPanelGeo.attributes.position as THREE.BufferAttribute;
  const uvB = backPanelGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < posB.count; i++) {
    const u = (posB.getX(i) - bb.min.x) / Math.max(0.001, bb.max.x - bb.min.x);
    const v = (posB.getY(i) - bb.min.y) / Math.max(0.001, bb.max.y - bb.min.y);
    uvB.setXY(i, u, v);
  }
  uvB.needsUpdate = true;

  const backPanel = new THREE.Mesh(backPanelGeo, [nicheWoodMat, frameEdgeMat]);
  backPanel.position.z = NICHE_Z_BACK - 0.02;
  backPanel.receiveShadow = true;
  backPanel.name = 'BeeCombWindowBackPanel';
  group.add(backPanel);

  const nicheSleeveShape = new THREE.Shape();
  nicheSleeveShape.moveTo(COMB_CX - ARCH_R_OUT + 0.015, SHELF_TOP_Y);
  nicheSleeveShape.lineTo(COMB_CX + ARCH_R_OUT - 0.015, SHELF_TOP_Y);
  nicheSleeveShape.lineTo(COMB_CX + ARCH_R_OUT - 0.015, ARCH_CENTER_Y);
  nicheSleeveShape.absarc(COMB_CX, ARCH_CENTER_Y, ARCH_R_OUT - 0.015, 0, Math.PI, false);
  nicheSleeveShape.lineTo(COMB_CX - ARCH_R_OUT + 0.015, SHELF_TOP_Y);

  const holePath = new THREE.Path();
  holePath.moveTo(COMB_CX - ARCH_R_IN, SHELF_TOP_Y);
  holePath.lineTo(COMB_CX + ARCH_R_IN, SHELF_TOP_Y);
  holePath.lineTo(COMB_CX + ARCH_R_IN, ARCH_CENTER_Y);
  holePath.absarc(COMB_CX, ARCH_CENTER_Y, ARCH_R_IN, 0, Math.PI, false);
  holePath.lineTo(COMB_CX - ARCH_R_IN, SHELF_TOP_Y);
  nicheSleeveShape.holes.push(holePath);

  const nicheWallGeo = track(
    new THREE.ExtrudeGeometry(nicheSleeveShape, {
      depth: nicheDepth + 0.015,
      bevelEnabled: false,
      curveSegments: 32,
    })
  );
  const nicheWall = new THREE.Mesh(nicheWallGeo, frameEdgeMat);
  nicheWall.position.z = NICHE_Z_BACK - 0.01;
  nicheWall.receiveShadow = true;
  nicheWall.castShadow = true;
  nicheWall.name = 'BeeCombWindowInnerWalls';
  group.add(nicheWall);

  // --- 3. Beveled Honey-Oak Arched Window Trim Frame ---
  const frameShape = new THREE.Shape();
  frameShape.moveTo(COMB_CX - ARCH_R_OUT, SHELF_TOP_Y);
  frameShape.lineTo(COMB_CX - ARCH_R_IN, SHELF_TOP_Y);
  frameShape.lineTo(COMB_CX - ARCH_R_IN, ARCH_CENTER_Y);
  frameShape.absarc(COMB_CX, ARCH_CENTER_Y, ARCH_R_IN, Math.PI, 0, true);
  frameShape.lineTo(COMB_CX + ARCH_R_IN, SHELF_TOP_Y);
  frameShape.lineTo(COMB_CX + ARCH_R_OUT, SHELF_TOP_Y);
  frameShape.lineTo(COMB_CX + ARCH_R_OUT, ARCH_CENTER_Y);
  frameShape.absarc(COMB_CX, ARCH_CENTER_Y, ARCH_R_OUT, 0, Math.PI, false);
  frameShape.lineTo(COMB_CX - ARCH_R_OUT, SHELF_TOP_Y);

  const frameGeo = track(
    new THREE.ExtrudeGeometry(frameShape, {
      depth: FRAME_Z_FRONT - FRAME_Z_BACK,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 3,
      curveSegments: 36,
    })
  );
  const frameMesh = new THREE.Mesh(frameGeo, [frameWoodMat, frameEdgeMat]);
  frameMesh.position.z = FRAME_Z_BACK;
  frameMesh.castShadow = true;
  frameMesh.receiveShadow = true;
  frameMesh.name = 'BeeCombArchTrimFrame';
  group.add(frameMesh);

  // Fine stepped inner decorative groove molding matching bee_hive_1d824013.jpg
  const innerLipShape = new THREE.Shape();
  const lipOut = ARCH_R_IN + 0.008;
  innerLipShape.moveTo(COMB_CX - lipOut, SHELF_TOP_Y);
  innerLipShape.lineTo(COMB_CX - ARCH_R_IN, SHELF_TOP_Y);
  innerLipShape.lineTo(COMB_CX - ARCH_R_IN, ARCH_CENTER_Y);
  innerLipShape.absarc(COMB_CX, ARCH_CENTER_Y, ARCH_R_IN, Math.PI, 0, true);
  innerLipShape.lineTo(COMB_CX + ARCH_R_IN, SHELF_TOP_Y);
  innerLipShape.lineTo(COMB_CX + lipOut, SHELF_TOP_Y);
  innerLipShape.lineTo(COMB_CX + lipOut, ARCH_CENTER_Y);
  innerLipShape.absarc(COMB_CX, ARCH_CENTER_Y, lipOut, 0, Math.PI, false);
  innerLipShape.lineTo(COMB_CX - lipOut, SHELF_TOP_Y);

  const innerLipGeo = track(
    new THREE.ExtrudeGeometry(innerLipShape, {
      depth: 0.006,
      bevelEnabled: false,
      curveSegments: 36,
    })
  );
  const innerLipMesh = new THREE.Mesh(innerLipGeo, frameEdgeMat);
  innerLipMesh.position.z = FRAME_Z_FRONT + 0.0012;
  innerLipMesh.name = 'BeeCombArchInnerMolding';
  group.add(innerLipMesh);

  // --- 4. Brushed-Chrome Dome Bolts (5 matching photo!) & Curved Arch Rivets ---
  const washerGeo = track(new THREE.CylinderGeometry(0.0155, 0.0175, 0.0038, 20));
  const boltGeo = track(new THREE.SphereGeometry(0.0112, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58));
  const rivetGeo = track(new THREE.SphereGeometry(0.0046, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55));

  const addBolt = (x: number, y: number, z: number, scale = 1, name = 'Bolt') => {
    const bg = new THREE.Group();
    bg.name = name;
    const w = new THREE.Mesh(washerGeo, washerMat);
    w.rotation.x = Math.PI / 2;
    w.scale.setScalar(scale);
    w.position.z = 0.0018;
    w.castShadow = true;
    bg.add(w);
    const h = new THREE.Mesh(boltGeo, boltHeadMat);
    h.rotation.x = Math.PI / 2;
    h.scale.set(scale, scale * 0.72, scale);
    h.position.z = 0.003;
    h.castShadow = true;
    bg.add(h);
    bg.position.set(x, y, z);
    group.add(bg);
  };

  const midR = (ARCH_R_IN + ARCH_R_OUT) * 0.5;
  const boltZ = FRAME_Z_FRONT + 0.0052;

  // Authentic 5-bolt layout matching bee_hive_1d824013.jpg (top center + 2 springline + 2 lower)
  addBolt(COMB_CX, ARCH_CENTER_Y + midR, boltZ, 0.96, 'ArchBolt_Top');
  [-1, 1].forEach((side) => {
    addBolt(COMB_CX + side * midR, ARCH_CENTER_Y + 0.012, boltZ, 0.94, `ArchBolt_Mid_${side}`);
    addBolt(COMB_CX + side * midR, SHELF_TOP_Y + 0.032, boltZ, 0.94, `ArchBolt_Low_${side}`);
  });

  // Evenly spaced crisp silver rivets along upper arch curve & vertical sides
  const rivetAngles = [0.22, 0.48, 0.74, 1.00, 1.28, Math.PI - 1.28, Math.PI - 1.00, Math.PI - 0.74, Math.PI - 0.48, Math.PI - 0.22];
  rivetAngles.forEach((ang, i) => {
    const r = new THREE.Mesh(rivetGeo, boltHeadMat);
    r.rotation.x = Math.PI / 2;
    r.position.set(
      COMB_CX + Math.cos(ang) * midR,
      ARCH_CENTER_Y + Math.sin(ang) * midR,
      boltZ + 0.0005
    );
    r.name = `ArchRivet_${i + 1}`;
    group.add(r);
  });
  [-1, 1].forEach((side) => {
    const rSide = new THREE.Mesh(rivetGeo, boltHeadMat);
    rSide.rotation.x = Math.PI / 2;
    rSide.position.set(COMB_CX + side * midR, (ARCH_CENTER_Y + SHELF_TOP_Y) * 0.5 + 0.012, boltZ + 0.0005);
    group.add(rSide);
  });

  // --- 5. Beveled Front Shelf Plank + 2 Chrome Bolts ---
  const shelfShape = new THREE.Shape();
  const shH = SHELF_TOP_Y - SHELF_BOT_Y;
  shelfShape.moveTo(COMB_CX - SHELF_HALF_W, SHELF_BOT_Y);
  shelfShape.lineTo(COMB_CX + SHELF_HALF_W, SHELF_BOT_Y);
  shelfShape.lineTo(COMB_CX + SHELF_HALF_W, SHELF_BOT_Y + shH);
  shelfShape.lineTo(COMB_CX - SHELF_HALF_W, SHELF_BOT_Y + shH);
  shelfShape.closePath();

  const shelfDepth = SHELF_Z_FRONT - NICHE_Z_BACK;
  const shelfGeo = track(
    new THREE.ExtrudeGeometry(shelfShape, {
      depth: shelfDepth,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 3,
    })
  );
  const shelfMesh = new THREE.Mesh(shelfGeo, [frameWoodMat, frameEdgeMat]);
  shelfMesh.position.z = NICHE_Z_BACK - 0.004;
  shelfMesh.castShadow = true;
  shelfMesh.receiveShadow = true;
  shelfMesh.name = 'BeeCombShelfPlank';
  group.add(shelfMesh);

  const shelfBoltY = (SHELF_TOP_Y + SHELF_BOT_Y) * 0.5;
  addBolt(COMB_CX - 0.258, shelfBoltY, SHELF_Z_FRONT + 0.0008, 1.0, 'ShelfBolt_L');
  addBolt(COMB_CX + 0.258, shelfBoltY, SHELF_Z_FRONT + 0.0008, 1.0, 'ShelfBolt_R');

  // --- 6. Two Classic S-Curve Scrolled Wood Corbel Brackets ---
  const corbelThick = 0.082;
  const corbelShape = new THREE.Shape();
  const cTop = SHELF_BOT_Y;
  const cBot = -0.228;
  const reachFront = SHELF_Z_FRONT - WALL_Z_BACK - 0.036;
  const midBack = reachFront - 0.105;

  corbelShape.moveTo(0, cTop);
  corbelShape.lineTo(reachFront, cTop);
  corbelShape.lineTo(reachFront, cTop - 0.026);
  corbelShape.bezierCurveTo(
    reachFront - 0.024, cTop - 0.055,
    midBack + 0.035, cBot + 0.092,
    midBack, cBot + 0.044
  );
  corbelShape.lineTo(midBack, cBot);
  corbelShape.lineTo(0, cBot);
  corbelShape.closePath();

  const corbelGeo = track(
    new THREE.ExtrudeGeometry(corbelShape, {
      depth: corbelThick,
      bevelEnabled: true,
      bevelThickness: 0.0035,
      bevelSize: 0.0035,
      bevelSegments: 3,
      curveSegments: 24,
    })
  );
  corbelGeo.rotateY(-Math.PI / 2);

  [-0.258, 0.258].forEach((offsetX, i) => {
    const corbel = new THREE.Mesh(corbelGeo, [frameWoodMat, frameEdgeMat]);
    corbel.position.set(COMB_CX + offsetX + corbelThick * 0.5, 0, WALL_Z_BACK);
    corbel.castShadow = true;
    corbel.receiveShadow = true;
    corbel.name = `BeeCombCorbel_${i + 1}`;
    group.add(corbel);
  });

  return {
    group,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
