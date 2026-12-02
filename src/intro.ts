import * as THREE from "three";
import { Sound } from "./game/audio";
import { buildExterior, frameExterior } from "./game/exterior";
import { SCENE_PALETTE, UNIT_PX } from "./game/look";
import { createPipeline } from "./game/pipeline";

/**
 * The trailer's opening shot, rendered in the game's own engine (tools/intro.html, a dev tool; it is not part
 * of the shipped game). A slow orbit of the house under the moon, lightning, the five room windows lighting
 * one by one, a push in to the front door as it opens, then the title. ?outro is the closing shot instead. ?t=seconds freezes one moment;
 * otherwise it plays once from window.__intro.play(), so a recorder can start it on cue.
 */
const canvas = document.getElementById("view") as HTMLCanvasElement;
const pipeline = createPipeline(canvas, UNIT_PX, {
  palette: SCENE_PALETTE,
  fog: { color: "#07050C", start: 34, density: 0.05 },
  ao: 0.3,
  lift: [0.035, 0.012, 0.07],
  gain: [1.06, 1.0, 0.95],
  rimLight: 1.45,
});
const house = buildExterior();
const sound = new Sound();
const $ = (id: string) => document.getElementById(id)!;

let scale = 6;
const resize = () => {
  scale = Math.max(2, Math.round(innerHeight / 190));
  let w = Math.ceil(innerWidth / scale) + 2, h = Math.ceil(innerHeight / scale) + 2;
  w += w % 2;
  h += h % 2;
  pipeline.resize(w, h);
  house.sky(w, h);
  canvas.style.width = `${w * scale}px`;
  canvas.style.height = `${h * scale}px`;
  canvas.style.transform = `translate(${-scale}px, ${-scale}px)`;
};
addEventListener("resize", resize);
resize();

const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const span = (t: number, a: number, b: number) => ease((t - a) / (b - a));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** The shot list, in seconds. */
const T = { orbitEnd: 5, bolt: 5, firstWindow: 5.7, windowGap: 0.55, pushIn: 8.7, door: 9.9, doorOpen: 11.1, black: 11.6, title: 12.2, end: 16 };
const ROOM_NAMES = ["The Foyer", "The Cellar", "The Clock Tower", "The Portrait Gallery", "The Kitchen"];

const OUTRO = new URLSearchParams(location.search).has("outro");

/** The closing shot (?outro): every window lit, the door ajar, a slow drift around the house. */
const outro = (t: number) => {
  frameExterior(pipeline.camera, mix(-0.55, 0.05, ease(t / 12)), 0.28, 0.72, new THREE.Vector3(0, 4.6, 0));
  house.setLit(5);
  house.openDoor(0.35);
  $("fade").style.opacity = String(t < 0.8 ? 1 - t / 0.8 : 0);
  return 5;
};

/** Poses the whole shot at time `t` (seconds). Sounds fire separately, once, as their moments pass. */
const pose = (t: number) => {
  if (OUTRO) return outro(t);
  const orbit = span(t, 0, T.orbitEnd);
  const push = span(t, T.pushIn, T.black);
  const yaw = mix(mix(-0.78, -0.32, orbit), 0, push);
  const pitch = mix(0.32, 0.16, push);
  const zoom = mix(mix(0.62, 0.74, orbit), 2.6, push * push);
  const target = new THREE.Vector3(0, mix(4.6, 1.8, push), mix(0, 2.6, push));
  frameExterior(pipeline.camera, yaw, pitch, zoom, target);
  const lit = t < T.firstWindow ? 0 : Math.min(5, 1 + Math.floor((t - T.firstWindow) / T.windowGap));
  house.setLit(lit);
  house.openDoor(span(t, T.door, T.doorOpen));
  // lightning: a bright strike, then a weaker second flicker
  const since = t - T.bolt;
  pipeline.effects.flash = since >= 0 && since < 0.9 ? (since < 0.12 ? 0.95 : since > 0.25 && since < 0.33 ? 0.6 : Math.max(0, 0.5 - since)) : 0;
  pipeline.effects.flashColor.set("#DCC8FF");
  pipeline.effects.vignette = 0.42;
  $("fade").style.opacity = String(t < 1.2 ? 1 - t / 1.2 : t > T.black ? Math.min(1, (t - T.black) / 0.5) : 0);
  $("kicker").classList.toggle("on", t > 1 && t < 4.3);
  $("rooms").textContent = lit > 0 ? ROOM_NAMES[lit - 1] : "";
  $("rooms").classList.toggle("on", lit > 0 && t < T.pushIn + 0.3);
  $("title").classList.toggle("on", t > T.title && t < T.end - 0.4);
  return lit;
};

const cues: [number, () => void][] = [
  [0, () => { sound.start(); sound.movieStart(); }],
  [T.bolt, () => sound.thunder()],
  ...ROOM_NAMES.map((_, i) => [T.firstWindow + i * T.windowGap, () => sound.chime(i)] as [number, () => void]),
  [T.door, () => sound.open()],
  [T.title, () => sound.freed()],
  [T.end - 1.2, () => sound.movieStop()],
];

let clock = 0;
let playing = false;
let fired = 0;
const freezeAt = Number(new URLSearchParams(location.search).get("t") ?? NaN);
let last = performance.now();
const frame = (now: number) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (playing) clock += dt;
  const t = Number.isFinite(freezeAt) ? freezeAt : clock;
  while (playing && !OUTRO && fired < cues.length && cues[fired][0] <= t) cues[fired++][1]();
  pose(t);
  house.update(dt, t, pipeline.camera, false);
  pipeline.render(house.scene);
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);

Object.assign(window, {
  __intro: {
    play: () => { clock = 0; fired = 0; playing = true; },
    length: T.end,
    get time() { return clock; },
  },
});
