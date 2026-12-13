/** Sprites pixel art définis en texte (16 × 24, vue 3/4, lumière nord-ouest). Survivante façon Day R : chapka, veste matelassée, sac à dos. */
export const CHAR = {
  down: ['....oooooooo....', '...oUUUUUUUUo...', '..oUUuUUUUuUUo..', '..ouuuuuuuuuuo..', '..oUosssssSoUo..', '..oUosesseSoUo..',
    '..oUossssssoUo..', '..oUoSsSSsSoUo..', '...ooMMMMMMoo...', '..oJJMMMMMMJJo..', '.oBJJjJqqJjJJBo.', '.oBJJjJqqJjJJBo.',
    '.oGJJjJqqJjJJGo.', '.oGoLLLLLLLLoGo.', '..ooJjJqqJjJoo..', '...oJjJqqJjJo...', '...oPPPppPPPo...', '...oPPpo.oPPpo..',
    '...oPPpo.oPPpo..', '...oPPpo.oPPpo..', '...oKKko.oKKko..', '..oKKKko.oKKKko.', '..oooooo.oooooo.', '................'],
  up: ['....oooooooo....', '...oUUUUUUUUo...', '..oUUUUUUUUUUo..', '..oUUuUUUUuUUo..', '..oUuuuuuuuuUo..', '..oUoUUUUUUoUo..',
    '..oUoUUUUUUoUo..', '...ooSssssSoo...', '..oRRRRRRRRRRo..', '.oJRrRRRRRRrRJo.', '.oJoBBBBBBBBoJo.', '.oJBBbbbbbbBBJo.',
    '.oGBBbBBBBbBBGo.', '.oGBBbbbbbbBBGo.', '..oBBBBBBBBBBo..', '...oLLLLLLLLo...', '...oPPPppPPPo...', '...oPPpo.oPPpo..',
    '...oPPpo.oPPpo..', '...oPPpo.oPPpo..', '...oKKko.oKKko..', '..oKKKko.oKKKko.', '..oooooo.oooooo.', '................'],
  right: ['.....ooooooo....', '....oUUUUUUUo...', '...oUUuUUUUUo...', '...ouuuuuuuuo...', '...oUUosssso....', '...oUUossseso...',
    '...oUUossssSo...', '....oUoSsSSo....', '....ooMMMMo.....', '..ooBJJJJJJo....', '.oBBbJJJjJJo....', '.oBBbJJJjJGo....',
    '.oBBbJJJjJGo....', '.oBBboLLLLLo....', '..oooJJJjJo.....', '....oJJjJo......', '....oPPPpo......', '....oPPpo.......',
    '....oPPpo.......', '....oPPpo.......', '....oKKko.......', '....oKKKKo......', '....oooooo......', '................'],
};
const legsWalkA = ['...oPPPppPPPo...', '...oPPpo.oPPpo..', '...oPPpo.oPPpo..', '...oKKko.oPPpo..', '..oKKKko.oPPpo..', '..oooooo.oKKko..', '.........oKKKko.', '.........oooooo.'];
const legsWalkB = ['...oPPPppPPPo...', '...oPPpo.oPPpo..', '...oPPpo.oPPpo..', '...oPPpo.oKKko..', '...oPPpo.oKKKko.', '...oKKko.oooooo.', '..oKKKko........', '..oooooo........'];
const legsSideA = ['....oPPPpo......', '...oPPpoPpo.....', '..oPPpo.oPpo....', '..oPpo...oPpo...', '.oKKko...oKKko..', '.oKKKo...oKKKKo.', '.ooooo...oooooo.', '................'];
export function charFrames() {
  const mk = (base: string[], legs: string[]) => base.slice(0, 16).concat(legs);
  const right = CHAR.right, left = right.map(r => r.split('').reverse().join(''));
  const legsSideAL = legsSideA.map(r => r.split('').reverse().join(''));
  return {
    down: [CHAR.down, mk(CHAR.down, legsWalkA), CHAR.down, mk(CHAR.down, legsWalkB)],
    up: [CHAR.up, mk(CHAR.up, legsWalkA), CHAR.up, mk(CHAR.up, legsWalkB)],
    right: [right, mk(right, legsSideA), right, mk(right, legsSideA)],
    left: [left, mk(left, legsSideAL), left, mk(left, legsSideAL)],
  };
}
export const CHAR_PAL: Record<string, string> = { o: '#17130f', U: '#5e4a34', u: '#3e3022', s: '#cfa078', S: '#9a7353', e: '#1a1410', M: '#8a3a2e',
  J: '#5a644c', j: '#3e4636', q: '#2e3428', B: '#74593a', b: '#4e3c26', R: '#8e7e5c', r: '#6a5a40', L: '#2a221a', G: '#2e2a24',
  P: '#45433e', p: '#2c2a27', K: '#33281c', k: '#1c1610' };
