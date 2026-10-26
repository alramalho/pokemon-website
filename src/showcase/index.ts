/**
 * The showcase: one of Alex's paintings, lifted out of the game into real 3D.
 *
 * The little pixel painting (on the easel, in a frame) leaves the screen exactly where it is,
 * grows into the full watercolour, curls up into a hanging scroll, spins like a treasure you
 * just found, then unrolls in front of you. A collects it (it rolls up and flies into the
 * player), B leaves it (it flies back and turns into pixels again, right where it was).
 *
 * This module stands alone, with no game code in it, because it doesn't always run in the
 * game's page: inside the Game Boy on alexramalho.dev the game is an iframe in the Game Boy's
 * screen, and the scroll has to come out of that screen, so the Game Boy page loads this same
 * module (from the game's server) and shows it over the whole page. See ./inGame.ts.
 *
 * Positions are in CSS pixels of the page it's drawn on. The camera is set so that, at depth 0,
 * one unit in the scene is one CSS pixel, so the painting starts precisely on top of its pixels.
 */
import * as THREE from 'three';

export interface Rect { x: number; y: number; width: number; height: number }
export type Choice = 'collect' | 'leave';

export interface ShowcaseOptions {
  image: string; // the painting, full size
  mini: string; // its little pixel version, exactly as drawn in the game
  title: string; // 'Raccoon'
  caption?: string; // 'Watercolour on paper'
  from: Rect; // where the little version is on the page right now
  home: Rect; // where it goes when collected (the player)
  /**
   * The part of the page it may use (default: all of it). The Game Boy keeps its buttons out of
   * it, so on a phone the scroll never covers the controls.
   */
  area?: Rect | (() => Rect);
  /** False when it's already yours (looking at it from the bag): then A puts it away, B too. */
  collectable?: boolean;
  /** Just the picture, as through a window: no scroll, no spin, no glow. */
  plain?: boolean;
  /** What B says when it's not collectable ('Put away' by default). */
  closeLabel?: string;
  /** The 3D painting is on screen, on top of the little one: hide the little one now. */
  onReady?: () => void;
  /** A or B tapped on screen. By default it chooses straight away. */
  onTap?: (button: 'a' | 'b') => void;
  /** It's gone: collected, or back in its place (show the little one again now). */
  onClose: (choice: Choice) => void;
}

export interface Showcase {
  /** The A or B button (from the game, whoever pressed it). */
  press(button: 'a' | 'b'): void;
}

// Timings, in seconds.
const POP = 0.7; // out of the screen, into the full watercolour
const ROLL = [0.55, 1.2]; // curling up into a scroll
const SPIN = [1.0, 2.5]; // two turns, slowing down
const UNROLL = [2.35, 3.15]; // unrolling to show the painting
const SETTLED = 3.15;
const AWAY = 1.15; // collected: rolling up and flying into the player
const BACK = 0.7; // left: back into its place

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const span = (t: number, [a, b]: number[]) => clamp01((t - a) / (b - a));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeOutQuart = (t: number) => 1 - (1 - t) ** 4;
const easeOutBack = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const images = new Map<string, Promise<HTMLImageElement>>();

/** An image, fetched once and decoded ahead of time (so it's ready to draw at once). */
function loadImage(url: string) {
  let image = images.get(url);
  if (!image) {
    const element = new Image();
    element.crossOrigin = 'anonymous'; // drawn by WebGL, from the game's site
    element.src = url;
    image = element.decode().then(() => element);
    image.catch(() => images.delete(url)); // try again next time
    images.set(url, image);
  }
  return image;
}

/**
 * Fetch these paintings' pictures now, before anyone looks at them, so the showcase starts the
 * moment they do. The game calls it on arriving where paintings are (by way of the Game Boy page,
 * inside the Game Boy).
 */
export function preloadShowcase(urls: string[]) {
  for (const url of urls) loadImage(url).catch(() => {});
}

