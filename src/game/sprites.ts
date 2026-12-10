/** Sprites pixel art définis en texte (16 × 22, vue 3/4, lumière nord-ouest). */
export const CHAR = {
  down: ['.....oooooo.....', '....oHHhhhhho...', '...oHHhhhhhhho..', '...ohhhhhhhhho..', '...ohsssssssho..', '...oseSssseSso..',
    '...osssssssSso..', '....oSsrrsSSo...', '...orRrrrrrrro..', '..oJJjjjjjjjjko.', '.obJJjjjgjjjjkbo', '.obJjjjjgjjjjkbo',
    '.obJjjjjgjjjkkbo', '.SbJjjjjgjjjjkbS', '..okkkkkgkkkkko.', '...oPPppppppo...', '...oPppo.oPppo..', '...oPppo.oPppo..',
    '...oPppo.oPppo..', '...offfo.offfo..', '..offffo.offffo.', '..oooooo.oooooo.'],
  up: ['.....oooooo.....', '....oHHhhhhho...', '...oHHhhhhhhho..', '...ohhhhhhhhho..', '...ohhhhhhhhho..', '...ohhhhhhhhho..',
    '...oShhhhhhhSo..', '....oSSrrSSo....', '...orRrrrrrrro..', '..oJJBBBBBBBkko.', '.oJJBbbbbbbBkko.', '.oJJBbbbbbbBkko.',
    '.oJJBbbbbbbBkko.', '.SJJBbbbbbbBkkS.', '..okkkkkkkkkko..', '...oPPppppppo...', '...oPppo.oPppo..', '...oPppo.oPppo..',
    '...oPppo.oPppo..', '...offfo.offfo..', '..offffo.offffo.', '..oooooo.oooooo.'],
  right: ['......ooooo.....', '.....oHHhhho....', '....oHHhhhhho...', '....ohhhhhsso...', '....ohhhhssseo..', '....ohhhsssssSo.',
    '....oShhsssssso.', '.....oSSssSSo...', '....orRrrrro....', '..obbJJjjjjko...', '.oBbbJJjjjjjko..', '.oBbbJJjjjjjko..',
    '.oBbbJjjjjSSko..', '.obbbJjjjjSSko..', '..ookkkkkkkko...', '....oPPpppo.....', '....oPpo.opo....', '....oPpo.opo....',
    '....oPpo.opo....', '....offo.ofo....', '...offffoffo....', '...oooooooo.....'],
};
const legsWalkA = ['...oPPppppppo...', '...oPppo.oPppo..', '...oPppo..oPpo..', '...offfo..oPpo..', '..offffo..oPpo..', '..oooooo.offffo.', '.........oooooo.'];
const legsWalkB = ['...oPPppppppo...', '...oPppo.oPppo..', '..oPpo...oPppo..', '..oPpo...offfo..', '..oPpo..offffo..', '.offffo.oooooo..', '.oooooo.........'];
const legsSideA = ['....oPPpppo.....', '...oPpo..opo....', '..oPpo....opo...', '..offo....ofo...', '.offffo..offo...', '.ooooo...oooo...', '................'];
export function charFrames() {
  const mk = (base: string[], legs: string[]) => base.slice(0, 15).concat(legs);
  const right = CHAR.right, left = right.map(r => r.split('').reverse().join(''));
  const legsSideAL = legsSideA.map(r => r.split('').reverse().join(''));
  return {
    down: [CHAR.down, mk(CHAR.down, legsWalkA), CHAR.down, mk(CHAR.down, legsWalkB)],
    up: [CHAR.up, mk(CHAR.up, legsWalkA), CHAR.up, mk(CHAR.up, legsWalkB)],
    right: [right, mk(right, legsSideA), right, mk(right, legsSideA)],
    left: [left, mk(left, legsSideAL), left, mk(left, legsSideAL)],
  };
}
export const CHAR_PAL: Record<string, string> = { o: '#141110', h: '#3a2a1e', H: '#5c4232', s: '#c49a72', S: '#94704f', e: '#1a1410', r: '#7a3a2e', R: '#a2503c',
  j: '#4e5a36', J: '#6c7c4a', k: '#343e26', g: '#2a2420', b: '#5a4030', B: '#7c5c40', p: '#2e3038', P: '#4a4c56', f: '#1e1a16' };
export const PORTRAIT = { rows: ['.....hhhhhh.....', '....hhhhhhhh....', '...hhhhhhhhhh...', '...hhsssssshh...', '..hhsssssssshh..', '..hhsesssesshh..',
  '..hhsssssssshh..', '...hssssnsssh...', '...hsssssssh....', '....ssmmmss.....', '.....ssssss.....', '....cccsscccc...', '...ccccccccccc..',
  '..cccgccccgcccc.', '..ccccccccccccc.', '..ccccccccccccc.'], pal: { h: '#2e2018', s: '#b08a64', e: '#1a1410', n: '#8a6a4c', m: '#6a3a30', c: '#4a5634', g: '#6a7a44' } };

export function bitmap(rows: string[], pal: Record<string, string>, scale = 1): HTMLCanvasElement {
  const w = Math.max(...rows.map(r => r.length)), h = rows.length;
  const c = document.createElement('canvas');
  c.width = w * scale; c.height = h * scale;
  const g = c.getContext('2d')!;
  rows.forEach((r, j) => r.split('').forEach((ch, i) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(i * scale, j * scale, scale, scale); } }));
  return c;
}
export function radial(r: number, inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)'): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = r * 2;
  const g = c.getContext('2d')!, gr = g.createRadialGradient(r, r, 0, r, r, r);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2);
  return c;
}
export function campfireCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 16; c.height = 14;
  const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(9, 10, 7, 3, 0, 0, 6.3); g.fill();
  g.fillStyle = '#55524c';
  for (let k = 0; k < 8; k++) { const a = k * 0.785; g.fillRect(Math.round(8 + Math.cos(a) * 5), Math.round(8 + Math.sin(a) * 3.5), 2, 2); }
  g.fillStyle = '#3a2a1c'; g.fillRect(4, 7, 9, 2);
  g.fillStyle = '#ff7a20'; g.fillRect(6, 4, 5, 4); g.fillStyle = '#ffb040'; g.fillRect(7, 5, 3, 3); g.fillStyle = '#fff0b0'; g.fillRect(8, 6, 1, 1);
  return c;
}
