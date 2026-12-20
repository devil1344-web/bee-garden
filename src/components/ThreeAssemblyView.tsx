import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { Trash2, RotateCcw, Download, Sparkles } from 'lucide-react';
import { BoothConfig } from '../cad/spec';
import { buildBeeGardenDecor, DecorBuildResult } from '../cad/beeGardenDecor';
import {
  ArchSignResult,
  buildCleanBeeGardenSign,
  removeOverlappingSignTriangles,
} from '../cad/beeGardenSignFix';
import {
  BeeCombResult,
  buildRefinedBeeComb,
  removeOverlappingCombTriangles,
} from '../cad/beeGardenCombFix';

interface ThreeAssemblyViewProps {
  config: BoothConfig;
}

/**
 * Smoothly grades a GLB texture into a clean, neat golden honey-yellow matching
 * the refined bee comb and signboard while using smooth soft masks so greens,
 * flowers, dark accents, and wood edges stay crisp with zero jagged fringes.
 */
function createDarkenedYellowTexture(
  srcTex: THREE.Texture,
  isPlainPlywood: boolean,
  anisotropy: number
): THREE.CanvasTexture | null {
  try {
    const img = srcTex.image as { width?: number; height?: number } | null;
    if (!img || !img.width || !img.height) return null;

    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(srcTex.image as CanvasImageSource, 0, 0, canvas.width, canvas.height);
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;

    const smoothstep = (e0: number, e1: number, x: number): number => {
      const t = Math.max(0, Math.min(1, (x - e0) / Math.max(1e-5, e1 - e0)));
      return t * t * (3 - 2 * t);
    };

    const clampByte = (v: number): number => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));

    // Unified master darkened golden-yellow target: #c9910c = RGB(201, 145, 12)
    // Shared across BOTH Front_Detailed (front wall, hinges, trim) AND
    // Sides_Top_Bottom / Rear (floor plank, sides, top, rear) so zero mismatch appears.
    const TARGET_R = 201;
    const TARGET_G = 145;
    const TARGET_B = 12;
    const REF_LUM = 161;

    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const factor = Math.max(0.42, Math.min(1.12, 1.0 + ((lum - REF_LUM) / 255) * 0.72));

      const yr = TARGET_R * factor;
      const yg = TARGET_G * factor;
      const yb = TARGET_B * factor;

      if (isPlainPlywood) {
        d[i] = clampByte(yr);
        d[i + 1] = clampByte(yg);
        d[i + 2] = clampByte(yb);
      } else {
        // Keep genuine dark recesses, chrome/silver hardware, and true green trim clean.
        // Do NOT exclude reddish wood grain — front GLB wood is 97%+ warm yellow-orange.
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = maxC - minC;

        const darkMask = 1 - smoothstep(32, 68, lum);
        const neutralMask = 1 - smoothstep(18, 36, sat);
        const greenMask = smoothstep(6, 20, g - r);

        const preserve = Math.min(1, Math.max(darkMask, neutralMask, greenMask));
        const w = 1 - preserve;

        d[i] = clampByte(r + (yr - r) * w);
        d[i + 1] = clampByte(g + (yg - g) * w);
        d[i + 2] = clampByte(b + (yb - b) * w);
      }
    }

    ctx.putImageData(imgData, 0, 0);

    const out = new THREE.CanvasTexture(canvas);
    out.colorSpace = THREE.SRGBColorSpace;
    out.flipY = srcTex.flipY;
    out.wrapS = srcTex.wrapS;
    out.wrapT = srcTex.wrapT;
    out.minFilter = THREE.LinearMipmapLinearFilter;
    out.magFilter = THREE.LinearFilter;
    out.anisotropy = anisotropy;
    out.needsUpdate = true;
    return out;
  } catch {
    return null;
  }
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48);
  grad.addColorStop(0.0, 'rgba(38, 28, 16, 0.34)');
  grad.addColorStop(0.55, 'rgba(38, 28, 16, 0.14)');
  grad.addColorStop(1.0, 'rgba(38, 28, 16, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let cachedIsSoftwareGl: boolean | null = null;
function detectSoftwareGl(): boolean {
  if (cachedIsSoftwareGl !== null) return cachedIsSoftwareGl;
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) {
      cachedIsSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedIsSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedIsSoftwareGl;
  } catch {
    cachedIsSoftwareGl = true;
    return true;
  }
}

