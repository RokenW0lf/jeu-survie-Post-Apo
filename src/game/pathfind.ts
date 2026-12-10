/** A* sur la grille de tuiles (8 directions), limité pour rester rapide sur téléphone. */
export function findPath(sx: number, sy: number, gx: number, gy: number, walk: (x: number, y: number) => boolean, cost: (x: number, y: number) => number, maxNodes = 5000): { x: number; y: number }[] | null {
  if (!walk(gx, gy)) return null;
  const key = (x: number, y: number) => x * 73856093 ^ y * 19349663;
  const open: { x: number; y: number; f: number; g: number }[] = [{ x: sx, y: sy, f: 0, g: 0 }];
  const came = new Map<number, number[]>();
  const gs = new Map<number, number>([[key(sx, sy), 0]]);
  const h = (x: number, y: number) => { const dx = Math.abs(x - gx), dy = Math.abs(y - gy); return Math.max(dx, dy) + 0.41 * Math.min(dx, dy); };
  let n = 0;
  while (open.length && n++ < maxNodes) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
    const cur = open.splice(bi, 1)[0];
    if (cur.x === gx && cur.y === gy) {
      const path = [{ x: gx, y: gy }];
      let k = key(gx, gy);
      while (came.has(k)) { const [px, py] = came.get(k)!; path.push({ x: px, y: py }); k = key(px, py); }
      return path.reverse();
    }
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!walk(nx, ny)) continue;
      if (dx && dy && (!walk(cur.x + dx, cur.y) || !walk(cur.x, cur.y + dy))) continue;
      const g = cur.g + (dx && dy ? 1.41 : 1) * cost(nx, ny);
      const k = key(nx, ny);
      if (g >= (gs.get(k) ?? Infinity)) continue;
      gs.set(k, g); came.set(k, [cur.x, cur.y]);
      open.push({ x: nx, y: ny, g, f: g + h(nx, ny) });
    }
  }
  return null;
}
