// Cinder Clash — fighter definitions and arena constants.
// Pure data + a tiny seeded RNG. No DOM, no network, no side effects.

export const ARENA = {
  width: 1280,
  height: 720,
  floorY: 600,
  wallLeft: 64,
  wallRight: 1216,
  gravity: 2600, // px per second squared
  roundSeconds: 60,
  replaySeconds: 30,
  introFrames: 100,
  roundEndHold: 170,
  downFrames: 42,
};

// A move's frame data. Times are in 60 Hz frames; ranges and damage in px / HP.
export const MOVES = {
  jab:   { startup: 4,  active: 3,  recovery: 8,  range: 62,  damage: 4,  stun: 10, knockback: 90,  kind: 'jab' },
  kick:  { startup: 8,  active: 4,  recovery: 14, range: 96,  damage: 7,  stun: 14, knockback: 170, kind: 'kick' },
  sweep: { startup: 12, active: 4,  recovery: 20, range: 112, damage: 6,  stun: 20, knockback: 210, kind: 'sweep', knockdown: true },
  bolt:  { startup: 14, active: 2,  recovery: 22, range: 0,   damage: 8,  stun: 12, knockback: 120, kind: 'bolt', cooldown: 80, speed: 560 },
  rush:  { startup: 10, active: 10, recovery: 18, range: 90,  damage: 10, stun: 16, knockback: 300, kind: 'rush', meter: 50, travel: 150 },
};

// Doru's table overrides the shared frame data where he differs.
export const DORU_MOVES = {
  jab:   { startup: 5,  active: 3,  recovery: 10, range: 66,  damage: 5,  stun: 11, knockback: 110, kind: 'jab' },
  kick:  { startup: 9,  active: 4,  recovery: 16, range: 102, damage: 9,  stun: 15, knockback: 200, kind: 'kick' },
  sweep: { startup: 14, active: 5,  recovery: 22, range: 124, damage: 8,  stun: 22, knockback: 240, kind: 'sweep', knockdown: true },
  bolt:  { startup: 18, active: 2,  recovery: 26, range: 0,   damage: 9,  stun: 12, knockback: 130, kind: 'bolt', cooldown: 100, speed: 470 },
  rush:  { startup: 12, active: 12, recovery: 20, range: 95,  damage: 12, stun: 18, knockback: 340, kind: 'rush', meter: 50, travel: 165 },
};

export const FIGHTER_DEFS = [
  {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Swift',
    color: '#e8442e',
    trim: '#ffb03a',
    dark: '#8f1f12',
    height: 172,
    width: 70,
    walkSpeed: 320,
    jumpSpeed: 900,
    moves: MOVES,
    blurb: 'Fast hands, long flame. Jab to keep them out, bolt to punish the walk-in.',
  },
  {
    id: 'doru',
    name: 'DORU',
    title: 'the Stone Bulwark',
    color: '#2e7f8c',
    trim: '#d8cdb4',
    dark: '#173f46',
    height: 192,
    width: 86,
    walkSpeed: 275,
    jumpSpeed: 820,
    moves: DORU_MOVES,
    blurb: 'Slow feet, heavy stone. One clean kick turns the whole round around.',
  },
];

// Deterministic RNG (mulberry32) so CPU matches and screenshots replay exactly.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Total frames a move occupies from its first startup frame to recovery end.
export function moveTotalFrames(move) {
  return move.startup + move.active + move.recovery;
}

// Where each fighter stands when a round begins (facing each other).
export const SPAWN_X = [430, 850];

// A fresh fighter body. x is the feet-center position; y is the floor.
export function makeFighter(defIndex, x, facing) {
  const def = FIGHTER_DEFS[defIndex];
  return {
    defIndex,
    def,
    x,
    y: ARENA.floorY,
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    meter: 0,
    state: 'idle', // idle | walk | jump | attack | block | hit | down | ko | win
    stateT: 0,
    attack: null, // move key while attacking
    attackT: 0,
    attackLanded: false,
    boltCooldown: 0,
    onGround: true,
    blocking: false,
  };
}
