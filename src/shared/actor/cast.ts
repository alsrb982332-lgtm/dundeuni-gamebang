import { ART_DINOS } from '../myDino'
import { isBabyRoom } from '../room'
import { josa, TONE_PITCH } from '../useVoice'
import { dinoNo, roarOf, toneFor, type ActorTone, type FriendWho, type Who } from './moves'

/* 15차 C: 캐릭터가 하는 짧은 말 (모두 미리 만든 고급 목소리 — npm run voices 가 actorLines() 를 모아 감)
   든든이는 안내 목소리 그대로, 나머지는 낮음·중간·높음 캐릭터 목소리 */
export const FRIEND_NAME: Record<FriendWho, string> = { dundun: '든든이', bear: '곰', rabbit: '토끼', chick: '병아리', monster: '괴물', maeumi: '마음이' }
/** 17차 D-1: 아기 방에서 부르는 짧은 이름 (익숙한 8마리) */
export const SHORT_DINO: Record<number, string> = { 50: '티라노', 71: '트리케라', 26: '브라키오', 20: '스테고', 98: '프테라노돈', 77: '안킬로', 82: '파라사우', 92: '모사' }
export const nameOfWho = (who: Who) => (isBabyRoom() && SHORT_DINO[dinoNo(who)] ? SHORT_DINO[dinoNo(who)] : dinoNo(who) ? ART_DINOS.find((d) => d.no === dinoNo(who))?.name ?? '공룡' : FRIEND_NAME[who as FriendWho])
export const introOf = (who: Who) => `나는 ${josa(nameOfWho(who), '이야')}!`

export const LINES = {
  laugh: ['하하하!', '히히히!', '까르르!', '우하하!'],
  tickle: ['아이, 간지러워!'],
  cry: ['으앙!', '훌쩍훌쩍.', '흑흑, 속상해.'],
  hello: ['안녕!', '반가워!', '또 왔구나!', '나랑 놀자!'],
  wow: ['우와!', '깜짝이야!', '어머나!'],
  yum: ['냠냠, 맛있어!'],
  more: ['더 줘!'],
  notThis: ['이건 안 먹어!'],
  hungry: ['배고파!'],
  better: ['이제 괜찮아!'],
  thanks: ['고마워!'],
} as const
export type LineKind = keyof typeof LINES
const last: Partial<Record<LineKind, number>> = {}
export function pickLine(k: LineKind): string {
  const l = LINES[k]
  let i = Math.floor(Math.random() * l.length)
  if (l.length > 1 && i === last[k]) i = (i + 1) % l.length
  last[k] = i
  return l[i]
}
/** 17차 B-2: 아기 방 공룡이 내는 짧은 말 (큰 울음소리 대신) */
export function babyRoar(who: Who): string {
  const w = roarOf(who)?.word
  return !w || w === '크아앙!' || w === '크르릉!' ? '크앙!' : w
}
export const pitchFor = (who: Who) => { const t = toneFor(who); return t ? TONE_PITCH[t] : undefined }

/** 고급 목소리로 미리 만들 문장 (scripts/collect-lines.mjs) */
export function actorLines(): { text: string; tone?: ActorTone }[] {
  const out: { text: string; tone?: ActorTone }[] = []
  const seen = new Set<string>()
  const add = (text: string, tone?: ActorTone) => { const k = (tone ?? '') + text; if (!seen.has(k)) { seen.add(k); out.push({ text, tone }) } }
  for (const [k, l] of Object.entries(LINES)) for (const t of l) {
    add(t) /* 든든이 */
    for (const tone of ['low', 'mid', 'high'] as const) if (k !== 'cry' || tone !== 'low') add(t, tone)
  }
  for (const d of ART_DINOS) {
    const who: Who = `dino:${d.no}`
    add(introOf(who), toneFor(who))
    if (SHORT_DINO[d.no]) add(`나는 ${josa(SHORT_DINO[d.no], '이야')}!`, toneFor(who))
    const r = roarOf(who)
    if (r?.word) add(r.word, toneFor(who))
    add(babyRoar(who), toneFor(who))
  }
  return out
}
