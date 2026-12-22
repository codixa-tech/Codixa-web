// The 3D scene in the /sla hero: a beacon, a pair of gears and a message, one per priority.
// Loaded on demand (three.js is heavy). The still icons in ./icons are snapshots of these same models.
import {
  CapsuleGeometry, Clock, Color, ConeGeometry, CustomBlending, DirectionalLight, DoubleSide,
  ExtrudeGeometry, Float32BufferAttribute, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, NeutralToneMapping, OneFactor, PCFSoftShadowMap, PMREMGenerator,
  Path, PerspectiveCamera, PointLight, Raycaster, Scene, Shape, SphereGeometry, SrcAlphaFactor, TorusGeometry, Vector2, WebGLRenderer, ZeroFactor,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const ORDER = ['urgent', 'medium', 'low'];
const TONE = { urgent: '#ff3b3b', medium: '#ffa31a', low: '#12c98a' };
const BLUE = '#2563eb';

// Adds light to the page behind the canvas without covering it.
const LIGHT = { blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor };

const gloss = (color, extra) => new MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, ...extra });

function part(geometry, material, parent, x = 0, y = 0, z = 0) {
  const m = new Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** A disc with rounded edges, standing on y = 0. */
function puck(r, h, bevel = 0.08) {
  const pts = [new Vector2(0, 0), new Vector2(r - bevel, 0)];
  for (let i = 0; i <= 6; i++) pts.push(new Vector2(r - bevel + Math.sin((i / 6) * (Math.PI / 2)) * bevel, bevel - Math.cos((i / 6) * (Math.PI / 2)) * bevel));
  for (let i = 0; i <= 6; i++) pts.push(new Vector2(r - bevel + Math.cos((i / 6) * (Math.PI / 2)) * bevel, h - bevel + Math.sin((i / 6) * (Math.PI / 2)) * bevel));
  pts.push(new Vector2(0, h));
  return new LatheGeometry(pts, 72);
}

function roundRect(w, h, r) {
  const s = new Shape();
  const x = w / 2;
  const y = h / 2;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}

const solid = (shape, depth, bevel) => {
  const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 8, curveSegments: 32 });
  g.translate(0, 0, -depth / 2);
  return g;
};

function beacon() {
  const g = new Group();
  part(puck(0.98, 0.3), gloss('#dbe4f2'), g, 0, -1.05, 0);
  part(puck(0.82, 0.2, 0.06), gloss(BLUE), g, 0, -0.78, 0);
  const glass = gloss('#f01414', { transparent: true, opacity: 0.88, emissive: '#e00808', emissiveIntensity: 0.3, roughness: 0.08 });
  const pts = [new Vector2(0.68, 0)];
  for (let i = 0; i <= 20; i++) pts.push(new Vector2(Math.cos((i / 20) * (Math.PI / 2)) * 0.68, 0.62 + Math.sin((i / 20) * (Math.PI / 2)) * 0.68));
  const dome = part(new LatheGeometry(pts, 72), glass, g, 0, -0.6, 0);
  dome.castShadow = false;
  const core = new Group();
  core.position.y = -0.1;
  g.add(core);
  const hot = new MeshBasicMaterial({ color: '#fff1d6' });
  part(new CapsuleGeometry(0.15, 0.42, 8, 20), hot, core).castShadow = false;
  const beams = [];
  [1, -1].forEach((side) => {
    const cone = new ConeGeometry(0.62, 2.3, 40, 12, true);
    cone.translate(0, -1.15, 0);
    // Fade to nothing at the far end (black adds no light).
    const at = cone.attributes.position;
    const fade = Array.from({ length: at.count }, (_, i) => Math.max(0, 1 + at.getY(i) / 2.3) ** 1.4).flatMap((v) => [v, v, v]);
    cone.setAttribute('color', new Float32BufferAttribute(fade, 3));
    cone.rotateZ((side * Math.PI) / 2);
    const m = new MeshBasicMaterial({ color: '#ff5a4d', vertexColors: true, transparent: true, opacity: 0.34, side: DoubleSide, depthWrite: false, ...LIGHT });
    const b = new Mesh(cone, m);
    core.add(b);
    beams.push(b);
  });
  g.userData.beams = beams;
  g.userData.tick = (t, on) => {
    core.rotation.y = t * 2.4;
    glass.emissiveIntensity = 0.2 + (Math.sin(t * 4.8) * 0.5 + 0.5) * (on ? 0.55 : 0.15);
    beams.forEach((b) => (b.material.opacity = on ? 0.34 : 0));
  };
  return g;
}

function gearShape(teeth, outer, inner, hole) {
  const s = new Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    [
      [inner, -0.3], [outer, -0.17], [outer, 0.17], [inner, 0.3],
    ].forEach(([r, k], j) => s[i || j ? 'lineTo' : 'moveTo'](Math.cos(a + k * step) * r, Math.sin(a + k * step) * r));
    s.absarc(0, 0, inner, a + 0.3 * step, a + 0.7 * step, false);
  }
  s.closePath();
  s.holes.push(new Path().absarc(0, 0, hole, 0, Math.PI * 2, true));
  return s;
}

