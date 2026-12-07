import { TRAIN_ORDER, trainLetter, up, WORD_LIST } from './logic'

/* 영어 마을 녹음 이름표 (부모 설정 「엄마·아빠 목소리 녹음」에도 같은 목록이 나옴)
   etw_<낱말 id> = 「Lion!」 · etp_<글자> = 첫소리 (글자 이름 말고 /b/ 같은 소리로 녹음) */
export const WORD_LINES: Record<string, string> = Object.fromEntries(WORD_LIST.map((w) => ['etw_' + w.id, up(w.en) + '!']))
export const PH_LINES: Record<string, string> = Object.fromEntries(TRAIN_ORDER.map((l) => { const t = trainLetter(l); return ['etp_' + l, `${l.toUpperCase()}… ${t.words[0]?.en ?? ''}`] }))
export const WORD_GROUP = '든든 영어 마을 (낱말)'
export const PH_GROUP = '든든 영어 마을 (첫소리 — 글자 이름 말고 /b/ 같은 소리로 녹음)'
