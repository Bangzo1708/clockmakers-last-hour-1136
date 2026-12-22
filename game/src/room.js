// room.js — the workshop itself: one room, one frame, drawn as layered SVG.
// Every interactive object carries data-hotspot; main.js routes the clicks.
// State changes re-render the scene, with animation phase preserved from the
// wall clock so the pendulum never jumps.

function gearPath(cx, cy, r, teeth, toothDepth = 0.16) {
  const inner = r * (1 - toothDepth);
  const step = (Math.PI * 2) / teeth;
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const pts = [
      [a, inner], [a + step * 0.28, inner], [a + step * 0.4, r],
      [a + step * 0.62, r], [a + step * 0.74, inner],
    ];
    for (const [ang, rad] of pts) {
      const x = (cx + Math.cos(ang) * rad).toFixed(1);
      const y = (cy + Math.sin(ang) * rad).toFixed(1);
      d += `${d === '' ? 'M' : 'L'}${x} ${y}`;
    }
  }
  return d + 'Z';
}

function gear(cx, cy, r, teeth, fill, seconds, reverse = false) {
  const delay = -((Date.now() / 1000) % seconds).toFixed(2);
  return `<g class="gear ${reverse ? 'gear-rev' : ''}" style="animation-duration:${seconds}s;animation-delay:${delay}s">
    <path d="${gearPath(cx, cy, r, teeth)}" fill="${fill}" stroke="#2a1c08" stroke-width="2"/>
    <circle cx="${cx}" cy="${cy}" r="${(r * 0.34).toFixed(1)}" fill="#171006" stroke="${fill}" stroke-width="3"/>
    <circle cx="${cx}" cy="${cy}" r="${(r * 0.12).toFixed(1)}" fill="${fill}"/>
  </g>`;
}

function hand(cx, cy, length, width, angleDeg, fill) {
  return `<g transform="rotate(${angleDeg} ${cx} ${cy})">
    <path d="M${cx - width} ${cy + 12} L${cx} ${cy - length} L${cx + width} ${cy + 12} Z" fill="${fill}"/>
  </g>`;
}

function clockFace(cx, cy, r, hour, minute, { rim = '#c9973f', face = '#f3e5c3', numerals = true } = {}) {
  const hourAngle = ((hour % 12) + minute / 60) * 30;
  const minuteAngle = minute * 6;
  let ticks = '';
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const x1 = cx + Math.sin(a) * r * 0.82, y1 = cy - Math.cos(a) * r * 0.82;
    const x2 = cx + Math.sin(a) * r * 0.93, y2 = cy - Math.cos(a) * r * 0.93;
    ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#5b4322" stroke-width="${i % 3 === 0 ? 4 : 2}"/>`;
    if (numerals && i % 3 === 0) {
      const label = i === 0 ? '12' : String(i);
      ticks += `<text x="${(cx + Math.sin(a) * r * 0.64).toFixed(1)}" y="${(cy - Math.cos(a) * r * 0.64 + r * 0.09).toFixed(1)}" class="numeral" font-size="${r * 0.26}">${label}</text>`;
    }
  }
  return `<circle cx="${cx}" cy="${cy}" r="${r + 7}" fill="#3a2810"/>
    <circle cx="${cx}" cy="${cy}" r="${r + 3}" fill="${rim}"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="${face}"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.97}" fill="url(#faceShade)"/>
    ${ticks}
    ${hand(cx, cy, r * 0.52, r * 0.075, hourAngle, '#2c1e0c')}
    ${hand(cx, cy, r * 0.78, r * 0.05, minuteAngle, '#2c1e0c')}
    <circle cx="${cx}" cy="${cy}" r="${r * 0.07}" fill="#8a6420"/>`;
}

function padlock(cx, cy, scale, open) {
  return `<g transform="translate(${cx} ${cy}) scale(${scale})">
    <path d="M-17 ${open ? -6 : 2} v-16 a17 17 0 0 1 34 0 v${open ? 8 : 16}" fill="none" stroke="#9aa3ad" stroke-width="8" stroke-linecap="round" ${open ? 'transform="rotate(-24 17 -6)"' : ''}/>
    <rect x="-26" y="0" width="52" height="44" rx="8" fill="url(#brass)" stroke="#4a3208" stroke-width="2.5"/>
    <circle cx="0" cy="18" r="6.5" fill="#241806"/>
    <rect x="-2.6" y="18" width="5.2" height="13" rx="2.4" fill="#241806"/>
  </g>`;
}

