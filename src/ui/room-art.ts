/**
 * The reading room, drawn: the bare room (wall, window on a snowy night, fireplace) and every thing
 * gold can put in it, each in its own place. Drawn in the game's sticker style: flat colours, inked
 * outlines. All in one frame, 360 × 220, so an item's drawing is placed just by adding it; `box` is
 * where it stands, for the shop's thumbnails and the room's empty spots.
 */

export const ROOM_W = 360;
export const ROOM_H = 220;
const INK = '#3b2b20';
const line = `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
const thin = `stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`;

export interface ItemArt {
  /** Where it stands: x, y, width, height. */
  box: [number, number, number, number];
  svg: string;
  /** Drawn behind the furniture (the rug), rather than over it. */
  under?: boolean;
}

/** Snowflakes in the window, scattered but always the same. */
const snow = Array.from({ length: 14 }, (_, i) => {
  const x = 80 + ((i * 37) % 46);
  const y = 40 + ((i * 23) % 64);
  return `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.2 : 1.8}" fill="#fff"/>`;
}).join('');

/** The room before anything is bought. */
export const ROOM_BASE = `
  <rect x="0" y="0" width="360" height="160" fill="#efdcb9"/>
  ${Array.from({ length: 15 }, (_, i) => `<rect x="${i * 24 + 10}" y="0" width="8" height="120" fill="#e7cfa4"/>`).join('')}
  <rect x="0" y="18" width="360" height="5" fill="#d7b98a" ${thin}/>
  <rect x="0" y="120" width="360" height="40" fill="#d6b385"/>
  ${Array.from({ length: 7 }, (_, i) => `<rect x="${i * 52 + 6}" y="126" width="40" height="26" rx="2" fill="none" stroke="#b8925f" stroke-width="1.6"/>`).join('')}
  <line x1="0" y1="120" x2="360" y2="120" ${thin}/>
  <rect x="0" y="155" width="360" height="6" fill="#8a5a3a" ${thin}/>
  <rect x="0" y="161" width="360" height="59" fill="#b9875a"/>
  ${[176, 194, 212].map((y) => `<line x1="0" y1="${y}" x2="360" y2="${y}" stroke="#a37349" stroke-width="1.4"/>`).join('')}
  ${[[40, 161, 176], [150, 176, 194], [260, 161, 176], [90, 194, 212], [300, 194, 212], [200, 212, 220]].map(([x, a, b]) => `<line x1="${x}" y1="${a}" x2="${x}" y2="${b}" stroke="#a37349" stroke-width="1.4"/>`).join('')}

  <!-- The window: a snowy night outside. -->
  <rect x="72" y="30" width="60" height="84" rx="3" fill="#fbf3e2" ${line}/>
  <rect x="78" y="36" width="48" height="72" fill="#2f4766"/>
  <circle cx="114" cy="48" r="6" fill="#f6ecc8"/>
  ${snow}
  <path d="M78 100 Q92 94 104 99 T126 97 V108 H78z" fill="#f4f1ea"/>
  <line x1="102" y1="36" x2="102" y2="108" ${thin}/>
  <line x1="78" y1="72" x2="126" y2="72" ${thin}/>
  <rect x="78" y="36" width="48" height="72" fill="none" ${thin}/>
  <rect x="68" y="112" width="68" height="6" rx="1.5" fill="#8a5a3a" ${line}/>

  <!-- The fireplace, lit. -->
  <rect x="142" y="74" width="96" height="86" fill="#cdbca6" ${line}/>
  <path d="M164 160 V112 Q164 100 176 100 H204 Q216 100 216 112 V160z" fill="#2b1d14" ${line}/>
  <g class="room-fire">
    <path d="M172 158 Q168 140 180 128 Q178 140 186 144 Q184 126 194 116 Q194 132 202 138 Q204 128 208 126 Q214 142 208 158z" fill="#e8743b"/>
    <path d="M180 158 Q178 146 186 138 Q188 148 194 150 Q194 140 200 134 Q206 146 202 158z" fill="#ffd36b"/>
  </g>
  <rect x="170" y="152" width="40" height="7" rx="3" fill="#6b4226" ${thin}/>
  <rect x="134" y="66" width="112" height="10" rx="2" fill="#8a5a3a" ${line}/>
  <rect x="150" y="160" width="80" height="8" rx="1.5" fill="#a99a88" ${line}/>
`;

