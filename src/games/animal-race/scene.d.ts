import type { Race } from './engine'
export function makeScene(cv: HTMLCanvasElement): { size(r: Race): void; draw(r: Race & { still?: boolean }): void; px(): number; clear(): void }
