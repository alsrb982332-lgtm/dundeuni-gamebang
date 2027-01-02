export type Track = 'land' | 'sea' | 'sky'
export type PalMotion = 'idle' | 'go' | 'cheer'
export type PalFace = 'happy' | 'joy' | 'wow' | 'sleep'
export type PalInfo = { id: string; home: Track; en: string; ko: string; easy: boolean; verb: string; color: string; /** 34번: 곤충 */ bug?: boolean }
export type PalMounted = { info: PalInfo; play(m: PalMotion): void; speed(k: number): void; face(f: PalFace): void; stop(): void; start(): void; readonly now: PalMotion; readonly ticking: boolean; destroy(): void }
export type Sheet = { canvas: HTMLCanvasElement; n: number; size: number; ms: number; pad: number }
declare const AnimalPals: {
  list: PalInfo[]
  get(id: string): PalInfo
  svg(id: string, o?: { motion?: PalMotion; t?: number; face?: PalFace; pad?: number; size?: number; shadow?: boolean }): string
  mount(host: HTMLElement, id: string, o?: { motion?: PalMotion; face?: PalFace; speed?: number; still?: boolean }): PalMounted
  sheet(id: string, m: PalMotion, o?: { size?: number; n?: number; face?: PalFace }): Promise<Sheet>
  motions: PalMotion[]
  faces: PalFace[]
  duration(id: string, m: PalMotion): number
}
export default AnimalPals
