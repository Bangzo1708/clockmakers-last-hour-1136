// hud.js — everything around the room: title bar, timer, objective, the
// inventory tray, and the close-up panels (note, winding dials, keypad,
// ending). Pure rendering from state; main.js owns the events.

import { ITEMS, formatClock, starRating } from './state.js';
import { itemIcon } from './room.js';

export function topBar(s) {
  return `<div class="brand">
      <span class="brand-gear" aria-hidden="true">⚙</span>
      <div>
        <h1>The Clockmaker's Last Hour</h1>
        <p>One room. Three locks. Out before the last bell.</p>
      </div>
    </div>
    <div class="top-actions">
      <div class="lock-pips" title="Locks opened: drawer, gear panel, safe">
        ${[['drawerOpen', 'Drawer'], ['panelOpen', 'Panel'], ['safeOpen', 'Safe']]
          .map(([flag, label]) => `<span class="pip ${s.flags[flag] ? 'open' : ''}">${s.flags[flag] ? '✓' : '🔒'} ${label}</span>`).join('')}
      </div>
      <div class="timer" title="Time in the room"><span>⏱</span><strong id="timer">${formatClock(s.elapsed)}</strong></div>
      <button class="hud-btn" data-action="hint" title="A nudge, when the room has stalled (H)">💡 Hint</button>
      <button class="hud-btn" data-action="restart" title="Start the hour over (R)">↺ Restart</button>
    </div>`;
}

export function inventoryTray(s) {
  const slots = [];
  for (let i = 0; i < 5; i++) {
    const item = s.inventory[i];
    if (item) {
      const meta = ITEMS[item];
      slots.push(`<button class="slot filled ${s.selected === item ? 'selected' : ''}" data-action="select" data-item="${item}" title="${meta.blurb}">
        ${itemIcon(meta.icon)}<span>${meta.name}</span></button>`);
    } else {
      slots.push(`<div class="slot empty"><span class="slot-ghost">·</span><span>empty</span></div>`);
    }
  }
  const held = s.selected ? ITEMS[s.selected] : null;
  return `<div class="tray-label">INVENTORY<br><small>what you have found</small></div>
    <div class="slots">${slots.join('')}</div>
    <div class="held">${held
      ? `<strong>${held.name}</strong><p>${held.blurb}</p><p class="held-hint">Click where it belongs in the room.</p>`
      : `<strong>Hands empty</strong><p>Click objects in the room to search them.</p><p class="held-hint">Keys: H hint · Esc close · 1–5 select item</p>`}
    </div>`;
}

export function messageBar(s) {
  return `<p class="message">${s.message}</p>
    <p class="objective"><span>Objective</span> ${s.objective}</p>`;
}

function panelShell(title, body, extraClass = '') {
  return `<div class="panel-backdrop" data-action="close-panel">
    <section class="panel ${extraClass}" role="dialog" aria-label="${title}">
      <button class="panel-close" data-action="close-panel" aria-label="Close">✕</button>
      <h2>${title}</h2>
      ${body}
    </section>
  </div>`;
}

export function panelHtml(s) {
  if (!s.panel) return '';
  if (s.panel === 'note') {
    return panelShell('The Torn Note', `
      <div class="note-paper">
        <p class="note-hand">She stopped at <strong>eleven forty-seven</strong>.</p>
        <p class="note-hand">Wind her back to that minute,<br>and she will show you what she keeps.</p>
        <p class="note-sign">— E. Vane, clockmaker</p>
      </div>
      <p class="panel-note">The great clock, then. But its hands would not move — a gear is missing.</p>
      <button class="big-btn" data-action="close-panel">Fold the note away</button>`, 'panel-note-wrap');
  }
  if (s.panel === 'dial') {
    const hh = String(s.clock.hour).padStart(2, '0');
    const mm = String(s.clock.minute).padStart(2, '0');
    return panelShell('Wind the Hands', `
      <p class="panel-note">The star gear turns. Set the great clock to the minute in the note.</p>
      <div class="dial-readout"><span>${hh}</span><em>:</em><span>${mm}</span></div>
      <div class="dial-controls">
        <div class="dial-group"><label>Hour</label>
          <button data-action="dial" data-part="hour" data-delta="-1" aria-label="Hour back">−</button>
          <button data-action="dial" data-part="hour" data-delta="1" aria-label="Hour forward">+</button>
        </div>
        <div class="dial-group"><label>Minute</label>
          <button data-action="dial" data-part="minute" data-delta="-1" aria-label="Minute back">−</button>
          <button data-action="dial" data-part="minute" data-delta="1" aria-label="Minute forward">+</button>
          <button data-action="dial" data-part="minute" data-delta="10" aria-label="Ten minutes forward">+10</button>
        </div>
      </div>
      <p class="panel-note small">Arrow keys work too: ← → minutes, ↑ ↓ hours.</p>`, 'panel-dial');
  }
  if (s.panel === 'keypad') {
    const shown = s.keypad.padEnd(3, '·').split('').join(' ');
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', '⌫']
      .map((k) => k === 'clear'
        ? `<button class="key key-wide" data-action="keypad" data-digit="clear">CLR</button>`
        : `<button class="key" data-action="keypad" data-digit="${k}">${k}</button>`)
      .join('');
    return panelShell('Keypad Safe', `
      <p class="panel-note">Three digits. The room has been showing them all along — three stopped clocks, left to right.</p>
      <div class="keypad-display">${shown}</div>
      <div class="keypad-grid">${keys}</div>
      <p class="panel-note small">Or type the digits on your keyboard.</p>`, 'panel-keypad');
  }
  if (s.panel === 'ending') {
    const stars = starRating(s);
    return panelShell('You Escaped', `
      <div class="ending-moon" aria-hidden="true">☾</div>
      <p class="ending-line">The iron key turned, the padlock fell, and the cold night
      took you in. Behind you, the great clock struck twelve — and stopped,
      satisfied, at last.</p>
      <div class="ending-stats">
        <div><span>Time in the room</span><strong>${formatClock(s.elapsed)}</strong></div>
        <div><span>Hints used</span><strong>${s.hintsUsed}</strong></div>
        <div><span>Rating</span><strong class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</strong></div>
      </div>
      <button class="big-btn" data-action="restart">Play the hour again</button>`, 'panel-ending');
  }
  return '';
}
