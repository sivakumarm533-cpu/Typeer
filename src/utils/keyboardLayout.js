// QWERTY layout: [normal, shifted, widthUnits?]
const k = (n, s) => [n, s ?? n.toUpperCase()];

export const ROWS = [
  [k('`', '~'), k('1', '!'), k('2', '@'), k('3', '#'), k('4', '$'), k('5', '%'), k('6', '^'), k('7', '&'), k('8', '*'), k('9', '('), k('0', ')'), k('-', '_'), k('=', '+'), ['Backspace', 'Backspace', 2]],
  [['Tab', 'Tab', 1.5], k('q'), k('w'), k('e'), k('r'), k('t'), k('y'), k('u'), k('i'), k('o'), k('p'), k('[', '{'), k(']', '}'), ['\\', '|', 1.5]],
  [['Caps', 'Caps', 1.8], k('a'), k('s'), k('d'), k('f'), k('g'), k('h'), k('j'), k('k'), k('l'), k(';', ':'), k("'", '"'), ['Enter', 'Enter', 2.2]],
  [['LShift', 'Shift', 2.3], k('z'), k('x'), k('c'), k('v'), k('b'), k('n'), k('m'), k(',', '<'), k('.', '>'), k('/', '?'), ['RShift', 'Shift', 2.7]],
  [[' ', ' ', 8]],
];

// finger ids: Lp Lr Lm Li Ri Rm Rr Rp T
export const FINGER_NAMES = {
  Lp: 'Left pinky', Lr: 'Left ring', Lm: 'Left middle', Li: 'Left index',
  Ri: 'Right index', Rm: 'Right middle', Rr: 'Right ring', Rp: 'Right pinky', T: 'Thumb',
};

const FINGER_KEYS = {
  Lp: '`1qaz', Lr: '2wsx', Lm: '3edc', Li: '45rtfgvb',
  Ri: '67yuhjnm', Rm: '8ik,', Rr: '9ol.', Rp: "0-=p[]\\;'/",
};
const FINGER_MAP = {};
for (const [f, keys] of Object.entries(FINGER_KEYS)) for (const c of keys) FINGER_MAP[c] = f;

const SHIFTED = {};
ROWS.forEach((row) => row.forEach(([n, s]) => { if (n.length === 1 && n !== s) SHIFTED[s] = n; }));

/** Which physical key (normal char id), finger, and shift side are needed to type `ch`. */
export function keyInfo(ch) {
  if (ch === undefined || ch === null || ch === '') return null;
  if (ch === ' ') return { id: ' ', finger: 'T', shift: null };
  if (ch === '\n') return { id: 'Enter', finger: 'Rp', shift: null };
  const lower = SHIFTED[ch] || ch.toLowerCase();
  const shifted = SHIFTED[ch] !== undefined;
  const finger = FINGER_MAP[lower];
  if (!finger) return null;
  const isLeft = finger.startsWith('L');
  return { id: lower, finger, shift: shifted ? (isLeft ? 'RShift' : 'LShift') : null };
}

export const fingerOfKey = (id) => FINGER_MAP[id] || (id === 'Enter' || id === 'Backspace' ? 'Rp' : id === 'Tab' || id === 'Caps' || id === 'LShift' ? 'Lp' : id === 'RShift' ? 'Rp' : id === ' ' ? 'T' : null);