/** Palette d'un survivant (les anciennes sauvegardes gardent leurs couleurs d'origine). */
export function npcPal(p: Record<string, string>): Record<string, string> {
  if (p.U) return p;
  return { o: '#17130f', U: p.H || '#5e4a34', u: p.h || '#3e3022', s: p.s, S: p.S, e: p.e || '#1a1410', M: p.R || '#7a3a2e',
    J: p.j, j: p.k, q: p.r || p.k, B: p.B || '#74593a', b: p.b || '#4e3c26', R: '#8e7e5c', r: '#6a5a40', L: p.g || '#2a221a', G: p.g || '#2e2a24',
    P: p.P || '#45433e', p: p.p || '#2c2a27', K: '#33281c', k: p.f || '#1c1610' };
}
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

/**
 * Ombrage automatique d'un sprite plat : bords éclairés en haut à gauche, bords ombrés en bas à droite,
 * contour teinté (couleur voisine très assombrie) plutôt que noir pur, pour coller au rendu du monde.
 */
export function shadeSprite(c: HTMLCanvasElement): HTMLCanvasElement {
  const g = c.getContext('2d')!, W = c.width, H = c.height, im = g.getImageData(0, 0, W, H), d = im.data, src = new Uint8ClampedArray(d);
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H) ? -1 : (y * W + x) * 4;
  const outl = (k: number) => k < 0 || src[k + 3] === 0 || src[k] + src[k + 1] + src[k + 2] < 90;
  const same = (k: number, i: number) => k >= 0 && src[k] === src[i] && src[k + 1] === src[i + 1] && src[k + 2] === src[i + 2] && src[k + 3] > 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    if (src[i + 3] === 0) continue;
    if (outl(i)) { // contour : teinte de la couleur voisine la plus claire, assombrie
      let best = -1, r = 0, gg = 0, b = 0;
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = at(x + ox, y + oy); if (k < 0 || outl(k)) continue; const l = src[k] + src[k + 1] + src[k + 2]; if (l > best) { best = l; r = src[k]; gg = src[k + 1]; b = src[k + 2]; } }
      if (best >= 0) { d[i] = r * 0.32 + 6; d[i + 1] = gg * 0.32 + 5; d[i + 2] = b * 0.32 + 4; }
      continue;
    }
    let l = 1.04 - 0.1 * (x / W) - 0.06 * (y / H);
    const L = at(x - 1, y), U = at(x, y - 1), R = at(x + 1, y), D = at(x, y + 1);
    if (!same(L, i) || !same(U, i)) l += 0.13;
    if (!same(R, i) || !same(D, i)) l -= 0.14;
    if (((x + y) & 1) === 0 && !same(D, i) && !same(R, i)) l -= 0.05;
    d[i] = Math.min(255, src[i] * l); d[i + 1] = Math.min(255, src[i + 1] * l); d[i + 2] = Math.min(255, src[i + 2] * l);
  }
  g.putImageData(im, 0, 0);
  return c;
}
/** Sprite de personnage : bitmap + ombrage. */
export const charBitmap = (rows: string[], pal: Record<string, string>) => shadeSprite(bitmap(rows, pal, 1));
