// puzzles.js — the chain of locks. Each hotspot answers according to what
// the player holds and what is already open; wrong attempts explain themselves
// in the room's voice instead of failing silently.
//
//   brass key on the pendulum  ->  desk drawer  ->  note + screwdriver
//   screwdriver                ->  gear panel   ->  star gear
//   star gear + note's minute  ->  great clock  ->  painting swings open
//   three stopped clocks       ->  keypad safe  ->  iron door key  ->  out

import { SAFE_CODE, TARGET_HOUR, TARGET_MINUTE, give, has, say, take } from './state.js';
import { sfx } from './audio.js';

export function clickHotspot(s, spot) {
  const f = s.flags;
  switch (spot) {
    case 'pendulum':
      if (!f.keyTaken) {
        f.keyTaken = true;
        give(s, 'brassKey');
        s.selected = 'brassKey';
        sfx.pickup();
        say(s, 'A brass key, hooked on the pendulum bob — hiding in plain sight.',
          'A small brass key fits a small brass lock. The desk, perhaps.');
      } else {
        sfx.tick();
        say(s, 'Tick. Tock. The pendulum keeps its own counsel now.');
      }
      break;

    case 'drawer':
      if (f.drawerOpen) {
        sfx.paper();
        s.panel = 'note';
        say(s, 'The note again: “She stopped at eleven forty-seven. Wind her back.”');
      } else if (has(s, 'brassKey')) {
        f.drawerOpen = true;
        take(s, 'brassKey');
        give(s, 'note');
        give(s, 'screwdriver');
        sfx.unlock();
        setTimeout(() => sfx.drawer(), 160);
        s.panel = 'note';
        say(s, 'The drawer slides open: a torn note and a screwdriver.',
          'Read the note. Then find what the screwdriver opens.');
      } else {
        sfx.denied();
        say(s, 'Locked. A small brass keyhole, polished bright by use.',
          'Find the drawer key. It will not be far — look where time hangs.');
      }
      break;

    case 'panel':
      if (f.panelOpen && !has(s, 'starGear') && !f.gearFitted) {
        give(s, 'starGear');
        s.selected = 'starGear';
        sfx.pickup();
        say(s, 'You lift out the star gear. Nine teeth, still warm.',
          'Seat the star gear in the great clock.');
      } else if (f.panelOpen) {
        sfx.click();
        say(s, 'The panel hangs open. Nothing left inside but dust and oil.');
      } else if (has(s, 'screwdriver')) {
        f.panelOpen = true;
        sfx.screw();
        setTimeout(() => sfx.unlock(), 420);
        say(s, 'Four screws out. Behind the panel: a star gear, waiting.',
          'Take the star gear from the panel.');
      } else {
        sfx.denied();
        say(s, 'A steel gear panel, held by four flat-head screws.',
          'You need a screwdriver. Locked drawers keep such things.');
      }
      break;

    case 'clockFace':
      if (!f.gearFitted && has(s, 'starGear')) {
        f.gearFitted = true;
        take(s, 'starGear');
        sfx.ratchet();
        setTimeout(() => sfx.chime(), 260);
        s.panel = 'dial';
        say(s, 'The star gear seats with a deep, satisfied clunk. The hands can move.',
          'Wind the hands to the minute in the note: eleven forty-seven.');
      } else if (!f.gearFitted) {
        sfx.denied();
        say(s, 'The hands refuse to move. A gear is missing from the movement.',
          'Find the missing gear. Something screwed shut may hold it.');
      } else if (!f.clockSet) {
        s.panel = 'dial';
        sfx.click();
        say(s, 'The winding dials turn freely now. Eleven forty-seven…');
      } else {
        sfx.bell();
        say(s, 'Eleven forty-seven. The clock holds that minute like a held breath.');
      }
      break;

    case 'painting':
      if (f.clockSet) {
        sfx.click();
        say(s, '“The Hour She Left”, swung aside. The safe was behind her all along.',
          'Open the keypad safe. Three stopped clocks, three digits.');
      } else {
        sfx.click();
        say(s, 'A moonlit valley, signed with a tiny gear. It will not budge — yet.',
          'The painting is fixed fast. Something in the room must release it.');
      }
      break;

    case 'safe':
      if (!f.clockSet) {
        sfx.click();
        say(s, 'Only the painting here. Whatever it hides stays hidden.');
      } else if (f.safeOpen) {
        if (!has(s, 'ironKey')) {
          give(s, 'ironKey');
          s.selected = 'ironKey';
          sfx.pickup();
          say(s, 'You take the iron door key. It is heavier than it looks.',
            'Use the iron key on the workshop door.');
        } else {
          sfx.click();
          say(s, 'The safe is empty now, except for the smell of cold iron.');
        }
      } else {
        s.panel = 'keypad';
        sfx.click();
        say(s, 'A keypad safe. Three digits. The room has been showing them all along.');
      }
      break;

    case 'door':
      if (f.doorOpen) {
        say(s, 'Night air, wet stone, freedom.');
      } else if (has(s, 'ironKey')) {
        f.doorOpen = true;
        take(s, 'ironKey');
        sfx.unlock();
        setTimeout(() => { sfx.door(); sfx.bell(); }, 300);
        s.panel = 'ending';
        say(s, 'The iron key turns. The door opens on the cold, kind night.',
          'You escaped.');
      } else {
        sfx.denied();
        say(s, 'Padlocked, and the keyhole is iron-dark. No brass key will serve.',
          'The door key is iron, and somewhere in this room.');
      }
      break;

    case 'wallClocks':
      sfx.tick();
      say(s, 'Three little clocks, stopped at four, at one, and at nine. Deliberately, surely.',
        f.clockSet ? 'Four, one, nine. Left to right — that is a code.' : s.objective);
      break;

    case 'window':
      sfx.click();
      say(s, 'Moonlight, rooftops, a tower bell. No way down from here.');
      break;

    case 'lamp':
      sfx.click();
      say(s, 'The green lamp hums. In its light, every gear tooth casts a shadow.');
      break;

    case 'books':
      sfx.paper();
      say(s, '“On Escapements”, “The Care of Bells”, and a ledger with one page torn out.');
      break;

    case 'cat':
      sfx.click();
      say(s, 'The workshop cat opens one eye, judges you, and goes back to sleep.');
      break;

    case 'poster':
      sfx.click();
      say(s, '“No. 9 Escapement.” Her handwriting in the margin: “she keeps the minute.”');
      break;

    default:
      sfx.click();
  }
}

