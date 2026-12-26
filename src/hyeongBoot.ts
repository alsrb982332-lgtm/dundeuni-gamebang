import { SP_WORDS, availableAt, curL } from './games/english-town/courses/spelling/spell'
import { WORDS as HANGUL_WORDS, hasBatchim } from './games/hangul-town/data'
import { areaStage } from './shared/learn/engine'

/* 형 방에서만 쓰는 창구 (17차: 동생 방은 이 파일을 받지 않음) — main.tsx 가 화면을 띄우기 전에 부름 */
type W = { w: string; e: string }
const win = window as unknown as { ddSpellWords?: () => (W & { known: boolean })[]; ddHangulWords?: () => W[] | null }
/* 13차 D: 따라 쓰기 복사본 심화편 영어 낱말 = 스펠링 가게 낱말 (배운 글자로 된 것 known) */
win.ddSpellWords = () => { const k = new Set(availableAt(curL()).map((x) => x.w)); return SP_WORDS.map((x) => ({ w: x.w, e: x.pic, known: k.has(x.w) })) }
/* 13차 E: 따라 쓰기 심화 한글 낱말 — 한글 단계 3부터 한글 마을 낱말 (받침 없는 두 글자 이상 · 받침 낱말은 쓰기 미션과 받침 다리에서) */
win.ddHangulWords = () => (areaStage('ko') < 3 ? null : HANGUL_WORDS.filter((x) => x.w.length >= 2 && [...x.w].every((c) => /[가-힣]/.test(c) && !hasBatchim(c))).map((x) => ({ w: x.w, e: x.e })))
