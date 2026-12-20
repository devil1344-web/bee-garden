import * as THREE from 'three';

export interface ArchSignResult {
  group: THREE.Group;
  dispose: () => void;
}

// Single continuous circular arch board matching the full booth width & reference photo.
const ARCH_CX = -0.02;
const ARCH_CENTER_Y = -0.700;
const ARCH_R_IN = 1.444;
const ARCH_R_OUT = 1.662;
const ARCH_HALF_ANGLE = 0.455; // ~26.1 deg -> spans full outer wing tips (dx ≈ ±0.73)
const ARCH_Z_BACK = -0.315;
const ARCH_DEPTH = 0.073;
const ARCH_BEVEL_T = 0.005;
const ARCH_BEVEL_S = 0.004;
const ARCH_Z_FRONT = ARCH_Z_BACK + ARCH_DEPTH + ARCH_BEVEL_T; // -0.237
const ARCH_TEXT_R = (ARCH_R_IN + ARCH_R_OUT) * 0.503; // 1.554

function archPoint(theta: number, r: number): [number, number] {
  return [ARCH_CX + Math.sin(theta) * r, ARCH_CENTER_Y + Math.cos(theta) * r];
}

function yInner(dx: number): number {
  return ARCH_CENTER_Y + Math.sqrt(Math.max(0, ARCH_R_IN * ARCH_R_IN - dx * dx));
}

function yOuter(dx: number): number {
  return ARCH_CENTER_Y + Math.sqrt(Math.max(0, ARCH_R_OUT * ARCH_R_OUT - dx * dx));
}

/**
 * Strips the old broken arch board triangles AND the protruding left/right wing ears
 * across Front, Sides, and Rear meshes so only ONE continuous, smooth curved arch board
 * is visible from every angle with zero separated ears sticking out.
 */
