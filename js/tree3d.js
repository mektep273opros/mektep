/**
 * 3D ЖАҢА ЖЫЛДЫҚ ШЫРША МОДУЛІ (Three.js 0.169.0)
 * -----------------------------------------------
 * Смартфондарға (60 FPS, қызып кетпейтін) оңтайландырылған интерактивті 3D-сахна:
 * - UnrealBloomPass / EffectComposer ЖОҚ — жеңіл THREE.Sprite glow қолданылады
 * - Ортақ геометриялар мен текстуралар
 * - 360° алтын қима спиралімен орналасқан шыны шарлар (Noto Serif қазақша инициалдар)
 * - CSS2DRenderer + скалярлық көбейтінді (dot product) арқылы тек алдыңғы жазуларды көрсету
 * - 1.45× көрінбейтін хитбокс және саусақпен айналдыру кезіндегі жалған басудан қорғаныс
 * - visibilitychange және модалды терезе ашық кезде рендерді автоматты кідірту
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createNoopController() {
  return {
    isFallback: true,
    setSelectedIds() {},
    applyFilter() {},
    focusTeacher() {},
    setTotalVoters() {},
    setPaused() {},
    pulseTeacher() {},
    dispose() {},
  };
}

/**
 * Процедуралық радиалды жарық (glow) текстурасы — барлық шамдар мен ореолдарға ортақ.
 */
function createGlowTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 254, 245, 1.0)');
  grad.addColorStop(0.18, 'rgba(255, 232, 168, 0.85)');
  grad.addColorStop(0.45, 'rgba(255, 206, 102, 0.28)');
  grad.addColorStop(0.75, 'rgba(255, 190, 72, 0.06)');
  grad.addColorStop(1.0, 'rgba(255, 180, 60, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Жұмсақ дөңгелек қар түйірі текстурасы (THREE.Points).
 */
function createSnowTexture(size = 64) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.45, 'rgba(226, 240, 255, 0.55)');
  grad.addColorStop(1, 'rgba(220, 236, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Ұстаздың инициалдары мен аязды өрнегі бар шар текстурасы (Noto Serif).
 * UV ортасы u = 0.25 (+Z бағытына сәйкес), сондықтан шар сыртқа қаратылғанда
 * инициалдар әрқашан тікелей қолданушыға қарап тұрады.
 */
function createBaubleTexture(initials, cat) {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Шардың бай санат градиенті
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, cat.colorLight);
  bg.addColorStop(0.28, cat.colorMain);
  bg.addColorStop(0.82, cat.colorDark);
  bg.addColorStop(1, '#091118');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Аязды-алтын нәзік белдік пен геометриялық өрнек
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 238, 196, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.24);
  ctx.lineTo(w, h * 0.24);
  ctx.moveTo(0, h * 0.76);
  ctx.lineTo(w, h * 0.76);
  ctx.stroke();

  ctx.setLineDash([4, 9]);
  ctx.strokeStyle = 'rgba(255, 245, 220, 0.26)';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.29);
  ctx.lineTo(w, h * 0.29);
  ctx.moveTo(0, h * 0.71);
  ctx.lineTo(w, h * 0.71);
  ctx.stroke();
  ctx.restore();

  // Инициалдарды u = 0.25 (x = 128) және u = 0.75 (x = 384) нүктелеріне саламыз
  const drawMedallion = (cx) => {
    ctx.save();
    // Нәзік шеңбер медальон
    ctx.beginPath();
    ctx.arc(cx, h / 2, 54, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(6, 14, 24, 0.24)';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = 'rgba(255, 230, 170, 0.52)';
    ctx.stroke();

    // Қосымша аязды нүктелер
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 63, h / 2 + Math.sin(a) * 63, 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 244, 214, 0.42)';
      ctx.fill();
    }

    // Инициалдар (Noto Serif, қазақша Ә, І, Ң, Ғ, Ү, Ұ, Қ, Ө, Һ)
    ctx.font = '700 44px "Noto Serif", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#fff6de';
    ctx.fillText(initials, cx, h / 2 + 2);
    ctx.restore();
  };

  drawMedallion(w * 0.5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = true;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Детерминистикалық псевдо-кездейсоқ сан (шырша пішіні әрқашан бірдей әдемі болуы үшін).
 */
function seededNoise(seed) {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Көпқабатты Low-Poly шырша ярусын салу (төбесі тегіс емес, қылқанды жиегімен + қыраумен).
 */
function buildPineTier({ radius, height, radialSegs, heightSegs, baseHex, topHex, seed }) {
  const geo = new THREE.ConeGeometry(radius, height, radialSegs, heightSegs, false);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cBottom = new THREE.Color(baseHex);
  const cTop = new THREE.Color(topHex);
  const cFrost = new THREE.Color('#c8e1f5');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const dist = Math.hypot(x, z);
    const normY = (y + height / 2) / height; // 0 төмен, 1 жоғары

    if (dist > 0.05) {
      const angle = Math.atan2(z, x);
      // Төменгі шеткі бұтақтарға жұмсақ табиғи толқын мен ауытқу
      const lobe = Math.sin(angle * Math.floor(radialSegs / 2) + seed) * 0.09;
      const jitter = (seededNoise(seed + i * 1.7) - 0.5) * 0.14;
      const scale = 1 + (lobe + jitter) * (1 - normY * 0.65);
      x *= scale;
      z *= scale;
      if (normY < 0.25) {
        y -= (lobe * 0.45 + seededNoise(seed + i * 3.1) * 0.12) * (1 - normY);
      }
      pos.setXYZ(i, x, y, z);
    }

    tmp.copy(cBottom).lerp(cTop, normY);
    // Төменгі сыртқы ұштарында нәзік қарлы қырау
    if (normY < 0.22 && dist > radius * 0.72) {
      const frostAmt = 0.28 + seededNoise(seed + i * 5.3) * 0.22;
      tmp.lerp(cFrost, frostAmt);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.86,
    metalness: 0.04,
  });

  return new THREE.Mesh(geo, mat);
}

/**
 * Көпқырлы 3D алтын жұлдыз геометриясы.
 */
function buildStarMesh(glowTexture) {
  const group = new THREE.Group();

  const shape = new THREE.Shape();
  const points = 5;
  const outerR = 0.46;
  const innerR = 0.2;
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  geo.center();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffd97d,
    emissive: 0xd99b26,
    emissiveIntensity: 0.85,
    roughness: 0.24,
    metalness: 0.72,
    flatShading: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.z = Math.PI; // Үстіңгі ұшы жоғары қарауы үшін
  group.add(mesh);

  const haloMat = new THREE.SpriteMaterial({
    map: glowTexture,
    color: 0xffe49c,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(2.3, 2.3, 1);
  group.add(halo);

  return { group, halo, mat };
}

/**
 * Шырша діңі, қарлы төбешік, көлеңке және 6 стильді 3D сыйлық қорабы.
 */
function buildBaseAndGifts() {
  const baseGroup = new THREE.Group();

  // Ағаш діңі
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.42, 1.05, 8),
    new THREE.MeshStandardMaterial({
      color: 0x4b2e1b,
      roughness: 0.92,
      flatShading: true,
    })
  );
  trunk.position.y = 0.52;
  baseGroup.add(trunk);

  // Қырлы қарлы төбешік (сугроб)
  const driftGeo = new THREE.CylinderGeometry(3.2, 4.15, 0.62, 18, 2);
  const dPos = driftGeo.attributes.position;
  for (let i = 0; i < dPos.count; i += 1) {
    const x = dPos.getX(i);
    const y = dPos.getY(i);
    const z = dPos.getZ(i);
    if (y > 0) {
      const r = Math.hypot(x, z);
      const bump = (seededNoise(i * 4.2) - 0.5) * 0.14;
      dPos.setY(i, y + bump + (1 - Math.min(1, r / 3.4)) * 0.22);
    }
  }
  driftGeo.computeVertexNormals();
  const drift = new THREE.Mesh(
    driftGeo,
    new THREE.MeshStandardMaterial({
      color: 0xd4e4f4,
      emissive: 0x0b1a2c,
      emissiveIntensity: 0.28,
      roughness: 0.88,
      flatShading: true,
    })
  );
  drift.position.y = -0.05;
  baseGroup.add(drift);

  // Шырша астындағы жұмсақ көлеңке дақ
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d');
  const sGrad = sCtx.createRadialGradient(64, 64, 12, 64, 64, 62);
  sGrad.addColorStop(0, 'rgba(3, 10, 20, 0.65)');
  sGrad.addColorStop(1, 'rgba(3, 10, 20, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const shadowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 5.6),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(shadowCanvas),
      transparent: true,
      depthWrite: false,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.29;
  baseGroup.add(shadowDisc);

  // 6 стильді 3D сыйлық қораптары
  const giftSpecs = [
    { x: 1.15, z: 1.05, w: 0.62, h: 0.48, d: 0.56, box: 0x99313d, ribbon: 0xffd97d, rot: 0.35 },
    { x: -1.18, z: 0.92, w: 0.56, h: 0.42, d: 0.56, box: 0x2d5a87, ribbon: 0xf4efe4, rot: -0.45 },
    { x: 0.22, z: 1.48, w: 0.46, h: 0.36, d: 0.46, box: 0xb87b2d, ribbon: 0xfff0c4, rot: 0.2 },
    { x: -1.36, z: -0.68, w: 0.66, h: 0.52, d: 0.58, box: 0x246b53, ribbon: 0xffd97d, rot: 0.62 },
    { x: 1.42, z: -0.78, w: 0.54, h: 0.46, d: 0.52, box: 0x6a427a, ribbon: 0xedd39c, rot: -0.28 },
    { x: -0.15, z: -1.45, w: 0.58, h: 0.4, d: 0.52, box: 0xa63a47, ribbon: 0xfff4d2, rot: 0.14 },
  ];

  const ribbonCache = new Map();
  const getRibbonMat = (color) => {
    if (!ribbonCache.has(color)) {
      ribbonCache.set(
        color,
        new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.45 })
      );
    }
    return ribbonCache.get(color);
  };

  giftSpecs.forEach((g) => {
    const gift = new THREE.Group();
    const boxMat = new THREE.MeshStandardMaterial({
      color: g.box,
      roughness: 0.62,
      metalness: 0.08,
      flatShading: true,
    });
    const boxMesh = new THREE.Mesh(new THREE.BoxGeometry(g.w, g.h, g.d), boxMat);
    boxMesh.position.y = g.h / 2;
    gift.add(boxMesh);

    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(g.w + 0.06, 0.09, g.d + 0.06),
      boxMat
    );
    lid.position.y = g.h + 0.02;
    gift.add(lid);

    const rMat = getRibbonMat(g.ribbon);
    const ribA = new THREE.Mesh(new THREE.BoxGeometry(0.08, g.h + 0.1, g.d + 0.07), rMat);
    ribA.position.y = g.h / 2 + 0.02;
    gift.add(ribA);

    const ribB = new THREE.Mesh(new THREE.BoxGeometry(g.w + 0.07, g.h + 0.1, 0.08), rMat);
    ribB.position.y = g.h / 2 + 0.02;
    gift.add(ribB);

    gift.position.set(g.x, 0.25, g.z);
    gift.rotation.y = g.rot;
    baseGroup.add(gift);
  });

  return baseGroup;
}