export const ThreeAssemblyView: React.FC<ThreeAssemblyViewProps> = ({ config }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const glbGroupRef = useRef<THREE.Group | null>(null);
  const glbObjectRef = useRef<THREE.Object3D | null>(null);
  const glbBlobUrlRef = useRef<string | null>(null);
  const decorRef = useRef<DecorBuildResult | null>(null);
  const signRef = useRef<ArchSignResult | null>(null);
  const combRef = useRef<BeeCombResult | null>(null);
  const maxAnisoRef = useRef<number>(1);

  const [contextLost, setContextLost] = useState(false);

  const [glbName, setGlbName] = useState<string | null>(null);
  const [glbError, setGlbError] = useState<string | null>(null);
  const [glbLoading, setGlbLoading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [showClientDecor, setShowClientDecor] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [glbScale, setGlbScale] = useState(1);
  const [glbPosX, setGlbPosX] = useState(0);
  const [glbPosY, setGlbPosY] = useState(0);
  const [glbPosZ, setGlbPosZ] = useState(0);
  const [glbRotY, setGlbRotY] = useState(0);
  const [glbBaseScale, setGlbBaseScale] = useState(1);

  const triggerRenderRef = useRef<(() => void) | null>(null);
  const isMountedRef = useRef(true);

  const detachAndDisposeAddons = () => {
    const glbObj = glbObjectRef.current;
    if (signRef.current) {
      signRef.current.group.parent?.remove(signRef.current.group);
      signRef.current.dispose();
      signRef.current = null;
    }
    if (combRef.current) {
      combRef.current.group.parent?.remove(combRef.current.group);
      combRef.current.dispose();
      combRef.current = null;
    }
    if (decorRef.current) {
      decorRef.current.group.parent?.remove(decorRef.current.group);
      decorRef.current.dispose();
      decorRef.current = null;
    }
    return glbObj;
  };

  const disposeObject3D = (obj: THREE.Object3D) => {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    const texs = new Set<THREE.Texture>();
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (mesh.geometry) geos.add(mesh.geometry);
        const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        list.forEach((m) => {
          if (!m) return;
          mats.add(m);
          const std = m as THREE.MeshStandardMaterial;
          if (std.map) texs.add(std.map);
          if (std.normalMap) texs.add(std.normalMap);
          if (std.roughnessMap) texs.add(std.roughnessMap);
          if (std.metalnessMap) texs.add(std.metalnessMap);
          if (std.emissiveMap) texs.add(std.emissiveMap);
          if (std.bumpMap) texs.add(std.bumpMap);
        });
      }
    });
    texs.forEach((t) => t.dispose());
    mats.forEach((m) => m.dispose());
    geos.forEach((g) => g.dispose());
  };

  const clearGlbModel = () => {
    const glbObj = detachAndDisposeAddons();
    if (glbObj && glbGroupRef.current) {
      glbGroupRef.current.remove(glbObj);
      disposeObject3D(glbObj);
      glbObjectRef.current = null;
    }
    if (glbBlobUrlRef.current) {
      URL.revokeObjectURL(glbBlobUrlRef.current);
      glbBlobUrlRef.current = null;
    }
    setGlbName(null);
    setGlbError(null);
    setGlbScale(1);
    setGlbPosX(0);
    setGlbPosY(0);
    setGlbPosZ(0);
    setGlbRotY(0);
    triggerRenderRef.current?.();
  };

  const handleExportGlb = () => {
    const obj = glbObjectRef.current;
    if (!obj || exporting) return;
    setExporting(true);
    const exporter = new GLTFExporter();
    exporter.parse(
      obj,
      (result) => {
        if (result instanceof ArrayBuffer) {
          const blob = new Blob([result], { type: 'model/gltf-binary' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'bee-garden-edited.glb';
          a.click();
          URL.revokeObjectURL(url);
        }
        setExporting(false);
      },
      (err) => {
        console.error('GLB export error:', err);
        setGlbError('Could not export the edited GLB.');
        setExporting(false);
      },
      { binary: true }
    );
  };

  const loadGlbFile = (file: File) => {
    if (!/\.(glb|gltf)$/i.test(file.name)) {
      setGlbError('Please choose a valid .glb or .gltf 3D model file.');
      return;
    }
    const group = glbGroupRef.current;
    if (!group) return;

    setGlbLoading(true);
    setGlbError(null);

    const prevObj = detachAndDisposeAddons();
    if (prevObj) {
      group.remove(prevObj);
      disposeObject3D(prevObj);
      glbObjectRef.current = null;
    }
    if (glbBlobUrlRef.current) {
      URL.revokeObjectURL(glbBlobUrlRef.current);
    }

    const url = URL.createObjectURL(file);
    glbBlobUrlRef.current = url;

    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        if (!isMountedRef.current || glbBlobUrlRef.current !== url) return;
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const autoScale = maxDim > 2.4 || maxDim < 0.12 ? 1.2 / maxDim : 1.0;

        let isBeeGardenModel = false;
        const recoloredMaps = new Map<string, THREE.Texture>();
        const replacedOriginals = new Set<THREE.Texture>();
        model.position.set(-center.x, -box.min.y, -center.z);
        model.traverse((node) => {
          if ((node as THREE.Mesh).isMesh) {
            const mesh = node as THREE.Mesh;
            const name = mesh.name || mesh.parent?.name || '';
            const isFront = /Front_Detailed/i.test(name);
            const isSides = /Sides_Top_Bottom/i.test(name);
            const isBackOrSide = /Sides_Top_Bottom|Rear_Plain/i.test(name);

            if (isFront || isSides) {
              isBeeGardenModel = true;
              // Strip holed/overlapping GLB triangles and protruding left/right wing ears
              // from the BEE GARDEN arch sign zone so ONE clean arch board renders seamlessly.
              removeOverlappingSignTriangles(mesh, true);
              // Strip old muddy/low-poly beehive triangles strictly forward of the booth wall
              // so the refined 3D honey-gold bee comb renders cleanly with zero Z-fighting.
              removeOverlappingCombTriangles(mesh);
            } else if (/Rear_Plain/i.test(name)) {
              removeOverlappingSignTriangles(mesh, true);
              removeOverlappingCombTriangles(mesh);
            }

            if (!mesh.geometry.attributes.normal) {
              mesh.geometry.computeVertexNormals();
            }

            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((m) => {
              if (!m) return;
              const std = m as THREE.MeshStandardMaterial;
              if (std.map) {
                const origMap = std.map;
                if (!recoloredMaps.has(origMap.uuid)) {
                  const darkened = createDarkenedYellowTexture(origMap, isBackOrSide, maxAnisoRef.current);
                  if (darkened) {
                    recoloredMaps.set(origMap.uuid, darkened);
                  } else {
                    recoloredMaps.set(origMap.uuid, origMap);
                  }
                }
                const nextMap = recoloredMaps.get(origMap.uuid)!;
                if (nextMap !== origMap) {
                  std.map = nextMap;
                  replacedOriginals.add(origMap);
                } else {
                  std.map.anisotropy = maxAnisoRef.current;
                  std.map.needsUpdate = true;
                  if (isBackOrSide || isFront) {
                    std.color.setHex(0xc9910c);
                  }
                }
              } else if (isBackOrSide || isFront) {
                std.color.setHex(0xc9910c);
              }
              if (isFront) {
                std.roughness = 0.72;
                std.metalness = 0.02;
                std.envMapIntensity = 0.42;
                m.polygonOffset = true;
                m.polygonOffsetFactor = -2;
                m.polygonOffsetUnits = -4;
                m.needsUpdate = true;
              } else if (isBackOrSide) {
                std.roughness = 0.72;
                std.metalness = 0.02;
                std.envMapIntensity = 0.42;
                m.polygonOffset = true;
                m.polygonOffsetFactor = 2;
                m.polygonOffsetUnits = 4;
                m.needsUpdate = true;
              }
            });

            if (isFront) {
              mesh.castShadow = true;
              mesh.receiveShadow = true;
            } else if (isBackOrSide) {
              // Prevent the 1–4mm recessed plywood shell from bleeding outlines or dark shadow acne onto the front BEE GARDEN board.
              mesh.castShadow = false;
              mesh.receiveShadow = false;
            } else {
              mesh.castShadow = true;
              mesh.receiveShadow = true;
            }
          }
        });
        // Only dispose original GLB textures that are no longer bound by any material on the model.
        const stillUsedMaps = new Set<THREE.Texture>();
        model.traverse((node) => {
          if ((node as THREE.Mesh).isMesh) {
            const list = Array.isArray((node as THREE.Mesh).material)
              ? ((node as THREE.Mesh).material as THREE.Material[])
              : [(node as THREE.Mesh).material as THREE.Material];
            list.forEach((m) => {
              const std = m as THREE.MeshStandardMaterial | undefined;
              if (std?.map) stillUsedMaps.add(std.map);
            });
          }
        });
        replacedOriginals.forEach((tex) => {
          if (!stillUsedMaps.has(tex)) tex.dispose();
        });

        const wrapper = new THREE.Group();
        wrapper.add(model);

        if (signRef.current) {
          signRef.current.dispose();
          signRef.current = null;
        }
        if (isBeeGardenModel) {
          const cleanSign = buildCleanBeeGardenSign(maxAnisoRef.current);
          model.add(cleanSign.group);
          signRef.current = cleanSign;
        }

        if (combRef.current) {
          combRef.current.dispose();
          combRef.current = null;
        }
        if (isBeeGardenModel) {
          const refinedComb = buildRefinedBeeComb(maxAnisoRef.current);
          model.add(refinedComb.group);
          combRef.current = refinedComb;
        }

        if (decorRef.current) {
          decorRef.current.dispose();
          decorRef.current = null;
        }
        if (isBeeGardenModel) {
          const decor = buildBeeGardenDecor(maxAnisoRef.current, {
            cx: center.x,
            floorY: -0.919,
            zBack: -0.37,
            zFront: 0.36,
          });
          decor.group.visible = showClientDecor;
          model.add(decor.group);
          decorRef.current = decor;
        }

        wrapper.scale.setScalar(autoScale);
        wrapper.position.set(0, 0, 0);

        group.add(wrapper);
        glbObjectRef.current = wrapper;
        setGlbBaseScale(autoScale);
        setGlbScale(1);
        setGlbPosX(0);
        setGlbPosY(0);
        setGlbPosZ(0);
        setGlbRotY(0);
        setGlbName(file.name);
        setGlbLoading(false);
        triggerRenderRef.current?.();
      },
      undefined,
      () => {
        if (glbBlobUrlRef.current !== url) return;
        setGlbLoading(false);
        setGlbError('Could not read that GLB file. Try a self-contained binary .glb.');
        if (glbBlobUrlRef.current) {
          URL.revokeObjectURL(glbBlobUrlRef.current);
          glbBlobUrlRef.current = null;
        }
      }
    );
  };

  useEffect(() => {
    if (glbObjectRef.current) {
      glbObjectRef.current.scale.setScalar(glbBaseScale * glbScale);
      glbObjectRef.current.position.set(glbPosX, glbPosY, glbPosZ);
      glbObjectRef.current.rotation.y = (glbRotY * Math.PI) / 180;
    }
    if (decorRef.current) {
      decorRef.current.group.visible = showClientDecor;
    }
    triggerRenderRef.current?.();
  }, [glbBaseScale, glbScale, glbPosX, glbPosY, glbPosZ, glbRotY, showClientDecor]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    isMountedRef.current = true;
    let disposed = false;

    const isSoftwareGl = detectSoftwareGl();

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 640;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf6f5f1);
    scene.fog = new THREE.Fog(0xf6f5f1, 8.5, 20);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.05, 40);
    camera.position.set(0.18, 1.0, 3.35);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    maxAnisoRef.current = Math.max(1, renderer.capabilities.getMaxAnisotropy());
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    // PCFSoftShadowMap was removed in Three.js r187; use PCFShadowMap.
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    let isLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      isLost = true;
      setContextLost(true);
    };
    const onContextRestored = () => {
      isLost = false;
      setContextLost(false);
      if (!disposed) requestRender();
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0xf3f7ff, 0xc7bba8, 0.52);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e2, 2.02);
    keyLight.position.set(1.9, 3.3, 3.9);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = isSoftwareGl ? 1024 : 2048;
    keyLight.shadow.mapSize.height = isSoftwareGl ? 1024 : 2048;
    keyLight.shadow.camera.left = -1.5;
    keyLight.shadow.camera.right = 1.5;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -0.3;
    keyLight.shadow.bias = -0.0007;
    keyLight.shadow.normalBias = 0.03;
    scene.add(keyLight);

    // Soft cool front-left fill keeps shadowed grooves clean and readable
    const fillLight = new THREE.DirectionalLight(0xe6f0ff, 0.44);
    fillLight.position.set(-2.4, 1.4, 2.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xdcebff, 0.72);
    rimLight.position.set(-2.0, 2.2, -2.0);
    scene.add(rimLight);

    const floorGeo = new THREE.PlaneGeometry(14, 14);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xece6dc, roughness: 0.92, metalness: 0 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const contactShadowTex = createContactShadowTexture();
    const contactShadowGeo = new THREE.PlaneGeometry(2.15, 1.38);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    });
    const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.0018;
    scene.add(contactShadow);

    const grid = new THREE.GridHelper(6, 30, 0xd5cfc5, 0xe6e1d7);
    grid.position.y = 0.0025;
    scene.add(grid);

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(0, 0.96, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.7;
    controls.maxDistance = 7.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.02;

    const glbGroup = new THREE.Group();
    scene.add(glbGroup);
    glbGroupRef.current = glbGroup;

    // Automatically load the Bee Garden GLB model on startup.
    const abortController = new AbortController();
    fetch('/models/bee%20garden%20update.glb', { signal: abortController.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Failed to load Bee Garden model: ${response.status}`);
        }
        return response.blob();
      })
      .then((blob) => {
        if (abortController.signal.aborted) return;
        const file = new File([blob], 'bee garden update.glb', {
          type: 'model/gltf-binary',
        });
        loadGlbFile(file);
      })
      .catch((error) => {
        if (abortController.signal.aborted) return;
        console.error('Bee Garden GLB loading error:', error);
        setGlbError('Unable to load the Bee Garden model. Check the model file.');
      });

    let rafId = 0;
    let timeoutId = 0;
    let renderBusy = false;
    let renderDirty = false;

    function afterDraw(cb: () => void) {
      if (disposed || isLost) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || gl.isContextLost() || typeof gl.fenceSync !== 'function') {
        timeoutId = window.setTimeout(() => {
          if (!disposed) cb();
        }, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        timeoutId = window.setTimeout(() => {
          if (!disposed) cb();
        }, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed || isLost || gl.isContextLost()) {
          gl.deleteSync(sync);
          return;
        }
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          timeoutId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          timeoutId = window.setTimeout(() => {
            if (!disposed) cb();
          }, 80);
        }
      };
      timeoutId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed || isLost) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      rafId = requestAnimationFrame(() => {
        if (disposed || isLost) {
          renderBusy = false;
          return;
        }
        const gl = renderer.getContext();
        if (!gl || gl.isContextLost()) {
          renderBusy = false;
          return;
        }
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (!disposed && !isLost && renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    triggerRenderRef.current = requestRender;

    controls.addEventListener('change', () => {
      requestRender();
    });

    const handleResize = () => {
      if (!container || disposed || isLost) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 640;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    if (!isSoftwareGl && !renderer.getContext().isContextLost()) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      disposed = true;
      isMountedRef.current = false;
      triggerRenderRef.current = null;
      abortController.abort();
      cancelAnimationFrame(rafId);
      clearTimeout(timeoutId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      const glbObj = detachAndDisposeAddons();
      if (glbObj) {
        glbGroup.remove(glbObj);
        disposeObject3D(glbObj);
        glbObjectRef.current = null;
      }
      if (glbBlobUrlRef.current) {
        URL.revokeObjectURL(glbBlobUrlRef.current);
        glbBlobUrlRef.current = null;
      }
      glbGroupRef.current = null;
      controls.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      contactShadowGeo.dispose();
      contactShadowMat.dispose();
      contactShadowTex.dispose();
      scene.environment = null;
      envRT.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadGlbFile(file);
  };

  return (
    <div
      className="relative w-full h-[calc(100vh-116px)] min-h-[540px] bg-slate-100 overflow-hidden"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
    >
      <div ref={mountRef} className="w-full h-full" />

      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) loadGlbFile(file);
          e.target.value = '';
        }}
      />

      {isDragOver && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-blue-900/30 border-2 border-dashed border-blue-600 pointer-events-none">
          <div className="bg-white px-5 py-3 rounded-lg shadow-lg text-sm font-semibold text-blue-800">
            Drop .glb / .gltf file to insert into 3D scene
          </div>
        </div>
      )}

      <div className="absolute top-4 left-4 z-10 bg-white/95 border border-slate-200 rounded-lg px-3.5 py-2.5 shadow-sm pointer-events-none">
        <div className="text-xs font-semibold text-slate-900">3D GLB Model Viewer</div>
        <div className="text-xs font-mono-tech text-slate-600 mt-0.5">
          1000 × 1800 × {config.depthMm} mm · Drag to orbit · Drop .glb to replace
        </div>
      </div>

      {/* Imported GLB Transform Panel (Right Overlay) */}
      {(glbName || glbError || glbLoading) && (
        <div className="absolute top-4 right-4 z-20 w-[264px] bg-white/95 border border-slate-300 rounded-lg shadow-lg p-3.5 space-y-3 text-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-mono-tech text-blue-700 font-semibold">IMPORTED GLB MODEL</div>
              <div className="font-semibold text-slate-900 truncate mt-0.5">
                {glbLoading ? 'Loading model…' : glbName || 'Upload Error'}
              </div>
            </div>
            {glbName && (
              <button
                type="button"
                onClick={clearGlbModel}
                title="Remove GLB"
                className="p-1 text-slate-500 hover:text-red-600 rounded hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {glbError && <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-2.5 py-1.5">{glbError}</div>}

          {glbName && (
            <>
              <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-100 rounded">
                <button
                  type="button"
                  onClick={() => setShowClientDecor(true)}
                  className={`inline-flex items-center justify-center gap-1 py-1 rounded text-[11px] font-medium transition-colors ${
                    showClientDecor ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-amber-600" />
                  Client Design
                </button>
                <button
                  type="button"
                  onClick={() => setShowClientDecor(false)}
                  className={`py-1 rounded text-[11px] font-medium transition-colors ${
                    !showClientDecor ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Base GLB
                </button>
              </div>

              <div className="space-y-2 font-mono-tech text-[11px] text-slate-700">
                <label className="block">
                  <div className="flex justify-between mb-0.5">
                    <span>Scale</span>
                    <span>{glbScale.toFixed(2)}×</span>
                  </div>
                  <input type="range" min={0.1} max={3} step={0.05} value={glbScale} onChange={(e) => setGlbScale(Number(e.target.value))} className="w-full accent-blue-600" />
                </label>
                <label className="block">
                  <div className="flex justify-between mb-0.5">
                    <span>Offset X</span>
                    <span>{(glbPosX * 1000).toFixed(0)} mm</span>
                  </div>
                  <input type="range" min={-1} max={1} step={0.02} value={glbPosX} onChange={(e) => setGlbPosX(Number(e.target.value))} className="w-full accent-blue-600" />
                </label>
                <label className="block">
                  <div className="flex justify-between mb-0.5">
                    <span>Height Y</span>
                    <span>{(glbPosY * 1000).toFixed(0)} mm</span>
                  </div>
                  <input type="range" min={0} max={1.8} step={0.02} value={glbPosY} onChange={(e) => setGlbPosY(Number(e.target.value))} className="w-full accent-blue-600" />
                </label>
                <label className="block">
                  <div className="flex justify-between mb-0.5">
                    <span>Depth Z</span>
                    <span>{(glbPosZ * 1000).toFixed(0)} mm</span>
                  </div>
                  <input type="range" min={-0.6} max={0.8} step={0.02} value={glbPosZ} onChange={(e) => setGlbPosZ(Number(e.target.value))} className="w-full accent-blue-600" />
                </label>
                <label className="block">
                  <div className="flex justify-between mb-0.5">
                    <span>Rotate Y</span>
                    <span>{glbRotY}°</span>
                  </div>
                  <input type="range" min={-180} max={180} step={5} value={glbRotY} onChange={(e) => setGlbRotY(Number(e.target.value))} className="w-full accent-blue-600" />
                </label>
              </div>

              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={handleExportGlb}
                  disabled={exporting}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  {exporting ? 'Exporting…' : 'Export Edited GLB'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGlbScale(1);
                    setGlbPosX(0);
                    setGlbPosY(0);
                    setGlbPosZ(0);
                    setGlbRotY(0);
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Transform
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-900/80 text-white text-sm">
          WebGL context lost — restoring 3D CAD viewport...
        </div>
      )}
    </div>
  );
};
