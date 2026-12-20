import * as THREE from 'three';

export interface ArchSignResult {
  group: THREE.Group;
  dispose: () => void;
}

// Measured directly from the Bee Garden GLB silhouette (centered symmetrically on CX).
const ARCH_CX = -0.02;
const ARCH_HALF_W = 0.566;
const ARCH_Z_BACK = -0.294;
const ARCH_DEPTH = 0.052;
const ARCH_BEVEL_T = 0.005;
const ARCH_BEVEL_S = 0.004;
const ARCH_Z_FRONT = ARCH_Z_BACK + ARCH_DEPTH + ARCH_BEVEL_T; // -0.237

function yInner(dx: number): number {
  return 0.746 - 0.38 * dx * dx;
}

function yOuter(dx: number): number {
  return 0.956 - 0.26 * dx * dx;
}

/** Smoothly curved midline arc for the raised 3D "BEE GARDEN" lettering. */
function yTextMid(dx: number): number {
  // Slightly accentuated curve inside the board silhouette for an expressive playful arch
  return 0.854 - 0.36 * dx * dx;
}

function textArcSlope(dx: number): number {
  return -0.72 * dx;
}

/**
 * Strips broken, holed, and overlapping triangles inside the curved "BEE GARDEN"
 * sign envelope from the imported GLB's front & plywood meshes so nothing can
 * poke through or Z-fight with the clean replacement arch board.
 */
export function removeOverlappingSignTriangles(mesh: THREE.Mesh, isFrontOrSide: boolean): number {
  if (!isFrontOrSide) return 0;

  const geo = mesh.geometry;
  const posAttr = geo.attributes.position as THREE.BufferAttribute | undefined;
  if (!posAttr) return 0;

  const inSignEnvelope = (x: number, y: number, z: number): boolean => {
    const dx = x - ARCH_CX;
    if (Math.abs(dx) > ARCH_HALF_W + 0.012) return false;
    if (z < -0.305 || z > -0.238) return false;
    return y >= yInner(dx) - 0.014 && y <= yOuter(dx) + 0.015;
  };

  const shouldRemoveTri = (i0: number, i1: number, i2: number): boolean => {
    const x0 = posAttr.getX(i0), y0 = posAttr.getY(i0), z0 = posAttr.getZ(i0);
    const x1 = posAttr.getX(i1), y1 = posAttr.getY(i1), z1 = posAttr.getZ(i1);
    const x2 = posAttr.getX(i2), y2 = posAttr.getY(i2), z2 = posAttr.getZ(i2);

    const cx = (x0 + x1 + x2) / 3;
    const cy = (y0 + y1 + y2) / 3;
    const cz = (z0 + z1 + z2) / 3;
    if (inSignEnvelope(cx, cy, cz)) return true;

    let insideCount = 0;
    if (inSignEnvelope(x0, y0, z0)) insideCount++;
    if (inSignEnvelope(x1, y1, z1)) insideCount++;
    if (inSignEnvelope(x2, y2, z2)) insideCount++;
    return insideCount >= 2;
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

/**
 * Generates a clean sunlit golden-yellow wood-grain texture for the curved arch
 * backing board (text is now rendered as true beveled 3D extruded geometry above it).
 */
function createArchWoodTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 2048;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, W, H);

  const pad = 6;
  const r = 46;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pad + r, pad);
  ctx.lineTo(W - pad - r, pad);
  ctx.quadraticCurveTo(W - pad, pad, W - pad, pad + r);
  ctx.lineTo(W - pad, H - pad - r);
  ctx.quadraticCurveTo(W - pad, H - pad, W - pad - r, H - pad);
  ctx.lineTo(pad + r, H - pad);
  ctx.quadraticCurveTo(pad, H - pad, pad, H - pad - r);
  ctx.lineTo(pad, pad + r);
  ctx.quadraticCurveTo(pad, pad, pad + r, pad);
  ctx.closePath();
  ctx.clip();

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#d6980c');
  bg.addColorStop(0.5, '#bf8007');
  bg.addColorStop(1, '#9e6204');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 160; i++) {
    const y = (i / 160) * H;
    const h = 1.5 + (i % 4) * 1.4;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(128, 70, 6, 0.12)' : 'rgba(255, 224, 120, 0.08)';
    ctx.fillRect(0, y, W, h);
  }

  const edgeShade = ctx.createLinearGradient(0, 0, 0, H);
  edgeShade.addColorStop(0, 'rgba(255, 250, 215, 0.34)');
  edgeShade.addColorStop(0.08, 'rgba(255, 250, 215, 0)');
  edgeShade.addColorStop(0.92, 'rgba(130, 74, 8, 0)');
  edgeShade.addColorStop(1, 'rgba(120, 68, 6, 0.25)');
  ctx.fillStyle = edgeShade;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(155, 96, 12, 0.35)';
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the curved front-face ribbon geometry whose UVs map cleanly along the arch board.
 */
