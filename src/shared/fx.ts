import { markPlayed } from './playedToday'
import { cheerOnce, jingle, playMelody, sfx } from './sfx'
import { isStrictAudio } from './audioBus'
import { burst, type FxType } from './effects'
import { isBabyRoom } from './room'
import { voiceFx } from './voiceFx'

/* 축하 연출 (게임방 공통)
   2026-11-30: 색종이 대포 + 불꽃놀이 + 박수 + 팡파르
   2026-12-06 (앱개선 개발서 A): 순간 멈칫(렉) 고침 — 그림은 공통 이펙트 모듈(src/shared/effects)로
   - 예전: 축하마다 화면 크기 캔버스를 새로 만들고 색종이 90~400장 + 불꽃 꼬리를 그림 → 태블릿에서 멈칫
   - 지금: 캔버스 1장 재사용, 파티클 상한 40/24/10 (부모 설정 「축하 효과」·자동 품질), 1.2초 이내, 다음 프레임에 시작
   1단계 복사본(공룡나라·따라 쓰기·블록)도 window.parent.ddCelebrate() 로 같이 씀 */

type Legacy = { big?: boolean; sound?: boolean | 'clap' }
type Opts = { origin?: { x: number; y: number } | Element | null; big?: boolean; sound?: boolean | 'clap' }

/** 축하 연출
    - celebrate({ big, sound }) : 예전 방식 (색종이, 소리 기본 켜짐)
    - celebrate('stars', { origin, big, sound }) : 종류 골라서 (소리 기본 꺼짐) */
export function celebrate(a: Legacy | FxType = {}, o: Opts = {}) {
  const type: FxType = typeof a === 'string' ? a : 'confetti'
  const opt: Opts = typeof a === 'string' ? o : { ...a, sound: a.sound ?? true }
  const big = opt.big ?? (typeof a !== 'string')
  if (big) markPlayed() /* 18차 7번: 한 판 끝 = 오늘 한 놀이 */
  /* 14차 A-3 (형 방): 박수 여러 번 + 가락 + 환호 목소리 + 칭찬이 한꺼번에 터지던 것 → 미리 섞은 축하 소리 한 덩어리 + 색종이만
     (칭찬 말은 게임이 한마디만). 큰 축하 색종이 16개 · 작은 축하 별 6개 */
  if (isStrictAudio()) {
    if (opt.sound && !cheerOnce(big)) { if (isBabyRoom()) sfx.sparkle(); else sfx.fanfare() }
    burst(type, { origin: opt.origin, big, count: big ? 16 : 6 })
    if (big && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('dd:praise', { detail: { big } }))
    return
  }
  if (opt.sound === 'clap') claps(big)
  else if (opt.sound) cheer(big)
  if (opt.sound && big) void voiceFx('cheer') /* 16차: 「와아~!」 환호 목소리 (부모 설정에서 끌 수 있음) */
  burst(type, { origin: opt.origin, big })
  /* 18차-B: 내 얼굴 친구가 칭찬해 주기 (src/shared/Companion.tsx) */
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('dd:praise', { detail: { big } }))
}

/** 박수 + 팡파르 (오리지널 멜로디) */
function claps(big: boolean) {
  sfx.clap(); window.setTimeout(() => sfx.clap(), 180); window.setTimeout(() => sfx.clap(), 360)
  if (big) { window.setTimeout(() => sfx.clap(), 620); window.setTimeout(() => sfx.clap(), 800) }
}
export function cheer(big = true) {
  claps(big)
  /* 16차: 축하 가락 5가지 중 하나 (지난번과 다르게) */
  window.setTimeout(() => { if (big) jingle(true); else playMelody([659, 784, 1046], 0.13, 0.09) }, 250)
}

/** 예전 이름 (게임 안 여러 곳에서 씀) — 이제 공통 축하 연출 */
export function confetti(_emojis?: string[]) {
  void _emojis
  celebrate({ big: true, sound: 'clap' })
}

/* 1단계 복사본 게임(iframe)이 부를 수 있게 */
declare global { interface Window { ddCelebrate?: (o?: Legacy | FxType, p?: Opts) => void } }
if (typeof window !== 'undefined') window.ddCelebrate = (o, p) => celebrate(o, p)