function keyShape(cx, cy, scale, fill, rotate = 0) {
  return `<g transform="translate(${cx} ${cy}) rotate(${rotate}) scale(${scale})">
    <circle cx="-16" cy="0" r="10" fill="none" stroke="${fill}" stroke-width="6"/>
    <rect x="-8" y="-3" width="34" height="6" rx="3" fill="${fill}"/>
    <rect x="14" y="3" width="6" height="11" fill="${fill}"/>
    <rect x="24" y="3" width="6" height="8" fill="${fill}"/>
  </g>`;
}

function candle(cx, cy, h) {
  const delay = -((Date.now() / 1000) % 1.7).toFixed(2);
  return `<g>
    <ellipse cx="${cx}" cy="${cy - h - 16}" rx="34" ry="40" fill="url(#glow)"/>
    <rect x="${cx - 7}" y="${cy - h}" width="14" height="${h}" rx="3" fill="#e8dcc0"/>
    <path d="M${cx - 7} ${cy - h + 4} q7 10 14 0 v6 h-14 Z" fill="#d9c9a3"/>
    <g class="flame" style="animation-delay:${delay}s">
      <path d="M${cx} ${cy - h - 26} q8 12 0 22 q-8 -10 0 -22" fill="#ffb43c"/>
      <path d="M${cx} ${cy - h - 17} q4.5 7 0 13 q-4.5 -6 0 -13" fill="#ffe9a8"/>
    </g>
    <ellipse cx="${cx}" cy="${cy + 3}" rx="17" ry="4.5" fill="#6b4d16"/>
  </g>`;
}

function dust() {
  let dots = '';
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 42; i++) {
    const x = (60 + rnd() * 1160).toFixed(0);
    const y = (40 + rnd() * 430).toFixed(0);
    const r = (0.9 + rnd() * 1.7).toFixed(1);
    const dur = (7 + rnd() * 9).toFixed(1);
    const delay = (-rnd() * 12).toFixed(1);
    dots += `<circle class="dust" cx="${x}" cy="${y}" r="${r}" style="animation-duration:${dur}s;animation-delay:${delay}s"/>`;
  }
  return dots;
}

