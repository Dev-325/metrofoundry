import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCcw, MousePointerClick, ZoomIn, ZoomOut, Sparkles } from 'lucide-react';
import { AGENT_META, type AgentId, type AgentLiveStatus, type RunPhase } from '../types';

interface VoxelWarRoomProps {
  agents: Record<AgentId, AgentLiveStatus>;
  phase: RunPhase;
  selectedAgent: AgentId | null;
  onSelectAgent: (id: AgentId | null) => void;
  killFlashKey: number;
  activeMetros: string[];
}

const AGENT_IDS: AgentId[] = ['vex', 'arjun', 'rohan'];

function createPixelTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFaceTexture(agentId: AgentId): THREE.CanvasTexture {
  return createPixelTexture(16, (ctx) => {
    // Skin base
    const skin = agentId === 'vex' ? '#f2c4a0' : agentId === 'arjun' ? '#d9a074' : '#c98e63';
    ctx.fillStyle = skin;
    ctx.fillRect(0, 0, 16, 16);

    // Subtle cheek pixel shade
    ctx.fillStyle = agentId === 'vex' ? '#e89d86' : '#b87b55';
    ctx.fillRect(2, 10, 2, 1);
    ctx.fillRect(12, 10, 2, 1);

    // Hair / forehead
    const hair = agentId === 'vex' ? '#1e1b4b' : agentId === 'arjun' ? '#111827' : '#29170f';
    ctx.fillStyle = hair;
    ctx.fillRect(0, 0, 16, 4);
    ctx.fillRect(0, 4, 2, 2);
    ctx.fillRect(14, 4, 2, 2);
    if (agentId === 'vex') {
      // Magenta streak!
      ctx.fillStyle = '#ff4d7d';
      ctx.fillRect(4, 1, 4, 2);
    }

    // Eyes
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3, 6, 3, 2);
    ctx.fillRect(10, 6, 3, 2);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(4, 6, 2, 2);
    ctx.fillRect(11, 6, 2, 2);

    // Arjun square glasses!
    if (agentId === 'arjun') {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(2, 5, 5, 1);
      ctx.fillRect(2, 8, 5, 1);
      ctx.fillRect(2, 5, 1, 4);
      ctx.fillRect(6, 5, 1, 4);
      ctx.fillRect(7, 6, 2, 1);
      ctx.fillRect(9, 5, 5, 1);
      ctx.fillRect(9, 8, 5, 1);
      ctx.fillRect(9, 5, 1, 4);
      ctx.fillRect(13, 5, 1, 4);
    }

    // Mouth / smile
    ctx.fillStyle = agentId === 'rohan' ? '#451a03' : '#7c2d12';
    if (agentId === 'vex') {
      ctx.fillRect(6, 11, 4, 1);
      ctx.fillRect(5, 10, 1, 1);
      ctx.fillRect(10, 10, 1, 1);
    } else if (agentId === 'arjun') {
      ctx.fillRect(6, 11, 4, 1);
    } else {
      ctx.fillRect(5, 11, 6, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(6, 11, 4, 1);
    }

    // Rohan slight stubble
    if (agentId === 'rohan') {
      ctx.fillStyle = 'rgba(41, 23, 15, 0.45)';
      ctx.fillRect(3, 13, 10, 2);
      ctx.fillRect(2, 12, 2, 1);
      ctx.fillRect(12, 12, 2, 1);
    }
  });
}

function makeTorsoTexture(agentId: AgentId): THREE.CanvasTexture {
  return createPixelTexture(16, (ctx) => {
    if (agentId === 'vex') {
      // Vibrant coral/magenta hoodie with cyan drawstrings
      ctx.fillStyle = '#e11d60';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#ff4d7d';
      ctx.fillRect(2, 2, 12, 10);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(6, 2, 1, 6);
      ctx.fillRect(9, 2, 1, 6);
      ctx.fillStyle = '#be123c';
      ctx.fillRect(3, 11, 10, 3);
    } else if (agentId === 'arjun') {
      // Crisp emerald/navy BCG blazer + white shirt + emerald pixel tie
      ctx.fillStyle = '#0f2933';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(5, 0, 6, 9);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(7, 1, 2, 10);
      ctx.fillStyle = '#1e3a4c';
      ctx.fillRect(3, 1, 2, 14);
      ctx.fillRect(11, 1, 2, 14);
      // Pocket square
      ctx.fillStyle = '#34d399';
      ctx.fillRect(11, 5, 2, 1);
    } else {
      // Warm amber/gold jacket + dark tee
      ctx.fillStyle = '#b45309';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, 0, 5, 16);
      ctx.fillRect(11, 0, 5, 16);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(5, 0, 6, 16);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(4, 2, 1, 13);
      ctx.fillRect(11, 2, 1, 13);
      // Gold ₹ badge
      ctx.fillRect(2, 4, 2, 2);
    }
  });
}

function makeRupeeSpriteTexture(): THREE.CanvasTexture {
  return createPixelTexture(16, (ctx) => {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(1, 1, 14, 14);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = '#451a03';
    // Simple pixel ₹ glyph
    ctx.fillRect(4, 4, 8, 1);
    ctx.fillRect(4, 6, 8, 1);
    ctx.fillRect(7, 4, 2, 4);
    ctx.fillRect(5, 8, 3, 1);
    ctx.fillRect(6, 9, 2, 1);
    ctx.fillRect(7, 10, 2, 1);
    ctx.fillRect(8, 11, 2, 1);
  });
}

function makeCheckSpriteTexture(): THREE.CanvasTexture {
  return createPixelTexture(16, (ctx) => {
    ctx.fillStyle = '#065f46';
    ctx.fillRect(1, 1, 14, 14);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3, 8, 2, 2);
    ctx.fillRect(5, 10, 2, 2);
    ctx.fillRect(7, 8, 2, 2);
    ctx.fillRect(9, 6, 2, 2);
    ctx.fillRect(11, 4, 2, 2);
  });
}

function makeExclamationSpriteTexture(): THREE.CanvasTexture {
  return createPixelTexture(16, (ctx) => {
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(1, 1, 14, 14);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(7, 3, 2, 6);
    ctx.fillRect(7, 11, 2, 2);
  });
}

