import { TRAIN_ORDER, trainLetter, up, WORD_LIST } from './logic'
import { BOOK_LIST, PLUS, TOPICS } from './course'

/* 영어 마을 녹음 이름표 (부모 설정 「엄마·아빠 목소리 녹음」에도 같은 목록이 나옴)
   etw_<낱말 id> = 「Lion!」 · etp_<글자> = 첫소리 (글자 이름 말고 /b/ 같은 소리로 녹음)
   etb_<책>_<쪽> = 그림책 문장 · ett_<주제>_<턴>_q / _r = 전화 놀이 친구 말 (아이 이름이 들어간 문장은 빼고) */
export const WORD_LINES: Record<string, string> = Object.fromEntries(WORD_LIST.map((w) => ['etw_' + w.id, up(w.en) + '!']))
export const PH_LINES: Record<string, string> = {
  ...Object.fromEntries(TRAIN_ORDER.map((l) => { const t = trainLetter(l); return ['etp_' + l, `${l.toUpperCase()}… ${t.words[0]?.en ?? ''}`] })),
  ...Object.fromEntries(PLUS.map((g) => ['etp_' + g.id, `${g.id}… ${g.hint}`])),
}
export const BOOK_LINES: Record<string, string> = Object.fromEntries(BOOK_LIST.flatMap((b) => b.pages.flatMap((p, i) => [
  ...(p.q ? [['etb_' + b.id + '_' + i + '_q', p.q]] : []), ['etb_' + b.id + '_' + i, p.t],
] as [string, string][])))
export const TALK_LINES: Record<string, string> = Object.fromEntries(TOPICS.flatMap((t) => t.turns.flatMap((x, i) => [
  ['ett_' + t.id + '_' + i + '_q', x.q], ['ett_' + t.id + '_' + i + '_r', x.r],
]).filter(([, s]) => !s.includes('{name}'))))
export const WORD_GROUP = '든든 영어 마을 (낱말)'
export const PH_GROUP = '든든 영어 마을 (첫소리 — 글자 이름 말고 /b/ 같은 소리로 녹음)'
export const BOOK_GROUP = '든든 영어 마을 (그림책 문장)'
export const TALK_GROUP = '든든 영어 마을 (전화 놀이 친구 말)'
/** 부모 녹음 화면에 나오는 영어 묶음 */
export const EN_GROUPS: [string, string, Record<string, string>][] = [
  ['english-town-w', WORD_GROUP, WORD_LINES], ['english-town-p', PH_GROUP, PH_LINES],
  ['english-town-b', BOOK_GROUP, BOOK_LINES], ['english-town-t', TALK_GROUP, TALK_LINES],
]