export function roomSvg(s) {
  const f = s.flags;
  const pendDelay = -((Date.now() / 1000) % 2.4).toFixed(2);
  const paintingTransform = f.clockSet ? 'transform="translate(-176 118) rotate(-8 640 200)"' : '';
  return `<svg id="scene" viewBox="0 0 1280 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label="The clockmaker's workshop at night">
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#123c3a"/><stop offset=".55" stop-color="#0d2f31"/><stop offset="1" stop-color="#082124"/>
    </linearGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#4a3018"/><stop offset="1" stop-color="#241407"/>
    </linearGradient>
    <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#6e4520"/><stop offset="1" stop-color="#40260e"/>
    </linearGradient>
    <linearGradient id="woodDark" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#54340f"/><stop offset=".5" stop-color="#6e4520"/><stop offset="1" stop-color="#3c240c"/>
    </linearGradient>
    <linearGradient id="brass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f0c96a"/><stop offset=".55" stop-color="#c9973f"/><stop offset="1" stop-color="#8a6420"/>
    </linearGradient>
    <linearGradient id="iron" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#5a6672"/><stop offset="1" stop-color="#2c333b"/>
    </linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="#ffca6a" stop-opacity=".55"/><stop offset="1" stop-color="#ffca6a" stop-opacity="0"/></radialGradient>
    <radialGradient id="moonGlow"><stop offset="0" stop-color="#bcd8ff" stop-opacity=".4"/><stop offset="1" stop-color="#bcd8ff" stop-opacity="0"/></radialGradient>
    <radialGradient id="faceShade"><stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#7a5a28" stop-opacity=".35"/></radialGradient>
    <radialGradient id="vignette" cx=".5" cy=".42" r=".85"><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
    <linearGradient id="shaft" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#a9c8ff" stop-opacity=".16"/><stop offset="1" stop-color="#a9c8ff" stop-opacity="0"/>
    </linearGradient>
  </defs>

  <rect width="1280" height="472" fill="url(#wall)"/>
  ${Array.from({ length: 16 }, (_, i) => `<line x1="${i * 84}" y1="0" x2="${i * 84}" y2="472" stroke="#000" stroke-opacity=".14" stroke-width="3"/>`).join('')}
  <rect y="404" width="1280" height="68" fill="#0a2729"/>
  <rect y="404" width="1280" height="7" fill="#c9973f" opacity=".5"/>
  <rect y="466" width="1280" height="134" fill="url(#floor)"/>
  ${Array.from({ length: 9 }, (_, i) => `<line x1="0" y1="${478 + i * 15}" x2="1280" y2="${478 + i * 15}" stroke="#000" stroke-opacity=".35" stroke-width="2.5"/>`).join('')}
  ${Array.from({ length: 12 }, (_, i) => `<line x1="${i * 118 - 40}" y1="466" x2="${i * 118 - 130}" y2="600" stroke="#000" stroke-opacity=".25" stroke-width="2.5"/>`).join('')}
  <ellipse cx="640" cy="552" rx="330" ry="40" fill="#5e1f24"/>
  <ellipse cx="640" cy="552" rx="330" ry="40" fill="none" stroke="#c9973f" stroke-width="3" opacity=".55"/>
  <ellipse cx="640" cy="552" rx="262" ry="29" fill="none" stroke="#c9973f" stroke-width="2" opacity=".4"/>

  <!-- arched window, moonlight -->
  <g data-hotspot="window" class="hot">
    <path d="M78 392 V150 a84 84 0 0 1 168 0 V392 Z" fill="#0a1830" stroke="#3c240c" stroke-width="12"/>
    <circle cx="196" cy="140" r="62" fill="url(#moonGlow)"/>
    <circle cx="196" cy="140" r="27" fill="#e9f1ff"/>
    <circle cx="186" cy="132" r="6" fill="#c9d8f2"/><circle cx="205" cy="150" r="4.5" fill="#c9d8f2"/>
    ${[[110, 110], [140, 190], [100, 250], [222, 220], [160, 90], [120, 320], [210, 310]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#dbe9ff"/>`).join('')}
    <line x1="162" y1="70" x2="162" y2="392" stroke="#3c240c" stroke-width="8"/>
    <line x1="78" y1="238" x2="246" y2="238" stroke="#3c240c" stroke-width="8"/>
    <path d="M246 180 L560 470 L330 470 L120 300 Z" fill="url(#shaft)"/>
  </g>

  <!-- blueprint poster -->
  <g data-hotspot="poster" class="hot">
    <rect x="282" y="66" width="118" height="152" rx="4" fill="#173a4d" stroke="#c9973f" stroke-width="2.5"/>
    <circle cx="341" cy="128" r="40" fill="none" stroke="#9fd4e8" stroke-width="2.5"/>
    <circle cx="341" cy="128" r="26" fill="none" stroke="#9fd4e8" stroke-width="1.6" stroke-dasharray="5 5"/>
    ${gear(341, 128, 17, 9, '#9fd4e8', 26)}
    <line x1="300" y1="188" x2="382" y2="188" stroke="#9fd4e8" stroke-width="2"/>
    <line x1="300" y1="200" x2="364" y2="200" stroke="#9fd4e8" stroke-width="2" opacity=".7"/>
    <text x="341" y="84" class="poster-title">No. 9 ESCAPEMENT</text>
  </g>

  <!-- shelf of three stopped clocks: the safe code, in plain sight -->
  <g data-hotspot="wallClocks" class="hot">
    <rect x="428" y="196" width="252" height="12" rx="3" fill="url(#wood)"/>
    <path d="M452 208 l16 26 h-16 Z M656 208 l-16 26 h16 Z" fill="#33200a"/>
    ${clockFace(478, 146, 44, 4, 0)}
    ${clockFace(554, 146, 44, 1, 0)}
    ${clockFace(630, 146, 44, 9, 0)}
    <text x="486" y="248" class="shelf-label">three stopped hours</text>
  </g>

  <!-- safe behind the painting -->
  <g data-hotspot="safe" class="hot">
    <rect x="712" y="128" width="150" height="168" rx="10" fill="url(#iron)" stroke="#141a20" stroke-width="4"/>
    <rect x="726" y="142" width="122" height="140" rx="8" fill="#39434e" stroke="#141a20" stroke-width="3"/>
    ${f.safeOpen ? `
      <rect x="736" y="152" width="102" height="120" rx="6" fill="#0c0f12"/>
      <ellipse cx="787" cy="262" rx="40" ry="9" fill="#000"/>
      ${keyShape(787, 218, 1.5, '#d7dde5', -18)}
      <text x="787" y="168" class="safe-label">OPEN</text>`
    : `
      <circle cx="787" cy="196" r="27" fill="#222a32" stroke="#c9973f" stroke-width="3.5"/>
      ${Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5; return `<line x1="${(787 + Math.sin(a) * 19).toFixed(1)}" y1="${(196 - Math.cos(a) * 19).toFixed(1)}" x2="${(787 + Math.sin(a) * 24).toFixed(1)}" y2="${(196 - Math.cos(a) * 24).toFixed(1)}" stroke="#c9973f" stroke-width="2.5"/>`; }).join('')}
      <rect x="752" y="238" width="70" height="30" rx="5" fill="#10161c" stroke="#c9973f" stroke-width="2"/>
      <text x="787" y="260" class="keypad-mini">${s.keypad.padEnd(3, '·')}</text>
      <text x="787" y="160" class="safe-label">KEYPAD SAFE</text>`}
  </g>
  <g data-hotspot="painting" class="hot" ${paintingTransform} style="transition:transform 1.1s cubic-bezier(.6,-0.2,.3,1.2)">
    <rect x="700" y="116" width="174" height="192" rx="6" fill="#2c1a06"/>
    <rect x="708" y="124" width="158" height="176" rx="4" fill="url(#brass)"/>
    <rect x="718" y="134" width="138" height="156" fill="#10283a"/>
    <circle cx="816" cy="176" r="19" fill="#e9f1ff"/>
    <path d="M718 290 L768 208 L806 252 L832 222 L856 258 V290 Z" fill="#0a1a26"/>
    <path d="M718 290 L752 238 L786 272 L818 240 L856 276 V290 Z" fill="#12303a"/>
    ${gear(748, 168, 15, 8, '#c9973f', 30)}
    <text x="787" y="330" class="shelf-label">“The Hour She Left”</text>
  </g>

  <!-- the great clock -->
  <g>
    <ellipse cx="962" cy="540" rx="104" ry="14" fill="#000" opacity=".45"/>
    <rect x="884" y="58" width="156" height="478" rx="14" fill="url(#woodDark)" stroke="#241407" stroke-width="4"/>
    <path d="M884 86 a78 52 0 0 1 156 0 Z" fill="url(#woodDark)" stroke="#241407" stroke-width="4"/>
    <circle cx="962" cy="44" r="13" fill="url(#brass)" stroke="#4a3208" stroke-width="2.5"/>
    <rect x="896" y="70" width="132" height="196" rx="10" fill="#1c1005"/>
    <g data-hotspot="clockFace" class="hot">
      ${clockFace(962, 168, 82, s.clock.hour, s.clock.minute)}
      ${f.clockSet ? '<circle cx="962" cy="168" r="96" fill="none" stroke="#ffca6a" stroke-width="3" opacity=".8" class="pulse-ring"/>' : ''}
    </g>
    <rect x="908" y="282" width="108" height="196" rx="8" fill="#140c04" stroke="#c9973f" stroke-width="2" opacity=".98"/>
    ${gear(938, 330, 34, 12, '#c9973f', 18)}
    ${gear(992, 356, 26, 10, '#a87c2e', 13, true)}
    ${f.gearFitted ? gear(962, 392, 21, 9, '#f0c96a', 9) : '<circle cx="962" cy="392" r="21" fill="none" stroke="#6b4d16" stroke-width="2.5" stroke-dasharray="6 6"/>'}
    <g data-hotspot="pendulum" class="hot">
      <g class="pendulum" style="animation-delay:${pendDelay}s">
        <line x1="962" y1="300" x2="962" y2="442" stroke="#c9973f" stroke-width="5"/>
        <circle cx="962" cy="456" r="24" fill="url(#brass)" stroke="#4a3208" stroke-width="3"/>
        <circle cx="962" cy="456" r="15" fill="none" stroke="#8a6420" stroke-width="2.5"/>
        ${f.keyTaken ? '' : keyShape(962, 456, 0.85, '#ffe1a0', 24)}
      </g>
    </g>
    <rect x="896" y="492" width="132" height="34" rx="6" fill="#2c1a06" stroke="#c9973f" stroke-width="2"/>
    <text x="962" y="515" class="plaque">WIND THE HANDS</text>
  </g>

  <!-- screwed gear panel -->
  <g data-hotspot="panel" class="hot" transform="translate(-16 0)">
    <rect x="1062" y="318" width="104" height="118" rx="8" fill="#233038" stroke="#0e141a" stroke-width="3.5"/>
    ${f.panelOpen ? `
      <rect x="1072" y="328" width="84" height="98" rx="6" fill="#0b0f13"/>
      ${gear(1114, 377, 30, 9, '#f0c96a', 11)}
      <text x="1114" y="420" class="safe-label">STAR GEAR</text>`
    : `
      ${gear(1114, 368, 26, 10, '#46525e', 22)}
      ${[[1076, 332], [1152, 332], [1076, 422], [1152, 422]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#9aa3ad" stroke="#2c333b" stroke-width="2"/><line x1="${x - 4.5}" y1="${y}" x2="${x + 4.5}" y2="${y}" stroke="#2c333b" stroke-width="2.4"/>`).join('')}
      <text x="1114" y="420" class="safe-label">GEAR PANEL</text>`}
  </g>

  <!-- desk with lamp, drawer lock -->
  <g>
    <ellipse cx="272" cy="536" rx="196" ry="15" fill="#000" opacity=".45"/>
    <rect x="96" y="398" width="352" height="20" rx="5" fill="url(#wood)"/>
    <rect x="112" y="418" width="26" height="112" fill="#33200a"/>
    <rect x="406" y="418" width="26" height="112" fill="#33200a"/>
    <g data-hotspot="lamp" class="hot">
      <ellipse cx="168" cy="330" rx="120" ry="96" fill="url(#glow)"/>
      <path d="M132 398 L152 336 h32 l20 62 Z" fill="#1e5c46" stroke="#c9973f" stroke-width="2.5"/>
      <rect x="164" y="398" width="8" height="0" fill="#c9973f"/>
      <ellipse cx="168" cy="400" rx="30" ry="6" fill="#6b4d16"/>
      <circle cx="168" cy="366" r="11" fill="#ffe9a8"/>
    </g>
    <g data-hotspot="books" class="hot">
      ${[['#7a2e2e', 238], ['#24506b', 262], ['#3d5c2e', 286]].map(([c, x], i) => `<rect x="${x}" y="${356 - i * 4}" width="20" height="44" rx="3" fill="${c}" stroke="#000" stroke-opacity=".4"/><rect x="${x}" y="${366 - i * 4}" width="20" height="5" fill="#c9973f" opacity=".8"/>`).join('')}
    </g>
    ${candle(372, 398, 34)}
    <g data-hotspot="drawer" class="hot">
      <rect x="150" y="432" width="244" height="76" rx="8" fill="url(#woodDark)" stroke="#241407" stroke-width="3.5"/>
      ${f.drawerOpen ? `
        <rect x="162" y="444" width="220" height="52" rx="6" fill="#170d04"/>
        <g transform="rotate(-6 222 470)"><rect x="192" y="452" width="60" height="38" rx="3" fill="#f3e5c3"/><line x1="200" y1="464" x2="244" y2="464" stroke="#8a6420" stroke-width="2.5"/><line x1="200" y1="474" x2="236" y2="474" stroke="#8a6420" stroke-width="2.5"/></g>
        <g transform="translate(316 470) rotate(18)"><rect x="-34" y="-4" width="40" height="8" rx="4" fill="#b03a2e"/><rect x="6" y="-2.5" width="30" height="5" fill="#c8cfd8"/></g>
        <text x="272" y="526" class="shelf-label">drawer open — note &amp; screwdriver</text>`
      : `
        <rect x="162" y="444" width="220" height="52" rx="6" fill="none" stroke="#241407" stroke-width="2.5"/>
        <circle cx="272" cy="470" r="15" fill="url(#brass)" stroke="#4a3208" stroke-width="2.5"/>
        <circle cx="272" cy="466" r="4.5" fill="#241806"/><rect x="269.8" y="466" width="4.4" height="10" rx="2" fill="#241806"/>
        <text x="272" y="526" class="shelf-label">locked desk drawer</text>`}
    </g>
  </g>

  <!-- the door -->
  <g data-hotspot="door" class="hot">
    <ellipse cx="1212" cy="544" rx="66" ry="11" fill="#000" opacity=".45"/>
    <path d="M1152 540 V210 a60 60 0 0 1 120 0 V540 Z" fill="url(#woodDark)" stroke="#1c0f04" stroke-width="5"/>
    <path d="M1170 540 V222 a42 42 0 0 1 84 0 V540 Z" fill="none" stroke="#241407" stroke-width="3.5"/>
    <line x1="1212" y1="168" x2="1212" y2="540" stroke="#241407" stroke-width="3"/>
    ${f.doorOpen ? '<path d="M1170 540 V222 a42 42 0 0 1 84 0 V540 Z" fill="#cfe4ff" opacity=".85"/>' : ''}
    <circle cx="1186" cy="392" r="10" fill="url(#brass)" stroke="#4a3208" stroke-width="2.5"/>
    ${padlock(1212, 318, 1.15, f.doorOpen)}
    <text x="1212" y="140" class="door-label">${f.doorOpen ? 'OPEN' : 'THE DOOR'}</text>
  </g>

  <!-- spare gears hung on the wall, and the workshop cat, asleep on the rug -->
  ${gear(1058, 120, 30, 11, '#8a6420', 28)}
  ${gear(1118, 168, 21, 9, '#6b4d16', 19, true)}
  ${gear(452, 330, 24, 10, '#5d451a', 24, true)}
  <g data-hotspot="cat" class="hot">
    <ellipse cx="556" cy="548" rx="52" ry="17" fill="#1a1410"/>
    <circle cx="602" cy="538" r="16" fill="#1a1410"/>
    <path d="M592 528 l-4 -13 l12 7 Z M610 527 l5 -12 l7 11 Z" fill="#1a1410"/>
    <path d="M508 544 q-30 4 -34 -14" fill="none" stroke="#1a1410" stroke-width="8" stroke-linecap="round"/>
    <path d="M596 538 q4 3 8 0" fill="none" stroke="#c9973f" stroke-width="2"/>
    <text x="622" y="518" class="shelf-label">z z</text>
  </g>
  ${candle(492, 472, 26)}
  ${candle(700, 472, 20)}
  ${dust()}
  <rect width="1280" height="600" fill="url(#vignette)" pointer-events="none"/>
</svg>`;
}

