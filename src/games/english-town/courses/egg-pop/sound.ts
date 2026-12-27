import type { EggW, Round } from './rounds'
import { noteStep1 } from './rounds'
import { audioOut, sfx } from '../../../../shared/sfx'
import { voiceActive } from '../../../../shared/audioBus'
import { isPrefetching, say, sayText, stopVoice } from '../../../../shared/useVoice'
import { CRITTERS, crySound } from '../../../../shared/critters'
import { roarSound } from '../../../../shared/actor/react'
import { introOf, pitchFor } from '../../../../shared/actor/cast'
import type { Who } from '../../../../shared/actor/moves'
import { sleep } from '../../../../shared/storage'
import { hushEnglish, sayEn, sayPhonics, sayWord } from '../../voice'
import { recordWord } from '../../progress'
import { enSay, T } from '../../../baby-play/data'

/* 20번 알 팡팡 — 소리. 말은 통로 하나(게임방 목소리), 별 소리는 말보다 훨씬 작게 → 말이 끊기지 않음 */
/** 아주 짧은 음 하나 (0.1초) — 말하는 중에도 나되 작게 */
function blip(f0: number, f1: number, ms: number, v: number, type: OscillatorType = 'sine') {
  if (isPrefetching()) return
  const a = audioOut(); if (!a) return
  const k = voiceActive() ? 0.45 : 1, t = a.c.currentTime, o = a.c.createOscillator(), g = a.c.createGain()
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + ms / 1000)
  g.gain.setValueAtTime(v * k, t); g.gain.exponentialRampToValueAtTime(0.0005, t + ms / 1000)
  o.connect(g).connect(a.out); o.start(t); o.stop(t + ms / 1000 + 0.02)
}
export const LINES20 = { back: '다시 왔네!', nest: '톡톡, 깨워 줘!', born: '모두 태어났다!', rex: 'T. rex!' }
export function eggTalk(r: Round, baby: boolean) {
  let dead = false
  const name = (w: EggW): Promise<unknown> => (baby ? sayText(T.word(w.ko)) : w.kind === 'letter' ? sayPhonics(w.face) : sayWord(w.word!))
  const ask = async (w: EggW, boss: boolean, back: boolean, again = false) => {
    if (back) { await sayText(LINES20.back); if (dead) return }
    if (baby) { await sayText(T.find(w.ko)); return }
    if (w.sp) { if (w.sp.at === 0 && !again) { await sayWord(w.sp.w); if (dead) return } await sayPhonics(w.face); return }
    if (w.kind === 'letter') { await sayPhonics(w.face); return }
    if (w.kind === 'color' || boss) { await sayWord(w.word!); return }
    await sayEn(`Find the ${w.en}!`)
  }
  return {
    ask, name,
    star: () => blip(760, 1300, 90, 0.03),
    /** 퉁 · 퉁 — 맞을 때마다 조금 높아짐 */
    tick: (n: number) => blip(n === 1 ? 210 : 270, n === 1 ? 120 : 150, 150, 0.12, 'triangle'),
    bonk: () => sfx.tong(),
    pop: () => { blip(340, 170, 130, 0.12, 'triangle'); blip(620, 1400, 170, 0.06) },
    roll: () => blip(300, 180, 260, 0.04),
    hatch: async (w: EggW) => {
      if (w.sp && !w.short) { await sayWord(w.sp.w); return }
      if (w.sp) return
      if (w.kind === 'letter') { await sayPhonics(w.face); return }
      await name(w); if (dead) return
      const c = CRITTERS.find((x) => x.kind === 'animal' && x.en === (w.en === 'hen' ? 'chicken' : w.en === 'rat' ? 'mouse' : w.en))
      if (c && !baby) { await sleep(120); if (!dead) crySound(c) }
    },
    english: (w: EggW) => say('__en__', { text: enSay(w.en), lang: 'en-US' }),
    dino: async (no: number) => {
      const who = `dino:${no}` as Who
      roarSound(null, who, false); await sleep(900); if (dead) return
      if (no === 50) await sayEn(LINES20.rex); else await say('__actor__', { text: introOf(who), pitch: pitchFor(who) })
    },
    nest: () => sayText(LINES20.nest),
    born: () => sayText(LINES20.born),
    note: (w: EggW, first: boolean) => { if (!baby && w.word && w.kind !== 'letter') { recordWord('hyeong', w.word.id, first); if (r.step === 1) noteStep1(first) } },
    stop: () => { dead = true; if (baby) stopVoice(); else hushEnglish() },
  }
}
export const eggLines = () => [LINES20.back, LINES20.nest, LINES20.born].map((t): [string, string] => [t, 'ko-KR']).concat([[LINES20.rex, 'en-US']])