function gears() {
  const g = new Group();
  const big = new Group();
  big.position.set(-0.24, -0.12, 0);
  part(solid(gearShape(10, 0.92, 0.7, 0.3), 0.34, 0.06), gloss(TONE.medium), big);
  part(new TorusGeometry(0.47, 0.045, 16, 64), gloss('#ffd48a'), big, 0, 0, 0.23);
  const hub = part(puck(0.21, 0.46, 0.05), gloss('#f4f7fc'), big, 0, 0, -0.23);
  hub.rotation.x = Math.PI / 2;
  const small = new Group();
  small.position.set(0.86, 0.68, 0.02);
  part(solid(gearShape(7, 0.55, 0.38, 0.15), 0.28, 0.05), gloss(BLUE), small);
  g.add(big, small);
  g.rotation.y = -0.42;
  g.userData.tick = (t) => {
    big.rotation.z = t * 0.5;
    small.rotation.z = -t * 0.5 * (10 / 7) + 0.32;
  };
  return g;
}

function bubbleShape(w, h, r, tail) {
  const s = roundRect(w, h, r);
  if (!tail) return s;
  const x = w / 2;
  const y = h / 2;
  const b = new Shape();
  b.moveTo(-x + r, -y);
  b.lineTo(-x + r + 0.02, -y - 0.36).lineTo(-x + r + 0.46, -y);
  b.lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r);
  b.lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y);
  b.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r);
  b.lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  return b;
}

function message() {
  const g = new Group();
  const back = part(solid(bubbleShape(1.2, 0.86, 0.3), 0.18, 0.08), gloss(BLUE), g, 0.52, 0.55, -0.42);
  const front = new Group();
  front.position.set(-0.12, -0.12, 0.12);
  part(solid(bubbleShape(1.6, 1.12, 0.38, true), 0.24, 0.1), gloss(TONE.low), front);
  const dots = [-0.42, 0, 0.42].map((x) => part(new SphereGeometry(0.135, 32, 24), gloss('#ffffff'), front, x, 0, 0.24));
  g.add(front);
  g.rotation.y = -0.35;
  g.userData.tick = (t) => {
    dots.forEach((d, i) => (d.position.y = Math.max(0, Math.sin(t * 3.2 - i * 0.7)) * 0.16));
    back.position.y = 0.55 + Math.sin(t * 1.3) * 0.05;
  };
  return g;
}

const MODELS = { urgent: beacon, medium: gears, low: message };

function light(scene, renderer) {
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  pmrem.dispose();
  const key = new DirectionalLight('#ffffff', 2.1);
  key.position.set(3.5, 6, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 6;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
  const rim = new DirectionalLight('#5b8dff', 2.2);
  rim.position.set(-4, 2.5, -3);
  scene.add(key, rim);
}

function makeRenderer(canvas, options) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, ...options });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  return renderer;
}

function free(root) {
  root.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });
}

