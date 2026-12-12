/**
 * Brouillard de la carte : cases de 16 × 16 tuiles explorées ou non.
 * Stocké par régions de 64 × 64 cases (512 octets chacune, encodées en base64 dans la sauvegarde).
 */
export const FOG_CELL = 16;
const REG = 64;

export class Fog {
  private regs = new Map<string, Uint8Array>();
  constructor(private store: Record<string, string>) {
    for (const [k, v] of Object.entries(store)) {
      try { const bin = atob(v), a = new Uint8Array(REG * REG / 8); for (let i = 0; i < a.length && i < bin.length; i++) a[i] = bin.charCodeAt(i); this.regs.set(k, a); } catch { /* région illisible : ignorée */ }
    }
  }
  has(cx: number, cy: number): boolean {
    const rx = Math.floor(cx / REG), ry = Math.floor(cy / REG), a = this.regs.get(rx + ',' + ry);
    if (!a) return false;
    const i = (cy - ry * REG) * REG + (cx - rx * REG);
    return (a[i >> 3] & (1 << (i & 7))) !== 0;
  }
  private set(cx: number, cy: number, dirty: Set<string>) {
    const rx = Math.floor(cx / REG), ry = Math.floor(cy / REG), key = rx + ',' + ry;
    let a = this.regs.get(key);
    if (!a) { a = new Uint8Array(REG * REG / 8); this.regs.set(key, a); }
    const i = (cy - ry * REG) * REG + (cx - rx * REG);
    if (!(a[i >> 3] & (1 << (i & 7)))) { a[i >> 3] |= 1 << (i & 7); dirty.add(key); }
  }
  /** Révèle un disque de rayon r (en tuiles) autour de (x, y) (en tuiles). Renvoie vrai si quelque chose a changé. */
  reveal(x: number, y: number, r: number): boolean {
    const dirty = new Set<string>(), R = r / FOG_CELL, cx = x / FOG_CELL, cy = y / FOG_CELL;
    for (let j = Math.floor(cy - R); j <= Math.ceil(cy + R); j++) for (let i = Math.floor(cx - R); i <= Math.ceil(cx + R); i++)
      if ((i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2 <= R * R) this.set(i, j, dirty);
    for (const k of dirty) { const a = this.regs.get(k)!; let s = ''; for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); this.store[k] = btoa(s); }
    return dirty.size > 0;
  }
}