export function openShowcase(options: ShowcaseOptions): Showcase {
  // The 3D covers the whole page, so the painting can fly out of the game from wherever it is.
  // It settles in `area`, where the dimming and the words are too, and while it rests it's cut
  // to that area, so its glow never spills over what the area leaves out (the Game Boy's buttons).
  const root = document.createElement('div');
  root.style.cssText = 'position:fixed;inset:0;z-index:2147483000;pointer-events:none;overflow:hidden;';
  const areaNow = (): Rect => (typeof options.area === 'function' ? options.area() : options.area)
    ?? { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight };
  let area = areaNow();
  const areaBox = document.createElement('div');
  areaBox.style.cssText = 'position:absolute;';
  const backdrop = document.createElement('div');
  backdrop.style.cssText = `position:absolute;inset:0;opacity:0;
    background:radial-gradient(ellipse at 50% 45%, rgba(40,30,60,.35), rgba(8,8,16,.82));
    -webkit-backdrop-filter:blur(5px) saturate(.9);backdrop-filter:blur(5px) saturate(.9);`;
  const prompt = createPrompt(options);
  areaBox.append(backdrop, prompt.element);
  document.body.append(root);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.cssText = 'position:absolute;left:0;top:0;';
  root.append(areaBox, renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 20000);
  let width = 0; // the page's
  let height = 0;
  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    area = areaNow();
    Object.assign(areaBox.style, { left: `${area.x}px`, top: `${area.y}px`, width: `${area.width}px`, height: `${area.height}px` });
    // Soften the dimming's edges, except where they meet the edges of the page.
    const fade = (near: boolean, side: string) => (near ? `linear-gradient(${side},#000,#000)` : `linear-gradient(${side},transparent,#000 28px)`);
    const mask = [
      fade(area.y <= 0, 'to bottom'), fade(area.y + area.height >= height, 'to top'),
      fade(area.x <= 0, 'to right'), fade(area.x + area.width >= width, 'to left'),
    ].join(',');
    backdrop.style.setProperty('-webkit-mask-image', mask);
    backdrop.style.setProperty('-webkit-mask-composite', 'source-in');
    backdrop.style.setProperty('mask-image', mask);
    backdrop.style.setProperty('mask-composite', 'intersect');
    renderer.setSize(width, height); // also sets its CSS size: its pixels are devicePixelRatio times more
    camera.aspect = width / height;
    camera.position.set(0, 0, height / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize);
  /** A point on the page, in the scene at depth 0. */
  const toScene = (x: number, y: number) => new THREE.Vector2(x - width / 2, height / 2 - y);
  /** Cut the 3D to the area (while it rests there), or not (while it flies in and out). */
  const clipToArea = (clip: boolean) => {
    renderer.domElement.style.clipPath = clip
      ? `inset(${area.y}px ${width - area.x - area.width}px ${height - area.y - area.height}px ${area.x}px)`
      : 'none';
  };

  // Light from the top left, like the game's art; a soft fill so the paper stays white.
  scene.add(new THREE.HemisphereLight(0xfff6e8, 0x40384a, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(-0.6, 0.9, 1.2);
  scene.add(key);

  const handle = { press: (_button: 'a' | 'b') => {} };
  let closed = false;

  // It starts as soon as the little pixel version is here (tiny, and usually preloaded); the
  // painting itself fades in over it when it arrives, if it isn't here already.
  const image = new THREE.Texture();
  image.colorSpace = THREE.SRGBColorSpace;
  image.anisotropy = renderer.capabilities.getMaxAnisotropy();
  let paintedAt = Infinity; // when the painting arrived, in the showcase's time
  let now = 0;
  loadImage(options.mini).then((miniImage) => {
    if (closed) return;
    const mini = new THREE.Texture(miniImage);
    mini.colorSpace = THREE.SRGBColorSpace;
    mini.magFilter = mini.minFilter = THREE.NearestFilter;
    mini.generateMipmaps = false;
    mini.needsUpdate = true;
    run(mini);
  }).catch(() => finish('leave'));
  loadImage(options.image).then((paintingImage) => {
    image.image = paintingImage;
    image.needsUpdate = true;
    paintedAt = now;
  }).catch(() => {});

  function run(mini: THREE.Texture) {
    // The paper, at the size it's shown at: as big as fits, leaving room for the words below.
    const aspect = options.from.width / options.from.height;
    const words = prompt.element.offsetHeight + 16; // room for the name and buttons underneath
    const paperH = options.plain
      ? Math.min((area.height - words) * 0.92, (area.width * 0.9) / aspect)
      : Math.min((area.height - words) * 0.84, (area.width * 0.78) / aspect);
    const settled = options.plain ? POP : SETTLED; // a plain picture is ready once it's out
    const paperW = paperH * aspect;
    const scroll = new Scroll(paperW, paperH, image, mini);
    const lift = new THREE.Group(); // where it is and how it's turned
    lift.add(scroll.group);
    scene.add(lift);
    const glow = new Glow(paperH);
    scene.add(glow.group);

    const from = rectCentre(options.from);
    const startScale = options.from.width / paperW;
    const centre = toScene(area.x + area.width / 2, area.y + (area.height - words) / 2 + 6);

    let time = 0;
    let last = performance.now();
    let speed = 1; // a press during the reveal hurries it along
    let ending: { choice: Choice; at: number; from: Pose } | undefined;
    let idle = 0; // how far into the gentle sway at rest, 0 to 1

    interface Pose { x: number; y: number; z: number; scale: number; rx: number; ry: number; rolled: number; overlay: number; rods: number; glow: number }
    let pose: Pose = { x: from.x, y: from.y, z: 0, scale: startScale, rx: 0, ry: 0, rolled: 0, overlay: 1, rods: 0, glow: 0 };

    handle.press = (button) => {
      if (ending) return;
      if (time < settled) {
        speed = 4;
        return;
      }
      const choice: Choice = options.collectable === false ? 'leave' : button === 'a' ? 'collect' : 'leave';
      // Turned however far it spun, it only needs to come back from its nearest whole turn.
      const ry = Math.atan2(Math.sin(pose.ry), Math.cos(pose.ry));
      ending = { choice, at: time, from: { ...pose, ry } };
      clipToArea(false);
      prompt.hide();
    };

    /** The reveal, as a function of time. */
    const reveal = (t: number): Pose => {
      const p = clamp01(t / POP);
      const move = easeOut(p);
      const grow = easeOutBack(p);
      const roll = options.plain ? 0 : easeInOut(span(t, ROLL)) - easeOut(span(t, UNROLL));
      const spin = options.plain ? 0 : easeOutQuart(span(t, SPIN));
      return {
        x: lerp(from.x, centre.x, move),
        y: lerp(from.y, centre.y, move),
        z: Math.sin(Math.PI * p) * paperH * 0.35, // it comes towards you as it leaves the screen
        scale: lerp(startScale, 1, grow) * (1 + 0.3 * roll),
        rx: -0.35 * Math.sin(Math.PI * p) + 0.18 * roll,
        ry: 0.25 * Math.sin(Math.PI * p) + spin * Math.PI * 4,
        rolled: roll,
        overlay: 1 - span(t, [Math.max(0.08, paintedAt), Math.max(0.42, paintedAt + 0.34)]), // pixels into paint
        rods: options.plain ? 0 : easeOutBack(span(t, [0.3, 0.7])),
        glow: options.plain ? 0 : span(t, [0.9, 1.3]) * (1 - span(t, [2.6, 3.3])),
      };
    };

    /** Collected: roll up, spin and fly into the player. */
    const collect = (t: number, start: Pose): Pose => {
      const home = rectCentre(options.home);
      const roll = easeInOut(span(t, [0, 0.4]));
      const fly = easeInOut(span(t, [0.3, 1]));
      return {
        x: lerp(start.x, home.x, fly),
        y: lerp(start.y, home.y, fly) + Math.sin(Math.PI * fly) * height * 0.12,
        z: lerp(start.z, 0, fly),
        scale: lerp(start.scale, (options.home.height * 1.4) / paperH, fly) * (1 + 0.3 * roll * (1 - fly)),
        rx: lerp(start.rx, 0.2, roll),
        ry: start.ry + easeInOut(span(t, [0.2, 1])) * Math.PI * 6,
        rolled: Math.max(start.rolled, roll),
        overlay: 0,
        rods: 1,
        glow: Math.max(0, 0.8 * (1 - fly)),
      };
    };

    /** Left: back into its place, as pixels again. */
    const back = (t: number, start: Pose): Pose => {
      const p = easeInOut(t);
      return {
        x: lerp(start.x, from.x, p),
        y: lerp(start.y, from.y, p),
        z: lerp(start.z, 0, p) + Math.sin(Math.PI * p) * paperH * 0.25,
        scale: lerp(start.scale, startScale, p),
        rx: lerp(start.rx, 0, p) - 0.25 * Math.sin(Math.PI * p),
        ry: lerp(start.ry, 0, p),
        rolled: lerp(start.rolled, 0, p),
        overlay: span(t, [0.5, 0.95]),
        rods: options.plain ? 0 : 1 - easeInOut(span(t, [0, 0.5])),
        glow: 0,
      };
    };

    let readySent = false;
    let done = false;
    const frame = (now: number) => {
      if (removed) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt * speed;
      now = time;
      if (time >= settled) speed = 1;

      if (ending) {
        const t = (time - ending.at) / (ending.choice === 'collect' ? AWAY : BACK);
        pose = ending.choice === 'collect' ? collect(clamp01(t), ending.from) : back(clamp01(t), ending.from);
        backdrop.style.opacity = String(1 - span(t, ending.choice === 'collect' ? [0.35, 0.95] : [0.25, 0.9]));
        if (t >= 1 && !done) {
          // Gone: into the player with a burst of sparkles, or back in its place.
          done = true;
          if (ending.choice === 'collect') {
            glow.burst(new THREE.Vector3(pose.x, pose.y, 0), 0.35);
            lift.visible = false;
          }
          finish(ending.choice);
        }
      } else {
        pose = reveal(time);
        backdrop.style.opacity = String(clamp01(time / 0.45));
        clipToArea(time > POP);
        if (time >= settled) {
          idle = Math.min(1, idle + dt / 0.8);
          prompt.show();
        }
        // At rest it floats, turning a little, as if held up to the light.
        const sway = easeInOut(idle);
        const calm = options.plain ? 0.3 : 1; // a view barely moves
        pose.ry += calm * sway * 0.14 * Math.sin((time - settled) * 0.9);
        pose.rx += calm * sway * 0.04 * Math.sin((time - settled) * 0.7);
        pose.y += calm * sway * 5 * Math.sin((time - settled) * 1.5);
        if (!options.plain && time > SPIN[0] && !glow.burstDone) glow.burst(new THREE.Vector3(centre.x, centre.y, 0));
      }

      lift.position.set(pose.x, pose.y, pose.z);
      lift.scale.setScalar(pose.scale);
      lift.rotation.set(pose.rx, pose.ry, 0);
      scroll.update(pose.rolled, pose.overlay, pose.rods);
      glow.update(dt, pose.glow, lift.position);
      renderer.render(scene, camera);
      if (!readySent) {
        readySent = true;
        options.onReady?.();
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);

    cleanups.push(() => {
      scroll.dispose();
      glow.dispose();
      image.dispose();
      mini.dispose();
    });
  }

  const cleanups: (() => void)[] = [];
  let removed = false;
  function finish(choice: Choice) {
    if (closed) return;
    closed = true;
    options.onClose(choice);
    // Keep drawing a moment: so the game has drawn the little painting back before this goes,
    // or for the sparkles to fade.
    setTimeout(() => {
      removed = true;
      window.removeEventListener('resize', resize);
      cleanups.forEach((cleanup) => cleanup());
      renderer.dispose();
      root.remove();
    }, choice === 'leave' ? 150 : 900);
  }

  function rectCentre(rect: Rect) {
    return toScene(rect.x + rect.width / 2, rect.y + rect.height / 2);
  }

  prompt.onTap = (button) => (options.onTap ? options.onTap(button) : handle.press(button));
  return { press: (button) => handle.press(button) };
}

/**
 * The hanging scroll: the painting on paper, a wooden rod at the top, and one at the bottom that
 * the paper rolls up around. `rolled` 0 is hanging open, 1 rolled right up under the top rod.
 */
class Scroll {
  readonly group = new THREE.Group();
  private readonly content = new THREE.Group(); // moved so the rolled-up scroll spins about its middle
  private readonly geometry: THREE.PlaneGeometry;
  private readonly overlay: THREE.MeshBasicMaterial;
  private readonly materials: THREE.Material[] = [];
  private readonly topRod: THREE.Group;
  private readonly bottomRod: THREE.Group;
  private readonly rows: number;
  private readonly rodRadius: number;
  private readonly thickness: number;

  constructor(private readonly w: number, private readonly h: number, image: THREE.Texture, mini: THREE.Texture) {
    this.rows = 240;
    this.geometry = new THREE.PlaneGeometry(w, h, 1, this.rows);
    const front = new THREE.MeshStandardMaterial({ map: image, roughness: 0.9, side: THREE.FrontSide });
    const back = new THREE.MeshStandardMaterial({ color: 0xefe6d2, roughness: 0.95, side: THREE.BackSide });
    this.overlay = new THREE.MeshBasicMaterial({
      map: mini, transparent: true, side: THREE.FrontSide, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    this.overlay.toneMapped = false;
    this.materials.push(front, back, this.overlay);
    const overlayMesh = new THREE.Mesh(this.geometry, this.overlay);
    overlayMesh.renderOrder = 1;
    this.content.add(new THREE.Mesh(this.geometry, front), new THREE.Mesh(this.geometry, back), overlayMesh);

    this.rodRadius = w * 0.03;
    this.thickness = h * 0.0035; // how much the roll thickens with each turn of paper
    this.topRod = this.rod();
    this.bottomRod = this.rod();
    this.topRod.position.set(0, h / 2 + this.rodRadius * 0.4, -this.rodRadius * 0.5);
    this.content.add(this.topRod, this.bottomRod);
    this.group.add(this.content);
  }

  /** A turned wooden rod with brass ends, lying along x. */
  private rod() {
    const r = this.rodRadius;
    const length = this.w * 1.08;
    const wood = new THREE.MeshStandardMaterial({ color: 0x5a3820, roughness: 0.45 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xd9b25e, roughness: 0.3, metalness: 0.75 });
    this.materials.push(wood, brass);
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, length, 28), wood);
    body.rotation.z = Math.PI / 2;
    group.add(body);
    for (const side of [-1, 1]) {
      const end = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.45, r * 1.25, r * 1.6, 28), brass);
      end.rotation.z = Math.PI / 2;
      end.position.x = side * (length / 2 + r * 0.8);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(r * 1.05, 24, 16), brass);
      knob.position.x = side * (length / 2 + r * 1.9);
      group.add(end, knob);
    }
    return group;
  }

  /** The spiral the paper rolls into: arc length from the rod → angle wound, and the radius there. */
  private wound(arc: number) {
    const r0 = this.rodRadius;
    const k = this.thickness / (2 * Math.PI);
    const angle = (-r0 + Math.sqrt(r0 * r0 + 2 * k * arc)) / k;
    return { angle, radius: r0 + k * angle };
  }

  update(rolled: number, overlay: number, rods: number) {
    const { w, h, rows } = this;
    // How much paper still hangs flat. Fully rolled, the roll tucks up under the top rod.
    let open = h;
    for (let i = 0; i < 3; i++) {
      const outer = this.wound(h - open).radius;
      const fullyRolled = this.rodRadius * 1.2 + outer;
      open = lerp(h, fullyRolled, rolled);
    }
    const rolledArc = h - open;
    const { angle: total, radius: outer } = this.wound(rolledArc);
    const centreY = h / 2 - open;
    const centreZ = outer;

    const position = this.geometry.attributes.position as THREE.BufferAttribute;
    for (let row = 0; row <= rows; row++) {
      const along = (row / rows) * h; // down the paper from the top
      let y: number;
      let z: number;
      if (along <= open) {
        y = h / 2 - along;
        z = 0;
      } else {
        // Around the roll: paper further along is wound further in, nearer the rod.
        const { angle, radius } = this.wound(Math.max(0, h - along));
        const turned = total - angle;
        y = centreY - radius * Math.sin(turned);
        z = centreZ - radius * Math.cos(turned);
      }
      for (let side = 0; side < 2; side++) {
        const i = row * 2 + side;
        position.setXYZ(i, (side ? 1 : -1) * (w / 2), y, z);
      }
    }
    position.needsUpdate = true;
    this.geometry.computeVertexNormals();

    this.bottomRod.position.set(0, centreY, centreZ);
    this.topRod.scale.set(rods, rods, rods);
    this.bottomRod.scale.set(rods, rods, rods);
    this.topRod.visible = this.bottomRod.visible = rods > 0.01;
    this.overlay.opacity = overlay;
    this.overlay.visible = overlay > 0.001;

    // Spin about the middle of what's there: the whole sheet open, the roll and rods rolled up.
    const middleY = lerp(0, (h / 2 + centreY) / 2, rolled);
    this.content.position.set(0, -middleY, -centreZ * rolled * 0.5);
  }

  dispose() {
    this.geometry.dispose();
    this.materials.forEach((material) => material.dispose());
    this.group.traverse((object) => {
      if (object instanceof THREE.Mesh && object.geometry !== this.geometry) object.geometry.dispose();
    });
  }
}