export function itemIcon(icon) {
  const icons = {
    'key-brass': keyShape(32, 32, 1.15, '#f0c96a', -24),
    'key-iron': keyShape(32, 32, 1.25, '#d7dde5', -24),
    note: `<g transform="rotate(-7 32 32)"><rect x="14" y="12" width="36" height="42" rx="3" fill="#f3e5c3"/><path d="M14 54 l12-12 h-12 Z" fill="#d9c9a3"/><line x1="21" y1="24" x2="43" y2="24" stroke="#8a6420" stroke-width="3"/><line x1="21" y1="33" x2="43" y2="33" stroke="#8a6420" stroke-width="3"/><line x1="21" y1="42" x2="36" y2="42" stroke="#8a6420" stroke-width="3"/></g>`,
    driver: `<g transform="translate(32 32) rotate(38)"><rect x="-26" y="-6" width="30" height="12" rx="6" fill="#b03a2e"/><rect x="4" y="-3" width="24" height="6" fill="#c8cfd8"/><path d="M28 -3 h6 v6 h-6 Z" fill="#9aa3ad"/></g>`,
    gear: `<path d="${gearPath(32, 32, 21, 9)}" fill="#f0c96a" stroke="#4a3208" stroke-width="2"/><circle cx="32" cy="32" r="7" fill="#171006" stroke="#f0c96a" stroke-width="2.5"/>`,
  };
  return `<svg viewBox="0 0 64 64" class="item-icon" aria-hidden="true">${icons[icon] ?? ''}</svg>`;
}
