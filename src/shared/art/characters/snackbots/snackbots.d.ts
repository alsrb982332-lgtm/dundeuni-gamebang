import type { Sheet } from '../animalpals/animalpals.js'
export type BotId = 'mango' | 'kiwi' | 'berry' | 'waffle' | 'cherry' | 'cookie' | 'melon' | 'grape' | 'mint' | 'pudding'
export type BotForm = 'bot' | 'ride'
export type BotFace = 'happy' | 'joy' | 'wow' | 'think' | 'sleep'
export type BotAct = 'hello' | 'throw' | 'catch' | 'kick' | 'cheer' | 'nod' | 'think' | 'drive' | 'special'
export type BallColor = 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'pink' | 'white'
export type BotInfo = { id: BotId; name: string; ko: string; ride: string; rideKo: string; verb: string; say: string; special: string; specialKo: string; main: string; dark: string; light: string; sub: string }
export type Mounted = { info: BotInfo; act(n: BotAct): Promise<void>; transform(to?: BotForm): Promise<void>; readonly now: BotForm; readonly busy: boolean; readonly timers: number; face(f: BotFace): void; form(f: BotForm): void; gold(v: boolean): void; destroy(): void }
declare const SnackBots: {
  list: BotInfo[]
  get(id: BotId): BotInfo
  /** 31번: 달리는(가만히 있는) 동작을 n 장으로 구움 */
  sheet(id: BotId, m: 'go' | 'idle', o?: { size?: number; n?: number }): Promise<Sheet>
  svg(id: BotId, o?: { form?: BotForm; face?: BotFace; gold?: boolean }): string
  ball(o?: { color?: BallColor; text?: string }): string
  mount(host: HTMLElement, id: BotId, o?: { form?: BotForm; face?: BotFace; still?: boolean; gold?: boolean }): Mounted
  colors: Record<BallColor, string>
  acts: BotAct[]
}
export default SnackBots