/** A warm glow and slow rays behind the scroll while it spins, and sparkles. */
class Glow {
  readonly group = new THREE.Group();
  burstDone = false;
  private readonly halo: THREE.Sprite;
  private readonly rays: THREE.Mesh;
  private readonly sparkles: THREE.Points;
  private readonly velocities: THREE.Vector3[] = [];
  private readonly ages: number[] = [];
  private readonly disposables: { dispose(): void }[] = [];

  constructor(private readonly size: number) {
    const haloTexture = new THREE.CanvasTexture(radial(256, ['rgba(255,236,170,1)', 'rgba(255,200,120,0.45)', 'rgba(255,170,90,0)']));
    const haloMaterial = new THREE.SpriteMaterial({ map: haloTexture, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
    this.halo = new THREE.Sprite(haloMaterial);
    this.halo.scale.setScalar(size * 1.6);

    const raysTexture = new THREE.CanvasTexture(sunburst(512));
    const raysMaterial = new THREE.MeshBasicMaterial({ map: raysTexture, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
    this.rays = new THREE.Mesh(new THREE.PlaneGeometry(size * 2.4, size * 2.4), raysMaterial);

    const count = 70;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(count), 1));
    const starTexture = new THREE.CanvasTexture(star(64));
    const sparkleMaterial = new THREE.PointsMaterial({
      map: starTexture, size: size * 0.05, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, color: 0xfff1c0, sizeAttenuation: true, opacity: 1,
    });
    this.sparkles = new THREE.Points(geometry, sparkleMaterial);
    for (let i = 0; i < count; i++) {
      this.velocities.push(new THREE.Vector3());
      this.ages.push(Infinity);
    }
    this.group.add(this.rays, this.halo, this.sparkles);
    this.disposables.push(haloTexture, haloMaterial, raysTexture, raysMaterial, this.rays.geometry, geometry, starTexture, sparkleMaterial);
  }

  burst(at: THREE.Vector3, scale = 1) {
    this.burstDone = true;
    const position = this.sparkles.geometry.attributes.position as THREE.BufferAttribute;
    this.velocities.forEach((velocity, i) => {
      const angle = Math.random() * Math.PI * 2;
      const speed = this.size * scale * (0.35 + Math.random() * 0.8);
      velocity.set(Math.cos(angle) * speed, Math.sin(angle) * speed + this.size * 0.15, (Math.random() - 0.3) * speed * 0.5);
      position.setXYZ(i, at.x, at.y, at.z + 20);
      this.ages[i] = -Math.random() * 0.25;
    });
    position.needsUpdate = true;
  }

  update(dt: number, strength: number, at: THREE.Vector3) {
    (this.halo.material as THREE.SpriteMaterial).opacity = strength * 0.8;
    (this.rays.material as THREE.MeshBasicMaterial).opacity = strength * 0.45;
    this.halo.position.set(at.x, at.y, at.z - this.size * 0.4);
    this.rays.position.set(at.x, at.y, at.z - this.size * 0.5);
    this.rays.rotation.z += dt * 0.25;
    const pulse = 1 + 0.05 * Math.sin(performance.now() / 300);
    this.halo.scale.setScalar(this.size * 1.6 * pulse);

    const position = this.sparkles.geometry.attributes.position as THREE.BufferAttribute;
    let alive = 0;
    for (let i = 0; i < this.ages.length; i++) {
      this.ages[i] += dt;
      if (this.ages[i] < 0 || this.ages[i] > 1.4) continue;
      alive++;
      const v = this.velocities[i];
      v.multiplyScalar(1 - dt * 1.8);
      v.y -= this.size * 0.05 * dt;
      position.setXYZ(i, position.getX(i) + v.x * dt, position.getY(i) + v.y * dt, position.getZ(i) + v.z * dt);
    }
    position.needsUpdate = true;
    const material = this.sparkles.material as THREE.PointsMaterial;
    material.opacity = alive ? 0.95 : 0;
    material.size = this.size * 0.05 * (0.7 + 0.3 * Math.sin(performance.now() / 90));
  }

  dispose() {
    this.disposables.forEach((thing) => thing.dispose());
  }
}

function canvas2d(size: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return { canvas, g: canvas.getContext('2d')! };
}

function radial(size: number, stops: string[]) {
  const { canvas, g } = canvas2d(size);
  const gradient = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach((colour, i) => gradient.addColorStop(i / (stops.length - 1), colour));
  g.fillStyle = gradient;
  g.fillRect(0, 0, size, size);
  return canvas;
}

function sunburst(size: number) {
  const { canvas, g } = canvas2d(size);
  const c = size / 2;
  g.translate(c, c);
  for (let i = 0; i < 18; i++) {
    g.rotate((Math.PI * 2) / 18);
    const gradient = g.createLinearGradient(0, 0, c, 0);
    gradient.addColorStop(0, 'rgba(255,230,160,0.9)');
    gradient.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = gradient;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(c, -c * 0.07);
    g.lineTo(c, c * 0.07);
    g.closePath();
    g.fill();
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  const fade = g.createRadialGradient(c, c, 0, c, c, c);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = fade;
  g.fillRect(0, 0, size, size);
  return canvas;
}

function star(size: number) {
  const { canvas, g } = canvas2d(size);
  const c = size / 2;
  const gradient = g.createRadialGradient(c, c, 0, c, c, c);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.25, 'rgba(255,240,190,0.8)');
  gradient.addColorStop(1, 'rgba(255,220,150,0)');
  g.fillStyle = gradient;
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? c * 0.18 : c;
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
  }
  g.closePath();
  g.fill();
  return canvas;
}

/** The words under the scroll: its name, and the A and B buttons (which can be tapped). */
function createPrompt(options: ShowcaseOptions) {
  const element = document.createElement('div');
  element.style.cssText = `position:absolute;left:0;right:0;bottom:max(10px,3%);display:flex;flex-direction:column;
    align-items:center;gap:10px;opacity:0;transform:translateY(8px);transition:opacity .4s ease,transform .4s ease;
    font-family:ui-rounded,'SF Pro Rounded',system-ui,-apple-system,'Segoe UI',sans-serif;color:#fff;
    text-shadow:0 1px 8px rgba(0,0,0,.6);pointer-events:none;`;
  const collectable = options.collectable !== false;
  element.innerHTML = `
    <div style="text-align:center;line-height:1.25">
      <div style="font-size:clamp(18px,2.6vw,28px);font-weight:700;letter-spacing:.02em">${escape(options.title)}</div>
      ${options.caption ? `<div style="font-size:clamp(12px,1.5vw,15px);opacity:.75">${escape(options.caption)}</div>` : ''}
    </div>
    <div style="display:flex;gap:22px">
      ${collectable ? button('a', 'Collect') : ''}${button('b', collectable ? 'Leave' : options.closeLabel ?? 'Put away')}
    </div>`;
  const prompt = {
    element,
    onTap: (_button: 'a' | 'b') => {},
    show() {
      element.style.opacity = '1';
      element.style.transform = 'none';
      element.style.pointerEvents = 'auto';
    },
    hide() {
      element.style.opacity = '0';
      element.style.pointerEvents = 'none';
    },
  };
  element.querySelectorAll<HTMLElement>('[data-button]').forEach((el) => {
    el.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      prompt.onTap(el.dataset.button as 'a' | 'b');
    });
  });
  return prompt;
}

function button(which: 'a' | 'b', label: string) {
  return `<span data-button="${which}" style="display:inline-flex;align-items:center;gap:8px;cursor:pointer;
      font-size:clamp(14px,1.8vw,17px);font-weight:600;padding:6px 14px 6px 6px;border-radius:999px;
      background:rgba(255,255,255,.12);box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)">
    <span style="display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;
      background:radial-gradient(circle at 35% 30%,#d65a7e,#8e2246);font-size:13px;font-weight:800;
      box-shadow:0 2px 0 #4a0f24">${which.toUpperCase()}</span>${label}</span>`;
}

function escape(text: string) {
  return text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}