export function removeOverlappingSignTriangles(mesh: THREE.Mesh, isFrontOrSide: boolean): number {
  if (!isFrontOrSide) return 0;

  const geo = mesh.geometry;
  const posAttr = geo.attributes.position as THREE.BufferAttribute | undefined;
  if (!posAttr) return 0;

  const inSignOrWingEnvelope = (x: number, y: number, z: number): boolean => {
    const dx = x - ARCH_CX;
    const adx = Math.abs(dx);
    if (adx > 0.78 || y > 1.02) return false;

    const rIn = yInner(dx);
    const rOut = yOuter(dx);

    // 1. Entire old front arch board face (includes chunky protruding bolts)
    if (z >= -0.312 && z <= -0.236 && adx <= 0.76 && y >= rIn - 0.012 && y <= rOut + 0.024) {
      return true;
    }

    // 2. Old protruding left/right wing ears strictly OUTSIDE the straight booth side columns
    //    (|dx| > 0.588) so the vertical side posts stay crisp with zero jagged torn spikes.
    if (adx > 0.588 && y >= 0.548 && y <= rOut + 0.03) {
      return true;
    }

    // 3. Upper crest strip strictly above the new arch underside across full depth
    //    so zero jagged old GLB top silhouette can poke out past the smooth circular curve.
    if (y >= rIn + 0.014 && y <= rOut + 0.03 && z >= -0.57 && z <= -0.236) {
      return true;
    }

    return false;
  };

  const shouldRemoveTri = (i0: number, i1: number, i2: number): boolean => {
    const x0 = posAttr.getX(i0), y0 = posAttr.getY(i0), z0 = posAttr.getZ(i0);
    const x1 = posAttr.getX(i1), y1 = posAttr.getY(i1), z1 = posAttr.getZ(i1);
    const x2 = posAttr.getX(i2), y2 = posAttr.getY(i2), z2 = posAttr.getZ(i2);

    const cx = (x0 + x1 + x2) / 3;
    const cy = (y0 + y1 + y2) / 3;
    const cz = (z0 + z1 + z2) / 3;
    if (inSignOrWingEnvelope(cx, cy, cz)) return true;

    let insideCount = 0;
    if (inSignOrWingEnvelope(x0, y0, z0)) insideCount++;
    if (inSignOrWingEnvelope(x1, y1, z1)) insideCount++;
    if (inSignOrWingEnvelope(x2, y2, z2)) insideCount++;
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

  ctx.fillStyle = '#c9910c';
  ctx.fillRect(0, 0, W, H);

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#d1980d');
  bg.addColorStop(0.5, '#c9910c');
  bg.addColorStop(1, '#b5820a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 180; i++) {
    const y = (i / 180) * H;
    const h = 1.4 + (i % 4) * 1.2;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(116, 82, 6, 0.06)' : 'rgba(232, 178, 36, 0.05)';
    ctx.fillRect(0, y, W, h);
  }

  const edgeShade = ctx.createLinearGradient(0, 0, 0, H);
  edgeShade.addColorStop(0, 'rgba(244, 196, 68, 0.14)');
  edgeShade.addColorStop(0.08, 'rgba(244, 196, 68, 0)');
  edgeShade.addColorStop(0.92, 'rgba(116, 82, 6, 0)');
  edgeShade.addColorStop(1, 'rgba(108, 76, 6, 0.14)');
  ctx.fillStyle = edgeShade;
  ctx.fillRect(0, 0, W, H);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the single continuous circular arch shape with radial inward-angled ends
 * and generous rounded outer corners matching the reference photo silhouette.
 */
function buildContinuousArchShape(): THREE.Shape {
  const shape = new THREE.Shape();
  const arcSamples = 72;
  const rFillet = 0.032; // rounded corners at all 4 outer tips
  const dThetaR = rFillet / ARCH_R_OUT;
  const dThetaIn = rFillet / ARCH_R_IN;

  const [startX, startY] = archPoint(-ARCH_HALF_ANGLE + dThetaR, ARCH_R_OUT);
  shape.moveTo(startX, startY);

  // Outer sweeping top arc (left -> right)
  for (let i = 1; i <= arcSamples; i++) {
    const t = i / arcSamples;
    const th = (-ARCH_HALF_ANGLE + dThetaR) + t * (2 * (ARCH_HALF_ANGLE - dThetaR));
    const [x, y] = archPoint(th, ARCH_R_OUT);
    shape.lineTo(x, y);
  }

  // Top-right rounded corner
  const [trCtrlX, trCtrlY] = archPoint(ARCH_HALF_ANGLE, ARCH_R_OUT);
  const [trEndX, trEndY] = archPoint(ARCH_HALF_ANGLE, ARCH_R_OUT - rFillet);
  shape.quadraticCurveTo(trCtrlX, trCtrlY, trEndX, trEndY);

  // Right radial angled edge down to bottom-right corner
  const [brStartX, brStartY] = archPoint(ARCH_HALF_ANGLE, ARCH_R_IN + rFillet);
  shape.lineTo(brStartX, brStartY);

  // Bottom-right rounded corner
  const [brCtrlX, brCtrlY] = archPoint(ARCH_HALF_ANGLE, ARCH_R_IN);
  const [brEndX, brEndY] = archPoint(ARCH_HALF_ANGLE - dThetaIn, ARCH_R_IN);
  shape.quadraticCurveTo(brCtrlX, brCtrlY, brEndX, brEndY);

  // Inner sweeping bottom arc (right -> left)
  for (let i = 1; i <= arcSamples; i++) {
    const t = i / arcSamples;
    const th = (ARCH_HALF_ANGLE - dThetaIn) - t * (2 * (ARCH_HALF_ANGLE - dThetaIn));
    const [x, y] = archPoint(th, ARCH_R_IN);
    shape.lineTo(x, y);
  }

  // Bottom-left rounded corner
  const [blCtrlX, blCtrlY] = archPoint(-ARCH_HALF_ANGLE, ARCH_R_IN);
  const [blEndX, blEndY] = archPoint(-ARCH_HALF_ANGLE, ARCH_R_IN + rFillet);
  shape.quadraticCurveTo(blCtrlX, blCtrlY, blEndX, blEndY);

  // Left radial angled edge up to top-left corner
  const [tlStartX, tlStartY] = archPoint(-ARCH_HALF_ANGLE, ARCH_R_OUT - rFillet);
  shape.lineTo(tlStartX, tlStartY);

  // Top-left rounded corner back to start
  const [tlCtrlX, tlCtrlY] = archPoint(-ARCH_HALF_ANGLE, ARCH_R_OUT);
  shape.quadraticCurveTo(tlCtrlX, tlCtrlY, startX, startY);

  return shape;
}

/**
 * Generates an exact front-face ShapeGeometry matching the un-beveled front cap
 * of the continuous arch board with clean polar wood-grain UVs (zero alpha cutout edge).
 */
function createPolarArchFaceGeometry(shape: THREE.Shape): THREE.ShapeGeometry {
  const geo = new THREE.ShapeGeometry(shape, 48);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const dx = pos.getX(i) - ARCH_CX;
    const dy = pos.getY(i) - ARCH_CENTER_Y;
    const r = Math.hypot(dx, dy);
    const theta = Math.atan2(dx, dy);
    const u = Math.max(0, Math.min(1, (theta + ARCH_HALF_ANGLE) / (2 * ARCH_HALF_ANGLE)));
    const v = Math.max(0, Math.min(1, (r - ARCH_R_IN) / (ARCH_R_OUT - ARCH_R_IN)));
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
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
 * Builds ONE continuous, sweeping circular arch board spanning the full booth width
 * with rounded radial ends (no separated ears), bold curved satin-black 3D "BEE GARDEN"
 * lettering, 4 brushed-chrome outer dome bolts, and 2 subtle center screws.
 */
export function buildCleanBeeGardenSign(anisotropy: number): ArchSignResult {
  const group = new THREE.Group();
  group.name = 'BeeGardenCleanArchSign';

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- 1. Single Continuous Extruded Golden Arch Board ---
  const shape = buildContinuousArchShape();

  const boardGeo = track(
    new THREE.ExtrudeGeometry(shape, {
      depth: ARCH_DEPTH,
      bevelEnabled: true,
      bevelThickness: ARCH_BEVEL_T,
      bevelSize: ARCH_BEVEL_S,
      bevelSegments: 4,
      curveSegments: 32,
    })
  );

  const matBoardSide = track(
    new THREE.MeshStandardMaterial({
      color: 0xa87809,
      roughness: 0.72,
      metalness: 0.02,
      envMapIntensity: 0.42,
    })
  );
  const matBoardBack = track(
    new THREE.MeshStandardMaterial({
      color: 0xa27408,
      roughness: 0.72,
      metalness: 0.02,
      envMapIntensity: 0.42,
    })
  );

  const boardMesh = new THREE.Mesh(boardGeo, [matBoardBack, matBoardSide]);
  boardMesh.position.z = ARCH_Z_BACK;
  boardMesh.castShadow = true;
  boardMesh.receiveShadow = true;
  boardMesh.name = 'BeeGardenArchBoard';
  group.add(boardMesh);

  // Seamless polar-UV wood-grain front face matching the exact un-beveled arch shape
  const boardTex = track(createArchWoodTexture(anisotropy));
  const faceGeo = track(createPolarArchFaceGeometry(shape));
  const faceMat = track(
    new THREE.MeshStandardMaterial({
      map: boardTex,
      roughness: 0.72,
      metalness: 0.02,
      envMapIntensity: 0.42,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    })
  );
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.position.z = ARCH_Z_FRONT + 0.0008;
  faceMesh.receiveShadow = true;
  faceMesh.castShadow = false;
  faceMesh.name = 'BeeGardenArchWoodFace';
  group.add(faceMesh);

  // --- 2. Enlarged, Extra-Curvy Beveled 3D "BEE GARDEN" Lettering (Crisp Satin Black) ---
  const letterFrontMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x141414,
      roughness: 0.46,
      metalness: 0.08,
      envMapIntensity: 0.34,
    })
  );
  const letterSideMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0a0a0a,
      roughness: 0.62,
      metalness: 0.06,
      envMapIntensity: 0.24,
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

  // Fit generously along the continuous circular arch leaving clean margins for the 4 outer bolts
  const targetArcLen = 1.04;
  const fitScale = Math.min(0.142, targetArcLen / totalUnits);
  const lettersGroup = new THREE.Group();
  lettersGroup.name = 'BeeGarden3DLetters';

  let cursorUnits = -totalUnits * 0.5;
  chars.forEach((ch, idx) => {
    const adv = unitAdvances[idx];
    if (ch !== ' ') {
      const centerArcS = (cursorUnits + adv * 0.5) * fitScale;
      const theta = centerArcS / ARCH_TEXT_R;
      const [lx, ly] = archPoint(theta, ARCH_TEXT_R);

      const mesh = new THREE.Mesh(getLetterGeo(ch), [letterFrontMat, letterSideMat]);
      mesh.scale.setScalar(fitScale);
      // Slightly embedded into front wood face so no hairline gap appears from side angles
      mesh.position.set(lx, ly, ARCH_Z_FRONT + 0.0008);
      mesh.rotation.z = -theta;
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

  // --- 3. Four Brushed-Chrome Outer Dome Bolts + Two Center Screws (matching photo) ---
  const washerGeo = track(new THREE.CylinderGeometry(0.019, 0.021, 0.004, 24));
  const boltHeadGeo = track(new THREE.SphereGeometry(0.0135, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58));
  const smallScrewGeo = track(new THREE.SphereGeometry(0.0062, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55));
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

  const boltPositions: Array<{ theta: number; v: number }> = [
    { theta: -(ARCH_HALF_ANGLE - 0.048), v: 0.25 },
    { theta: -(ARCH_HALF_ANGLE - 0.048), v: 0.75 },
    { theta: +(ARCH_HALF_ANGLE - 0.048), v: 0.25 },
    { theta: +(ARCH_HALF_ANGLE - 0.048), v: 0.75 },
  ];

  boltPositions.forEach((bp, idx) => {
    const r = ARCH_R_IN + (ARCH_R_OUT - ARCH_R_IN) * bp.v;
    const [bx, by] = archPoint(bp.theta, r);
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

    bg.position.set(bx, by, ARCH_Z_FRONT + 0.0014);
    group.add(bg);
  });

  // Top & bottom center mounting screws as shown in reference photo
  [0.09, 0.91].forEach((v, idx) => {
    const r = ARCH_R_IN + (ARCH_R_OUT - ARCH_R_IN) * v;
    const [sx, sy] = archPoint(0, r);
    const screw = new THREE.Mesh(smallScrewGeo, matBoltHead);
    screw.rotation.x = Math.PI / 2;
    screw.scale.set(1, 0.65, 1);
    screw.position.set(sx, sy, ARCH_Z_FRONT + 0.0014);
    screw.name = `BeeGardenCenterScrew_${idx + 1}`;
    group.add(screw);
  });

  return {
    group,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
