/** Le camp des âges modernes (niveaux 9 et plus) : la place et son feu sacré restent, la ville change tout autour. */
import { gableRoof, shadeHex, sideWall, Spr } from './art';
import { bolt, puff } from './art2';
import { crystal } from './art4';
export const CAMP_TALL = 40; // hauteur en plus par rapport au camp ancien
export function campModern(lv: number, f: number): HTMLCanvasElement {
  const g = new Spr(72, 72 + CAMP_TALL), cx = 36, fy = 46 + CAMP_TALL, era = Math.min(6, lv - 9); // 5 numérique, 6 néo ; 0 vapeur, 1 pétrole, 2 électricité, 3 atome, 4 arcanes
  const pave = ['#8a8478', '#8a8a88', '#94949a', '#c0beb6', '#cfc6ae', '#c8ccd0', '#3a3e4c'][era], wall = ['#9a5640', '#c8bca0', '#8a9cae', '#d8d6ce', '#cfc6ae', '#dce4e8', '#2e3244'][era], roof = ['#4a4e5a', '#7a4a3a', '#4a5a6e', '#8ac8d8', '#5a4aa0', '#7a9a5a', '#1e2230'][era], trim = ['#d8c8a0', '#c84a3a', '#f0d070', '#4aa8a0', '#e0944a', '#60f0d0', '#ff50c0'][era];
  g.shadow(cx + 4, fy + 14, 33, 9, 0.32); g.ell(cx, fy + 6, 33, 17, shadeHex(pave, 0.8)); g.ell(cx, fy + 5, 32, 16, pave);
  for (let j = -14; j < 16; j += 4) for (let i = -30; i < 30; i += 6) if ((i / 31) ** 2 + (j / 15) ** 2 < 0.9) g.dot(cx + i + (j % 8 ? 3 : 0), fy + 5 + j, shadeHex(pave, 0.84)); // pavés
  const win = (x: number, y: number, w: number, h: number, on: boolean) => { g.box(x, y, w, h, '#2e3c4a'); if (on) g.box(x + 0.4, y + 0.6, w - 0.8, h - 1.2, '#f4d878'); };
  /** Immeuble : façade, côté, étages de fenêtres, toit de l'âge. */
  const house = (x: number, y: number, w: number, h: number, k: number) => {
    sideWall(g, x + w, y, y - h, 6, wall); g.box(x, y - h, w, h, wall, 'h');
    for (let r = 0, yy = y - h + 3; yy < y - 6; yy += 6, r++) for (let c = 0, xx = x + 2; xx < x + w - 3; xx += 5, c++) win(xx, yy, 3, 3.6, (r * 3 + c * 5 + k + f) % 3 > 0);
    g.box(x + w / 2 - 2, y - 5, 4, 5, '#2a1a10'); g.line(x, y - h, x + w, y - h, 1.2, trim);
    if (era <= 1) gableRoof(g, x, x + w, y - h + 1, y - h - 9, 1.5, 6, roof);
    else if (era === 2) { g.poly([x, y - h, x + w, y - h, x + w + 6, y - h - 3.3, x + 6, y - h - 3.3], '#7a8a9a', false); g.line(x + 4, y - h - 2, x + 4, y - h - 9, 0.8, '#c0c8d0'); if (f) g.dot(x + 4, y - h - 9, '#ff5040', 1.4); }
    else if (era === 3) { g.ell(x + w / 2 + 2, y - h - 1, w / 2 + 2, 6, roof, true); g.box(x, y - h, w, 1.6, trim); }
    else if (era === 5) { g.poly([x, y - h, x + w, y - h, x + w + 6, y - h - 3.3, x + 6, y - h - 3.3], roof, false); for (let q = 1; q < w + 2; q += 4) g.ell(x + q + 2, y - h - 2, 2.6, 2, q % 3 ? '#4a8a3a' : '#6aae4a', false, 0.4); }
    else if (era === 6) { g.poly([x, y - h, x + w, y - h, x + w + 6, y - h - 3.3, x + 6, y - h - 3.3], '#4a5068', false); g.line(x, y - h, x, y, 1, k % 2 ? '#50e0ff' : trim); g.line(x + 2, y - h - 3, x + w + 2, y - h - 5, 1.2, f ? '#50e0ff' : '#3a98b0'); }
    else { g.poly([x - 2, y - h, x + w + 5, y - h - 2, x + w / 2 + 2, y - h - 17], roof); crystal(g, x + w / 2 + 2, y - h - 15, 1.8, 6); }
    if (era === 0) { g.box(x + w - 3, y - h - 14, 3, 9, '#7a4030', 'cyl'); if (f && k) puff(g, x + w - 2, y - h - 16, 2); }
  };
  // la grande tour, au fond
  const bx = cx + 1, by = fy - 13;
  if (era === 0) { sideWall(g, bx + 6, by, by - 44, 6, wall); g.box(bx - 6, by - 44, 12, 44, wall, 'h'); for (let y = by - 40; y < by; y += 3) g.line(bx - 6, y, bx + 5, y, 0.4, shadeHex(wall, 0.75)); g.ell(bx, by - 35, 4.4, 4.4, '#f0e8d0', true); g.line(bx, by - 35, bx, by - 38, 0.8, '#1c1a20'); g.line(bx, by - 35, bx + 2, by - 34, 0.8, '#1c1a20'); g.box(bx - 7, by - 46, 14, 2.4, trim, 'h'); g.poly([bx - 7, by - 46, bx + 11, by - 48, bx + 1, by - 62], roof); g.line(bx + 1, by - 62, bx + 1, by - 67, 0.9, '#c8962e'); }
  else if (era <= 2) { const h = era === 1 ? 46 : 54; sideWall(g, bx + 9, by, by - h, 7, wall); g.box(bx - 9, by - h, 18, h, wall, 'h'); for (let y = by - h + 4, r = 0; y < by - 4; y += 5, r++) for (let x = bx - 7, c = 0; x < bx + 7; x += 4, c++) win(x, y, 2.6, 3, (r * 5 + c * 3 + f) % 4 > 0); g.box(bx - 6, by - h - 7, 12, 7, shadeHex(wall, 1.05), 'h'); g.box(bx - 3, by - h - 13, 6, 6, wall, 'h'); g.line(bx, by - h - 13, bx, by - h - 22, 1.1, '#c0c8d0'); g.dot(bx, by - h - 22, f ? '#ff5040' : '#7a2a20', 1.5); if (era === 2 && f) bolt(g, bx, by - h - 22, bx + 10, by - h - 14, 2); for (const x of [bx - 9, bx + 8]) g.line(x, by - h, x, by, 1, trim); }
  else if (era === 3) { for (let y = 0; y < 48; y++) { const w = 3.4 + 4 * Math.pow(Math.abs(y - 28) / 28, 2); g.box(bx - w, by - y, w * 2, 1.3, '#dcdad2', 'cyl'); } g.ell(bx, by - 52, 17, 5, '#c0c8cc', true); g.box(bx - 17, by - 56, 34, 4, '#eef0f0', 'cyl'); for (let x = -15; x < 15; x += 4) g.box(bx + x, by - 55.4, 2.8, 2.6, (x + f) % 3 ? '#f4dc88' : '#6a9ab4'); g.ell(bx, by - 57, 17, 5, '#f0f2f2'); g.ell(bx, by - 60, 9, 6, '#8ac8d8', true); g.line(bx, by - 66, bx, by - 74, 1.1, '#8a949e'); g.dot(bx, by - 74, f ? '#ff5040' : '#7a2a20', 1.5); }
  else if (era === 5) { sideWall(g, bx + 8, by, by - 58, 7, wall); g.box(bx - 9, by - 58, 17, 58, '#a8dcf0', 'h'); for (let y = by - 55; y < by - 3; y += 4) g.line(bx - 9, y, bx + 7, y, 0.7, wall); g.box(bx - 7, by - 50, 13, 11, '#16202a'); for (let q = 0; q < 4; q++) g.line(bx - 5, by - 48 + q * 2.4, bx - 1 + ((q * 3 + f * 2) % 6), by - 48 + q * 2.4, 0.9, q % 2 ? '#c8f8ff' : trim); g.poly([bx - 9, by - 58, bx + 8, by - 58, bx + 15, by - 62, bx - 2, by - 62], roof, false); g.line(bx + 2, by - 61, bx + 2, by - 74, 1.2, '#8a949e'); g.dot(bx + 2, by - 75, f ? '#ff5040' : '#7a2a20', 1.6); }
  else if (era === 6) { g.poly([bx - 11, by, bx + 11, by, bx + 6, by - 66, bx - 6, by - 66], '#242838'); g.poly([bx + 11, by, bx + 16, by - 4, bx + 9, by - 68, bx + 6, by - 66], '#161926', false); for (let y = by - 8, r = 0; y > by - 62; y -= 5, r++) { const q = 9.6 - (by - y) * 0.075; for (let x = -q + 1; x < q - 1; x += 3.4) g.dot(bx + x, y, (r * 3 + Math.round(x) + f + 40) % 3 ? '#f8d070' : '#50e0ff', 1.2); if (r % 4 === 1) g.line(bx - q - 1, y - 2, bx + q, y - 2, 1.3, r % 8 === 1 ? trim : '#50e0ff'); } g.line(bx + 1, by - 66, bx + 1, by - 78, 1.3, '#8a94b0'); g.ell(bx + 1, by - 69, 9, 2.4, f ? '#50e0ff' : '#3a98b0'); g.ell(bx + 1, by - 69, 6.6, 1.5, '#1a1e2c'); }
  else { const lv2 = (y: number, w: number, h: number) => { g.poly([bx - w * 0.7, y, bx + w * 0.7, y, bx, y + 6], '#7a6a5a'); g.box(bx - w, y - h, w * 2, h, wall, 'cyl'); g.box(bx - w - 1, y - h - 1, w * 2 + 2, 2, trim, 'cyl'); for (let x = -w + 2; x < w - 2; x += 4) win(bx + x, y - h + 4, 2.4, h - 6, (x + f) % 3 !== 0); }; g.box(bx - 9, by - 14, 18, 14, wall, 'h'); g.box(bx - 10, by - 15, 20, 2, trim, 'h'); lv2(by - 23 - f, 10, 12); lv2(by - 43 + f, 8, 11); g.poly([bx - 10, by - 54 + f, bx + 10, by - 54 + f, bx + 1, by - 74 + f], roof); crystal(g, bx + 1, by - 72 + f, 2, 7); }
  house(cx - 31, fy - 3, 15, era === 2 ? 28 : 20, 0); house(cx + 13, fy - 5, 14, era === 2 ? 24 : 17, 1); house(cx - 18, fy - 13, 11, era === 2 ? 34 : 22, 2);
  // réverbères (ou cristaux) autour de la place
  for (const [x, y] of [[-27, 9], [27, 8], [-14, 17], [15, 17]] as const) { if (era === 4) crystal(g, cx + x, fy + y, 2.2, 10, x > 0 ? '#80e0ff' : '#c0a0ff'); else { g.line(cx + x, fy + y, cx + x, fy + y - 11, 1.1, era === 3 ? '#d8dce0' : '#2e343c'); g.box(cx + x - 1.4, fy + y - 14, 3.2, 3.4, era === 6 ? (x > 0 ? '#50e0ff' : '#ff70d0') : f || era ? '#fff0a0' : '#e8c860'); } }
  // le feu sacré n'a jamais bougé : il brûle toujours au milieu, dans son cercle de pierres
  for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28; g.ell(cx + Math.cos(a) * 8, fy + 6 + Math.sin(a) * 4, 2, 1.6, '#b0aa9c', true); } g.ell(cx, fy + 6, 5.6, 2.4, '#3a2a20');
  const w = f ? 1 : 0; g.poly([cx - 4 - w, fy + 7, cx + w, fy - 10, cx + 4, fy + 7], era === 4 ? '#7a6af0' : '#e86a24'); g.poly([cx - 2, fy + 7, cx + 1 - w, fy - 4, cx + 3, fy + 7], era === 4 ? '#a0e0ff' : '#f8b840'); g.poly([cx - 1, fy + 7, cx, fy + 1, cx + 1.5, fy + 7], '#fff8d8', false);
  return g.canvas();
}
