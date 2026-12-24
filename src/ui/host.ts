import type { Sim } from '../game/sim';
import type { Cosmos } from '../game/cosmos';
/** Ce dont un panneau du ciel a besoin : `sim` est toujours la Terre (c'est elle qui tient l'essaim, la galaxie, le temps). */
export interface OrbitHost { sim: Sim; cosmos: Cosmos; travel(p: string): void; toast(t: string): void; close(): void; icons(el: HTMLElement): void; fmt(n: number): string; tick(fn: () => void): void }
