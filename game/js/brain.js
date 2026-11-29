// Cinder Clash — CPU autopilot. A range state machine that re-decides every
// `react` frames, with a seeded RNG so matches replay exactly. Pure logic;
// the shell feeds its output into stepMatch as an input object.

import { blankInput } from './engine.js';

const DIFFICULTY = {
  easy: { react: 16, mistake: 0.22 },
  normal: { react: 10, mistake: 0.10 },
  hard: { react: 6, mistake: 0.04 },
};

export function makeBrain(difficulty, rng) {
  const cfg = DIFFICULTY[difficulty] || DIFFICULTY.normal;
  return {
    difficulty,
    react: cfg.react,
    mistake: cfg.mistake,
    rng,
    plan: blankInput(),
    planUntil: 0,
    frame: 0,
  };
}

function foeWindingUp(foe) {
  if (foe.state !== 'attack' || foe.attack === null) return false;
  const move = foe.def.moves[foe.attack];
  return foe.attackT < move.startup;
}

function pickAttack(brain, dist, me, foe) {
  const r = brain.rng();
  const rushReady = me.meter >= 50;
  if (rushReady && r < 0.18) return 'rush';
  if (r < 0.42) return 'jab';
  if (r < 0.72) return 'kick';
  if (r < 0.86) return 'sweep';
  return 'jab';
}

function decide(brain, match, index) {
  const me = match.fighters[index];
  const foe = match.fighters[1 - index];
  const input = blankInput();
  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const away = toward === 'right' ? 'left' : 'right';
  const r = brain.rng;

  // Occasional mistake: freeze in place for one decision window.
  if (r() < brain.mistake) {
    brain.plan = input;
    brain.planUntil = brain.frame + brain.react;
    return;
  }

  // Block a winding-up foe that is close enough to hurt.
  const lowHp = me.hp <= 25;
  const blockChance = 0.34 + (lowHp ? 0.15 : 0);
  if (dist <= 150 && foeWindingUp(foe) && r() < blockChance) {
    input.block = true;
    brain.plan = input;
    brain.planUntil = brain.frame + Math.max(4, brain.react - 2);
    return;
  }

  if (dist > 330) {
    // Far: close the gap, or throw a bolt when it is off cooldown.
    if (me.boltCooldown <= 0 && r() < 0.38) {
      input.bolt = true;
    } else {
      input[toward] = true;
    }
  } else if (dist > 150) {
    // Mid: keep walking in; rush a hurt foe when the meter is full.
    const roll = r();
    if (me.meter >= 50 && foe.hp <= 25 && roll < 0.30) {
      input.rush = true;
    } else if (me.boltCooldown <= 0 && roll < 0.44) {
      input.bolt = true;
    } else if (roll < 0.53) {
      input.jump = true;
      input[toward] = true; // jump-in
    } else {
      input[toward] = true;
    }
  } else {
    // Close: strike. Never swing at a downed foe — walk in and wait instead.
    if (foe.state === 'down') {
      input[toward] = true;
    } else if (lowHp && r() < 0.22) {
      input[away] = true;
    } else {
      input[pickAttack(brain, dist, me, foe)] = true;
    }
  }

  brain.plan = input;
  brain.planUntil = brain.frame + brain.react;
}

// One frame of CPU input. Attack edges live only on the decision frame;
// movement and block are held until the next decision.
export function decideBrain(brain, match, index) {
  brain.frame++;
  if (brain.frame >= brain.planUntil || match.phase !== 'fight') {
    if (match.phase === 'fight') decide(brain, match, index);
  }
  const out = { ...brain.plan };
  // Attacks are edge-triggered: fire once, then clear so they do not repeat.
  brain.plan.jab = false;
  brain.plan.kick = false;
  brain.plan.sweep = false;
  brain.plan.bolt = false;
  brain.plan.rush = false;
  brain.plan.jump = false;
  return out;
}