// The winding dials: hour and minute steppers on the great clock.
export function turnDial(s, part, delta) {
  if (part === 'hour') s.clock.hour = ((s.clock.hour - 1 + delta + 12) % 12) + 1;
  else s.clock.minute = (s.clock.minute + delta + 60) % 60;
  sfx.ratchet();
  if (s.clock.hour === TARGET_HOUR && s.clock.minute === TARGET_MINUTE && !s.flags.clockSet) {
    s.flags.clockSet = true;
    s.panel = null;
    setTimeout(() => { sfx.bell(); setTimeout(() => sfx.chime(), 500); }, 200);
    say(s, 'Eleven forty-seven. The bell tolls once — and the painting swings open.',
      'A keypad safe. Three stopped clocks, three digits, left to right.');
    return 'solved';
  }
  return 'turned';
}

// The safe keypad: three digits, checked the moment the third lands.
export function pressKeypad(s, digit) {
  if (digit === 'clear') {
    s.keypad = '';
    sfx.click();
    return 'cleared';
  }
  if (s.keypad.length >= 3) return 'full';
  s.keypad += digit;
  sfx.keypadDigit();
  if (s.keypad.length === 3) {
    if (s.keypad === SAFE_CODE) {
      s.flags.safeOpen = true;
      s.panel = null;
      give(s, 'ironKey');
      s.selected = 'ironKey';
      setTimeout(() => sfx.unlock(), 220);
      say(s, 'Four, one, nine. The safe sighs open — the iron door key inside.',
        'Take the iron key to the workshop door. Before the last bell.');
      return 'opened';
    }
    const wrong = s.keypad;
    s.keypad = '';
    setTimeout(() => sfx.denied(), 220);
    say(s, `${wrong.split('').join(', ')} — the keypad buzzes, unimpressed.`,
      'Three stopped clocks. Read their hours left to right.');
    return 'wrong';
  }
  return 'digit';
}
