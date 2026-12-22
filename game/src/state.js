// state.js — the whole game state for The Clockmaker's Last Hour, plus the
// seeded screenshot states. One object, mutated only through the helpers here,
// so every puzzle step can be traced from a single place.

export const ITEMS = {
  brassKey: { name: 'Brass Key', icon: 'key-brass', blurb: 'Small, warm, smelling of machine oil.' },
  note: { name: 'Torn Note', icon: 'note', blurb: '“She stopped at eleven forty-seven. Wind her back.”' },
  screwdriver: { name: 'Screwdriver', icon: 'driver', blurb: 'Flat head, worn smooth by one careful hand.' },
  starGear: { name: 'Star Gear', icon: 'gear', blurb: 'Nine teeth. It wants to turn something.' },
  ironKey: { name: 'Iron Door Key', icon: 'key-iron', blurb: 'Heavy enough to be the way out.' },
};

export const SAFE_CODE = '419'; // the three stopped wall clocks: 4, 1 and 9
export const TARGET_HOUR = 11;
export const TARGET_MINUTE = 47;

export function freshState() {
  return {
    startedAt: Date.now(),
    elapsed: 0,
    hintsUsed: 0,
    inventory: [],
    selected: null,
    flags: {
      keyTaken: false,      // brass key lifted off the pendulum
      drawerOpen: false,    // lock 1: desk drawer
      panelOpen: false,     // lock 2: screwed gear panel
      gearFitted: false,    // star gear seated in the great clock
      clockSet: false,      // hands wound to 11:47, painting swung open
      safeOpen: false,      // lock 3: keypad safe behind the painting
      doorOpen: false,      // iron key turned, escaped
    },
    clock: { hour: 6, minute: 20 },
    keypad: '',
    message: 'The workshop door has locked itself. Midnight is coming.',
    objective: 'Look around. Something here is hiding in plain sight.',
    panel: null, // 'note' | 'dial' | 'keypad' | 'ending' | null
  };
}

export function has(state, item) {
  return state.inventory.includes(item);
}

export function give(state, item) {
  if (!has(state, item)) state.inventory.push(item);
}

export function take(state, item) {
  state.inventory = state.inventory.filter((i) => i !== item);
  if (state.selected === item) state.selected = null;
}

export function say(state, message, objective) {
  state.message = message;
  if (objective) state.objective = objective;
}

// Progressive hints: each press reveals the next step of the chain, never all
// of it at once, so a stalled player is nudged rather than carried.
const HINTS = [
  ['keyTaken', 'The pendulum is carrying something that is not part of the clock.'],
  ['drawerOpen', 'A small brass key fits a small brass lock. Try the desk.'],
  ['panelOpen', 'Four screws hold the gear panel. You own exactly the tool for that.'],
  ['gearFitted', 'The great clock is missing a gear. The star-shaped one, perhaps.'],
  ['clockSet', 'The note names a minute: eleven forty-seven. Wind the hands there.'],
  ['safeOpen', 'Three little clocks stopped at three different hours. Read them left to right.'],
  ['doorOpen', 'Iron key, iron lock. The door, before the last bell.'],
];

export function nextHint(state) {
  for (const [flag, text] of HINTS) {
    if (!state.flags[flag]) return text;
  }
  return 'You are already out. Breathe.';
}

export function starRating(state) {
  const minutes = state.elapsed / 60;
  let stars = 3;
  if (minutes > 6 || state.hintsUsed >= 3) stars = 2;
  if (minutes > 12 || state.hintsUsed >= 6) stars = 1;
  return stars;
}

// How many of the three locks are open, for the HUD pips and the ending.
export function locksOpened(state) {
  return ['drawerOpen', 'panelOpen', 'safeOpen'].filter((f) => state.flags[f]).length;
}

export function formatClock(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = Math.floor(totalSeconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// Deterministic states for screenshots (?shot=cover|keypad|safe|ending).
// Each one is a real mid-game moment a player passes through, seeded so the
// render is identical on every capture.
export function shotState(kind) {
  const s = freshState();
  s.elapsed = 214;
  if (kind === 'cover' || kind === 'keypad' || kind === 'safe' || kind === 'ending') {
    s.flags.keyTaken = true;
    s.flags.drawerOpen = true;
    s.flags.panelOpen = true;
    s.flags.gearFitted = true;
    s.flags.clockSet = true;
    s.clock = { hour: TARGET_HOUR, minute: TARGET_MINUTE };
    give(s, 'note');
    give(s, 'screwdriver');
    s.selected = 'note';
    say(s, 'The painting swung open. A safe, and a keypad waiting for three digits.',
      'Three stopped clocks. Three digits. Read them left to right.');
  }
  if (kind === 'keypad') {
    s.keypad = '41';
    s.panel = 'keypad';
  }
  if (kind === 'safe') {
    s.flags.safeOpen = true;
    give(s, 'ironKey');
    s.selected = 'ironKey';
    say(s, 'The safe sighs open. Inside: the iron door key, still cold.',
      'Use the iron key on the workshop door.');
  }
  if (kind === 'ending') {
    s.flags.safeOpen = true;
    s.flags.doorOpen = true;
    s.elapsed = 342;
    s.panel = 'ending';
    say(s, 'Cold night air. The tower bell begins to toll behind you.', 'You escaped.');
  }
  return s;
}