function makeMetroBoardTexture(activeMetros: string[]): THREE.CanvasTexture {
  return createPixelTexture(64, (ctx) => {
    // Dark slate board
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 64, 64);
    // Subtle grid
    ctx.fillStyle = '#1e293b';
    for (let x = 0; x < 64; x += 8) ctx.fillRect(x, 0, 1, 64);
    for (let y = 0; y < 64; y += 8) ctx.fillRect(0, y, 64, 1);

    // Header label bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(4, 3, 56, 7);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(6, 5, 18, 3);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(27, 5, 12, 3);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(42, 5, 16, 3);

    // Stylized blocky India map silhouette
    ctx.fillStyle = '#1e3a5f';
    const rows: [number, number, number][] = [
      [13, 25, 9],
      [15, 23, 12],
      [17, 22, 14],
      [19, 20, 16],
      [21, 17, 22],
      [23, 14, 29],
      [25, 13, 35],
      [27, 14, 37],
      [29, 15, 34],
      [31, 17, 25],
      [33, 18, 22],
      [35, 19, 20],
      [37, 20, 18],
      [39, 21, 16],
      [41, 22, 14],
      [43, 23, 11],
      [45, 24, 9],
      [47, 25, 7],
      [49, 26, 5],
      [51, 27, 3],
      [53, 28, 2],
    ];
    for (const [y, x, w] of rows) {
      ctx.fillRect(x, y, w, 2);
    }

    // Highlight border pixels
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(24, 13, 10, 1);

    // 8 Tier-1 Metro beacon dots
    const pins: { name: string; x: number; y: number; color: string }[] = [
      { name: 'Delhi NCR', x: 26, y: 20, color: '#ff4d7d' },
      { name: 'Ahmedabad', x: 17, y: 29, color: '#38bdf8' },
      { name: 'Kolkata', x: 40, y: 31, color: '#f59e0b' },
      { name: 'Mumbai', x: 19, y: 36, color: '#ff4d7d' },
      { name: 'Pune', x: 22, y: 38, color: '#a855f7' },
      { name: 'Hyderabad', x: 27, y: 40, color: '#10b981' },
      { name: 'Bengaluru', x: 25, y: 46, color: '#10b981' },
      { name: 'Chennai', x: 30, y: 47, color: '#f59e0b' },
    ];
    const activeSet = new Set(activeMetros);
    for (const p of pins) {
      const lit = activeSet.size === 0 || activeSet.has(p.name);
      if (lit) {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - 1, p.y - 1, 3, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(p.x, p.y, 1, 1);
      } else {
        ctx.fillStyle = '#475569';
        ctx.fillRect(p.x, p.y, 2, 2);
      }
    }

    // Bottom legend bars
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(6, 57, 14, 2);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(24, 57, 16, 2);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(44, 57, 14, 2);
  });
}

interface CharacterRig {
  id: AgentId;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  spotlight: THREE.Mesh;
  globeGroup: THREE.Group;
  checkIcon: THREE.Mesh;
  alertIcon: THREE.Mesh;
  anchorLocal: THREE.Vector3;
  baseRotationY: number;
  basePos: THREE.Vector3;
}