export const ITEM_ART: Record<string, ItemArt> = {
  rug: {
    box: [104, 172, 172, 44],
    under: true,
    svg: `
      <rect x="108" y="176" width="164" height="36" rx="8" fill="#a8402f" ${line}/>
      <rect x="116" y="182" width="148" height="24" rx="5" fill="none" stroke="#e3c999" stroke-width="2"/>
      <path d="M190 186 L200 194 L190 202 L180 194z" fill="#e3c999"/>
      <path d="M150 190 l6 4 -6 4 -6 -4z M230 190 l6 4 -6 4 -6 -4z" fill="#e8a24a"/>`,
  },
  bookcase: {
    box: [6, 36, 60, 162],
    svg: `
      <rect x="10" y="40" width="54" height="154" rx="2" fill="#7a4a2c" ${line}/>
      <rect x="15" y="46" width="44" height="144" fill="#5c3720"/>
      ${[78, 112, 146].map((y) => `<rect x="13" y="${y}" width="48" height="5" fill="#8a5a3a" ${thin}/>`).join('')}
      ${[
        [47, ['#a8402f', '#2f4f5c', '#c79a3a', '#4a3a68', '#5a6b2f']],
        [83, ['#2f4f5c', '#7a2f3a', '#e8c35a', '#3e6b4a']],
        [117, ['#4a3a68', '#a8402f', '#2f4f5c', '#c79a3a', '#7a5a22']],
        [151, ['#5a6b2f', '#e8c35a', '#7a2f3a', '#2f4f5c']],
      ]
        .map(([y, colours]) =>
          (colours as string[])
            .map((c, i) => `<rect x="${17 + i * 8 + (i > 2 ? 1 : 0)}" y="${(y as number) + (i % 2 ? 4 : 1)}" width="7" height="${30 - (i % 2 ? 4 : 1)}" rx="1" fill="${c}" ${thin}/>`)
            .join(''),
        )
        .join('')}`,
  },
  armchair: {
    box: [264, 98, 78, 104],
    svg: `
      <path d="M276 196 V112 Q276 100 288 100 H318 Q330 100 330 112 V196" fill="#8f3b2e" ${line}/>
      <path d="M268 150 Q268 136 280 138 L282 196 H270z" fill="#a24636" ${line}/>
      <path d="M338 150 Q338 136 326 138 L324 196 H336z" fill="#a24636" ${line}/>
      <rect x="280" y="154" width="46" height="22" rx="6" fill="#b5503e" ${line}/>
      <path d="M290 112 Q303 106 316 112" fill="none" stroke="#c46a52" stroke-width="2"/>
      <rect x="272" y="194" width="62" height="6" rx="2" fill="#5c3720" ${line}/>`,
  },
  lamp: {
    box: [336, 64, 24, 136],
    svg: `
      <line x1="348" y1="92" x2="348" y2="196" stroke="${INK}" stroke-width="3.2"/>
      <path d="M340 198 h16" ${line}/>
      <path d="M338 92 L342 70 H354 L358 92z" fill="#4e7a4a" ${line}/>
      <ellipse class="room-glow" cx="348" cy="96" rx="22" ry="8" fill="#ffe08a" opacity="0.45"/>`,
  },
  clock: {
    box: [286, 20, 40, 66],
    svg: `
      <rect x="296" y="46" width="20" height="36" rx="4" fill="#7a4a2c" ${line}/>
      <line class="room-pendulum" x1="306" y1="50" x2="306" y2="74" stroke="#c79a3a" stroke-width="2.4"/>
      <circle cx="306" cy="74" r="3.5" fill="#e8c35a" ${thin}/>
      <circle cx="306" cy="38" r="15" fill="#fbf3e2" ${line}/>
      <circle cx="306" cy="38" r="15" fill="none" stroke="#8a5a3a" stroke-width="3"/>
      <path d="M306 38 V29 M306 38 L312 41" ${line}/>`,
  },
  cat: {
    box: [194, 166, 46, 30],
    svg: `
      <path d="M200 190 Q196 172 214 170 Q232 168 236 182 Q238 192 226 192 H204 Q200 192 200 190z" fill="#d98c4a" ${line}/>
      <path d="M226 184 Q232 176 236 182" fill="none" ${thin}/>
      <path d="M201 178 l-3 -8 7 4 M210 172 l2 -7 4 6" fill="#d98c4a" ${thin}/>
      <path d="M204 182 q3 2 6 0 M214 181 q3 2 6 0" fill="none" ${thin}/>
      <path d="M206 192 Q218 198 236 190" fill="none" stroke="#b86e34" stroke-width="2"/>`,
  },

  // A Christmas Carol.
  'carol-knocker': {
    box: [244, 80, 26, 36],
    svg: `
      <rect x="246" y="82" width="22" height="32" rx="4" fill="#3e5a3a" ${line}/>
      <path d="M257 86 Q251 86 251 92 Q251 98 257 99 Q263 98 263 92 Q263 86 257 86z" fill="#d9a83a" ${thin}/>
      <path d="M252 88 l-2 -2 M262 88 l2 -2 M251 93 h-2 M263 93 h2" ${thin}/>
      <circle cx="255" cy="91.5" r="1" fill="${INK}"/><circle cx="259" cy="91.5" r="1" fill="${INK}"/>
      <ellipse cx="257" cy="106" rx="6.5" ry="6" fill="none" stroke="#b8862a" stroke-width="3"/>
      <ellipse cx="257" cy="106" rx="6.5" ry="6" fill="none" ${thin}/>`,
  },
  'carol-chain': {
    box: [62, 182, 52, 32],
    svg: `
      ${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="${70 + i * 8}" cy="${206 - (i % 2) * 3}" rx="5" ry="3.2" fill="none" stroke="#7d8790" stroke-width="2.4"/>`).join('')}
      <rect x="92" y="188" width="18" height="14" rx="2" fill="#6b4226" ${line}/>
      <rect x="92" y="188" width="18" height="4" fill="#8a5a3a" ${thin}/>
      <path d="M70 196 q0 -6 5 -6 q5 0 5 6" fill="none" stroke="#7d8790" stroke-width="2"/>
      <rect x="67" y="196" width="16" height="12" rx="2" fill="#c79a3a" ${thin}/>`,
  },
  'carol-fiddle': {
    box: [86, 120, 32, 44],
    svg: `
      <path d="M102 132 q-9 0 -9 8 q0 4 3 6 q-4 3 -4 8 q0 8 10 8 q10 0 10 -8 q0 -5 -4 -8 q3 -2 3 -6 q0 -8 -9 -8z" fill="#b5652e" ${line}/>
      <line x1="102" y1="122" x2="102" y2="156" ${thin}/>
      <rect x="100" y="120" width="4" height="12" fill="#3b2b20"/>
      <path d="M97 148 q2 2 0 4 M107 148 q-2 2 0 4" fill="none" ${thin}/>
      <line x1="90" y1="126" x2="116" y2="160" stroke="#8a5a3a" stroke-width="1.6"/>`,
  },
  'carol-holly': {
    box: [132, 70, 116, 22],
    svg: `
      <path d="M136 76 Q160 92 190 78 Q220 92 244 76" fill="none" stroke="#2f6b3a" stroke-width="5"/>
      ${[146, 162, 178, 202, 218, 234].map((x, i) => `<path d="M${x} ${80 + (i % 3)} l5 -5 1 6 5 -1 -4 5z" fill="#3e8a4a" ${thin}/>`).join('')}
      ${[154, 170, 190, 210, 226].map((x, i) => `<circle cx="${x}" cy="${84 + (i % 2) * 2}" r="2.6" fill="#c8352a" ${thin}/>`).join('')}`,
  },
  'carol-pudding': {
    box: [144, 44, 30, 24],
    svg: `
      <ellipse cx="159" cy="65" rx="13" ry="3" fill="#e8e1d2" ${thin}/>
      <path d="M148 64 Q148 50 159 50 Q170 50 170 64z" fill="#6b3a22" ${line}/>
      <path d="M150 56 Q155 59 159 55 Q163 59 168 56 Q166 51 159 50 Q152 51 150 56z" fill="#f4ecdc" ${thin}/>
      <path d="M157 48 l2 -4 2 4 M154 47 l-3 -2" fill="none" stroke="#2f6b3a" stroke-width="2"/>
      <circle cx="159" cy="47" r="2" fill="#c8352a"/>
      ${[[153, 60], [163, 61], [158, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1" fill="#2b1d14"/>`).join('')}`,
  },
  'carol-turkey': {
    box: [200, 42, 40, 26],
    svg: `
      <ellipse cx="220" cy="65" rx="18" ry="3.2" fill="#e8e1d2" ${thin}/>
      <path d="M205 63 Q204 48 220 47 Q236 48 235 63z" fill="#c9782f" ${line}/>
      <path d="M231 55 l6 -6 2 3 -5 6z M209 55 l-6 -6 -2 3 5 6z" fill="#e8c9a0" ${thin}/>
      <path d="M212 54 Q220 50 228 54" fill="none" stroke="#e8a24a" stroke-width="2"/>`,
  },
  'carol-crutch': {
    box: [126, 92, 16, 70],
    svg: `
      <path d="M128 96 h12" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
      <path d="M129 97 L133 160 M139 97 L135 160" fill="none" stroke="#9a6a3c" stroke-width="3.4"/>
      <path d="M131 128 h6" stroke="#9a6a3c" stroke-width="3"/>
      <path d="M128 96 h12 M131 128 h6" fill="none" ${thin}/>`,
  },
};

/** An item drawn alone, framed, for the shop. */
export function itemPicture(id: string): string {
  const art = ITEM_ART[id];
  if (!art) return '';
  const [x, y, w, h] = art.box;
  const pad = 4;
  const side = Math.max(w, h) + pad * 2;
  const vx = x + w / 2 - side / 2;
  const vy = y + h / 2 - side / 2;
  return `<svg viewBox="${vx} ${vy} ${side} ${side}" aria-hidden="true">${art.svg}</svg>`;
}
