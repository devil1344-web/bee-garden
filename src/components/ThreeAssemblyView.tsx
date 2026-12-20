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
 * Re-grades a GLB texture into a sharper, richer darkened golden-yellow matching
 * the refined bee comb palette while preserving non-yellow hues (green leaves,
 * flowers, dark accents) on detailed front textures.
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

    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];

      if (isPlainPlywood) {
        // Pure plywood wood-grain panels -> rich darkened golden-yellow
        d[i] = Math.min(255, Math.round(r * 0.86));
        d[i + 1] = Math.min(255, Math.round(g * 0.63));
        d[i + 2] = Math.min(255, Math.round(b * 0.14));
      } else {
        // Selective golden-yellow deepening on Front_Detailed so greens/flowers stay clean
        const warmth = Math.min(
          1,
          Math.max(0, (r - Math.max(g * 0.94, b * 1.15)) / 52)
        );
        const lumGate = Math.min(1, Math.max(0, (r - 65) / 60));
        const isYellowish = g > b * 1.12 && r >= g * 0.95 ? 1 : 0;
        const w = Math.max(warmth * 0.85, isYellowish * 0.95) * lumGate;

        const yr = r * 0.86;
        const yg = g * 0.64;
        const yb = b * 0.18;

        const nr = r * 0.92;
        const ng = g * 0.92;
        const nb = b * 0.90;

        d[i] = Math.min(255, Math.round(nr + (yr - nr) * w));
        d[i + 1] = Math.min(255, Math.round(ng + (yg - ng) * w));
        d[i + 2] = Math.min(255, Math.round(nb + (yb - nb) * w));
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

  const disposeObject3D = (obj: THREE.Object3D) => {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if (!m) return;
          const std = m as THREE.MeshStandardMaterial;
          std.map?.dispose();
          std.normalMap?.dispose();
          std.roughnessMap?.dispose();
          std.metalnessMap?.dispose();
          std.emissiveMap?.dispose();
          m.dispose();
        });
      }
    });
  };

  const clearGlbModel = () => {
    if (signRef.current) {
      signRef.current.dispose();
      signRef.current = null;
    }
    if (combRef.current) {
      combRef.current.dispose();
      combRef.current = null;
    }
    if (decorRef.current) {
      decorRef.current.dispose();
      decorRef.current = null;
    }
    if (glbObjectRef.current && glbGroupRef.current) {
      glbGroupRef.current.remove(glbObjectRef.current);
      disposeObject3D(glbObjectRef.current);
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

    if (glbObjectRef.current) {
      group.remove(glbObjectRef.current);
      disposeObject3D(glbObjectRef.current);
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
        if (glbBlobUrlRef.current !== url) return;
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
              // Strip holed/overlapping GLB triangles from the BEE GARDEN arch sign zone
              // before recomputing normals so plain plywood cannot poke through the lettering.
              removeOverlappingSignTriangles(mesh, true);
              // Strip old muddy/low-poly beehive triangles strictly forward of the booth wall
              // so the refined 3D honey-gold bee comb renders cleanly with zero Z-fighting.
              removeOverlappingCombTriangles(mesh);
            } else if (/Rear_Plain/i.test(name)) {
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
                    std.color.setHex(0xdca83c);
                  }
                }
              } else if (isBackOrSide || isFront) {
                std.color.setHex(0xc98b18);
              }
              if (isFront) {
                std.roughness = 0.74;
                std.envMapIntensity = 0.48;
                m.polygonOffset = true;
                m.polygonOffsetFactor = -2;
                m.polygonOffsetUnits = -4;
                m.needsUpdate = true;
              } else if (isBackOrSide) {
                std.roughness = 0.84;
                std.envMapIntensity = 0.48;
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
        replacedOriginals.forEach((tex) => tex.dispose());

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

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 640;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfafaf8);
    scene.fog = new THREE.Fog(0xfafaf8, 8.5, 20);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.05, 40);
    camera.position.set(0.18, 1.0, 3.35);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    maxAnisoRef.current = renderer.capabilities.getMaxAnisotropy();
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      requestRender();
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0xfffdf5, 0xcbd5e1, 0.42);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e0, 1.95);
    keyLight.position.set(1.9, 3.3, 3.9);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = isSoftwareGl ? 1024 : 2048;
    keyLight.shadow.mapSize.height = isSoftwareGl ? 1024 : 2048;
    keyLight.shadow.camera.left = -1.5;
    keyLight.shadow.camera.right = 1.5;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -0.3;
    keyLight.shadow.bias = -0.0008;
    keyLight.shadow.normalBias = 0.035;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.68);
    rimLight.position.set(-2.0, 2.2, -2.0);
    scene.add(rimLight);

    const floorGeo = new THREE.PlaneGeometry(14, 14);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xe9dfd2, roughness: 0.9, metalness: 0 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(6, 30, 0xcbd5e1, 0xe2e8f0);
    grid.position.y = 0.002;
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

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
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
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 640;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      abortController.abort();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      if (signRef.current) {
        signRef.current.dispose();
        signRef.current = null;
      }
      if (combRef.current) {
        combRef.current.dispose();
        combRef.current = null;
      }
      if (decorRef.current) {
        decorRef.current.dispose();
        decorRef.current = null;
      }
      if (glbObjectRef.current) {
        disposeObject3D(glbObjectRef.current);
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