/** Mounts the scene on a canvas. onPick(priority) fires when a model is clicked. */
export function createStage(canvas, { priority, still, onPick }) {
  const renderer = makeRenderer(canvas, { powerPreference: 'low-power' });
  const scene = new Scene();
  light(scene, renderer);
  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  const world = new Group();
  scene.add(world);

  // Plinth: two stacked diamonds, the shape in the Codixa mark.
  const plate = (size, h, y, color) => {
    const m = part(solid(roundRect(size, size, 0.28), h, 0.05), gloss(color, { roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.5, envMapIntensity: 0.6 }), world, 0, y, 0);
    m.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
    return m;
  };
  plate(2.25, 0.12, -1.42, BLUE);
  plate(3.05, 0.12, -1.68, '#1c2a49');

  const glow = new PointLight(TONE[priority], 9, 6, 1.9);
  glow.position.set(0, 0.4, 1.6);
  world.add(glow);

  const models = ORDER.map((name) => {
    const m = MODELS[name]();
    m.userData.name = name;
    m.userData.turn = m.rotation.y;
    world.add(m);
    return m;
  });

  // Small diamonds drifting around the plinth.
  const bits = Array.from({ length: 9 }, (_, i) => {
    const s = 0.09 + (i % 3) * 0.045;
    const b = part(solid(roundRect(s * 2, s * 2, s * 0.35), s * 0.5, s * 0.22), gloss(i % 3 === 1 ? '#f4f7fc' : BLUE), world);
    b.castShadow = false;
    b.userData = { a: (i / 9) * Math.PI * 2, r: 2.1 + (i % 4) * 0.24, y: -0.9 + ((i * 0.77) % 2.6), v: 0.5 + (i % 3) * 0.3 };
    return b;
  });

  let index = ORDER.indexOf(priority);
  let angle = -index * ((Math.PI * 2) / 3);
  let target = angle;
  const tone = new Color(TONE[priority]);
  const pointer = new Vector2();
  const look = new Vector2();
  const clock = new Clock();
  let time = 0;
  let kick = still ? 0 : 1; // the spin a model makes when it takes the front
  let raf = 0;
  let visible = true;

  const place = () => {
    models.forEach((m, i) => {
      const a = angle + i * ((Math.PI * 2) / 3);
      const front = (Math.cos(a) + 1) / 2;
      const f = front * front * (3 - 2 * front);
      m.position.set(Math.sin(a) * 2.05, 0.02 + (1 - f) * 0.75 + Math.sin(time * 1.4 + i) * 0.05, (Math.cos(a) - 1) * 1.7);
      m.scale.setScalar(0.42 + f * 0.62);
      m.rotation.y = m.userData.turn + look.x * 0.5 * f + (i === index ? kick * Math.PI * 2 : 0);
      m.userData.tick(time, i === index && f > 0.8);
    });
    bits.forEach((b) => {
      const { a, r, y, v } = b.userData;
      const k = a + time * 0.16;
      b.position.set(Math.cos(k) * r, y + Math.sin(time * v + a) * 0.18, Math.sin(k) * r * 0.45 - 1.5);
      b.rotation.set(time * v * 0.6, time * v * 0.5, Math.PI / 4);
    });
    world.rotation.set(look.y * 0.12, look.x * 0.22, 0);
    glow.color.lerp(tone, still ? 1 : 0.08);
    renderer.render(scene, camera);
  };

  // Slower graphics get fewer pixels rather than fewer frames.
  let slow = 0;
  let ratio = Math.min(window.devicePixelRatio || 1, 1.75);
  const pace = (gap) => {
    if (gap > 0.2) return; // a paused tab, not a slow one
    slow = gap > 0.024 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 45 && ratio > 0.75) {
      ratio = Math.max(0.75, ratio * 0.75);
      slow = 0;
      size();
    }
  };

  const frame = () => {
    const gap = clock.getDelta();
    const dt = Math.min(gap, 0.1);
    pace(gap);
    time += dt;
    const ease = 1 - Math.exp(-dt * 5);
    angle += (target - angle) * ease;
    kick += (0 - kick) * (1 - Math.exp(-dt * 3.2));
    look.lerp(pointer, 1 - Math.exp(-dt * 4));
    place();
    raf = requestAnimationFrame(frame);
  };
  const run = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (still) place();
    else if (visible && !document.hidden) {
      clock.getDelta();
      raf = requestAnimationFrame(frame);
    }
  };

  const size = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep the whole ring in view on narrow screens.
    const back = Math.max(9.4, 10.2 / camera.aspect);
    camera.position.set(0, back * 0.2, back);
    camera.lookAt(0, -0.18, 0);
    camera.updateProjectionMatrix();
    if (still) place();
  };

  const ray = new Raycaster();
  const hit = (e) => {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    let o = ray.intersectObjects(models, true).find((x) => x.object.material.blending !== CustomBlending)?.object;
    while (o && !o.userData.name) o = o.parent;
    return o?.userData.name;
  };
  const onMove = (e) => {
    pointer.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    if (e.target === canvas) canvas.style.cursor = hit(e) ? 'pointer' : '';
  };
  const onClick = (e) => {
    const name = hit(e);
    if (name) onPick(name);
  };

  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    run();
  });
  io.observe(canvas);
  if (!still) window.addEventListener('pointermove', onMove, { passive: true });
  canvas.addEventListener('click', onClick);
  document.addEventListener('visibilitychange', run);
  size();
  place();

  return {
    select(name) {
      const next = ORDER.indexOf(name);
      if (next === index) return;
      index = next;
      const goal = -next * ((Math.PI * 2) / 3);
      target = goal + Math.round((angle - goal) / (Math.PI * 2)) * Math.PI * 2; // shortest way round
      tone.set(TONE[name]);
      if (still) {
        angle = target;
        place();
      } else kick = -1;
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('click', onClick);
      document.removeEventListener('visibilitychange', run);
      free(scene);
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}

/** Renders one model alone as a transparent WebP. Used in development to refresh the files in ./icons. */
export async function snapshot(name, px = 384) {
  const canvas = document.createElement('canvas');
  const renderer = makeRenderer(canvas, { preserveDrawingBuffer: true });
  renderer.setSize(px, px, false);
  const scene = new Scene();
  light(scene, renderer);
  const m = MODELS[name]();
  m.userData.tick(name === 'low' ? 0.62 : 0.35, false);
  m.userData.beams?.forEach((b) => (b.visible = false));
  scene.add(m);
  const camera = new PerspectiveCamera(24, 1, 0.1, 50);
  camera.position.set(0, 1.35, 6.1);
  camera.lookAt(name === 'medium' ? 0.12 : 0.04, name === 'urgent' ? -0.14 : 0.08, 0);
  renderer.render(scene, camera);
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/webp', 0.9));
  free(scene);
  renderer.dispose();
  return blob;
}
