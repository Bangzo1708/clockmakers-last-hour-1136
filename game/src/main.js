// main.js — wires the room, the HUD and the puzzles together: rendering,
// mouse hotspots, keyboard play, the room timer and screenshot states.

import { freshState, nextHint, say, shotState } from './state.js';
import { roomSvg } from './room.js';
import { clickHotspot, pressKeypad, turnDial } from './puzzles.js';
import { inventoryTray, messageBar, panelHtml, topBar } from './hud.js';
import { sfx, startRoomTone } from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) document.body.classList.add('shot'); // settled frame for screenshots
let state = shot ? shotState(shot) : freshState();

const roomEl = document.getElementById('room');
const topEl = document.getElementById('topbar');
const msgEl = document.getElementById('messagebar');
const trayEl = document.getElementById('tray');
const panelEl = document.getElementById('panel-root');

function render() {
  roomEl.innerHTML = roomSvg(state);
  topEl.innerHTML = topBar(state);
  msgEl.innerHTML = messageBar(state);
  trayEl.innerHTML = inventoryTray(state);
  panelEl.innerHTML = panelHtml(state);
}

function useHint() {
  if (state.flags.doorOpen) return;
  state.hintsUsed += 1;
  sfx.chime();
  say(state, `Hint: ${nextHint(state)}`);
  render();
}

function restart() {
  state = freshState();
  sfx.click();
  render();
}

document.addEventListener('click', (event) => {
  if (!shot) startRoomTone(); // first touch wakes the workshop's tick
  const actionEl = event.target.closest('[data-action]');
  if (actionEl) {
    const action = actionEl.dataset.action;
    if (action === 'hint') useHint();
    else if (action === 'restart') restart();
    else if (action === 'close-panel') {
      // Backdrop clicks close; clicks inside the panel itself do not.
      if (actionEl.classList.contains('panel-backdrop') && event.target.closest('.panel')) return;
      state.panel = null;
      sfx.click();
      render();
    } else if (action === 'select') {
      const item = actionEl.dataset.item;
      state.selected = state.selected === item ? null : item;
      sfx.click();
      render();
    } else if (action === 'dial') {
      turnDial(state, actionEl.dataset.part, Number(actionEl.dataset.delta));
      render();
    } else if (action === 'keypad') {
      const digit = actionEl.dataset.digit;
      pressKeypad(state, digit === '⌫' ? 'clear' : digit);
      render();
    }
    return;
  }
  const hot = event.target.closest('[data-hotspot]');
  if (hot && !state.panel) {
    clickHotspot(state, hot.dataset.hotspot);
    render();
  }
});

document.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === 'Escape' && state.panel && state.panel !== 'ending') {
    state.panel = null;
    render();
    return;
  }
  if (key === 'h' || key === 'H') { useHint(); return; }
  if (key === 'r' || key === 'R') { restart(); return; }
  if (state.panel === 'keypad' && /^[0-9]$/.test(key)) {
    pressKeypad(state, key);
    render();
    return;
  }
  if (state.panel === 'dial') {
    const moves = { ArrowLeft: ['minute', -1], ArrowRight: ['minute', 1], ArrowUp: ['hour', 1], ArrowDown: ['hour', -1] };
    if (moves[key]) {
      event.preventDefault();
      turnDial(state, moves[key][0], moves[key][1]);
      render();
    }
    return;
  }
  if (/^[1-5]$/.test(key)) {
    const item = state.inventory[Number(key) - 1];
    if (item) {
      state.selected = state.selected === item ? null : item;
      sfx.click();
      render();
    }
  }
});

// The room timer: one quiet tick a second, frozen in screenshot states and
// once the door is open.
if (!shot) {
  setInterval(() => {
    if (state.flags.doorOpen) return;
    state.elapsed = Math.floor((Date.now() - state.startedAt) / 1000);
    const timer = document.getElementById('timer');
    if (timer) {
      const m = String(Math.floor(state.elapsed / 60)).padStart(2, '0');
      const sec = String(state.elapsed % 60).padStart(2, '0');
      timer.textContent = `${m}:${sec}`;
    }
    if (state.elapsed > 0 && state.elapsed % 60 === 0) sfx.tick();
  }, 500);
}

render();