export const VoxelWarRoom: React.FC<VoxelWarRoomProps> = ({
  agents,
  phase,
  selectedAgent,
  onSelectAgent,
  killFlashKey,
  activeMetros,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const bubbleRefs = useRef<Record<AgentId, HTMLDivElement | null>>({
    vex: null,
    arjun: null,
    rohan: null,
  });

  const agentsRef = useRef(agents);
  const phaseRef = useRef(phase);
  const selectedRef = useRef(selectedAgent);
  agentsRef.current = agents;
  phaseRef.current = phase;
  selectedRef.current = selectedAgent;

  const zoomRef = useRef(1);
  const targetZoomRef = useRef(1);
  const parallaxRef = useRef({ x: 0, y: 0 });
  const metroMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const [showFlash, setShowFlash] = useState(false);

  // Red flash when Kill Switch triggers
  useEffect(() => {
    if (killFlashKey > 0) {
      setShowFlash(true);
      const t = setTimeout(() => setShowFlash(false), 780);
      return () => clearTimeout(t);
    }
  }, [killFlashKey]);

  // Refresh India metro board pins when user toggles metro focus
  useEffect(() => {
    if (metroMatRef.current) {
      const oldMap = metroMatRef.current.map;
      metroMatRef.current.map = makeMetroBoardTexture(activeMetros);
      metroMatRef.current.needsUpdate = true;
      oldMap?.dispose();
    }
  }, [activeMetros]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090e19');
    scene.fog = new THREE.Fog('#090e19', 26, 48);

    const width = container.clientWidth || 760;
    const height = container.clientHeight || 560;
    const aspect = width / height;
    const frustum = 12.6;

    const camera = new THREE.OrthographicCamera(
      (-frustum * aspect) / 2,
      (frustum * aspect) / 2,
      frustum / 2,
      -frustum / 2,
      0.1,
      100
    );
    const baseCamPos = new THREE.Vector3(14.5, 12.6, 14.5);
    camera.position.copy(baseCamPos);
    camera.lookAt(0, 1.15, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Lighting — Monument Valley warm key + cool midnight fill
    const hemiLight = new THREE.HemisphereLight('#c7d9ff', '#1e293b', 0.92);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff1dc', 1.45);
    keyLight.position.set(11, 18, 9);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -10;
    keyLight.shadow.camera.right = 10;
    keyLight.shadow.camera.top = 10;
    keyLight.shadow.camera.bottom = -10;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38bdf8', 0.45);
    rimLight.position.set(-10, 8, -10);
    scene.add(rimLight);

    const killLight = new THREE.PointLight('#ef4444', 0, 18);
    killLight.position.set(0, 5.5, 0);
    scene.add(killLight);

    // Accent desk point lights
    const vexLight = new THREE.PointLight('#ff4d7d', 0.85, 6);
    vexLight.position.set(-2.9, 2.2, 0.2);
    scene.add(vexLight);
    const arjunLight = new THREE.PointLight('#10b981', 0.75, 6);
    arjunLight.position.set(0, 2.4, -2.5);
    scene.add(arjunLight);
    const rohanLight = new THREE.PointLight('#f59e0b', 0.8, 6);
    rohanLight.position.set(2.9, 2.2, 0.2);
    scene.add(rohanLight);

    // Shared helpers
    const addBox = (
      parent: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      color: string | number,
      x: number,
      y: number,
      z: number,
      opts: { cast?: boolean; receive?: boolean; rough?: number; metal?: number; emissive?: string; emissiveIntensity?: number } = {}
    ) => {
      const geo = new THREE.BoxGeometry(w, h, d);
      const mat = new THREE.MeshStandardMaterial({
        color,
        roughness: opts.rough ?? 0.78,
        metalness: opts.metal ?? 0.08,
        emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
        emissiveIntensity: opts.emissiveIntensity ?? 0,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = opts.cast ?? true;
      mesh.receiveShadow = opts.receive ?? true;
      parent.add(mesh);
      return mesh;
    };

    // World root
    const world = new THREE.Group();
    scene.add(world);

    // --- 1. Floating Diorama Slab (Checkered stone/slate tiles) ---
    const cols = 11;
    const rows = 10;
    const tileSize = 1;
    const floorGroup = new THREE.Group();
    world.add(floorGroup);

    for (let ix = 0; ix < cols; ix++) {
      for (let iz = 0; iz < rows; iz++) {
        const isDark = (ix + iz) % 2 === 0;
        const x = ix - cols / 2 + 0.5;
        const z = iz - rows / 2 + 0.5;
        const color = isDark ? '#253147' : '#313f59';
        addBox(floorGroup, tileSize * 0.99, 0.25, tileSize * 0.99, color, x, -0.125, z, {
          cast: false,
          receive: true,
          rough: 0.85,
        });
      }
    }

    // Thick basalt cutaway foundation under slab
    addBox(floorGroup, cols + 0.16, 0.85, rows + 0.16, '#141c2c', 0, -0.66, 0, {
      cast: true,
      receive: true,
      rough: 0.95,
    });
    // Bottom rim trim
    addBox(floorGroup, cols + 0.24, 0.14, rows + 0.24, '#0ea5e9', 0, -1.08, 0, {
      cast: false,
      emissive: '#0ea5e9',
      emissiveIntensity: 0.55,
    });
    addBox(floorGroup, cols + 0.08, 0.22, rows + 0.08, '#0b101d', 0, -1.24, 0, { cast: false });

    // Subtle wooden carpet border around strategy area
    addBox(world, 6.9, 0.04, 5.4, '#1b263b', 0, 0.02, -0.25, { cast: false, receive: true, rough: 0.9 });
    addBox(world, 6.5, 0.05, 5.0, '#1e2c44', 0, 0.025, -0.25, { cast: false, receive: true, rough: 0.9 });

    // --- 2. Isometric Cutaway Back Walls ---
    const wallHeight = 4.6;
    // Back wall (-Z)
    addBox(world, cols + 0.1, wallHeight, 0.4, '#1a2438', 0, wallHeight / 2, -rows / 2 - 0.15, {
      cast: true,
      receive: true,
    });
    addBox(world, cols + 0.2, 0.2, 0.5, '#334155', 0, wallHeight + 0.08, -rows / 2 - 0.15);
    // Side wall (-X)
    addBox(world, 0.4, wallHeight, rows + 0.2, '#162033', -cols / 2 - 0.15, wallHeight / 2, -0.05, {
      cast: true,
      receive: true,
    });
    addBox(world, 0.5, 0.2, rows + 0.3, '#334155', -cols / 2 - 0.15, wallHeight + 0.08, -0.05);

    // Baseboard trim
    addBox(world, cols, 0.28, 0.08, '#0f172a', 0, 0.14, -rows / 2 + 0.08, { cast: false });
    addBox(world, 0.08, 0.28, rows, '#0f172a', -cols / 2 + 0.08, 0.14, 0, { cast: false });

    // Glowing ceiling accent bar on back wall
    addBox(world, 7.6, 0.1, 0.1, '#38bdf8', 0.4, 4.15, -rows / 2 + 0.1, {
      cast: false,
      emissive: '#38bdf8',
      emissiveIntensity: 0.9,
    });

    // --- 3. India 8-Metro Map Board on Back Wall ---
    const boardGroup = new THREE.Group();
    boardGroup.position.set(0.35, 2.55, -rows / 2 + 0.12);
    world.add(boardGroup);
    addBox(boardGroup, 3.6, 2.55, 0.14, '#0f172a', 0, 0, 0);
    const metroTex = makeMetroBoardTexture(activeMetros);
    const metroMat = new THREE.MeshBasicMaterial({ map: metroTex });
    metroMatRef.current = metroMat;
    const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.25, 2.25), metroMat);
    screenPlane.position.set(0, 0, 0.08);
    boardGroup.add(screenPlane);

    // Corner indicator beacons on frame
    addBox(boardGroup, 0.18, 0.18, 0.18, '#ff4d7d', -1.7, 1.18, 0.04, { emissive: '#ff4d7d', emissiveIntensity: 0.9 });
    addBox(boardGroup, 0.18, 0.18, 0.18, '#10b981', 1.7, 1.18, 0.04, { emissive: '#10b981', emissiveIntensity: 0.9 });
    addBox(boardGroup, 0.18, 0.18, 0.18, '#f59e0b', -1.7, -1.18, 0.04, { emissive: '#f59e0b', emissiveIntensity: 0.9 });

    // Window pane with warm sunset city glow on back-right wall
    addBox(world, 2.2, 1.9, 0.12, '#0f172a', 3.9, 2.65, -rows / 2 + 0.1);
    const winGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 1.6),
      new THREE.MeshBasicMaterial({ color: '#1e3a5f' })
    );
    winGlow.position.set(3.9, 2.65, -rows / 2 + 0.17);
    world.add(winGlow);
    addBox(world, 1.9, 0.12, 0.14, '#1e293b', 3.9, 2.65, -rows / 2 + 0.14);
    addBox(world, 0.1, 1.6, 0.14, '#1e293b', 3.9, 2.65, -rows / 2 + 0.14);

    // --- 4. Server Rack with Blinking LEDs on Left Wall ---
    const rack = new THREE.Group();
    rack.position.set(-cols / 2 + 0.65, 0, -2.5);
    world.add(rack);
    addBox(rack, 1.0, 2.8, 1.1, '#0f172a', 0, 1.4, 0);
    addBox(rack, 0.06, 2.5, 0.92, '#1e293b', 0.51, 1.4, 0);
    const serverLeds: THREE.Mesh[] = [];
    const ledColors = ['#10b981', '#22d3ee', '#f59e0b', '#ff4d7d'];
    for (let i = 0; i < 6; i++) {
      addBox(rack, 0.08, 0.24, 0.8, '#0b1120', 0.53, 0.55 + i * 0.36, 0);
      for (let j = 0; j < 2; j++) {
        const c = ledColors[(i + j) % ledColors.length];
        const led = addBox(rack, 0.09, 0.08, 0.08, c, 0.55, 0.55 + i * 0.36, -0.22 + j * 0.18, {
          cast: false,
          emissive: c,
          emissiveIntensity: 1.2,
        });
        serverLeds.push(led);
      }
    }

    // Bookshelf / Credenza on Left Wall
    const shelf = new THREE.Group();
    shelf.position.set(-cols / 2 + 0.55, 0, 1.3);
    world.add(shelf);
    addBox(shelf, 0.75, 2.0, 2.2, '#5c3d28', 0, 1.0, 0);
    addBox(shelf, 0.78, 0.08, 2.24, '#7c5337', 0, 2.0, 0);
    const bookColors = ['#ff4d7d', '#38bdf8', '#10b981', '#f59e0b', '#a855f7'];
    for (let b = 0; b < 5; b++) {
      addBox(shelf, 0.36, 0.34, 0.18, bookColors[b], 0.1, 2.2, -0.6 + b * 0.22);
    }
    // Coffee mug on shelf
    addBox(shelf, 0.2, 0.22, 0.2, '#f8fafc', 0.1, 2.14, 0.75);

    // --- 5. Potted Voxel Plants (Corners) ---
    const addPlant = (px: number, pz: number, scale = 1) => {
      const p = new THREE.Group();
      p.position.set(px, 0, pz);
      p.scale.setScalar(scale);
      world.add(p);
      addBox(p, 0.75, 0.65, 0.75, '#b45309', 0, 0.325, 0);
      addBox(p, 0.85, 0.16, 0.85, '#c26019', 0, 0.68, 0);
      addBox(p, 0.65, 0.1, 0.65, '#3b2416', 0, 0.74, 0);
      addBox(p, 0.16, 0.6, 0.16, '#5c3a21', 0, 1.0, 0);
      addBox(p, 0.85, 0.7, 0.85, '#15803d', 0, 1.45, 0);
      addBox(p, 0.65, 0.55, 0.65, '#22c55e', 0.15, 1.75, -0.1);
      addBox(p, 0.45, 0.4, 0.45, '#4ade80', -0.15, 1.85, 0.15);
    };
    addPlant(-4.3, -3.9, 1.05);
    addPlant(4.6, -3.9, 0.92);
    addPlant(4.7, 3.8, 0.82);

    // --- 6. Central Wooden & Frosted-Glass Strategy Table ---
    const table = new THREE.Group();
    table.position.set(0, 0, -0.25);
    world.add(table);
    // Chunky wooden legs
    addBox(table, 0.28, 0.88, 0.28, '#4a3121', -1.85, 0.44, -0.95);
    addBox(table, 0.28, 0.88, 0.28, '#4a3121', 1.85, 0.44, -0.95);
    addBox(table, 0.28, 0.88, 0.28, '#4a3121', -1.85, 0.44, 0.95);
    addBox(table, 0.28, 0.88, 0.28, '#4a3121', 1.85, 0.44, 0.95);
    // Wood frame top
    addBox(table, 4.3, 0.16, 2.45, '#7c5337', 0, 0.94, 0);
    // Frosted glowing center glass inlay
    addBox(table, 3.4, 0.08, 1.65, '#38bdf8', 0, 1.03, 0, {
      rough: 0.25,
      metal: 0.2,
      emissive: '#0284c7',
      emissiveIntensity: 0.35,
    });
    // Tiny laptops & coffee mugs on table
    const addLaptop = (lx: number, lz: number, ry: number, screenColor: string) => {
      const lp = new THREE.Group();
      lp.position.set(lx, 1.08, lz);
      lp.rotation.y = ry;
      table.add(lp);
      addBox(lp, 0.56, 0.05, 0.4, '#cbd5e1', 0, 0.025, 0);
      const lid = addBox(lp, 0.56, 0.38, 0.04, '#1e293b', 0, 0.21, -0.18);
      lid.rotation.x = -0.25;
      const scr = addBox(lp, 0.46, 0.28, 0.045, screenColor, 0, 0.21, -0.175, {
        cast: false,
        emissive: screenColor,
        emissiveIntensity: 0.75,
      });
      scr.rotation.x = -0.25;
    };
    addLaptop(-1.55, 0.0, Math.PI / 2, '#ff4d7d');
    addLaptop(0, -0.78, 0, '#10b981');
    addLaptop(1.55, 0.0, -Math.PI / 2, '#f59e0b');

    // Coffee mugs
    addBox(table, 0.16, 0.18, 0.16, '#f8fafc', -1.2, 1.15, 0.55);
    addBox(table, 0.16, 0.18, 0.16, '#fde68a', 1.15, 1.15, -0.58);
    // Tiny glowing war-room centerpiece hologram prism
    const centerHolo = addBox(table, 0.48, 0.48, 0.48, '#38bdf8', 0, 1.55, 0, {
      cast: false,
      emissive: '#0ea5e9',
      emissiveIntensity: 0.9,
      rough: 0.15,
    });
    centerHolo.rotation.set(Math.PI / 4, Math.PI / 4, 0);

    // --- 7. Unique Desk Holograms per Agent ---
    // VEX: Glowing cyan holographic trend chart (rising voxel bars)
    const vexHolo = new THREE.Group();
    vexHolo.position.set(-2.0, 1.25, -0.9);
    world.add(vexHolo);
    const barHeights = [0.22, 0.36, 0.3, 0.52, 0.68];
    const vexBars: THREE.Mesh[] = [];
    barHeights.forEach((bh, i) => {
      const b = addBox(vexHolo, 0.11, bh, 0.11, '#22d3ee', -0.28 + i * 0.14, bh / 2, 0, {
        cast: false,
        emissive: '#06b6d4',
        emissiveIntensity: 0.95,
      });
      vexBars.push(b);
    });

    // ARJUN: Floating 2x2 matrix cube above desk
    const arjunMatrix = new THREE.Group();
    arjunMatrix.position.set(1.0, 1.75, -1.65);
    world.add(arjunMatrix);
    addBox(arjunMatrix, 0.22, 0.22, 0.22, '#10b981', -0.13, 0.13, 0, { cast: false, emissive: '#10b981', emissiveIntensity: 0.7 });
    addBox(arjunMatrix, 0.22, 0.22, 0.22, '#34d399', 0.13, 0.13, 0, { cast: false, emissive: '#059669', emissiveIntensity: 0.55 });
    addBox(arjunMatrix, 0.22, 0.22, 0.22, '#0ea5e9', -0.13, -0.13, 0, { cast: false, emissive: '#0284c7', emissiveIntensity: 0.55 });
    addBox(arjunMatrix, 0.22, 0.22, 0.22, '#64748b', 0.13, -0.13, 0, { cast: false, emissive: '#475569', emissiveIntensity: 0.35 });

    // ROHAN: Floating golden Rupee voxel icon above desk
    const rohanIcon = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.42, 0.12),
      new THREE.MeshBasicMaterial({ map: makeRupeeSpriteTexture() })
    );
    rohanIcon.position.set(2.0, 1.85, 0.85);
    world.add(rohanIcon);

    // --- 8. CEO Command Chair (Front of Diorama) ---
    const ceoChair = new THREE.Group();
    ceoChair.position.set(0, 0, 2.75);
    world.add(ceoChair);
    addBox(ceoChair, 0.78, 0.14, 0.78, '#1e293b', 0, 0.14, 0);
    addBox(ceoChair, 0.22, 0.45, 0.22, '#334155', 0, 0.4, 0);
    addBox(ceoChair, 0.92, 0.2, 0.92, '#0f172a', 0, 0.68, 0);
    addBox(ceoChair, 0.94, 0.08, 0.94, '#fbbf24', 0, 0.77, 0, { emissive: '#d97706', emissiveIntensity: 0.3 });
    // High back facing table
    addBox(ceoChair, 0.92, 1.25, 0.2, '#0f172a', 0, 1.38, 0.38);
    addBox(ceoChair, 0.98, 0.12, 0.22, '#fbbf24', 0, 2.02, 0.38, { emissive: '#f59e0b', emissiveIntensity: 0.55 });
    // Armrests
    addBox(ceoChair, 0.14, 0.36, 0.76, '#1e293b', -0.48, 0.95, 0);
    addBox(ceoChair, 0.14, 0.36, 0.76, '#1e293b', 0.48, 0.95, 0);
    // Tiny floating golden crown emblem
    const ceoCrown = new THREE.Group();
    ceoCrown.position.set(0, 2.55, 0.25);
    ceoChair.add(ceoCrown);
    addBox(ceoCrown, 0.46, 0.14, 0.22, '#fbbf24', 0, 0, 0, { cast: false, emissive: '#f59e0b', emissiveIntensity: 0.7 });
    addBox(ceoCrown, 0.12, 0.16, 0.12, '#fde047', -0.17, 0.12, 0, { cast: false, emissive: '#facc15', emissiveIntensity: 0.8 });
    addBox(ceoCrown, 0.12, 0.22, 0.12, '#fde047', 0, 0.16, 0, { cast: false, emissive: '#facc15', emissiveIntensity: 0.8 });
    addBox(ceoCrown, 0.12, 0.16, 0.12, '#fde047', 0.17, 0.12, 0, { cast: false, emissive: '#facc15', emissiveIntensity: 0.8 });

    // --- 9. Build the 3 Articulated Minecraft-Style Characters ---
    const checkTex = makeCheckSpriteTexture();
    const alertTex = makeExclamationSpriteTexture();
    const rigs: Record<AgentId, CharacterRig> = {} as Record<AgentId, CharacterRig>;
    const clickTargets: THREE.Object3D[] = [];

    const placements: Record<AgentId, { x: number; z: number; rotY: number; sleeve: string; pants: string }> = {
      vex: { x: -2.95, z: -0.25, rotY: Math.PI / 2, sleeve: '#ff4d7d', pants: '#1e293b' },
      arjun: { x: 0, z: -2.35, rotY: 0, sleeve: '#0f2933', pants: '#0f172a' },
      rohan: { x: 2.95, z: -0.25, rotY: -Math.PI / 2, sleeve: '#f59e0b', pants: '#1e293b' },
    };

    for (const id of AGENT_IDS) {
      const cfg = placements[id];
      const meta = AGENT_META[id];
      const root = new THREE.Group();
      root.position.set(cfg.x, 0, cfg.z);
      root.rotation.y = cfg.rotY;
      root.userData.agentId = id;
      world.add(root);

      // Spotlight glow ring under chair
      const spotlight = new THREE.Mesh(
        new THREE.RingGeometry(0.68, 0.92, 24),
        new THREE.MeshBasicMaterial({
          color: meta.hex,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
        })
      );
      spotlight.rotation.x = -Math.PI / 2;
      spotlight.position.y = 0.06;
      root.add(spotlight);

      // Chair base
      addBox(root, 0.72, 0.14, 0.72, '#1e293b', 0, 0.45, -0.05);
      addBox(root, 0.18, 0.4, 0.18, '#334155', 0, 0.2, -0.05);
      addBox(root, 0.72, 0.85, 0.14, meta.hex, 0, 0.95, -0.36);

      // Body pivot
      const bodyPivot = new THREE.Group();
      bodyPivot.position.set(0, 0.52, 0);
      root.add(bodyPivot);

      // Legs
      addBox(bodyPivot, 0.3, 0.48, 0.3, cfg.pants, -0.17, 0.04, 0.24);
      addBox(bodyPivot, 0.3, 0.48, 0.3, cfg.pants, 0.17, 0.04, 0.24);

      // Torso with procedural pixel shirt/jacket texture
      const torsoMatSide = new THREE.MeshStandardMaterial({ color: cfg.sleeve, roughness: 0.75 });
      const torsoMatFront = new THREE.MeshStandardMaterial({ map: makeTorsoTexture(id), roughness: 0.7 });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.86, 0.44), [
        torsoMatSide,
        torsoMatSide,
        torsoMatSide,
        torsoMatSide,
        torsoMatFront,
        torsoMatSide,
      ]);
      torso.position.set(0, 0.58, 0);
      torso.castShadow = true;
      torso.receiveShadow = true;
      bodyPivot.add(torso);

      // Arms (pivoted at shoulders)
      const leftArm = new THREE.Group();
      leftArm.position.set(-0.52, 0.92, 0);
      addBox(leftArm, 0.26, 0.68, 0.26, cfg.sleeve, 0, -0.26, 0.12);
      addBox(leftArm, 0.24, 0.2, 0.24, '#e0ac84', 0, -0.62, 0.16);
      bodyPivot.add(leftArm);

      const rightArm = new THREE.Group();
      rightArm.position.set(0.52, 0.92, 0);
      addBox(rightArm, 0.26, 0.68, 0.26, cfg.sleeve, 0, -0.26, 0.12);
      addBox(rightArm, 0.24, 0.2, 0.24, '#e0ac84', 0, -0.62, 0.16);
      bodyPivot.add(rightArm);

      // Head pivot with procedural pixel face texture
      const headPivot = new THREE.Group();
      headPivot.position.set(0, 1.02, 0);
      bodyPivot.add(headPivot);

      const hairColor = id === 'vex' ? '#1e1b4b' : id === 'arjun' ? '#111827' : '#29170f';
      const headSide = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.72 });
      const headFace = new THREE.MeshStandardMaterial({ map: makeFaceTexture(id), roughness: 0.65 });
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.78), [
        headSide,
        headSide,
        headSide,
        headSide,
        headFace,
        headSide,
      ]);
      head.position.set(0, 0.42, 0);
      head.castShadow = true;
      headPivot.add(head);

      // Accessories: VEX chunky headphones, ROHAN pixel headset
      if (id === 'vex') {
        addBox(headPivot, 0.92, 0.14, 0.22, '#22d3ee', 0, 0.82, 0, { emissive: '#06b6d4', emissiveIntensity: 0.35 });
        addBox(headPivot, 0.16, 0.36, 0.34, '#0f172a', -0.45, 0.46, 0);
        addBox(headPivot, 0.16, 0.36, 0.34, '#0f172a', 0.45, 0.46, 0);
        addBox(headPivot, 0.18, 0.18, 0.18, '#22d3ee', -0.46, 0.46, 0, { emissive: '#22d3ee', emissiveIntensity: 0.75 });
        addBox(headPivot, 0.18, 0.18, 0.18, '#22d3ee', 0.46, 0.46, 0, { emissive: '#22d3ee', emissiveIntensity: 0.75 });
      } else if (id === 'rohan') {
        addBox(headPivot, 0.12, 0.28, 0.24, '#f59e0b', 0.43, 0.44, 0.04, { emissive: '#d97706', emissiveIntensity: 0.4 });
        addBox(headPivot, 0.32, 0.06, 0.06, '#0f172a', 0.3, 0.32, 0.36);
        addBox(headPivot, 0.1, 0.1, 0.1, '#22c55e', 0.14, 0.32, 0.4, { emissive: '#22c55e', emissiveIntensity: 0.8 });
      }

      // Floating Research Globe + Magnifying Glass (visible when researching)
      const globeGroup = new THREE.Group();
      globeGroup.position.set(0, 2.75, 0);
      globeGroup.visible = false;
      addBox(globeGroup, 0.46, 0.46, 0.46, '#0ea5e9', 0, 0, 0, { cast: false, emissive: '#38bdf8', emissiveIntensity: 0.65 });
      addBox(globeGroup, 0.5, 0.18, 0.2, '#10b981', 0, 0.06, 0, { cast: false, emissive: '#10b981', emissiveIntensity: 0.55 });
      addBox(globeGroup, 0.1, 0.3, 0.1, '#fde047', 0.38, -0.22, 0.15, { cast: false });
      root.add(globeGroup);

      // Floating Approval Checkmark / Revision Alert
      const checkIcon = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.55, 0.12),
        new THREE.MeshBasicMaterial({ map: checkTex })
      );
      checkIcon.position.set(0, 2.95, 0);
      checkIcon.visible = false;
      root.add(checkIcon);

      const alertIcon = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.55, 0.12),
        new THREE.MeshBasicMaterial({ map: alertTex })
      );
      alertIcon.position.set(0, 2.95, 0);
      alertIcon.visible = false;
      root.add(alertIcon);

      // Tag all meshes for click raycasting
      root.traverse((obj) => {
        obj.userData.agentId = id;
      });
      clickTargets.push(root);

      rigs[id] = {
        id,
        root,
        bodyPivot,
        headPivot,
        leftArm,
        rightArm,
        spotlight,
        globeGroup,
        checkIcon,
        alertIcon,
        anchorLocal: new THREE.Vector3(0, 3.05, 0),
        baseRotationY: cfg.rotY,
        basePos: new THREE.Vector3(cfg.x, 0, cfg.z),
      };
    }

    // --- Raycasting (click to select agent) ---
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      parallaxRef.current = { x: nx, y: ny };

      pointer.set(nx, ny);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickTargets, true);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const handlePointerLeave = () => {
      parallaxRef.current = { x: 0, y: 0 };
    };

    const handleClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -(((e.clientY - rect.top) / rect.height) * 2 - 1)
      );
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickTargets, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData.agentId) obj = obj.parent;
        const clickedId = obj?.userData?.agentId as AgentId | undefined;
        if (clickedId) {
          onSelectAgent(selectedRef.current === clickedId ? null : clickedId);
        }
      }
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const next = targetZoomRef.current + (e.deltaY < 0 ? 0.1 : -0.1);
      targetZoomRef.current = Math.max(0.68, Math.min(1.68, next));
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);
    renderer.domElement.addEventListener('click', handleClick);
    renderer.domElement.addEventListener('wheel', handleWheel, { passive: false });

    let resizeRaf = 0;
    const resizeObserver = new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        const w = container.clientWidth || 760;
        const h = container.clientHeight || 560;
        const a = w / h;
        camera.left = (-frustum * a) / 2;
        camera.right = (frustum * a) / 2;
        camera.top = frustum / 2;
        camera.bottom = -frustum / 2;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
    });
    resizeObserver.observe(container);

    // --- Animation Loop ---
    const clock = new THREE.Clock();
    const projVec = new THREE.Vector3();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const isKilledPhase = phaseRef.current === 'stopped_by_ceo';

      // Smooth zoom + subtle parallax
      zoomRef.current += (targetZoomRef.current - zoomRef.current) * 0.1;
      camera.zoom = zoomRef.current;
      camera.updateProjectionMatrix();

      const targetCamX = baseCamPos.x + parallaxRef.current.x * 1.1;
      const targetCamY = baseCamPos.y + parallaxRef.current.y * 0.65;
      const targetCamZ = baseCamPos.z - parallaxRef.current.x * 0.7;
      camera.position.x += (targetCamX - camera.position.x) * 0.06;
      camera.position.y += (targetCamY - camera.position.y) * 0.06;
      camera.position.z += (targetCamZ - camera.position.z) * 0.06;
      camera.lookAt(0, 1.15, 0);

      // Ambient props
      centerHolo.rotation.y = t * 0.8;
      centerHolo.position.y = 1.52 + Math.sin(t * 2.2) * 0.08;
      arjunMatrix.rotation.y = t * 0.75;
      arjunMatrix.position.y = 1.78 + Math.sin(t * 1.8) * 0.09;
      rohanIcon.rotation.y = t * 1.15;
      rohanIcon.position.y = 1.82 + Math.cos(t * 2.1) * 0.09;
      ceoCrown.position.y = 2.55 + Math.sin(t * 1.7) * 0.07;
      ceoCrown.rotation.y = Math.sin(t * 0.9) * 0.25;

      vexBars.forEach((b, i) => {
        const s = 0.75 + 0.35 * Math.sin(t * 3 + i * 0.9);
        b.scale.y = s;
      });

      serverLeds.forEach((led, idx) => {
        const mat = led.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = Math.sin(t * 4.5 + idx * 1.3) > 0.2 ? 1.5 : 0.2;
      });

      // Red dimmed lights on Kill Switch
      killLight.intensity += ((isKilledPhase ? 4.5 : 0) - killLight.intensity) * 0.1;
      keyLight.intensity += ((isKilledPhase ? 0.52 : 1.45) - keyLight.intensity) * 0.08;

      // Animate each voxel agent
      const rectW = renderer.domElement.clientWidth;
      const rectH = renderer.domElement.clientHeight;

      for (const id of AGENT_IDS) {
        const rig = rigs[id];
        const info = agentsRef.current[id];
        const st = info.state;
        const isSelected = selectedRef.current === id;

        // Reset defaults
        rig.globeGroup.visible = st === 'researching';
        rig.checkIcon.visible = st === 'approved';
        rig.alertIcon.visible = st === 'needs_revision';

        const spotMat = rig.spotlight.material as THREE.MeshBasicMaterial;

        if (st === 'killed') {
          rig.bodyPivot.position.y = 0.44;
          rig.bodyPivot.rotation.x = 0.32;
          rig.headPivot.rotation.x = 0.45;
          rig.headPivot.rotation.y = 0;
          rig.leftArm.rotation.x = -0.3;
          rig.rightArm.rotation.x = -0.3;
          spotMat.opacity = 0.55;
          spotMat.color.set('#ef4444');
        } else if (st === 'researching') {
          rig.bodyPivot.position.y = 0.52 + Math.sin(t * 4.5) * 0.03;
          rig.bodyPivot.rotation.x = 0.14;
          rig.headPivot.rotation.x = 0.18;
          rig.headPivot.rotation.y = Math.sin(t * 2.8) * 0.2;
          rig.leftArm.rotation.x = -0.85 + Math.sin(t * 14) * 0.16;
          rig.rightArm.rotation.x = -0.85 + Math.cos(t * 14) * 0.16;
          rig.globeGroup.rotation.y = t * 2.6;
          rig.globeGroup.position.y = 2.82 + Math.sin(t * 4) * 0.08;
          spotMat.opacity = isSelected ? 0.85 : 0.45;
          spotMat.color.set('#38bdf8');
        } else if (st === 'speaking' || st === 'debating') {
          const bounce = Math.abs(Math.sin(t * 8.5));
          rig.bodyPivot.position.y = 0.52 + bounce * 0.12;
          rig.bodyPivot.rotation.x = st === 'debating' ? 0.2 : 0.1;
          rig.headPivot.rotation.x = Math.sin(t * 10) * 0.14;
          rig.headPivot.rotation.y = Math.sin(t * 4.5) * 0.16;
          rig.leftArm.rotation.x = -0.6 + Math.sin(t * 11) * 0.45;
          rig.rightArm.rotation.x = -0.6 - Math.sin(t * 11) * 0.45;
          spotMat.opacity = 0.65 + Math.sin(t * 8) * 0.22;
          spotMat.color.set(AGENT_META[id].hex);
        } else if (st === 'approved') {
          const jump = Math.max(0, Math.sin(t * 5.2)) * 0.28;
          rig.bodyPivot.position.y = 0.52 + jump;
          rig.bodyPivot.rotation.x = 0;
          rig.headPivot.rotation.x = -0.1;
          rig.headPivot.rotation.y = Math.sin(t * 2) * 0.15;
          rig.leftArm.rotation.x = -2.2 + Math.sin(t * 6) * 0.2;
          rig.rightArm.rotation.x = -2.2 - Math.sin(t * 6) * 0.2;
          rig.checkIcon.position.y = 3.0 + Math.sin(t * 4) * 0.1;
          rig.checkIcon.lookAt(camera.position);
          spotMat.opacity = 0.68;
          spotMat.color.set('#10b981');
        } else if (st === 'needs_revision') {
          rig.bodyPivot.position.y = 0.52;
          rig.bodyPivot.rotation.x = 0.08;
          rig.headPivot.rotation.x = 0.05;
          rig.headPivot.rotation.y = Math.sin(t * 10) * 0.25;
          rig.leftArm.rotation.x = -0.4;
          rig.rightArm.rotation.x = -1.2;
          rig.alertIcon.position.y = 3.0 + Math.sin(t * 6) * 0.1;
          rig.alertIcon.lookAt(camera.position);
          spotMat.opacity = 0.65;
          spotMat.color.set('#ef4444');
        } else {
          // Idle gentle breathing
          const off = id === 'vex' ? 0 : id === 'arjun' ? 2.1 : 4.2;
          rig.bodyPivot.position.y = 0.52 + Math.sin(t * 2.1 + off) * 0.035;
          rig.bodyPivot.rotation.x = 0;
          rig.headPivot.rotation.x = Math.sin(t * 1.4 + off) * 0.05;
          rig.headPivot.rotation.y = Math.sin(t * 0.9 + off) * 0.18;
          rig.leftArm.rotation.x = -0.35;
          rig.rightArm.rotation.x = -0.35;
          spotMat.opacity = isSelected ? 0.85 : 0.24;
          spotMat.color.set(AGENT_META[id].hex);
        }

        // Project 3D anchor to 2D screen coords for speech bubble overlay
        const bubbleEl = bubbleRefs.current[id];
        if (bubbleEl) {
          projVec.copy(rig.anchorLocal);
          rig.root.localToWorld(projVec);
          projVec.project(camera);
          const sx = (projVec.x * 0.5 + 0.5) * rectW;
          const sy = (-projVec.y * 0.5 + 0.5) * rectH;
          bubbleEl.style.left = `${sx}px`;
          bubbleEl.style.top = `${sy}px`;
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(resizeRaf);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      renderer.domElement.removeEventListener('click', handleClick);
      renderer.domElement.removeEventListener('wheel', handleWheel);
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleResetView = () => {
    targetZoomRef.current = 1;
    parallaxRef.current = { x: 0, y: 0 };
  };

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-slate-800/90 bg-[#090e19]">
      {/* Subtle radial glow backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(56,189,248,0.11), rgba(15,23,42,0) 58%)',
        }}
      />

      {/* Three.js Canvas Mount */}
      <div ref={containerRef} className="h-full w-full" />

      {/* Kill Switch Red Alert Flash */}
      {showFlash && (
        <div className="kill-flash pointer-events-none absolute inset-0 bg-red-600/70" />
      )}

      {/* 3D->2D Projected Comic Speech Bubbles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {AGENT_IDS.map((id) => {
          const meta = AGENT_META[id];
          const live = agents[id];
          const isSelected = selectedAgent === id;
          const isActiveBubble =
            live.state === 'researching' ||
            live.state === 'speaking' ||
            live.state === 'debating' ||
            live.state === 'approved' ||
            live.state === 'needs_revision' ||
            live.state === 'killed';

          return (
            <div
              key={id}
              ref={(el) => {
                bubbleRefs.current[id] = el;
              }}
              className="absolute -translate-x-1/2 -translate-y-full transition-opacity duration-200"
              style={{
                willChange: 'left, top',
                zIndex: isActiveBubble ? 25 : isSelected ? 20 : 10,
              }}
            >
              {/* Speech Bubble Card */}
              <div
                className={`flex flex-col items-center ${isActiveBubble ? 'speech-bubble-anim' : ''}`}
              >
                {isActiveBubble ? (
                  <div
                    className={`max-w-[185px] rounded-lg border-2 px-2.5 py-1.5 shadow-voxel backdrop-blur-sm ${
                      live.state === 'killed'
                        ? 'border-red-400 bg-red-950/95 text-red-100'
                        : live.state === 'approved'
                          ? 'border-emerald-400 bg-slate-900/95 text-emerald-200'
                          : live.state === 'needs_revision'
                            ? 'border-amber-400 bg-slate-900/95 text-amber-200'
                            : 'bg-slate-900/95 text-slate-100'
                    }`}
                    style={
                      live.state !== 'killed' && live.state !== 'approved' && live.state !== 'needs_revision'
                        ? { borderColor: meta.hex }
                        : undefined
                    }
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="font-pixel text-[10px] font-bold tracking-wide"
                        style={{
                          color: live.state === 'killed' ? '#fca5a5' : meta.hex,
                        }}
                      >
                        {meta.name}
                      </span>
                      <span className="rounded bg-slate-800 px-1 py-0.5 text-[10px] font-bold leading-none text-white">
                        {live.blipText}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] font-medium leading-tight text-slate-200">
                      {live.punchline}
                    </p>
                  </div>
                ) : (
                  <div
                    className={`flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-bold backdrop-blur-sm ${
                      isSelected
                        ? 'border-white bg-slate-900/95 text-white shadow-voxel-sm'
                        : 'border-slate-700/80 bg-slate-900/80 text-slate-200'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-sm"
                      style={{ backgroundColor: meta.hex }}
                    />
                    <span className="font-pixel tracking-wide">{meta.name}</span>
                  </div>
                )}

                {/* Pointer Triangle */}
                <div
                  className="h-0 w-0 border-x-[5px] border-t-[6px] border-x-transparent"
                  style={{
                    borderTopColor:
                      live.state === 'killed'
                        ? '#f87171'
                        : isActiveBubble
                          ? meta.hex
                          : 'rgba(15,23,42,0.85)',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Top-Left Scene Badge */}
      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-950/75 px-2.5 py-1 text-[11px] font-medium text-slate-300 backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 text-sky-400" />
          <span className="font-pixel text-[10px] tracking-wider text-sky-300">ISOMETRIC WAR ROOM</span>
          <span className="text-slate-600">•</span>
          <span>India 8-Metro Hub</span>
        </div>
        {phase === 'stopped_by_ceo' && (
          <div className="rounded-lg border border-red-500/80 bg-red-950/90 px-2.5 py-1 font-pixel text-[10px] font-bold text-red-200 shadow-voxel-red">
            [HALTED BY CEO]
          </div>
        )}
      </div>

      {/* Bottom Camera Controls & Click Hint */}
      <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          {AGENT_IDS.map((id) => {
            const meta = AGENT_META[id];
            const active = selectedAgent === id;
            return (
              <button
                key={id}
                onClick={() => onSelectAgent(active ? null : id)}
                className={`voxel-btn flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md transition ${
                  active
                    ? 'border-white bg-slate-800/95 text-white shadow-voxel-sm'
                    : 'border-slate-700/70 bg-slate-950/75 text-slate-300 hover:border-slate-500'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: meta.hex }} />
                <span className="font-pixel text-[10px]">{meta.name}</span>
                <span className="hidden text-[10px] text-slate-400 sm:inline">{meta.shortRole.split('•')[0].trim()}</span>
              </button>
            );
          })}
          {selectedAgent && (
            <button
              onClick={() => onSelectAgent(null)}
              className="rounded-lg border border-slate-700/80 bg-slate-900/90 px-2 py-1 text-[10px] text-slate-300 hover:text-white"
            >
              Clear filter
            </button>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <div className="hidden items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/70 px-2 py-1 text-[10px] text-slate-400 backdrop-blur-sm xl:flex">
            <MousePointerClick className="h-3 w-3" /> Click agent to filter
          </div>
          <button
            onClick={() => (targetZoomRef.current = Math.min(1.68, targetZoomRef.current + 0.15))}
            title="Zoom in"
            className="voxel-btn rounded-lg border border-slate-700/80 bg-slate-950/80 p-1.5 text-slate-300 hover:border-slate-500 hover:text-white"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => (targetZoomRef.current = Math.max(0.68, targetZoomRef.current - 0.15))}
            title="Zoom out"
            className="voxel-btn rounded-lg border border-slate-700/80 bg-slate-950/80 p-1.5 text-slate-300 hover:border-slate-500 hover:text-white"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={handleResetView}
            title="Reset isometric view"
            className="voxel-btn flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-950/80 px-2 py-1.5 text-[10px] font-semibold text-slate-300 hover:border-slate-500 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
};
