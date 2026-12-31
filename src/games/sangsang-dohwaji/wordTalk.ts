import { paceHold } from '../../shared/pace'
import { hearWord, koToo } from '../../shared/heardWords'
import { freeRepeat, prefetchSay, speakParts } from '../../shared/useVoice'
import { countLine, enOf, iamLine, wordLine } from './words'

/* 25번 1-1: 누르면 언제나 영어 — 하루 새 낱말 제한 없이, 말이 끝날 때까지 다음 것은 안 눌림 */
type Opt = { /** 같은 것이 몇 개째 */ n?: number; /** 우리말 뜻 (없으면 영어만) */ ko?: string; /** 개수까지 우리말로 할 때 그 문장 (동생 방 「사자가 둘!」) */ koCount?: string; iam?: boolean; board?: boolean }
export function wordParts(id: string, o: Opt = {}): [string, string][] {
  const ko = koToo()
  /* 우리말이 개수를 말하면 영어는 낱말만 (「Lion! 사자가 둘!」) */
  const en = o.iam ? iamLine(id) : ko && o.koCount ? wordLine(id) : (countLine(id, o.n ?? 1) || wordLine(id))
  const k = ko ? o.koCount ?? (o.ko ? o.ko + '!' : '') : ''
  return [...(en ? [[en, 'en-US'] as [string, string]] : []), ...(k ? [[k, 'ko-KR'] as [string, string]] : [])]
}
/** 말하고, 끝날 때까지 간격을 둠. 돌려주는 약속 = 말이 끝난 때 */
export function sayWord(id: string, o: Opt = {}): Promise<void> {
  const parts = wordParts(id, o)
  hearWord(enOf(id))
  return paceHold(freeRepeat(() => speakParts(parts, 'sangsang-dohwaji')), { board: o.board, guess: 700 + parts.reduce((a, [t]) => a + 350 + t.length * 60, 0) })
}
/** 서랍을 열면 보이는 카드의 목소리를 미리 받아 둠 */
export const warmWords = (list: { id: string; ko?: string }[]) => prefetchSay(() => { for (const x of list) void speakParts(wordParts(x.id, { ko: x.ko })) })
