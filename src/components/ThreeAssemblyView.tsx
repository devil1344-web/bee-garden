import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ChevronDown, ChevronUp, Eye, Box as BoxIcon, Compass, Upload, Trash2, RotateCcw } from 'lucide-react';
import { BoothConfig, DATUMS } from '../cad/spec';

interface ThreeAssemblyViewProps {
  config: BoothConfig;
}

type CameraPreset = 'hero' | 'front' | 'side' | 'rear' | 'top';

const _targetCamPos = new THREE.Vector3();
const _targetCtrl = new THREE.Vector3();

function createHoneyOakTexture(anisotropy: number, subtlePlanks = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#EA9F3C');
  grad.addColorStop(0.5, '#DF8E2B');
  grad.addColorStop(1, '#CE7D20');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 280; i++) {
    const x = (i * 19) % 512;
    const w = 1 + (i % 3);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 68, 12, 0.08)' : 'rgba(255, 224, 160, 0.1)';
    ctx.fillRect(x, 0, w, 512);
  }

  for (let p = 1; p < subtlePlanks; p++) {
    const gx = (p / subtlePlanks) * 512;
    ctx.fillStyle = 'rgba(110, 54, 10, 0.22)';
    ctx.fillRect(gx - 1, 0, 2, 512);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createGoldenSignTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 380;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F9CF66';
  ctx.fillRect(0, 0, 1024, 380);

  for (let i = 0; i < 80; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(195, 130, 35, 0.08)' : 'rgba(255, 245, 210, 0.1)';
    ctx.fillRect(0, i * 4.8, 1024, 2);
  }

  // Exact world-to-canvas mapping for arch sign bounding box X:[-0.43..+0.43], Y:[1.45..1.80]
  const toCx = (wx: number) => ((wx + 0.43) / 0.86) * 1024;
  const toCy = (wy: number) => (1 - (wy - 1.45) / 0.35) * 380;

  const text = 'BEE GARDEN';
  const rText = 0.568;
  const cyArc = 1.155;
  const totalSpan = 0.96;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 84px "Plus Jakarta Sans", sans-serif';

  for (let i = 0; i < text.length; i++) {
    const t = i / (text.length - 1) - 0.5;
    const theta = Math.PI / 2 - t * totalSpan;
    const cx = toCx(Math.cos(theta) * rText);
    const cy = toCy(cyArc + Math.sin(theta) * rText);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 2 - theta);
    ctx.fillStyle = '#18401E';
    ctx.fillText(text[i], 2, 3);
    ctx.fillStyle = '#256630';
    ctx.fillText(text[i], 0, 0);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createBarkTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#754926';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 220; i++) {
    const x = (i * 31) % 512;
    const y = (i * 47) % 512;
    const w = 10 + (i % 24);
    const h = 4 + (i % 10);
    ctx.fillStyle = i % 3 === 0 ? '#4B2B13' : i % 3 === 1 ? '#8F5B31' : '#5E391B';
    ctx.fillRect(x, y, w, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

function createStumpInnerTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#3E2311';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#241307';
  ctx.lineWidth = 3;
  for (let x = 0; x < 256; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

function createStumpSignTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 480;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#EAD09F';
  ctx.fillRect(0, 0, 384, 480);

  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(160, 108, 48, 0.08)' : 'rgba(255, 248, 226, 0.09)';
    ctx.fillRect(i * 4.4, 0, 2, 480);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#256630';
  ctx.font = '800 58px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Stop', 192, 130);
  ctx.fillText('Smell', 192, 198);
  ctx.font = '800 44px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('and Notice', 192, 260);

  // Simple 2-leaf green sprout graphic matching reference image
  ctx.strokeStyle = '#256630';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(192, 405);
  ctx.lineTo(192, 305);
  ctx.stroke();

  ctx.fillStyle = '#2D7A3A';
  ctx.beginPath();
  ctx.ellipse(152, 345, 36, 17, 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(232, 345, 36, 17, -0.55, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export const ThreeAssemblyView: React.FC<ThreeAssemblyViewProps> = ({ config }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const glbGroupRef = useRef<THREE.Group | null>(null);
  const glbObjectRef = useRef<THREE.Object3D | null>(null);
  const glbBlobUrlRef = useRef<string | null>(null);

  const [explodePct, setExplodePct] = useState(0);
  const [xrayFraming, setXrayFraming] = useState(false);
  const [showZones, setShowZones] = useState(true);
  const [showBbox, setShowBbox] = useState(false);
  const [preset, setPreset] = useState<CameraPreset>('hero');
  const [dockOpen, setDockOpen] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  const [glbName, setGlbName] = useState<string | null>(null);
  const [glbError, setGlbError] = useState<string | null>(null);
  const [glbLoading, setGlbLoading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [hideBooth, setHideBooth] = useState(false);
  const [glbScale, setGlbScale] = useState(1);
  const [glbPosX, setGlbPosX] = useState(0);
  const [glbPosY, setGlbPosY] = useState(0);
  const [glbPosZ, setGlbPosZ] = useState(0.08);
  const [glbRotY, setGlbRotY] = useState(0);
  const [glbBaseScale, setGlbBaseScale] = useState(1);

  const stateRef = useRef({
    explodeTarget: 0,
    explodeCurrent: 0,
    xray: false,
    showZones: true,
    showBbox: false,
    hideBooth: false,
    camAnimating: false,
    preset: 'hero' as CameraPreset,
  });

  const triggerRenderRef = useRef<(() => void) | null>(null);
  const applyPresetRef = useRef<((p: CameraPreset) => void) | null>(null);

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
    setHideBooth(false);
    setGlbScale(1);
    setGlbPosX(0);
    setGlbPosY(0);
    setGlbPosZ(0.08);
    setGlbRotY(0);
    triggerRenderRef.current?.();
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
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const autoScale = maxDim > 2.4 || maxDim < 0.12 ? 1.2 / maxDim : 1.0;

        model.position.set(-center.x, -box.min.y, -center.z);
        model.traverse((node) => {
          if ((node as THREE.Mesh).isMesh) {
            node.castShadow = true;
            node.receiveShadow = true;
          }
        });

        const wrapper = new THREE.Group();
        wrapper.add(model);
        wrapper.scale.setScalar(autoScale);
        wrapper.position.set(0, 0, 0.08);

        group.add(wrapper);
        glbObjectRef.current = wrapper;
        setGlbBaseScale(autoScale);
        setGlbScale(1);
        setGlbPosX(0);
        setGlbPosY(0);
        setGlbPosZ(0.08);
        setGlbRotY(0);
        setGlbName(file.name);
        setGlbLoading(false);
        triggerRenderRef.current?.();
      },
      undefined,
      () => {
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
    stateRef.current.explodeTarget = explodePct / 100;
    stateRef.current.xray = xrayFraming;
    stateRef.current.showZones = showZones;
    stateRef.current.showBbox = showBbox;
    stateRef.current.hideBooth = hideBooth;
    if (glbObjectRef.current) {
      glbObjectRef.current.scale.setScalar(glbBaseScale * glbScale);
      glbObjectRef.current.position.set(glbPosX, glbPosY, glbPosZ);
      glbObjectRef.current.rotation.y = (glbRotY * Math.PI) / 180;
    }
    triggerRenderRef.current?.();
  }, [explodePct, xrayFraming, showZones, showBbox, hideBooth, glbBaseScale, glbScale, glbPosX, glbPosY, glbPosZ, glbRotY]);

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
    scene.background = new THREE.Color(0xf6f6f4);
    scene.fog = new THREE.Fog(0xf6f6f4, 6.5, 16);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.05, 40);
    camera.position.set(0.54, 1.02, 2.65);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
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

    const hemiLight = new THREE.HemisphereLight(0xfffbeb, 0xcbd5e1, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7e6, 1.5);
    keyLight.position.set(2.2, 3.4, 3.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.left = -1.5;
    keyLight.shadow.camera.right = 1.5;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -0.3;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe0f2fe, 0.65);
    rimLight.position.set(-2.0, 2.0, -2.2);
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
    controls.target.set(0, 0.9, 0.05);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.7;
    controls.maxDistance = 6.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.02;

    const t1 = config.primaryPlyMm / 1000;
    const depthM = config.depthMm / 1000;
    const backW = DATUMS.BACKDROP_W / 1000; // 0.68 m centered
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const oakTex = createHoneyOakTexture(maxAniso, 4);
    const gateTex = createHoneyOakTexture(maxAniso, 3);
    const signTex = createGoldenSignTexture(maxAniso);
    const barkTex = createBarkTexture(maxAniso);
    const stumpInnerTex = createStumpInnerTexture(maxAniso);
    const stumpSignTex = createStumpSignTexture(maxAniso);

    const matBackdrop = new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.64, metalness: 0.02, transparent: true, opacity: 1 });
    const matTrim = new THREE.MeshStandardMaterial({ color: 0xe9a344, roughness: 0.62, metalness: 0.02 });
    const matGate = new THREE.MeshStandardMaterial({ map: gateTex, roughness: 0.62, metalness: 0.02 });
    const matFrame = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5, metalness: 0.08 });
    const matHive = new THREE.MeshStandardMaterial({ color: 0xfdcf18, roughness: 0.32, metalness: 0.04 });
    const matSign = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5, metalness: 0.02 });
    const matSignEdge = new THREE.MeshStandardMaterial({ color: 0xe5b142, roughness: 0.58 });
    const matSilver = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.88 });
    const matDarkMetal = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.36, metalness: 0.55 });
    const matCurtain = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.95, side: THREE.DoubleSide });
    const matBark = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.88, metalness: 0 });
    const matStumpInner = new THREE.MeshStandardMaterial({ map: stumpInnerTex, roughness: 0.92, side: THREE.BackSide });
    const matStumpSignFace = new THREE.MeshStandardMaterial({ map: stumpSignTex, roughness: 0.72 });

    const disposables: Array<{ dispose: () => void }> = [
      floorGeo,
      floorMat,
      oakTex,
      gateTex,
      signTex,
      barkTex,
      stumpInnerTex,
      stumpSignTex,
      matBackdrop,
      matTrim,
      matGate,
      matFrame,
      matHive,
      matSign,
      matSignEdge,
      matSilver,
      matDarkMetal,
      matCurtain,
      matBark,
      matStumpInner,
      matStumpSignFace,
    ];

    const root = new THREE.Group();
    const zRear = -depthM / 2;
    const zBackdropBack = zRear + t1;
    const zBackdropFront = zRear + 2 * t1;
    scene.add(root);

    // Reusable silver carriage bolt dome geometry
    const boltGeo = new THREE.SphereGeometry(0.011, 14, 12);
    boltGeo.scale(1, 1, 0.55);
    disposables.push(boltGeo);

    const addBolt = (parent: THREE.Object3D, x: number, y: number, z: number, scale = 1) => {
      const bm = new THREE.Mesh(boltGeo, matSilver);
      bm.position.set(x, y, z);
      bm.scale.setScalar(scale);
      parent.add(bm);
    };

    // 1. Base Floor Plinth (P-01) â€” Full 1000mm width Ã— depthM + crisp raised front threshold beam
    const grpBase = new THREE.Group();
    const baseGeo = new THREE.BoxGeometry(1.0, t1, depthM);
    const baseMesh = new THREE.Mesh(baseGeo, matBackdrop);
    baseMesh.position.set(0, t1 / 2, 0);
    baseMesh.receiveShadow = true;
    baseMesh.castShadow = true;

    const frontRailGeo = new THREE.BoxGeometry(0.95, 0.034, 0.022);
    const frontRail = new THREE.Mesh(frontRailGeo, matTrim);
    frontRail.position.set(0, 0.017, depthM / 2 - 0.011);
    frontRail.castShadow = true;
    grpBase.add(baseMesh, frontRail);
    disposables.push(baseGeo, frontRailGeo);
    root.add(grpBase);

    // 2. Centered Vertical Honey-Oak Backdrop Panel (P-02: 680mm wide, open flanks behind floral zones!)
    const grpBackdrop = new THREE.Group();
    const backShape = new THREE.Shape();
    backShape.moveTo(-backW / 2, t1);
    backShape.lineTo(backW / 2, t1);
    backShape.lineTo(backW / 2, 1.665);
    const topStartA = Math.atan2(1.665 - 1.23, backW / 2);
    backShape.absarc(0, 1.23, 0.56, topStartA, Math.PI - topStartA, false);
    backShape.closePath();

    const winHole = new THREE.Path();
    winHole.moveTo(-0.185, 0.84);
    winHole.lineTo(-0.185, 0.895);
    winHole.absarc(0, 0.895, 0.185, Math.PI, 0, true);
    winHole.lineTo(0.185, 0.84);
    winHole.closePath();
    backShape.holes.push(winHole);

    const backGeo = new THREE.ExtrudeGeometry(backShape, { depth: t1, bevelEnabled: false, curveSegments: 36 });
    const uvAttr = backGeo.attributes.uv;
    const posAttr = backGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      uvAttr.setXY(i, (posAttr.getX(i) + backW / 2) / backW, posAttr.getY(i) / 1.8);
    }
    const backMesh = new THREE.Mesh(backGeo, matBackdrop);
    backMesh.position.set(0, 0, zBackdropBack);
    backMesh.castShadow = true;
    backMesh.receiveShadow = true;
    grpBackdrop.add(backMesh);
    disposables.push(backGeo);
    root.add(grpBackdrop);

    // 3. Rear Structural Frame (Concealed behind 680mm backdrop, clear 560mm puppeteer bay)
    const grpRearFrame = new THREE.Group();
    const stileGeo = new THREE.BoxGeometry(0.06, 1.62, t1);
    const stileL = new THREE.Mesh(stileGeo, matFrame);
    stileL.position.set(-backW / 2 + 0.03, 0.822, zRear + t1 / 2);
    const stileR = new THREE.Mesh(stileGeo, matFrame);
    stileR.position.set(backW / 2 - 0.03, 0.822, zRear + t1 / 2);

    const battenGeo = new THREE.BoxGeometry(0.56, 0.075, t1);
    const battenTop = new THREE.Mesh(battenGeo, matFrame);
    battenTop.position.set(0, 1.52, zRear + t1 / 2);
    const battenBot = new THREE.Mesh(battenGeo, matFrame);
    battenBot.position.set(0, 0.32, zRear + t1 / 2);

    const gussetW = depthM - 0.03;
    const gusShape = new THREE.Shape();
    gusShape.moveTo(0, 0);
    gusShape.lineTo(gussetW, 0);
    gusShape.lineTo(0, 0.54);
    gusShape.closePath();
    const gusGeo = new THREE.ExtrudeGeometry(gusShape, { depth: t1, bevelEnabled: false });
    gusGeo.rotateY(-Math.PI / 2);
    const gusL = new THREE.Mesh(gusGeo, matFrame);
    gusL.position.set(-backW / 2 + 0.04, t1, zBackdropFront);
    const gusR = new THREE.Mesh(gusGeo, matFrame);
    gusR.position.set(backW / 2 - 0.028, t1, zBackdropFront);

    // Matte black rear curtain behind 370Ã—240mm window
    const curtainGeo = new THREE.PlaneGeometry(0.39, 0.25);
    const curtainMesh = new THREE.Mesh(curtainGeo, matCurtain);
    curtainMesh.position.set(0, 0.96, zRear - 0.04);

    grpRearFrame.add(stileL, stileR, battenTop, battenBot, gusL, gusR, curtainMesh);
    disposables.push(stileGeo, battenGeo, gusGeo, curtainGeo);
    root.add(grpRearFrame);

    // 4. Twin 400mm 3-Picket Gate Wings w/ Dark Vertical Strap Hinges, Black Knobs & Corner Silver Bolt
    const grpGates = new THREE.Group();
    const gateDepth = depthM - 2 * t1 - 0.024;
    const postGeo = new THREE.BoxGeometry(0.036, 0.392, 0.036);
    const railGeo = new THREE.BoxGeometry(0.018, 0.036, gateDepth);
    const strapHingeGeo = new THREE.BoxGeometry(0.018, 0.068, 0.008);
    const knobGeo = new THREE.SphereGeometry(0.02, 16, 16);

    const pw = (gateDepth - 0.012) / 3;
    const makePicketGeo = (hMm: number) => {
      const h = hMm / 1000;
      const sh = new THREE.Shape();
      sh.moveTo(-pw / 2, 0);
      sh.lineTo(pw / 2, 0);
      sh.lineTo(pw / 2, h - 0.036);
      sh.quadraticCurveTo(pw * 0.24, h - 0.006, 0, h);
      sh.quadraticCurveTo(-pw * 0.24, h - 0.006, -pw / 2, h - 0.036);
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002 });
      g.rotateY(Math.PI / 2);
      return g;
    };
    const picketSideGeo = makePicketGeo(382);
    const picketMidGeo = makePicketGeo(400);

    const buildGateWing = (side: -1 | 1) => {
      const wg = new THREE.Group();
      const xPost = side === -1 ? -0.482 : 0.482;

      const post = new THREE.Mesh(postGeo, matTrim);
      post.position.set(xPost, 0.196, depthM / 2 - 0.018);
      post.castShadow = true;
      wg.add(post);

      // 2 Dark Vertical Strap Hinges visible on front post face matching client photo
      [0.105, 0.295].forEach((hy) => {
        const hg = new THREE.Mesh(strapHingeGeo, matDarkMetal);
        hg.position.set(xPost, hy, depthM / 2 + 0.002);
        wg.add(hg);
        addBolt(wg, xPost, hy + 0.018, depthM / 2 + 0.006, 0.35);
        addBolt(wg, xPost, hy - 0.018, depthM / 2 + 0.006, 0.35);
      });

      const leaf = new THREE.Group();
      leaf.position.set(xPost, t1, depthM / 2 - 0.024);
      // Angled back gently along plinth edge
      leaf.rotation.y = side === -1 ? -0.18 : 0.18;

      const rBot = new THREE.Mesh(railGeo, matTrim);
      rBot.position.set(0, 0.028, -gateDepth / 2);
      leaf.add(rBot);

      for (let i = 0; i < 3; i++) {
        const pk = new THREE.Mesh(i === 1 ? picketMidGeo : picketSideGeo, matGate);
        const cz = -(pw / 2 + 0.003 + i * (pw + 0.004));
        pk.position.set(-0.009, 0, cz);
        pk.castShadow = true;
        leaf.add(pk);
      }

      // Black knobs both sides + 1 lower silver corner bolt
      const kOut = new THREE.Mesh(knobGeo, matDarkMetal);
      kOut.position.set(side * 0.022, 0.215, -gateDepth * 0.5);
      const kIn = new THREE.Mesh(knobGeo, matDarkMetal);
      kIn.position.set(-side * 0.022, 0.215, -gateDepth * 0.5);
      leaf.add(kOut, kIn);
      addBolt(leaf, side * 0.012, 0.036, -0.026, 0.72);
      addBolt(leaf, -side * 0.012, 0.036, -0.026, 0.72);

      wg.add(leaf);
      return wg;
    };

    grpGates.add(buildGateWing(-1), buildGateWing(1));
    disposables.push(postGeo, railGeo, strapHingeGeo, knobGeo, picketSideGeo, picketMidGeo);
    root.add(grpGates);

    // 5. 9-Tier Beehive Dome (4 Upper Arched Crown Coils + 5 Horizontal Side Flanking Coil Pairs)
    const grpHive = new THREE.Group();

    const addCurvedCoil = (xHalf: number, yEnd: number, yMid: number, radius: number, zCenter: number) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-xHalf, yEnd, zCenter),
        new THREE.Vector3(-xHalf * 0.52, (yEnd + yMid * 2) / 3, zCenter + 0.008),
        new THREE.Vector3(0, yMid, zCenter + 0.014),
        new THREE.Vector3(xHalf * 0.52, (yEnd + yMid * 2) / 3, zCenter + 0.008),
        new THREE.Vector3(xHalf, yEnd, zCenter),
      ]);
      const tubeGeo = new THREE.TubeGeometry(curve, 28, radius, 14, false);
      const mesh = new THREE.Mesh(tubeGeo, matHive);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      grpHive.add(mesh);

      const capGeo = new THREE.SphereGeometry(radius, 12, 12);
      const cL = new THREE.Mesh(capGeo, matHive);
      cL.position.set(-xHalf, yEnd, zCenter);
      const cR = new THREE.Mesh(capGeo, matHive);
      cR.position.set(xHalf, yEnd, zCenter);
      grpHive.add(cL, cR);
      disposables.push(tubeGeo, capGeo);
    };

    // 4 Upper arched crown coils tucked cleanly beneath BEE GARDEN arch
    addCurvedCoil(0.105, 1.345, 1.372, 0.029, zBackdropFront + 0.014);
    addCurvedCoil(0.172, 1.292, 1.326, 0.030, zBackdropFront + 0.016);
    addCurvedCoil(0.232, 1.236, 1.278, 0.031, zBackdropFront + 0.017);
    addCurvedCoil(0.278, 1.178, 1.224, 0.031, zBackdropFront + 0.018);

    // 5 Horizontal flanking side coil pairs wrapping around wooden window reveal
    [1.12, 1.062, 1.004, 0.946, 0.886].forEach((ySide, idx) => {
      const len = 0.072 - Math.abs(idx - 1.5) * 0.004;
      const sideGeo = new THREE.CapsuleGeometry(0.029, len, 8, 14);
      sideGeo.rotateZ(Math.PI / 2);
      const lMesh = new THREE.Mesh(sideGeo, matHive);
      lMesh.position.set(-0.246, ySide, zBackdropFront + 0.016);
      lMesh.castShadow = true;
      const rMesh = new THREE.Mesh(sideGeo, matHive);
      rMesh.position.set(0.246, ySide, zBackdropFront + 0.016);
      rMesh.castShadow = true;
      grpHive.add(lMesh, rMesh);
      disposables.push(sideGeo);
    });

    // Window Arch Reveal Frame (P-06) + 7 Silver Dome Bolts
    const revealShape = new THREE.Shape();
    revealShape.moveTo(-0.213, 0.84);
    revealShape.lineTo(-0.213, 0.895);
    revealShape.absarc(0, 0.895, 0.213, Math.PI, 0, true);
    revealShape.lineTo(0.213, 0.84);
    revealShape.closePath();
    const revealHole = new THREE.Path();
    revealHole.moveTo(-0.185, 0.84);
    revealHole.lineTo(-0.185, 0.895);
    revealHole.absarc(0, 0.895, 0.185, Math.PI, 0, true);
    revealHole.lineTo(0.185, 0.84);
    revealHole.closePath();
    revealShape.holes.push(revealHole);
    const revealGeo = new THREE.ExtrudeGeometry(revealShape, { depth: 0.046, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, curveSegments: 32 });
    const revealMesh = new THREE.Mesh(revealGeo, matTrim);
    revealMesh.position.set(0, 0, zBackdropFront);
    revealMesh.castShadow = true;
    grpHive.add(revealMesh);
    disposables.push(revealGeo);

    [180, 145, 115, 90, 65, 35, 0].forEach((deg) => {
      const rad = (deg * Math.PI) / 180;
      addBolt(grpHive, Math.cos(rad) * 0.199, 0.895 + Math.sin(rad) * 0.199, zBackdropFront + 0.05, 0.8);
    });

    // Straight Clean Sill Bar (P-03) + 2 Silver Bolts + Twin Corbels (P-04)
    const sillGeo = new THREE.BoxGeometry(0.46, 0.028, 0.095);
    const sillMesh = new THREE.Mesh(sillGeo, matTrim);
    sillMesh.position.set(0, 0.826, zBackdropFront + 0.046);
    sillMesh.castShadow = true;
    grpHive.add(sillMesh);
    addBolt(grpHive, -0.152, 0.826, zBackdropFront + 0.094, 0.92);
    addBolt(grpHive, 0.152, 0.826, zBackdropFront + 0.094, 0.92);

    const corbGeo = new THREE.BoxGeometry(0.032, 0.108, 0.072);
    const corbL = new THREE.Mesh(corbGeo, matTrim);
    corbL.position.set(-0.152, 0.758, zBackdropFront + 0.036);
    const corbR = new THREE.Mesh(corbGeo, matTrim);
    corbR.position.set(0.152, 0.758, zBackdropFront + 0.036);
    grpHive.add(corbL, corbR);
    disposables.push(sillGeo, corbGeo);
    root.add(grpHive);

    // 6. Clean Curved "BEE GARDEN" Arch Signboard (P-07, NO Bee Kind plaque, NO corner bees, 4 silver corner bolts)
    const grpSignage = new THREE.Group();
    const archShape = new THREE.Shape();
    archShape.absarc(0, 1.155, 0.64, 0.84, Math.PI - 0.84, false);
    archShape.absarc(0, 1.155, 0.495, Math.PI - 0.84, 0.84, true);
    archShape.closePath();

    const archGeo = new THREE.ExtrudeGeometry(archShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      curveSegments: 36,
    });
    const sUv = archGeo.attributes.uv;
    const sPos = archGeo.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      sUv.setXY(i, (sPos.getX(i) + 0.43) / 0.86, (sPos.getY(i) - 1.45) / 0.35);
    }
    const archMesh = new THREE.Mesh(archGeo, [matSign, matSignEdge]);
    archMesh.position.set(0, 0, zBackdropFront + 0.018);
    archMesh.castShadow = true;
    grpSignage.add(archMesh);

    // 4 Visible Silver Corner Bolts
    [
      [-0.388, 1.608],
      [-0.335, 1.545],
      [0.388, 1.608],
      [0.335, 1.545],
    ].forEach(([bx, by]) => {
      addBolt(grpSignage, bx, by, zBackdropFront + 0.036, 1.05);
    });
    disposables.push(archGeo);
    root.add(grpSignage);

    // 7. Left Structural Props: Hollow Bark Log Tunnel (P-18) + "Stop Smell and Notice" Stump Sign (P-19)
    const grpProps = new THREE.Group();

    // P-18 Hollow Log Tunnel (open-ended thick bark tube angled gently forward)
    const logGroup = new THREE.Group();
    const logOuterGeo = new THREE.CylinderGeometry(0.105, 0.105, 0.21, 28, 1, true);
    const logInnerGeo = new THREE.CylinderGeometry(0.082, 0.082, 0.21, 28, 1, true);
    const logRimGeo = new THREE.RingGeometry(0.082, 0.105, 28);

    const logOuter = new THREE.Mesh(logOuterGeo, matBark);
    logOuter.castShadow = true;
    const logInner = new THREE.Mesh(logInnerGeo, matStumpInner);
    const rimFront = new THREE.Mesh(logRimGeo, matBark);
    rimFront.rotation.x = -Math.PI / 2;
    rimFront.position.y = 0.105;
    const rimBack = new THREE.Mesh(logRimGeo, matBark);
    rimBack.rotation.x = Math.PI / 2;
    rimBack.position.y = -0.105;
    logGroup.add(logOuter, logInner, rimFront, rimBack);
    logGroup.rotation.x = Math.PI / 2;
    logGroup.rotation.z = -0.35;
    logGroup.position.set(-0.18, t1 + 0.135, zBackdropFront + 0.08);
    grpProps.add(logGroup);

    // P-19 Upright Oval Tree-Stump Sign ("Stop Smell and Notice")
    const stumpGeo = new THREE.CylinderGeometry(0.098, 0.104, 0.02, 28);
    stumpGeo.rotateX(Math.PI / 2);
    stumpGeo.scale(1.0, 1.32, 1.0);
    const stumpMesh = new THREE.Mesh(stumpGeo, [matBark, matStumpSignFace, matStumpSignFace]);
    stumpMesh.position.set(-0.305, t1 + 0.145, depthM / 2 - 0.072);
    stumpMesh.rotation.y = 0.14;
    stumpMesh.castShadow = true;
    grpProps.add(stumpMesh);

    disposables.push(logOuterGeo, logInnerGeo, logRimGeo, stumpGeo);
    root.add(grpProps);

    // 8. Positioning-Only Dressing Markers (Client explicitly asked NOT to model minor stones/flowers/bugs, just position them!)
    const grpZones = new THREE.Group();
    const zoneLineMat = new THREE.LineBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0.5 });
    const discMat = new THREE.MeshBasicMaterial({ color: 0x78716c, transparent: true, opacity: 0.22, side: THREE.DoubleSide });
    const floraRingMat = new THREE.MeshBasicMaterial({ color: 0xd97706, transparent: true, opacity: 0.16, side: THREE.DoubleSide });
    const brushRingMat = new THREE.MeshBasicMaterial({ color: 0xdc2626, transparent: true, opacity: 0.14, side: THREE.DoubleSide });

    const makeRing = (r: number, x: number, y: number, z: number, mat: THREE.Material, flatOnFloor = false) => {
      const rg = new THREE.RingGeometry(r * 0.86, r, 32);
      const rm = new THREE.Mesh(rg, mat);
      if (flatOnFloor) rm.rotation.x = -Math.PI / 2;
      rm.position.set(x, y, z);
      grpZones.add(rm);
      disposables.push(rg);
    };

    // Upper L & R Sunflower Positioning Discs
    makeRing(0.115, -0.37, 1.235, zBackdropFront + 0.015, floraRingMat);
    makeRing(0.115, 0.37, 1.235, zBackdropFront + 0.015, floraRingMat);

    // Top L & R Red Bottlebrush & Fern Mounting Zones
    makeRing(0.11, -0.42, 1.59, zBackdropFront + 0.015, brushRingMat);
    makeRing(0.11, 0.42, 1.59, zBackdropFront + 0.015, brushRingMat);

    // Mid L & R Cosmos/Daisy Zone Rings
    makeRing(0.12, -0.38, 0.84, zBackdropFront + 0.015, floraRingMat);
    makeRing(0.12, 0.38, 0.84, zBackdropFront + 0.015, floraRingMat);

    // 4 Flat Stepping Disc Positioning Rings down the center walkway on P-01 plinth
    [-0.08, -0.01, 0.06, 0.125].forEach((dz) => {
      makeRing(0.058, 0.035, t1 + 0.004, zBackdropFront + 0.11 + dz, discMat, true);
    });

    disposables.push(zoneLineMat, discMat, floraRingMat, brushRingMat);
    root.add(grpZones);

    // 9. Overall 1000 Ã— 1800 Ã— depthM Bounding Envelope Wireframe
    const bboxGeo = new THREE.BoxGeometry(1.0, 1.8, depthM);
    const bboxEdges = new THREE.EdgesGeometry(bboxGeo);
    const bboxMat = new THREE.LineBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0.45 });
    const bboxLines = new THREE.LineSegments(bboxEdges, bboxMat);
    bboxLines.position.set(0, 0.9, 0);
    bboxLines.visible = false;
    root.add(bboxLines);
    disposables.push(bboxGeo, bboxEdges, bboxMat);

    // 10. Dedicated group for user-imported .glb / .gltf models
    const glbGroup = new THREE.Group();
    scene.add(glbGroup);
    glbGroupRef.current = glbGroup;

    // Automatically load the Bee Garden model on startup.
    fetch('/models/bee%20garden.glb')
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Failed to load Bee Garden model: ${response.status}`);
        }
        return response.blob();
      })
      .then((blob) => {
        const file = new File([blob], 'bee garden.glb', {
          type: 'model/gltf-binary',
        });
        loadGlbFile(file);
      })
      .catch((error) => {
        console.error('Bee Garden GLB loading error:', error);
        setGlbError('Unable to load the Bee Garden model. Check the model file.');
      });

    

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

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
        const now = performance.now();
        const delta = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        const st = stateRef.current;

        const diffExp = Math.abs(st.explodeTarget - st.explodeCurrent);
        if (diffExp > 0.001) {
          st.explodeCurrent = THREE.MathUtils.damp(st.explodeCurrent, st.explodeTarget, 7, delta);
          renderDirty = true;
        } else {
          st.explodeCurrent = st.explodeTarget;
        }

        const e = st.explodeCurrent;
        grpRearFrame.position.z = -0.32 * e;
        grpBase.position.y = -0.14 * e;
        grpGates.position.z = 0.24 * e;
        grpHive.position.z = 0.22 * e;
        grpSignage.position.z = 0.36 * e;
        grpProps.position.z = 0.42 * e;
        grpZones.position.z = 0.48 * e;

        root.visible = !st.hideBooth;
        matBackdrop.opacity = st.xray ? 0.28 : 1.0;
        matBackdrop.depthWrite = !st.xray;
        grpZones.visible = st.showZones;
        bboxLines.visible = st.showBbox;

        if (st.camAnimating) {
          camera.position.lerp(_targetCamPos, 1 - Math.exp(-8 * delta));
          controls.target.lerp(_targetCtrl, 1 - Math.exp(-8 * delta));
          if (camera.position.distanceTo(_targetCamPos) < 0.01 && controls.target.distanceTo(_targetCtrl) < 0.01) {
            camera.position.copy(_targetCamPos);
            controls.target.copy(_targetCtrl);
            st.camAnimating = false;
          } else {
            renderDirty = true;
          }
        }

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

    applyPresetRef.current = (p: CameraPreset) => {
      stateRef.current.preset = p;
      stateRef.current.camAnimating = true;
      _targetCtrl.set(0, 0.9, 0.05);
      if (p === 'hero') _targetCamPos.set(0.54, 1.02, 2.65);
      else if (p === 'front') _targetCamPos.set(0, 0.92, 2.65);
      else if (p === 'side') _targetCamPos.set(2.5, 0.95, 0.1);
      else if (p === 'rear') _targetCamPos.set(-0.85, 1.05, -2.55);
      else if (p === 'top') {
        _targetCtrl.set(0, 0.2, 0);
        _targetCamPos.set(0, 3.1, 0.45);
      }
      requestRender();
    };

    controls.addEventListener('start', () => {
      stateRef.current.camAnimating = false;
    });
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
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      if (glbObjectRef.current) {
        disposeObject3D(glbObjectRef.current);
        glbObjectRef.current = null;
      }
      glbGroupRef.current = null;
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [config]);

  const selectPreset = (p: CameraPreset) => {
    setPreset(p);
    applyPresetRef.current?.(p);
  };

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
        <div className="text-xs font-semibold text-slate-900">3D Exact Structural Model</div>
        <div className="text-xs font-mono-tech text-slate-600 mt-0.5">
          1000 Ã— 1800 Ã— {config.depthMm} mm Â· 680mm Backdrop Â· 9-Tier Hive Â· Log &amp; Stump Sign
        </div>
      </div>

      {/* Imported GLB Transform Panel (Right Overlay) */}
      {(glbName || glbError || glbLoading) && (
        <div className="absolute top-4 right-4 z-20 w-[264px] bg-white/95 border border-slate-300 rounded-lg shadow-lg p-3.5 space-y-3 text-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-mono-tech text-blue-700 font-semibold">IMPORTED GLB MODEL</div>
              <div className="font-semibold text-slate-900 truncate mt-0.5">
                {glbLoading ? 'Loading modelâ€¦' : glbName || 'Upload Error'}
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
                  onClick={() => setHideBooth(false)}
                  className={`py-1 rounded text-[11px] font-medium transition-colors ${!hideBooth ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
                >
                  Overlay in Booth
                </button>
                <button
                  type="button"
                  onClick={() => setHideBooth(true)}
                  className={`py-1 rounded text-[11px] font-medium transition-colors ${hideBooth ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
                >
                  Solo GLB Only
                </button>
              </div>

              <div className="space-y-2 font-mono-tech text-[11px] text-slate-700">
                <label className="block">
                  <div className="flex justify-between mb-0.5">
                    <span>Scale</span>
                    <span>{glbScale.toFixed(2)}Ã—</span>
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
                    <span>{glbRotY}Â°</span>
                  </div>
                  <input type="range" min={-180} max={180} step={5} value={glbRotY} onChange={(e) => setGlbRotY(Number(e.target.value))} className="w-full accent-blue-600" />
                </label>
              </div>

              <button
                type="button"
                onClick={() => {
                  setGlbScale(1);
                  setGlbPosX(0);
                  setGlbPosY(0);
                  setGlbPosZ(0.08);
                  setGlbRotY(0);
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Transform
              </button>
            </>
          )}
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-900/80 text-white text-sm">
          WebGL context lost â€” restoring 3D CAD viewport...
        </div>
      )}

      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 w-[min(1040px,95vw)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((o) => !o)}
          className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-900 text-white text-xs font-medium rounded-t-md border border-b-0 border-slate-700 hover:bg-slate-800 transition-colors"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          {dockOpen ? 'Hide Controls' : 'Show Controls'}
        </button>

        {dockOpen && (
          <div className="w-full bg-white border border-slate-300 rounded-lg shadow-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-[195px]">
              <span className="text-xs font-medium text-slate-700 whitespace-nowrap">Exploded</span>
              <input
                type="range"
                min={0}
                max={100}
                value={explodePct}
                onChange={(e) => setExplodePct(Number(e.target.value))}
                className="w-24 accent-blue-600 cursor-pointer"
              />
              <span className="text-xs font-mono-tech text-blue-700 w-9 text-right">{explodePct}%</span>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              {(
                [
                  ['hero', '3/4'],
                  ['front', 'Front'],
                  ['side', 'Side'],
                  ['rear', 'Rear'],
                  ['top', 'Plan'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => selectPreset(id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    preset === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-blue-700 bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                Import GLB
              </button>
              <button
                type="button"
                onClick={() => setXrayFraming((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                  xrayFraming ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                X-Ray
              </button>
              <button
                type="button"
                onClick={() => setShowZones((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                  showZones ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                Zones
              </button>
              <button
                type="button"
                onClick={() => setShowBbox((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                  showBbox ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <BoxIcon className="w-3.5 h-3.5" />
                Envelope
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};


