import * as THREE from "three";
import { HAUNTED_PIXEL_PALETTE as P } from "../lib/pixel/haunted-palette";
import { Billboard } from "./billboard";
import { bat } from "./halloween";
import { box, canvasTexture, rng, SCENE_EXTRAS as X, toon, toonMap } from "./look";
import { jackOLantern } from "./props3d";

/**
 * The house from outside, at night: the title screen's backdrop and the opening shot of the trailer. It is
 * drawn by the same pixel pipeline as the rooms (toon materials, outlines, the scene palette), so it looks
 * like part of the game. Five windows are the five rooms: Foyer and Kitchen on the ground floor either side
 * of the door, the Cellar's grate below, the Clock Tower's face, and the Portrait Gallery upstairs. A window
 * lights up once its ghost is free, so from outside the light is still the progress bar.
 *
 * Coordinates: x to the right, y up, z toward the front door. The house stands on a low hill at the origin.
 */

export type Exterior = {
  scene: THREE.Scene;
  /** Lights the first `n` room windows (in room order) and darkens the rest. */
  setLit: (n: number) => void;
  /** Opens the front door: 0 shut, 1 wide open, with warm light spilling out. */
  openDoor: (p: number) => void;
  /** Redraws the night sky for a render grid of w x h pixels, so its pixels are the scene's pixels. `moonX` is
   *  where the moon hangs, as a fraction of the width. */
  sky: (w: number, h: number, moonX?: number) => void;
  update: (dt: number, t: number, camera: THREE.Camera, reducedMotion: boolean) => void;
};

/** Points the orthographic camera at `target` from `yaw` (around y) and `pitch` (down), at a zoom. */
export const frameExterior = (camera: THREE.OrthographicCamera, yaw: number, pitch: number, zoom: number, target = new THREE.Vector3(0, 4.5, 0)) => {
  const d = 30;
  camera.position.set(
    target.x + Math.sin(yaw) * Math.cos(pitch) * d,
    target.y + Math.sin(pitch) * d,
    target.z + Math.cos(yaw) * Math.cos(pitch) * d,
  );
  camera.up.set(0, 1, 0);
  camera.lookAt(target);
  if (camera.zoom !== zoom) {
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
};

const px = (g: CanvasRenderingContext2D, x: number, y: number, c: string, w = 1, h = 1) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};

/** Dressed stone: offset courses of blocks, 16 x 16. */
const stoneBlocks = () =>
  canvasTexture(16, 16, (g) => {
    px(g, 0, 0, X.stone, 16, 16);
    for (const [y, off] of [[0, 0], [8, 4]] as const) {
      px(g, 0, y + 7, X.stoneDeep, 16, 1);
      for (let x = off; x < 16 + off; x += 8) px(g, x % 16, y, X.stoneDeep, 1, 7);
      px(g, (off + 2) % 16, y + 1, X.stoneLight, 3, 1);
      px(g, (off + 10) % 16, y + 2, X.stoneLight, 2, 1);
    }
  });

/** Roof slates: rows of rounded tiles, 8 x 8. */
const slates = () =>
  canvasTexture(8, 8, (g) => {
    px(g, 0, 0, P.k, 8, 8);
    px(g, 0, 3, P.K, 8, 1);
    px(g, 0, 7, P.K, 8, 1);
    px(g, 3, 0, P.K, 1, 3);
    px(g, 7, 4, P.K, 1, 3);
    px(g, 1, 1, X.stone, 1, 1);
    px(g, 5, 5, X.stone, 1, 1);
  });

/** A gabled roof running along x: a triangle in y-z, extruded from x0 to x1. */
const gable = (x0: number, x1: number, y: number, z0: number, z1: number, h: number, mat: THREE.Material) => {
  const shape = new THREE.Shape([new THREE.Vector2(z0, 0), new THREE.Vector2(z1, 0), new THREE.Vector2((z0 + z1) / 2, h)]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false });
  geo.rotateY(-Math.PI / 2);
  geo.translate(x1, y, 0);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
};

/** A four-sided spire (a square cone turned to sit on a square tower). */
const spire = (x: number, y: number, z: number, half: number, h: number, mat: THREE.Material, sides = 4) => {
  const geo = new THREE.ConeGeometry(half * (sides === 4 ? Math.SQRT2 : 1), h, sides, 1);
  if (sides === 4) geo.rotateY(Math.PI / 4);
  geo.translate(x, y + h / 2, z);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
};

