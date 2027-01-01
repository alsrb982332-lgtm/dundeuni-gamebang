import { sleep } from '../../shared/storage'
import { sp } from '../snack-bots/talk'
import type { Say } from './lines'

/* 27번 (2027-01-01 부모 요청 「말이 끝까지 안 나온다·겹친다」): 동물 달리기의 말은 모두 여기로 — 한 줄로 서서 앞말이 끝난 뒤에 나옴
   누름(press)만 기다리던 말을 버리고 바로 나옴. 소리 파일을 받느라 늦어도 기다림 (끝내 안 오면 9초에 이어짐) */
const MAX = 9000
let gen = 0, n = 0
let tail: Promise<void> = Promise.resolve()
export function talk(list: Say[], on: () => boolean = () => true, press = false): Promise<void> {
  if (press) gen++
  const g = gen, before = press ? null : tail
  n++
  const run = (async () => {
    try { if (before) await before; for (const [t, l] of list) { if (g !== gen || !on()) return; await sp(t, l, MAX) } } finally { n-- }
  })()
  tail = run
  return run
}
/** 말하는 중 (차례를 기다리는 말도) */
export const talking = () => n > 0
if (import.meta.env.MODE === 'check') (window as unknown as { __raceTalk?: () => boolean }).__raceTalk = talking
/** 하던 말이 모두 끝나고 조금 뒤 */
export async function hush(ms = 300) { while (n > 0) await Promise.race([tail, sleep(200)]); await sleep(ms) }
/** 화면을 나갈 때: 기다리던 말을 버림 */
export const drop = () => { gen++ }
