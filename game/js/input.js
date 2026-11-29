// Cinder Clash — keyboard input. Movement keys are held; attack keys are
// edge-triggered (one press = one move) and consumed once per frame by the loop.

import { blankInput } from './engine.js';

// [code, playerIndex, action]
const KEYMAP = [
  ['KeyA', 0, 'left'],
  ['KeyD', 0, 'right'],
  ['KeyW', 0, 'jump'],
  ['KeyS', 0, 'block'],
  ['KeyF', 0, 'jab'],
  ['KeyG', 0, 'kick'],
  ['KeyH', 0, 'sweep'],
  ['KeyR', 0, 'bolt'],
  ['KeyT', 0, 'rush'],
  ['ArrowLeft', 1, 'left'],
  ['ArrowRight', 1, 'right'],
  ['ArrowUp', 1, 'jump'],
  ['ArrowDown', 1, 'block'],
  ['KeyK', 1, 'jab'],
  ['KeyL', 1, 'kick'],
  ['Semicolon', 1, 'sweep'],
  ['KeyO', 1, 'bolt'],
  ['KeyP', 1, 'rush'],
];

// Only movement and block are held. Jump is edge-triggered like the attacks,
// so holding W does not bunny-hop the fighter on every landing.
const HELD = new Set(['left', 'right', 'block']);

export function createInput(onMenuKey) {
  const held = [new Set(), new Set()];
  const edges = [new Set(), new Set()];
  const downCodes = new Set();

  function lookup(code) {
    for (const [c, p, a] of KEYMAP) {
      if (c === code) return { player: p, action: a };
    }
    return null;
  }

  function onKeyDown(e) {
    if (e.repeat) return;
    const hit = lookup(e.code);
    if (hit) {
      e.preventDefault();
      downCodes.add(e.code);
      if (HELD.has(hit.action)) held[hit.player].add(hit.action);
      else edges[hit.player].add(hit.action);
      return;
    }
    // Menu / system keys reach the shell through one callback.
    if (['Digit1', 'Digit2', 'Digit0', 'KeyR', 'KeyT', 'KeyP', 'Enter', 'Space'].includes(e.code)) {
      if (onMenuKey) onMenuKey(e.code);
    }
  }

  function onKeyUp(e) {
    const hit = lookup(e.code);
    if (hit) {
      downCodes.delete(e.code);
      held[hit.player].delete(hit.action);
      edges[hit.player].delete(hit.action);
    }
  }

  function onBlur() {
    held[0].clear();
    held[1].clear();
    edges[0].clear();
    edges[1].clear();
    downCodes.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  // Read this frame's input for one player and clear its attack edges.
  function read(player) {
    const input = blankInput();
    for (const a of held[player]) input[a] = true;
    for (const a of edges[player]) input[a] = true;
    edges[player].clear();
    return input;
  }

  return { read, onKeyDown, onKeyUp };
}