function createCurvedBannerFaceGeometry(segmentsU = 72, segmentsV = 6): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const faceHalfW = ARCH_HALF_W + ARCH_BEVEL_S * 0.35;
  const insetY = 0.002;
  const faceZ = ARCH_Z_FRONT + 0.0014;

  for (let iv = 0; iv <= segmentsV; iv++) {
    const v = iv / segmentsV;
    for (let iu = 0; iu <= segmentsU; iu++) {
      const u = iu / segmentsU;
      const dx = (u * 2 - 1) * faceHalfW;
      const y0 = yInner(dx) + insetY;
      const y1 = yOuter(dx) - insetY;
      const y = y0 + (y1 - y0) * v;

      positions.push(ARCH_CX + dx, y, faceZ);
      uvs.push(u, v);
    }
  }

  const stride = segmentsU + 1;
  for (let iv = 0; iv < segmentsV; iv++) {
    for (let iu = 0; iu < segmentsU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

interface GlyphDef {
  width: number;
  build: () => THREE.Shape;
}

/**
 * Bold, chunky, friendly vector letter shapes (normalized height 1.0, centered at y=0, x in [0..width])
 * styled closely after the client's BEE GARDEN booth signage with zero external font dependencies.
 */
const GLYPH_DEFS: Record<string, GlyphDef> = {
  B: {
    width: 0.66,
    build: () => {
      const s = new THREE.Shape();
      s.moveTo(0, -0.5);
      s.lineTo(0.42, -0.5);
      s.bezierCurveTo(0.60, -0.5, 0.66, -0.39, 0.66, -0.25);
      s.bezierCurveTo(0.66, -0.10, 0.59, -0.02, 0.49, 0.01);
      s.bezierCurveTo(0.57, 0.04, 0.62, 0.13, 0.62, 0.26);
      s.bezierCurveTo(0.62, 0.41, 0.54, 0.5, 0.38, 0.5);
      s.lineTo(0, 0.5);
      s.closePath();

      // Upper bowl hole
      const h1 = new THREE.Path();
      h1.moveTo(0.19, 0.09);
      h1.lineTo(0.35, 0.09);
      h1.bezierCurveTo(0.42, 0.09, 0.44, 0.15, 0.44, 0.21);
      h1.bezierCurveTo(0.44, 0.28, 0.41, 0.32, 0.34, 0.32);
      h1.lineTo(0.19, 0.32);
      h1.closePath();
      s.holes.push(h1);

      // Lower bowl hole
      const h2 = new THREE.Path();
      h2.moveTo(0.19, -0.32);
      h2.lineTo(0.37, -0.32);
      h2.bezierCurveTo(0.45, -0.32, 0.47, -0.26, 0.47, -0.19);
      h2.bezierCurveTo(0.47, -0.12, 0.44, -0.07, 0.36, -0.07);
      h2.lineTo(0.19, -0.07);
      h2.closePath();
      s.holes.push(h2);
      return s;
    },
  },
  E: {
    width: 0.56,
    build: () => {
      const s = new THREE.Shape();
      s.moveTo(0, -0.5);
      s.lineTo(0.55, -0.5);
      s.lineTo(0.55, -0.31);
      s.lineTo(0.19, -0.31);
      s.lineTo(0.19, -0.09);
      s.lineTo(0.49, -0.09);
      s.lineTo(0.49, 0.09);
      s.lineTo(0.19, 0.09);
      s.lineTo(0.19, 0.31);
      s.lineTo(0.54, 0.31);
      s.lineTo(0.54, 0.5);
      s.lineTo(0, 0.5);
      s.closePath();
      return s;
    },
  },
  G: {
    width: 0.68,
    build: () => {
      const s = new THREE.Shape();
      s.moveTo(0.36, -0.51);
      s.bezierCurveTo(0.54, -0.51, 0.67, -0.40, 0.68, -0.22);
      s.lineTo(0.68, 0.07);
      s.lineTo(0.34, 0.07);
      s.lineTo(0.34, -0.10);
      s.lineTo(0.49, -0.10);
      s.lineTo(0.49, -0.23);
      s.bezierCurveTo(0.47, -0.29, 0.42, -0.32, 0.35, -0.32);
      s.bezierCurveTo(0.24, -0.32, 0.19, -0.20, 0.19, 0.0);
      s.bezierCurveTo(0.19, 0.21, 0.25, 0.32, 0.36, 0.32);
      s.bezierCurveTo(0.44, 0.32, 0.49, 0.27, 0.51, 0.19);
      s.lineTo(0.68, 0.24);
      s.bezierCurveTo(0.64, 0.42, 0.52, 0.51, 0.35, 0.51);
      s.bezierCurveTo(0.13, 0.51, 0.0, 0.31, 0.0, 0.0);
      s.bezierCurveTo(0.0, -0.31, 0.13, -0.51, 0.36, -0.51);
      s.closePath();
      return s;
    },
  },
  A: {
    width: 0.70,
    build: () => {
      const s = new THREE.Shape();
      s.moveTo(0, -0.5);
      s.lineTo(0.20, -0.5);
      s.lineTo(0.24, -0.30);
      s.lineTo(0.46, -0.30);
      s.lineTo(0.50, -0.5);
      s.lineTo(0.70, -0.5);
      s.lineTo(0.46, 0.5);
      s.lineTo(0.24, 0.5);
      s.closePath();

      const h = new THREE.Path();
      h.moveTo(0.28, -0.12);
      h.lineTo(0.42, -0.12);
      h.lineTo(0.35, 0.25);
      h.closePath();
      s.holes.push(h);
      return s;
    },
  },
  R: {
    width: 0.66,
    build: () => {
      const s = new THREE.Shape();
      s.moveTo(0, -0.5);
      s.lineTo(0.19, -0.5);
      s.lineTo(0.19, -0.10);
      s.lineTo(0.32, -0.10);
      s.lineTo(0.46, -0.5);
      s.lineTo(0.66, -0.5);
      s.lineTo(0.49, -0.05);
      s.bezierCurveTo(0.58, 0.0, 0.64, 0.10, 0.64, 0.23);
      s.bezierCurveTo(0.64, 0.40, 0.54, 0.5, 0.35, 0.5);
      s.lineTo(0, 0.5);
      s.closePath();

      const h = new THREE.Path();
      h.moveTo(0.19, 0.08);
      h.lineTo(0.34, 0.08);
      h.bezierCurveTo(0.41, 0.08, 0.45, 0.13, 0.45, 0.20);
      h.bezierCurveTo(0.45, 0.27, 0.41, 0.32, 0.34, 0.32);
      h.lineTo(0.19, 0.32);
      h.closePath();
      s.holes.push(h);
      return s;
    },
  },
  D: {
    width: 0.66,
    build: () => {
      const s = new THREE.Shape();
      s.moveTo(0, -0.5);
      s.lineTo(0.30, -0.5);
      s.bezierCurveTo(0.53, -0.5, 0.66, -0.31, 0.66, 0.0);
      s.bezierCurveTo(0.66, 0.31, 0.53, 0.5, 0.30, 0.5);
      s.lineTo(0, 0.5);
      s.closePath();

      const h = new THREE.Path();
      h.moveTo(0.19, -0.31);
      h.lineTo(0.28, -0.31);
      h.bezierCurveTo(0.40, -0.31, 0.46, -0.20, 0.46, 0.0);
      h.bezierCurveTo(0.46, 0.20, 0.40, 0.31, 0.28, 0.31);
      h.lineTo(0.19, 0.31);
      h.closePath();
      s.holes.push(h);
      return s;
    },
  },
  N: {
    width: 0.66,
    build: () => {
      const s = new THREE.Shape();
      s.moveTo(0, -0.5);
      s.lineTo(0.18, -0.5);
      s.lineTo(0.18, 0.14);
      s.lineTo(0.48, -0.5);
      s.lineTo(0.66, -0.5);
      s.lineTo(0.66, 0.5);
      s.lineTo(0.48, 0.5);
      s.lineTo(0.48, -0.14);
      s.lineTo(0.18, 0.5);
      s.lineTo(0, 0.5);
      s.closePath();
      return s;
    },
  },
};

/**
 * Integrates along the curved text midline so every letter is spaced evenly by true
 * arc length rather than flat X distance.
 */
function dxForArcOffset(targetS: number): number {
  const steps = 600;
  const maxAbsX = 0.52;
  const dt = maxAbsX / steps;
  const sign = targetS < 0 ? -1 : 1;
  const goal = Math.abs(targetS);
  let acc = 0;
  let x = 0;
  for (let i = 0; i < steps; i++) {
    const xm = x + dt * 0.5;
    const slope = textArcSlope(xm);
    const ds = Math.sqrt(1 + slope * slope) * dt;
    if (acc + ds >= goal) {
      const frac = (goal - acc) / Math.max(1e-6, ds);
      return sign * (x + dt * frac);
    }
    acc += ds;
    x += dt;
  }
  return sign * maxAbsX;
}

/**
 * Builds the smooth beveled 3D extruded arch board matching the exact silhouette
 * of the Bee Garden puppet booth header, enlarged curvy beveled 3D "BEE GARDEN"
 * lettering following the arch, and 4 brushed-chrome corner dome bolts.
 */
export function buildCleanBeeGardenSign(anisotropy: number): ArchSignResult {
  const group = new THREE.Group();
  group.name = 'BeeGardenCleanArchSign';

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- 1. Extruded Golden Arch Backing Board ---
  const shape = new THREE.Shape();
  const samples = 48;
  const cornerTrim = 0.018;

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const dx = -ARCH_HALF_W + t * (ARCH_HALF_W * 2);
    const y = yOuter(dx);
    if (i === 0) {
      shape.moveTo(ARCH_CX + dx + cornerTrim, y - cornerTrim * 0.25);
    } else if (i === samples) {
      shape.quadraticCurveTo(ARCH_CX + dx, y, ARCH_CX + dx, y - cornerTrim);
    } else {
      shape.lineTo(ARCH_CX + dx, y);
    }
  }

  const yBotR = yInner(ARCH_HALF_W);
  shape.lineTo(ARCH_CX + ARCH_HALF_W, yBotR + cornerTrim);
  shape.quadraticCurveTo(ARCH_CX + ARCH_HALF_W, yBotR, ARCH_CX + ARCH_HALF_W - cornerTrim, yBotR);

  for (let i = samples - 1; i >= 1; i--) {
    const t = i / samples;
    const dx = -ARCH_HALF_W + t * (ARCH_HALF_W * 2);
    shape.lineTo(ARCH_CX + dx, yInner(dx));
  }

  const yBotL = yInner(-ARCH_HALF_W);
  const yTopL = yOuter(-ARCH_HALF_W);
  shape.quadraticCurveTo(ARCH_CX - ARCH_HALF_W, yBotL, ARCH_CX - ARCH_HALF_W, yBotL + cornerTrim);
  shape.lineTo(ARCH_CX - ARCH_HALF_W, yTopL - cornerTrim);
  shape.quadraticCurveTo(ARCH_CX - ARCH_HALF_W, yTopL, ARCH_CX - ARCH_HALF_W + cornerTrim, yTopL - cornerTrim * 0.25);

  const boardGeo = track(
    new THREE.ExtrudeGeometry(shape, {
      depth: ARCH_DEPTH,
      bevelEnabled: true,
      bevelThickness: ARCH_BEVEL_T,
      bevelSize: ARCH_BEVEL_S,
      bevelSegments: 4,
      curveSegments: 24,
    })
  );

  const matBoardSide = track(
    new THREE.MeshStandardMaterial({
      color: 0x995f05,
      roughness: 0.80,
      metalness: 0.02,
      envMapIntensity: 0.62,
    })
  );
  const matBoardBack = track(
    new THREE.MeshStandardMaterial({
      color: 0x925904,
      roughness: 0.78,
      metalness: 0.02,
      envMapIntensity: 0.62,
    })
  );

  const boardMesh = new THREE.Mesh(boardGeo, [matBoardBack, matBoardSide]);
  boardMesh.position.z = ARCH_Z_BACK;
  boardMesh.castShadow = true;
  boardMesh.receiveShadow = true;
  boardMesh.name = 'BeeGardenArchBoard';
  group.add(boardMesh);

  // Clean sunlit golden-wood front face behind the 3D lettering
  const boardTex = track(createArchWoodTexture(anisotropy));
  const faceGeo = track(createCurvedBannerFaceGeometry(72, 6));
  const faceMat = track(
    new THREE.MeshStandardMaterial({
      map: boardTex,
      roughness: 0.74,
      metalness: 0.0,
      envMapIntensity: 0.48,
      alphaTest: 0.45,
      transparent: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    })
  );
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.receiveShadow = true;
  faceMesh.castShadow = false;
  faceMesh.name = 'BeeGardenArchWoodFace';
  group.add(faceMesh);

  // --- 2. Enlarged, Extra-Curvy Beveled 3D "BEE GARDEN" Lettering (Rich Black) ---
  const letterFrontMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x121212,
      roughness: 0.62,
      metalness: 0.04,
      envMapIntensity: 0.30,
    })
  );
  const letterSideMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x090909,
      roughness: 0.72,
      metalness: 0.04,
      envMapIntensity: 0.22,
    })
  );

  // Cache one ExtrudeGeometry per unique letter for optimal performance
  const letterGeos = new Map<string, THREE.ExtrudeGeometry>();
  const letterScale = 0.132; // enlarged hero size (~63% of center board height)
  const extrudeDepth = 0.022 / letterScale;
  const bevelT = 0.0036 / letterScale;
  const bevelS = 0.0024 / letterScale;

  const getLetterGeo = (ch: string): THREE.ExtrudeGeometry => {
    let geo = letterGeos.get(ch);
    if (!geo) {
      const def = GLYPH_DEFS[ch];
      geo = track(
        new THREE.ExtrudeGeometry(def.build(), {
          depth: extrudeDepth,
          bevelEnabled: true,
          bevelThickness: bevelT,
          bevelSize: bevelS,
          bevelSegments: 3,
          curveSegments: 16,
        })
      );
      // Center letter horizontally so rotation follows the arch tangent smoothly
      geo.translate(-def.width * 0.5, 0, 0);
      letterGeos.set(ch, geo);
    }
    return geo;
  };

  const label = 'BEE GARDEN';
  const spaceUnit = 0.28;
  const gapUnit = 0.082;
  const chars = Array.from(label);
  const unitAdvances = chars.map((ch) => (ch === ' ' ? spaceUnit : GLYPH_DEFS[ch].width));
  let totalUnits = 0;
  chars.forEach((ch, idx) => {
    totalUnits += unitAdvances[idx];
    if (idx < chars.length - 1 && ch !== ' ' && chars[idx + 1] !== ' ') {
      totalUnits += gapUnit;
    }
  });

  // Fit comfortably inside [-0.455 .. +0.455] arc span so outer B/N stay well clear of chrome bolts
  const targetArcLen = 0.90;
  const fitScale = Math.min(letterScale, targetArcLen / totalUnits);
  const lettersGroup = new THREE.Group();
  lettersGroup.name = 'BeeGarden3DLetters';

  let cursorUnits = -totalUnits * 0.5;
  chars.forEach((ch, idx) => {
    const adv = unitAdvances[idx];
    if (ch !== ' ') {
      const centerArcS = (cursorUnits + adv * 0.5) * fitScale;
      const dx = dxForArcOffset(centerArcS);
      const y = yTextMid(dx);
      const angle = Math.atan(textArcSlope(dx));

      const mesh = new THREE.Mesh(getLetterGeo(ch), [letterFrontMat, letterSideMat]);
      mesh.scale.setScalar(fitScale);
      // Slightly embedded into front wood face so no hairline gap appears from side angles
      mesh.position.set(ARCH_CX + dx, y, ARCH_Z_FRONT + 0.0008);
      mesh.rotation.z = angle;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.name = `BeeGardenLetter_${ch}_${idx}`;
      lettersGroup.add(mesh);
    }
    cursorUnits += adv;
    if (idx < chars.length - 1 && ch !== ' ' && chars[idx + 1] !== ' ') {
      cursorUnits += gapUnit;
    }
  });
  group.add(lettersGroup);

  // --- 3. Four Brushed-Chrome Dome-Head Mounting Bolts ---
  const washerGeo = track(new THREE.CylinderGeometry(0.019, 0.021, 0.004, 24));
  const boltHeadGeo = track(new THREE.SphereGeometry(0.0135, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58));
  const matWasher = track(
    new THREE.MeshStandardMaterial({
      color: 0xc8ced6,
      metalness: 0.85,
      roughness: 0.32,
    })
  );
  const matBoltHead = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6ebf0,
      metalness: 0.94,
      roughness: 0.16,
    })
  );

  const boltPositions: Array<{ dx: number; v: number }> = [
    { dx: -0.506, v: 0.24 },
    { dx: -0.506, v: 0.76 },
    { dx: +0.506, v: 0.24 },
    { dx: +0.506, v: 0.76 },
  ];

  boltPositions.forEach((bp, idx) => {
    const by = yInner(bp.dx) + (yOuter(bp.dx) - yInner(bp.dx)) * bp.v;
    const bg = new THREE.Group();
    bg.name = `BeeGardenArchBolt_${idx + 1}`;

    const washer = new THREE.Mesh(washerGeo, matWasher);
    washer.rotation.x = Math.PI / 2;
    washer.position.z = 0.002;
    washer.castShadow = true;
    bg.add(washer);

    const head = new THREE.Mesh(boltHeadGeo, matBoltHead);
    head.rotation.x = Math.PI / 2;
    head.scale.set(1, 0.72, 1);
    head.position.z = 0.003;
    head.castShadow = true;
    bg.add(head);

    bg.position.set(ARCH_CX + bp.dx, by, ARCH_Z_FRONT + 0.0018);
    group.add(bg);
  });

  return {
    group,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