/**
 * Қаріптердің жүктелуін күту (қазақша Ә, І, Ң, Ғ, Ү, Ұ, Қ, Ө, Һ үшін).
 */
async function waitForKazakhFont() {
  if (!document.fonts) return;
  const loadPromise = Promise.allSettled([
    document.fonts.load('700 44px "Noto Serif"', 'ҚӘҒҢҮҰӨҺІАБВ'),
    document.fonts.ready,
  ]);
  const timeoutPromise = new Promise((resolve) => setTimeout(resolve, 1400));
  await Promise.race([loadPromise, timeoutPromise]);
}

/**
 * Конус бойындағы нақты радиус (y = 0.9 .. 5.9).
 */
function treeConeRadiusAtY(y) {
  const minY = 0.85;
  const maxY = 5.95;
  const t = Math.min(1, Math.max(0, (y - minY) / (maxY - minY)));
  return 2.38 * (1 - t * 0.89) + 0.14;
}

/**
 * Негізгі 3D шыршаны құрастырып іске қосу.
 */
export async function createTree3D({
  container,
  teachers,
  getCategory,
  getInitials,
  onToggleTeacher,
  onFirstInteract,
  onWebGLError,
}) {
  if (!container) return createNoopController();

  await waitForKazakhFont();

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    console.warn('WebGL қолжетімсіз:', err);
    if (typeof onWebGLError === 'function') onWebGLError(err);
    return createNoopController();
  }

  const scene = new THREE.Scene();
  const isInitialMobile = window.innerWidth < 768;

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.domElement.className = 'tree3d-canvas';
  container.appendChild(renderer.domElement);

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(width, height);
  labelRenderer.domElement.className = 'tree3d-labels';
  labelRenderer.domElement.style.position = 'absolute';
  labelRenderer.domElement.style.inset = '0';
  labelRenderer.domElement.style.pointerEvents = 'none';
  container.appendChild(labelRenderer.domElement);

  // Басқару (OrbitControls — бір саусаққа оңтайландырылған)
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.45;
  controls.minPolarAngle = 0.45;
  controls.maxPolarAngle = Math.PI / 2 - 0.05;
  controls.target.set(0, 3.05, 0);

  function computeIdealDistance() {
    const aspect = camera.aspect;
    if (aspect < 0.6) return 15.2;   // Ұзын телефон (390×844) — тақырып пен жұлдыз арасына кеңістік
    if (aspect < 0.85) return 13.6;  // Портрет планшет/телефон
    if (aspect < 1.2) return 12.2;   // Шаршыға жақын
    return 11.8;                     // Компьютер (1440×900)
  }

  function computeTargetY() {
    return camera.aspect < 0.85 ? 3.65 : 3.6;
  }

  function applyResponsiveCamera(resetPosition = false) {
    const ideal = computeIdealDistance();
    const targetY = computeTargetY();
    controls.minDistance = Math.max(4.4, ideal * 0.44);
    controls.maxDistance = ideal * 1.42;
    if (resetPosition) {
      controls.target.set(0, targetY, 0);
      camera.position.set(0, targetY + 0.25, ideal);
      controls.update();
    }
  }
  applyResponsiveCamera(true);

  // Жарықтандыру
  scene.add(new THREE.AmbientLight(0xdce8f8, 0.78));
  scene.add(new THREE.HemisphereLight(0x88b4e6, 0x3b2a1a, 0.8));

  const keyLight = new THREE.DirectionalLight(0xfff5e0, 1.38);
  keyLight.position.set(5.5, 8.5, 6.5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x63ace8, 0.62);
  rimLight.position.set(-6.0, 5.0, -5.5);
  scene.add(rimLight);

  const starLight = new THREE.PointLight(0xffd97d, 2.4, 8.5, 1.4);
  starLight.position.set(0, 6.1, 0.4);
  scene.add(starLight);

  const glowTexture = createGlowTexture(128);

  // Шырша тобы
  const treeGroup = new THREE.Group();
  scene.add(treeGroup);

  // 6 пушистый Low-Poly ярус
  const tierDefs = [
    { y: 1.55, r: 2.52, h: 1.85, seg: 14, base: '#0a2f23', top: '#144938', seed: 1.1 },
    { y: 2.45, r: 2.18, h: 1.72, seg: 13, base: '#0d3628', top: '#195440', seed: 2.4 },
    { y: 3.32, r: 1.82, h: 1.62, seg: 12, base: '#103f2f', top: '#1d6048', seed: 3.7 },
    { y: 4.12, r: 1.44, h: 1.50, seg: 12, base: '#134836', top: '#226c51', seed: 5.1 },
    { y: 4.86, r: 1.06, h: 1.34, seg: 11, base: '#16513d', top: '#26775a', seed: 6.3 },
    { y: 5.48, r: 0.70, h: 1.12, seg: 10, base: '#1a5b44', top: '#2b8262', seed: 7.9 },
  ];

  tierDefs.forEach((t) => {
    const mesh = buildPineTier({
      radius: t.r,
      height: t.h,
      radialSegs: t.seg,
      heightSegs: 3,
      baseHex: t.base,
      topHex: t.top,
      seed: t.seed,
    });
    mesh.position.y = t.y;
    treeGroup.add(mesh);
  });

  // Діңгек, қарлы төбешік және 6 сыйлық
  treeGroup.add(buildBaseAndGifts());

  // Алтын 3D жұлдыз
  const star = buildStarMesh(glowTexture);
  star.group.position.set(0, 6.26, 0);
  treeGroup.add(star.group);

  // Спиральді 3D гирлянда + 56 жылы шам
  const spiralPoints = [];
  const turns = 5.5;
  const segCount = 120;
  for (let i = 0; i <= segCount; i += 1) {
    const t = i / segCount;
    const y = 0.95 + t * 4.88;
    const angle = t * turns * Math.PI * 2;
    const r = treeConeRadiusAtY(y) + 0.04;
    spiralPoints.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
  }
  const garlandCurve = new THREE.CatmullRomCurve3(spiralPoints);
  const wireMesh = new THREE.Mesh(
    new THREE.TubeGeometry(garlandCurve, 130, 0.018, 5, false),
    new THREE.MeshStandardMaterial({
      color: 0xd9a84e,
      roughness: 0.4,
      metalness: 0.72,
    })
  );
  treeGroup.add(wireMesh);

  const bulbGeo = new THREE.SphereGeometry(0.048, 8, 6);
  const bulbGoldMat = new THREE.MeshBasicMaterial({ color: 0xffd97d });
  const bulbWhiteMat = new THREE.MeshBasicMaterial({ color: 0xfff4d2 });
  const garlandBulbs = [];
  const bulbCount = 56;

  for (let i = 0; i < bulbCount; i += 1) {
    const t = 0.02 + (i / (bulbCount - 1)) * 0.96;
    const pt = garlandCurve.getPoint(t);
    const isWarmWhite = i % 3 === 0;
    const bulb = new THREE.Mesh(bulbGeo, isWarmWhite ? bulbWhiteMat : bulbGoldMat);
    bulb.position.copy(pt);
    treeGroup.add(bulb);

    const spriteMat = new THREE.SpriteMaterial({
      map: glowTexture,
      color: isWarmWhite ? 0xfff4d2 : 0xffd97d,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.copy(pt);
    const baseScale = isWarmWhite ? 0.34 : 0.4;
    sprite.scale.set(baseScale, baseScale, 1);
    treeGroup.add(sprite);

    garlandBulbs.push({
      sprite,
      baseScale,
      phase: i * 0.85,
      speed: 1.5 + (i % 5) * 0.35,
    });
  }

  // 3D қар жаууы (THREE.Points)
  const snowCount = isInitialMobile ? 350 : 700;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowSpeeds = new Float32Array(snowCount);
  const snowPhases = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i += 1) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 20;
    snowPositions[i * 3 + 1] = Math.random() * 12;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 20;
    snowSpeeds[i] = 0.45 + Math.random() * 0.75;
    snowPhases[i] = Math.random() * Math.PI * 2;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowMat = new THREE.PointsMaterial({
    map: createSnowTexture(64),
    size: isInitialMobile ? 0.14 : 0.12,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  scene.add(snowPoints);

  // Ортақ ойыншық геометриялары
  const sharedBallGeo = new THREE.SphereGeometry(0.24, 24, 18);
  const sharedHitGeo = new THREE.SphereGeometry(0.24 * 1.45, 10, 8);
  const sharedHitMat = new THREE.MeshBasicMaterial({ visible: false });
  const sharedCapGeo = new THREE.CylinderGeometry(0.068, 0.082, 0.08, 10);
  const sharedRimGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.022, 10);
  const sharedThreadGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.18, 4);
  const sharedGoldMat = new THREE.MeshStandardMaterial({
    color: 0xefd080,
    roughness: 0.28,
    metalness: 0.85,
  });
  const sharedThreadMat = new THREE.MeshBasicMaterial({ color: 0xe6c87e });

  // 360° алтын қима спиралімен орналасқан ойыншық-ұстаздар
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const ornaments = [];
  const ornamentById = new Map();
  const hitMeshes = [];

  teachers.forEach((teacher, idx) => {
    const cat = getCategory(teacher.category);
    const initials = getInitials(teacher.name);

    const t = teachers.length === 1 ? 0.5 : idx / (teachers.length - 1);
    const y = 5.18 - Math.pow(t, 0.82) * 3.85;
    const theta = idx * goldenAngle;
    const r = treeConeRadiusAtY(y) + 0.21;

    const anchorPos = new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r);
    const outDir = new THREE.Vector3(Math.cos(theta), 0, Math.sin(theta)).normalize();

    // Сыртқы топ: тек Y осі бойынша бұрылады (шар ешқашан төңкерілмейді)
    const anchorGroup = new THREE.Group();
    anchorGroup.position.set(anchorPos.x, anchorPos.y + 0.42, anchorPos.z);
    anchorGroup.rotation.set(0, Math.atan2(anchorPos.x, anchorPos.z), 0);

    // Ішкі топ: тірек нүктесі жіптің жоғарғы басында, маятник тек Z осімен тербеледі
    const swayGroup = new THREE.Group();
    anchorGroup.add(swayGroup);

    // 1. Жіп (y = 0-ден төмен қарай)
    const thread = new THREE.Mesh(sharedThreadGeo, sharedThreadMat);
    thread.position.set(0, -0.09, 0);
    swayGroup.add(thread);

    // 2. Алтын коронка-бекіткіш (жіптің дәл астында, шардың үстінде)
    const cap = new THREE.Mesh(sharedCapGeo, sharedGoldMat);
    cap.position.set(0, -0.175, 0);
    swayGroup.add(cap);
    const rim = new THREE.Mesh(sharedRimGeo, sharedGoldMat);
    rim.position.set(0, -0.21, 0);
    swayGroup.add(rim);

    // 3. Шыны шар (коронканың астында, инициалдар локалды +Z осіне дәл қарайды)
    const tex = createBaubleTexture(initials, cat);
    const ballMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.22,
      metalness: 0.34,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
      transparent: true,
      opacity: 1,
    });
    const ballMesh = new THREE.Mesh(sharedBallGeo, ballMat);
    ballMesh.position.set(0, -0.42, 0);
    ballMesh.rotation.y = -Math.PI / 2;
    swayGroup.add(ballMesh);

    // Таңдалған шар айналасындағы алтын glow-ореол
    const glowMat = new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0xffd97d,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glowSprite = new THREE.Sprite(glowMat);
    glowSprite.position.set(0, -0.42, 0);
    glowSprite.scale.set(0.95, 0.95, 1);
    swayGroup.add(glowSprite);

    // 1.45× көрінбейтін хитбокс (үлкен саусақпен оңай тию үшін)
    const hitMesh = new THREE.Mesh(sharedHitGeo, sharedHitMat);
    hitMesh.position.set(0, -0.42, 0);
    hitMesh.userData.teacherId = teacher.id;
    swayGroup.add(hitMesh);
    hitMeshes.push(hitMesh);

    // Ақылды 2D белгі (CSS2DObject)
    const labelEl = document.createElement('button');
    labelEl.type = 'button';
    labelEl.className = 'label-3d';
    labelEl.setAttribute('data-teacher-id', teacher.id);
    labelEl.innerHTML = `
      <span class="label-3d__check" aria-hidden="true">✓</span>
      <span class="label-3d__text">
        <span class="label-3d__name">${escapeHtml(teacher.shortName)}</span>
        <span class="label-3d__subject">${escapeHtml(teacher.subject)}</span>
      </span>
    `;
    // 2D белгідегі жалған басудан қорғаныс (свайп кезінде таңдап кетпеуі үшін)
    let lblDown = null;
    labelEl.addEventListener('pointerdown', (ev) => {
      lblDown = { x: ev.clientX, y: ev.clientY, t: performance.now() };
    });
    labelEl.addEventListener('pointerup', (ev) => {
      if (!lblDown) return;
      const dist = Math.hypot(ev.clientX - lblDown.x, ev.clientY - lblDown.y);
      const dt = performance.now() - lblDown.t;
      lblDown = null;
      if (dist < 10 && dt < 350) {
        ev.stopPropagation();
        markInteracted();
        if (typeof onToggleTeacher === 'function') onToggleTeacher(teacher.id);
      }
    });

    const labelObj = new CSS2DObject(labelEl);
    labelObj.position.set(0, -0.82, 0.08);
    swayGroup.add(labelObj);

    treeGroup.add(anchorGroup);

    const record = {
      teacher,
      cat,
      anchorGroup,
      swayGroup,
      ballMesh,
      ballMat,
      glowSprite,
      glowMat,
      labelEl,
      labelObj,
      outDir,
      anchorPos,
      selected: false,
      filteredOut: false,
      targetScale: 1,
      currentScale: 1,
      pulseTime: 0,
      swayPhase: idx * 0.7,
    };
    ornaments.push(record);
    ornamentById.set(teacher.id, record);
  });

  // Сұрыптау, кідірту және анимация күйі
  let totalVoters = 0;
  let userPaused = false;
  let pageHidden = document.hidden;
  let interacted = false;
  let rafId = 0;
  let disposed = false;
  let flyAnim = null;

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const tmpToCam = new THREE.Vector3();
  const clock = new THREE.Clock();

  function markInteracted() {
    if (!interacted) {
      interacted = true;
      controls.autoRotate = false;
      if (typeof onFirstInteract === 'function') onFirstInteract();
    }
  }

  // Саусақ/тінтуір оқиғалары + жалған басудан қорғаныс (<10px, <350ms)
  let pointerStart = null;

  function onPointerDown(ev) {
    pointerStart = { x: ev.clientX, y: ev.clientY, t: performance.now() };
    flyAnim = null;
    markInteracted();
  }

  function onPointerUp(ev) {
    if (!pointerStart) return;
    const dist = Math.hypot(ev.clientX - pointerStart.x, ev.clientY - pointerStart.y);
    const dt = performance.now() - pointerStart.t;
    pointerStart = null;

    if (dist >= 10 || dt >= 350) return;

    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(hitMeshes, false);
    if (hits.length > 0) {
      const teacherId = hits[0].object.userData.teacherId;
      if (teacherId && typeof onToggleTeacher === 'function') {
        onToggleTeacher(teacherId);
      }
    }
  }

  renderer.domElement.addEventListener('pointerdown', onPointerDown, { passive: true });
  renderer.domElement.addEventListener('pointerup', onPointerUp, { passive: true });

  controls.addEventListener('start', () => {
    flyAnim = null;
    markInteracted();
  });

  // Resize өңдеуші
  function onResize() {
    if (disposed) return;
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    labelRenderer.setSize(w, h);
    applyResponsiveCamera(false);
  }
  window.addEventListener('resize', onResize, { passive: true });

  function onVisibilityChange() {
    pageHidden = document.hidden;
    if (!pageHidden && !userPaused && !disposed) {
      clock.getDelta();
      startLoop();
    }
  }
  document.addEventListener('visibilitychange', onVisibilityChange);

  function startLoop() {
    if (rafId || disposed || userPaused || pageHidden) return;
    rafId = requestAnimationFrame(animate);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  let elapsed = 0;

  function animate() {
    if (disposed || userPaused || pageHidden) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;

    // Ұстазды іздеп тапқандағы камераның 700ms жұмсақ ұшуы
    if (flyAnim) {
      flyAnim.elapsed += dt;
      const p = Math.min(1, flyAnim.elapsed / flyAnim.duration);
      const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;

      const angleDiff =
        Math.atan2(
          Math.sin(flyAnim.endAzimuth - flyAnim.startAzimuth),
          Math.cos(flyAnim.endAzimuth - flyAnim.startAzimuth)
        );
      const az = flyAnim.startAzimuth + angleDiff * ease;
      const pol = flyAnim.startPolar + (flyAnim.endPolar - flyAnim.startPolar) * ease;
      const rad = flyAnim.startDist + (flyAnim.endDist - flyAnim.startDist) * ease;

      const tgtY = flyAnim.startTargetY + (flyAnim.endTargetY - flyAnim.startTargetY) * ease;
      controls.target.set(0, tgtY, 0);

      camera.position.set(
        rad * Math.sin(pol) * Math.sin(az),
        tgtY + rad * Math.cos(pol),
        rad * Math.sin(pol) * Math.cos(az)
      );

      if (p >= 1) flyAnim = null;
    }

    controls.update();

    // Жұлдыздың баяу айналуы мен тынысы
    star.group.rotation.y = elapsed * 0.42;
    const voterBoost = Math.min(1.45, 0.85 + totalVoters / 65);
    const starScale = (2.15 + Math.sin(elapsed * 2.1) * 0.16) * (0.9 + (voterBoost - 0.85) * 0.25);
    star.halo.scale.set(starScale, starScale, 1);

    // Гирлянда шамдарының асинхронды жыпылықтауы
    for (let i = 0; i < garlandBulbs.length; i += 1) {
      const b = garlandBulbs[i];
      const wave = 0.58 + 0.42 * Math.sin(elapsed * b.speed + b.phase);
      const sc = b.baseScale * (0.82 + wave * 0.36) * Math.min(1.22, voterBoost);
      b.sprite.scale.set(sc, sc, 1);
      b.sprite.material.opacity = (0.42 + wave * 0.54) * Math.min(1.0, 0.82 + (voterBoost - 0.85) * 0.25);
    }

    // 3D қар жаууы
    const sPos = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i += 1) {
      const idx3 = i * 3;
      sPos[idx3 + 1] -= snowSpeeds[i] * dt;
      sPos[idx3] += Math.sin(elapsed * 0.9 + snowPhases[i]) * 0.18 * dt;
      if (sPos[idx3 + 1] < 0) {
        sPos[idx3 + 1] = 11.5;
        sPos[idx3] = (Math.random() - 0.5) * 20;
        sPos[idx3 + 2] = (Math.random() - 0.5) * 20;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;

    // Ойыншықтар күйі және ақылды алдыңғы/артқы 2D белгілер (dot product)
    for (let i = 0; i < ornaments.length; i += 1) {
      const o = ornaments[i];

      // Масштаб пен тербелу анимациясы
      let pulseExtra = 0;
      if (o.pulseTime > 0) {
        o.pulseTime = Math.max(0, o.pulseTime - dt);
        pulseExtra = Math.sin(o.pulseTime * 10) * 0.14 * (o.pulseTime / 1.2);
      }
      const desiredScale = (o.selected ? 1.15 : 1.0) + pulseExtra;
      o.currentScale += (desiredScale - o.currentScale) * Math.min(1, dt * 8);
      o.ballMesh.scale.setScalar(o.currentScale);

      if (o.selected) {
        o.swayGroup.rotation.z = Math.sin(elapsed * 2.2 + o.swayPhase) * 0.05;
        o.glowMat.opacity = 0.72 + Math.sin(elapsed * 3.1 + o.swayPhase) * 0.16;
        o.ballMat.emissive.setHex(0xd49b2a);
        o.ballMat.emissiveIntensity = o.filteredOut ? 0.18 : 0.42;
      } else {
        o.swayGroup.rotation.z *= 0.9;
        o.glowMat.opacity = o.pulseTime > 0 ? Math.min(0.85, o.pulseTime) : 0;
        o.ballMat.emissive.setHex(o.pulseTime > 0 ? 0xffd97d : 0x000000);
        o.ballMat.emissiveIntensity = o.pulseTime > 0 ? o.pulseTime * 0.5 : 0;
      }

      // Сүзгі күйі
      const targetOpacity = o.filteredOut ? 0.2 : 1.0;
      o.ballMat.opacity += (targetOpacity - o.ballMat.opacity) * Math.min(1, dt * 9);

      // Камераға қарау бағыты (dot product)
      tmpToCam.subVectors(camera.position, o.anchorPos).normalize();
      const dot = o.outDir.dot(tmpToCam);

      let labelOpacity = 0;
      if (dot > 0.22) {
        labelOpacity = Math.min(1, (dot - 0.22) / 0.26);
      }
      if (o.filteredOut) {
        labelOpacity *= 0.2;
      }
      o.labelEl.style.opacity = labelOpacity.toFixed(2);
      o.labelEl.style.pointerEvents = labelOpacity > 0.45 && !o.filteredOut ? 'auto' : 'none';
      o.labelEl.classList.toggle('is-selected', o.selected);
      o.labelEl.classList.toggle('is-dimmed', o.filteredOut);
    }

    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
  }

  startLoop();

  // Сыртқы API
  return {
    isFallback: false,

    setSelectedIds(ids) {
      const set = new Set(ids || []);
      ornaments.forEach((o) => {
        o.selected = set.has(o.teacher.id);
      });
    },

    applyFilter(category, query) {
      const q = (query || '').trim().toLowerCase();
      const hasCat = category && category !== 'all';
      ornaments.forEach((o) => {
        const matchCat = !hasCat || o.teacher.category === category;
        const hay = `${o.teacher.name} ${o.teacher.shortName} ${o.teacher.subject} ${o.cat.label}`.toLowerCase();
        const matchQ = !q || hay.includes(q);
        o.filteredOut = !(matchCat && matchQ);
      });
    },

    focusTeacher(id) {
      const target = ornamentById.get(id);
      if (!target) return;
      markInteracted();
      target.pulseTime = 1.2;

      const offset = new THREE.Vector3().subVectors(camera.position, controls.target);
      const spherical = new THREE.Spherical().setFromVector3(offset);

      const endAzimuth = Math.atan2(target.outDir.x, target.outDir.z);
      const endTargetY = Math.min(4.8, Math.max(1.8, target.anchorPos.y + 0.1));
      const ideal = computeIdealDistance();
      const endDist = Math.max(controls.minDistance + 0.5, ideal * 0.66);
      const endPolar = 1.26;

      flyAnim = {
        elapsed: 0,
        duration: 0.7,
        startAzimuth: spherical.theta,
        endAzimuth,
        startPolar: spherical.phi,
        endPolar,
        startDist: spherical.radius,
        endDist,
        startTargetY: controls.target.y,
        endTargetY,
      };
      startLoop();
    },

    pulseTeacher(id) {
      const target = ornamentById.get(id);
      if (target) target.pulseTime = 1.1;
    },

    setTotalVoters(count) {
      totalVoters = Math.max(0, Number(count) || 0);
    },

    setPaused(paused) {
      userPaused = Boolean(paused);
      if (userPaused) {
        stopLoop();
      } else {
        clock.getDelta();
        startLoop();
      }
    },

    dispose() {
      disposed = true;
      stopLoop();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      renderer.dispose();
    },
  };
}
