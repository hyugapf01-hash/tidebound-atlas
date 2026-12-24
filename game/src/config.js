// Tidebound Atlas — shared constants: view size, world size, speeds, palette, key names.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 5200, height: 3800 };
export const DAY_SECONDS = 360; // one full delivery day, dawn to sunset
export const SPEEDS = { foot: 235, bike: 430, boat: 385, sprintBonus: 1.45 };
export const PARCEL_COUNT = 8;

export const PALETTE = {
  deepSea: '#14506e', sea: '#1d6f8e', shallow: '#3d9db4', foam: '#cfeef2',
  sand: '#eed9a3', grass: '#79b657', grassDark: '#5d9a45', meadow: '#9ccb6d',
  forest: '#3f7d4a', pine: '#2c5f43', rock: '#8d8a7d', road: '#d9bd85',
  roofRed: '#c2503e', roofTeal: '#2e7f86', roofPlum: '#7a4a72', wall: '#f4e6c8',
  ink: '#17303c', paper: '#fff6dd', gold: '#f2b544', coral: '#ef6f53',
};

export const KEYS = {
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  interact: ['KeyE'], map: ['KeyM', 'Tab'], sprint: ['ShiftLeft', 'ShiftRight'],
  pause: ['KeyP'], mute: ['KeyN'], restart: ['KeyR'], confirm: ['Enter', 'Space'],
};

export function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
export function angleTo(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); }

/** Deterministic seeded random so the archipelago is the same for every courier. */
export function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
