import { useContext, useEffect, useRef, useState } from 'react'
import { withAuto } from '../../shared/audioBus'
import { Pic } from '../../shared/art/Pic'
import { usePace } from '../../shared/pace'
import { sfx } from '../../shared/sfx'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { sleep } from '../../shared/storage'
import { Finish, LearnEmbed, type Result } from '../../shared/learn/Quiz'
import { recordAnswer } from '../../shared/learn/engine'
import { useHelp, warm } from '../snack-bots/talk'
import { drop, hush, talk } from '../animal-race/say'
import { makeScene } from '../animal-race/scene.js'
import type { Race } from '../animal-race/engine'
import type { Track } from '../../shared/art/characters/animalpals/animalpals.js'
import type { Say } from './lines'
import css from './playground.module.css'

/* 28번 2-4 네 놀이 공통 (effects-ok-file: 축하는 useFinish 의 useComplete 한 번)
   문제 듣기 → 고르기. 틀리면 그 카드가 흐려지고 누른 것의 이름 → 문제를 다시. 두 번 뒤에는 답이 반짝
   도움: 8초 조용함 → 다시 들려줌 → 우리말 → 반짝임. 우리말을 듣고 했으면 firstTry false */
export const HELP_SEC = 8
type Ask = { id: string; ask: Say[]; help: Say[]; active: boolean; /** 처음 말할 때만 앞에 붙는 말 */ lead?: Say[]; /** 묻기 (없으면 ask 를 말함) */ play?: (press: boolean) => Promise<void>; skill: string; item: string; game: string }
export function useQuiz(o: Ask, res?: { current: Result[] }) {
  const alive = useAlive(), pace = usePace()
  const [off, setOff] = useState<Set<string>>(new Set()), [hint, setHint] = useState(false), [misses, setMisses] = useState(0), [done, setDone] = useState(false)
  const st = useRef({ id: '', miss: 0, ko: false, t0: 0, busy: false }), cur = useRef(o); cur.current = o
  const live = () => alive() && st.current.id === cur.current.id && !st.current.busy
  const ask = (press = false) => (cur.current.play ? cur.current.play(press) : talk(cur.current.ask, live, press))
  useEffect(() => {
    st.current = { id: o.id, miss: 0, ko: false, t0: performance.now(), busy: false }
    setOff(new Set()); setHint(false); setMisses(0); setDone(false)
    if (!o.active) return
    warm([...o.ask, ...o.help])
    const t = setTimeout(() => void withAuto('first', () => { if (o.lead?.length) void talk(o.lead, live); return ask() }), 250)
    return () => clearTimeout(t)
  }, [o.id, o.active]) // eslint-disable-line react-hooks/exhaustive-deps
  useHelp(HELP_SEC, o.id + misses, o.active && !done, (n) => {
    if (st.current.busy) return
    if (n === 1) void ask(); else if (n === 2 && cur.current.help.length) { st.current.ko = true; void talk(cur.current.help, live) } else setHint(true)
  })
  return {
    off, hint, misses, done, live, pace, ask,
    /** 지금 누를 수 있나 */
    can: (k: string) => !st.current.busy && st.current.id === cur.current.id && !off.has(k) && pace.open(),
    wrong(k: string, say: Say[]) {
      const s = st.current; s.miss++; sfx.tong(); setOff((x) => new Set(x).add(k)); setMisses(s.miss); if (s.miss >= 2) setHint(true)
      void pace.hold(talk(say, live, true)); void ask()
    },
    /** 맞힘 — 기록하고 잠금. 말은 부르는 쪽에서. record = false 면 세지 않음 */
    right(record = true) {
      const s = st.current, c = cur.current; s.busy = true; setHint(false); setDone(true)
      const firstTry = s.miss === 0 && !s.ko
      if (record && c.skill) { recordAnswer({ skill: c.skill, item: c.item, firstTry, game: c.game, quick: performance.now() - s.t0 < 1000 }); res?.current.push({ item: c.item, skill: c.skill, firstTry }) }
    },
    alive,
  }
}
/** 맞힌 뒤 장면: 0.7초가 지나면 아무 데나 눌러 바로 다음으로 */
export function useSkip() {
  const go = useRef<(() => void) | null>(null), at = useRef(0)
  return {
    arm: () => { at.current = performance.now(); return new Promise<void>((r) => { go.current = r }) },
    press: () => { if (go.current && performance.now() - at.current > 700) { go.current(); go.current = null } },
  }
}
/** 한 판의 끝: 축하 한 번 (놀이터 첫 화면이 이 축하를 듣고 별·내 공룡을 챙김) */
export function useFinish(res: { current: Result[] }) {
  const complete = useComplete(), [fin, setFin] = useState(false), embed = useContext(LearnEmbed)
  const finish = (say?: Say[]) => { setFin(true); complete({ type: 'confetti', big: true, sound: 'clap', say: say ? () => talk(say) : undefined }); if (embed) setTimeout(() => embed.done(res.current), 2400) }
  return { fin, finish, embed: !!embed }
}
export function Done({ onAgain, onExit }: { onAgain: () => void; onExit: () => void }) {
  const embed = useContext(LearnEmbed)
  return <div className={css.room} data-pg-fin="">{embed ? <div className={css.embedFin}><Pic e="🌟" /></div> : <Finish onAgain={onAgain} onExit={onExit} />}</div>
}
export const Stars = ({ n, at }: { n: number; at: number }) => <div className={css.stars} aria-label={`${n}개 중 ${at}개`}>{Array.from({ length: n }, (_, k) => <span key={k} data-on={k < at ? '' : undefined} data-now={k === at ? '' : undefined}><Pic e="⭐" /></span>)}</div>

/* ---------- 동물 달리기의 배경 (멈춘 그림 · 달려라 멈춰라에서는 움직임) ---------- */
export type Field = Race & { still?: boolean }
export const field = (track: Track): Field => ({ track, run: [{ x: 0, y: 0, v: 0, f: 0 }], cam: 0, gates: [], end: 9999, boost: 0, lv: 0, t: 0, stars: [], sparks: [], mode: 'run', plain: true, lite: true } as unknown as Field)
export function TrackBg({ track }: { track: Track }) {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => { const s = makeScene(cv.current!), R = field(track), f = () => { s.size(R); s.draw(R) }; f(); window.addEventListener('resize', f); return () => { window.removeEventListener('resize', f); s.clear() } }, [track])
  return <canvas ref={cv} className={css.bg} aria-hidden="true" />
}
export { drop, hush, talk, sleep }