export const buildExterior = (): Exterior => {
  const scene = new THREE.Scene();
  const billboards: Billboard[] = [];
  const add = <T extends THREE.Object3D>(o: T, pid: number) => {
    o.traverse((c) => (c.userData.pid = c.userData.pid ?? pid));
    scene.add(o);
    return o;
  };

  // ---- materials
  const stone = toonMap(stoneBlocks());
  const roof = toonMap(slates());
  const trim = toon(X.woodDeep);
  const wood = toon(X.wood);
  const iron = toon(P.K);
  const ground = toon(X.moonDeep);
  const path = toon(X.stoneDeep);
  const grave = toon(X.stoneLight);
  const bark = toon(X.woodDark);

  // ---- the hill, the path, the steps
  const hill = new THREE.Mesh(new THREE.CylinderGeometry(15, 19, 2, 28), ground);
  hill.position.y = -1;
  hill.receiveShadow = true;
  add(hill, 1);
  for (let i = 0; i < 7; i++) add(box([-0.8, 0, 3.9 + i * 0.85], [0.8, 0.06, 4.6 + i * 0.85], path), 2);
  for (let i = 0; i < 3; i++) add(box([-1.4 + i * 0.12, 0, 2.6 + (2 - i) * 0.4], [1.4 - i * 0.12, 0.2 * (i + 1), 3.85 - i * 0.0], stone, 16), 3);

  // ---- the house: two storeys of stone, a slate gable, a clock tower and a turret
  add(box([-4.5, 0, -2.5], [4.5, 4.5, 2.5], stone, 16), 130);
  add(box([-4.8, 4.5, -2.8], [4.8, 4.75, 2.8], trim), 131);
  add(box([-3.5, 4.75, -2], [3.5, 7.5, 2], stone, 16), 132);
  add(box([-3.8, 7.5, -2.3], [3.8, 7.7, 2.3], trim), 133);
  add(gable(-3.9, 3.9, 7.7, -2.5, 2.5, 2.6, roof), 134);
  // a dormer over the gallery window
  add(box([-0.9, 7.7, 1.2], [0.9, 8.9, 2.3], stone, 16), 135);
  add(gable(-1.05, 1.05, 8.9, 1.0, 2.45, 0.9, roof).rotateY(0), 136);
  // the clock tower, front right
  add(box([4.0, 0, 0.3], [6.4, 10, 2.7], stone, 16), 137);
  add(box([3.8, 10, 0.1], [6.6, 10.25, 2.9], trim), 138);
  add(spire(5.2, 10.25, 1.5, 1.4, 4.2, roof), 139);
  // the turret, back left
  const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 7, 10), stone);
  turret.position.set(-5.2, 3.5, -1.2);
  turret.castShadow = turret.receiveShadow = true;
  add(turret, 140);
  add(spire(-5.2, 7, -1.2, 1.45, 3.4, roof, 10), 141);
  // chimneys
  add(box([2.2, 8.2, -1.4], [2.9, 10.6, -0.7], stone, 16), 142);
  add(box([-2.9, 8.2, -1.2], [-2.3, 10.2, -0.6], stone, 16), 143);

  // ---- the porch and the front door (hinged on its left edge)
  for (const x of [-1.2, 1.2]) add(box([x - 0.16, 0.6, 3.3], [x + 0.16, 3.1, 3.62], stone, 16), 144);
  add(box([-1.6, 3.1, 2.5], [1.6, 3.35, 3.8], trim), 145);
  add(box([-0.75, 0.6, 2.5], [0.75, 3.0, 2.56], trim), 146);
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.3), new THREE.MeshBasicMaterial({ color: P.y }));
  spill.position.set(0, 1.75, 2.57);
  spill.userData.noInfo = true;
  scene.add(spill);
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.65, 0.6, 2.62);
  const door = box([0, 0, -0.05], [1.3, 2.3, 0.05], wood);
  door.add(box([1.05, 1.0, 0.05], [1.15, 1.2, 0.1], toon(P.g)));
  doorPivot.add(door);
  add(doorPivot, 147);
  const doorLight = new THREE.PointLight("#FF9A3C", 0, 7, 1.4);
  doorLight.position.set(0.2, 1.3, 2.3);
  scene.add(doorLight);

  // ---- the five room windows, in room order: Foyer, Cellar, Clock Tower, Portrait Gallery, Kitchen
  type Win = { pane: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; light: THREE.PointLight; lit: boolean };
  const windows: Win[] = [];
  const DARK = new THREE.Color("#141B33");
  const window_ = (x: number, y0: number, y1: number, w: number, z: number, pid: number, round = false) => {
    add(box([x - w / 2 - 0.12, y0 - 0.12, z - 0.05], [x + w / 2 + 0.12, y1 + 0.12, z + 0.08], trim), pid);
    const geo = round ? new THREE.CircleGeometry(w / 2, 16) : new THREE.PlaneGeometry(w, y1 - y0);
    const pane = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: DARK.clone() }));
    pane.position.set(x, (y0 + y1) / 2, z + 0.09);
    pane.userData.pid = pid + 1;
    scene.add(pane);
    if (!round) {
      add(box([x - 0.04, y0, z + 0.09], [x + 0.04, y1, z + 0.13], trim), pid + 2);
      add(box([x - w / 2, (y0 + y1) / 2 - 0.04, z + 0.09], [x + w / 2, (y0 + y1) / 2 + 0.04, z + 0.13], trim), pid + 2);
    }
    const light = new THREE.PointLight("#FF9A3C", 0, 5, 1.6);
    light.position.set(x, (y0 + y1) / 2, z + 1.2);
    scene.add(light);
    windows.push({ pane, light, lit: false });
  };
  window_(-2.8, 1.4, 3.0, 1.2, 2.5, 150); // the Foyer
  window_(-2.8, 0.15, 0.55, 1.0, 2.5, 154); // the Cellar's grate
  window_(5.2, 7.6, 8.8, 1.3, 2.7, 158, true); // the Clock Tower's face
  window_(0, 7.85, 8.65, 1.0, 2.3, 162); // the Portrait Gallery's dormer
  window_(2.8, 1.4, 3.0, 1.2, 2.5, 166); // the Kitchen
  // the clock's hands, always at a minute to midnight
  add(box([5.16, 8.2, 2.84], [5.24, 8.68, 2.88], iron), 170);
  add(box([5.0, 8.16, 2.84], [5.24, 8.24, 2.88], iron), 170);
  // two more upstairs windows that never light: nobody lives there
  for (const x of [-2.3, 2.3]) {
    add(box([x - 0.62, 5.3, 1.95], [x + 0.62, 6.9, 2.05], trim), 172);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.4), new THREE.MeshBasicMaterial({ color: "#1D2A4F" }));
    p.position.set(x, 6.1, 2.06);
    p.userData.pid = 173;
    scene.add(p);
  }

  // ---- the grounds: an iron fence with a gate gap, graves, dead trees, jack-o'-lanterns
  for (let x = -9; x <= 9.01; x += 0.75) {
    if (Math.abs(x) < 1.3) continue;
    add(box([x - 0.05, 0, 9.6], [x + 0.05, 1.3, 9.7], iron), 180);
    add(spire(x, 1.3, 9.65, 0.07, 0.22, iron), 180);
  }
  for (const y of [0.45, 1.05]) {
    add(box([-9, y, 9.62], [-1.3, y + 0.07, 9.68], iron), 181);
    add(box([1.3, y, 9.62], [9, y + 0.07, 9.68], iron), 181);
  }
  const r = rng(11);
  for (const [gx, gz] of [[-7.5, 3.5], [-6.2, 5.2], [-8.4, 6.4], [-5.3, 7.4], [6.8, 6.6], [8.2, 5.0]]) {
    const g = new THREE.Group();
    g.add(box([-0.32, 0, -0.1], [0.32, 0.7, 0.1], grave));
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 10, 1, false, 0, Math.PI), grave);
    top.rotation.set(Math.PI / 2, 0, Math.PI / 2);
    top.position.y = 0.7;
    g.add(top);
    g.position.set(gx, 0, gz);
    g.rotation.set((r() - 0.5) * 0.25, (r() - 0.5) * 0.6, (r() - 0.5) * 0.2);
    add(g, 190);
  }
  const tree = (tx: number, tz: number, h: number, seed: number) => {
    const t = new THREE.Group();
    const tr = rng(seed);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, h, 6), bark);
    trunk.position.y = h / 2;
    t.add(trunk);
    for (let i = 0; i < 5; i++) {
      const len = 0.9 + tr() * 1.3;
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.1, len, 5), bark);
      b.geometry.translate(0, len / 2, 0);
      b.position.y = h * (0.45 + i * 0.11);
      b.rotation.set((tr() - 0.5) * 1.2, tr() * Math.PI * 2, (i % 2 ? 1 : -1) * (0.6 + tr() * 0.6));
      t.add(b);
    }
    t.position.set(tx, 0, tz);
    t.traverse((o) => { o.castShadow = true; });
    add(t, 192 + (seed % 5));
  };
  tree(-9.5, -1.5, 5.5, 3);
  tree(9.2, 2.5, 4.6, 7);
  tree(-10.5, 4.5, 3.8, 9);
  for (const [jx, jz] of [[-1.6, 3.95], [1.6, 3.95], [-0.95, 9.2], [0.95, 9.2]]) add(jackOLantern(jx, 0, jz, 1.1), 200);

  // ---- light: moonlight from up and left, a violet night, warm windows
  scene.add(new THREE.AmbientLight("#6A5A9A", 1.8));
  const moon = new THREE.DirectionalLight("#9CC2F5", 4.2);
  moon.position.set(-12, 16, 10);
  moon.target.position.set(0, 2, 0);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  moon.shadow.bias = -0.002;
  moon.shadow.normalBias = 0.03;
  Object.assign(moon.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 50 });
  scene.add(moon, moon.target);

  // ---- bats, circling the tower
  const bats = [0, 1, 2, 3].map((i) => {
    const b = new Billboard(bat, { pid: 60 + i, noInfo: false });
    scene.add(b.group);
    billboards.push(b);
    return { b, phase: i * 1.7, radius: 3 + i * 0.9, height: 10 + (i % 2) * 1.6, speed: 0.55 + i * 0.12 };
  });

  // ---- the sky: drawn at the render grid's size so its pixels are the scene's pixels
  const sky = (w: number, h: number, moonX = 0.2) => {
    const sr = rng(5);
    scene.background = canvasTexture(w, h, (g) => {
      px(g, 0, 0, P.K, w, h);
      // bands of night, darker at the top
      px(g, 0, Math.floor(h * 0.55), X.moonDeep, w, h);
      for (let x = 0; x < w; x += 2) px(g, x, Math.floor(h * 0.55) - 1, X.moonDeep, 1, 1);
      for (let i = 0; i < (w * h) / 90; i++) px(g, Math.floor(sr() * w), Math.floor(sr() * h * 0.6), sr() < 0.25 ? P.W : P.x);
      // the moon, high on the left, with a halo and two craters
      const mx = Math.floor(w * moonX), my = Math.floor(h * 0.2), R = Math.max(7, Math.floor(Math.min(w, h) * 0.12));
      for (let y = -R - 4; y <= R + 4; y++)
        for (let x = -R - 4; x <= R + 4; x++) {
          const d = Math.hypot(x, y);
          if (d <= R) px(g, mx + x, my + y, d < R - 2 ? P.W : P.w);
          else if (d <= R + 3 && (x + y) % 2 === 0) px(g, mx + x, my + y, X.moonLight);
        }
      px(g, mx - Math.floor(R / 3), my - Math.floor(R / 4), P.x, 3, 2);
      px(g, mx + Math.floor(R / 4), my + Math.floor(R / 3), P.x, 2, 2);
    }, false);
  };
  sky(320, 180);

  return {
    scene,
    setLit: (n) =>
      windows.forEach((win, i) => {
        win.lit = i < n;
        if (!win.lit) { win.pane.material.color.copy(DARK); win.light.intensity = 0; }
      }),
    openDoor: (p) => {
      doorPivot.rotation.y = -p * 1.9;
      doorLight.intensity = p * 4;
    },
    sky,
    update: (dt, t, camera, reducedMotion) => {
      windows.forEach((win, i) => {
        if (!win.lit) return;
        const f = reducedMotion ? 1 : 0.9 + 0.07 * Math.sin(t * 7 + i * 2.3) + 0.03 * Math.sin(t * 19 + i);
        win.pane.material.color.set(P.y).multiplyScalar(f);
        win.light.intensity = 3 * f;
      });
      for (const v of bats) {
        const a = (reducedMotion ? 0 : t) * v.speed + v.phase;
        v.b.position.set(5.2 + Math.cos(a) * v.radius, v.height + Math.sin(a * 2) * 0.5, 1.5 + Math.sin(a) * v.radius);
        v.b.flipX = Math.sin(a) < 0;
      }
      for (const b of billboards) b.update(dt, camera, reducedMotion);
    },
  };
};
