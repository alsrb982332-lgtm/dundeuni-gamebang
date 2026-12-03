import { useEffect, useRef, useState, type ReactNode } from 'react'
import { say } from '../../shared/useVoice'
import { playSfx, sfx } from '../../shared/sfx'
import { celebrate } from '../../shared/fx'
import { sleep } from '../../shared/storage'
import { useAlive } from '../../shared/useAlive'
import { hasBatchim } from '../../shared/useVoice'
import { monsterInfo, parseId, partOf, type Full, type Slot } from './logic'
import { Monster, type Fx, type Phase } from './MonsterArt'
import css from './monster.module.css'

/* 합체 · 탄생 연출 (3~4초) — 8차: 태블릿에서 버벅이지 않게 가볍게 (구름 5개 단색 · 작은 축하 · 동시 효과 줄임) → 이름과 대사 → 괴물이랑 놀기 (10초 뒤 버튼이 천천히 나타남, 자동으로 넘어가지 않음)
   twin: 「둘이 같이」 형아 괴물 맞히기 성공 — 두 마리가 나란히 춤 */
export function Born({ id, color, intro, guess, prank, twin, buttons }: {
  id: string; color?: string
  intro?: string // 이름 말한 뒤 이어서 할 말 (새 괴물 발견 / 따라 만들기 성공 …)
  guess?: boolean // 형 레벨 4~: 이름을 먼저 맞혀 보게 3초 기다림
  prank: boolean
  twin?: { id: string; color?: string }
  buttons: ReactNode
}) {
  const alive = useAlive()
  const pick = parseId(id) as Full
  const info = monsterInfo(id, { prank })
  const head = partOf('head', pick.head)
  const [phase, setPhase] = useState<Phase>('build')
  const [fx, setFx] = useState<Fx>({})
  const [cloud, setCloud] = useState(false)
  const [showBtns, setShowBtns] = useState(false)
  const [react, setReact] = useState<{ cls: string; n: number } | null>(null)
  const touched = useRef(Date.now())
  const waved = useRef(false)

  const speak = (text: string) => say('monster.' + id, { text, pitch: head?.pitch, rate: head?.rate })

  useEffect(() => {
    void (async () => {
      void say('mon_merge')
      ;[250, 500, 750, 1000].forEach((t) => setTimeout(() => alive() && sfx.click(), t))
      await sleep(1300); if (!alive()) return
      setCloud(true); sfx.boing()
      await sleep(1000); if (!alive()) return
      setPhase('show')
      setFx({ head: true, leg: true, wing: true })
      setTimeout(() => alive() && celebrate({ big: false }), 300)
      playSfx(head?.sfx)
      await sleep(500); if (!alive()) return
      if (guess) { await say('mon_guess'); await sleep(3000); if (!alive()) return }
      await speak(`안녕! 나는 ${info.name}${hasBatchim(info.name) ? '이야' : '야'}! ${info.line}`)
      if (!alive()) return
      setTimeout(() => alive() && setFx({}), 200)
      setPhase('idle')
      if (intro) await say(intro)
      touched.current = Date.now()
    })()
    const t = setTimeout(() => setShowBtns(true), 10000)
    /* 5초 동안 안 누르면 손 흔들기 (한 번) */
    const w = setInterval(() => {
      if (!waved.current && Date.now() - touched.current > 5000 && phaseRef.current === 'idle') {
        waved.current = true
        setReact({ cls: css.waveHi, n: Date.now() })
        void say('mon_wave')
      }
    }, 1000)
    return () => { clearTimeout(t); clearInterval(w) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const phaseRef = useRef(phase)
  phaseRef.current = phase

  /* 괴물이랑 놀기: 부위를 누르면 반응 */
  const onPart = (s: Slot) => {
    if (phase !== 'idle') return
    touched.current = Date.now()
    const p = partOf(s, pick[s])
    if (s === 'body') {
      setReact({ cls: css.tickle, n: Date.now() }); setFx({ body: true }); playSfx('bubble')
      void say('mon_tickle', { text: p?.tickle ?? '히히히, 간지러워!', pitch: head?.pitch, rate: head?.rate })
    } else if (s === 'head') {
      setFx({ head: true }); playSfx(p?.sfx)
      void say('mon_sound', { text: p?.sound ?? '', pitch: head?.pitch, rate: head?.rate })
    } else {
      setFx({ [s]: true }); playSfx(p?.sfx)
    }
    setTimeout(() => alive() && setFx({}), 2600)
  }

  return (
    <div className={css.born}>
      <div className={css.stageBox}>
        {cloud && <div className={css.cloud} aria-hidden="true">{Array.from({ length: 5 }, (_, i) => <i key={i} style={{ ['--i' as string]: i }} />)}</div>}
        <div className={css.pair}>
          {twin && phase !== 'build' && <Monster pick={parseId(twin.id)!} color={twin.color} phase="idle" className={css.bornMon + ' ' + css.dance} />}
          <div key={react?.n} className={react?.cls}>
            <Monster pick={pick} color={color} phase={phase} fx={fx} onPart={onPart} className={css.bornMon + (twin && phase === 'idle' ? ' ' + css.dance2 : '')} />
          </div>
        </div>
      </div>
      {phase === 'idle' && <p className={css.monName}>{info.name}</p>}
      <div className={css.bornBtns + (showBtns ? ' ' + css.show : '')}>{showBtns && buttons}</div>
    </div>
  )
}
