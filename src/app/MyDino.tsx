import { eggURL, useClay } from '../shared/art/clay'
import { useEffect, useRef, useState } from 'react'
import { Tap } from '../shared/Tap'
import { say, stopVoice } from '../shared/useVoice'
import { sfx } from '../shared/sfx'
import { celebrate } from '../shared/fx'
import { useGo } from '../kids-mode/BackGuard'
import { Actor, type ActorHandle } from '../shared/actor/Actor'
import { TitleFriend } from '../shared/actor/Live'
import { aspectOf } from '../shared/actor/moves'
import { dinoOn } from '../shared/settings'
import { dinoImg, dinoName, FIRST_PICKS, myDinoStore, nextStage, stageOf, STAGES, stepFrac } from '../shared/myDino'
import { isBabyRoom } from '../shared/room'
import { Pic } from '../shared/art/Pic'
import css from './mydino.module.css'

/** 28번: 공룡나라를 숨긴 방은 「놀이터에서 놀면」 (playground/lines.ts SAY.egg 와 같은 문장) */
const eggSay = () => (dinoOn() ? say('md_egg') : say('pg_egg', { text: '알이야! 놀이터에서 놀면 알이 깨어나!' }))

/* 13차 H: 내 공룡 키우기 화면 (형 방 메인 위 「내 공룡」 버튼)
   - 처음: 세 친구 가운데 하나를 고름 → 알
   - 오늘의 학습·공룡 놀이를 하면 발자국이 차고, 다 차면 쑥 자람 (줄어들거나 아픈 일 없음, 숫자 없음)
   - 공룡 그림은 그림 파일만 (알·풀·꽃·나무·무지개는 소품) */

export function EggArt({ className, crack = false }: { className?: string; crack?: boolean }) {
  /* 14차 E-2: 형 방 알 = 점토 그림 (금 간 알은 흔들림으로) */
  if (useClay()) return <img src={eggURL('green')} alt="" draggable={false} className={className} style={{ objectFit: 'contain', transform: crack ? 'rotate(-6deg)' : undefined }} />
  return (
    <svg viewBox="0 0 120 150" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="mdEgg" cx=".38" cy=".3" r=".8"><stop offset="0" stopColor="#FFFDF2" /><stop offset=".6" stopColor="#F6E7B8" /><stop offset="1" stopColor="#E2C98A" /></radialGradient>
      </defs>
      <path d="M60 6 C24 6 8 70 10 96 C12 128 34 144 60 144 C86 144 108 128 110 96 C112 70 96 6 60 6Z" fill="url(#mdEgg)" stroke="#C9A961" strokeWidth="4" />
      <circle cx="40" cy="70" r="9" fill="#9EDB8F" opacity=".8" /><circle cx="78" cy="56" r="7" fill="#9EDB8F" opacity=".8" /><circle cx="70" cy="104" r="10" fill="#9EDB8F" opacity=".8" />
      <path d="M38 34 Q44 22 54 18" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".8" />
      {crack && <path d="M20 84 L36 76 L46 90 L60 78 L72 92 L86 78 L100 86" fill="none" stroke="#B48A3E" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />}
    </svg>
  )
}

function Props({ stage }: { stage: number }) {
  /* 단계가 오를 때마다 소품이 하나씩 (풀 → 꽃 → 나무 → 무지개) */
  return (
    <svg viewBox="0 0 400 300" className={css.props} preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      {stage >= 4 && <g opacity=".85">{['#FFB7B2', '#FFE38A', '#B5EAD7', '#C7CEEA'].map((c, i) => <path key={c} d={`M${30 + i * 14} 250 A${170 - i * 14} ${170 - i * 14} 0 0 1 ${370 - i * 14} 250`} fill="none" stroke={c} strokeWidth="13" />)}</g>}
      {stage >= 3 && <g><path d="M346 262 V170" stroke="#A8744A" strokeWidth="12" strokeLinecap="round" /><circle cx="346" cy="150" r="38" fill="#7CC36B" stroke="#4E9A47" strokeWidth="4" /><circle cx="332" cy="140" r="9" fill="#9EDB8F" /></g>}
      {stage >= 2 && [40, 84, 300].map((x, i) => <g key={x} transform={`translate(${x} ${250 - (i % 2) * 6})`}><path d="M0 14 V0" stroke="#4E9A47" strokeWidth="4" />{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 8} cy={Math.sin((a * Math.PI) / 180) * 8 - 4} r="6" fill={['#FF9AB0', '#FFD34D', '#B9AEF0'][i]} />)}<circle cx="0" cy="-4" r="5" fill="#FFF1B8" /></g>)}
      {stage >= 1 && <g transform="translate(120 238)"><path d="M0 22 L6 4 L14 14 L22 0 L30 14 L38 4 L44 22 Q22 34 0 22Z" fill="#FFF6DC" stroke="#C9A961" strokeWidth="3" strokeLinejoin="round" /></g>}
    </svg>
  )
}

function Steps({ frac }: { frac: number }) {
  const on = Math.min(5, Math.round(frac * 5))
  return (
    <div className={css.steps} aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 60 60" className={css.step + (i < on ? ' ' + css.stepOn : '')}>
          <ellipse cx="30" cy="38" rx="14" ry="16" />
          <circle cx="16" cy="16" r="6" /><circle cx="30" cy="10" r="6" /><circle cx="44" cy="16" r="6" />
        </svg>
      ))}
    </div>
  )
}

export function MyDino() {
  const baby = isBabyRoom() /* 17차 D-8: 아기 방은 알 2개 가운데 고르기 */
  const go = useGo()
  const s = myDinoStore.use()
  const st = stageOf(s.xp)
  const si = STAGES.findIndex((x) => x.id === st.id)
  const seenIdx = STAGES.findIndex((x) => x.id === stageOf(s.seen).id)
  const [grew, setGrew] = useState(false)
  const [wiggle, setWiggle] = useState(0)
  const did = useRef(false)
  /* 15차 E: 자고 있다가 들어오면 깨서 인사 · 자란 날은 크게 웃음 · 저녁 8시가 넘으면 인사하고 다시 졸려함. 누르면 반응은 두 번까지 */
  const act = useRef<ActorHandle>(null)
  const late = new Date().getHours() >= 20
  const [asleep, setAsleep] = useState(true)

  useEffect(() => {
    if (did.current) return
    did.current = true
    const t = setTimeout(() => {
      setAsleep(false)
      setTimeout(() => void act.current?.play(si > seenIdx ? 'laugh' : 'cheer'), 300)
      if (late) setTimeout(() => setAsleep(true), 6000)
      if (s.no == null) { void say('md_pick'); return }
      if (si > seenIdx) {
        setGrew(true)
        sfx.fanfare()
        celebrate('stars', { big: true })
        void say(si === STAGES.length - 1 ? 'md_king' : st.id === 'baby' ? 'md_hatch' : 'md_grew')
      } else void (st.id === 'egg' ? eggSay() : say('md_hi'))
      myDinoStore.patch({ seen: s.xp })
    }, 900)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (no: number) => {
    sfx.pop()
    stopVoice()
    myDinoStore.patch({ no, seen: s.xp })
    void (s.xp > 0 ? say('md_hi') : eggSay())
  }
  const tapDino = () => {
    sfx.boing()
    setWiggle((w) => w + 1)
    void say('md_egg_tap')
  }

  return (
    <div className={css.wrap}>
      <header className="top">
        <div className="left">
          <Tap className={baby ? 'dd-back dd-first' : 'icon'} aria-label="게임방으로" onTap={() => { stopVoice(); go('/main') }}>{baby ? <Pic e="⬅️" className="dd-back-pic" /> : '◀'}</Tap>
          <div className="ztitle">🦕 내 공룡</div>
        </div>
      </header>
      {s.no == null ? (
        <main className={css.pick}>
          <p className={css.ask}><TitleFriend size={2} />{baby ? '어떤 알이 좋아?' : '어떤 공룡을 키울까?'}</p>
          <div className={css.pickRow}>
            {(baby ? FIRST_PICKS.slice(0, 2) : FIRST_PICKS).map((no, i) => (
              <Tap key={no} className={css.pickCard + (baby ? ' ' + css.eggCard : '')} aria-label={dinoName(no)} onTap={() => choose(no)}>
                <img src={baby ? eggURL(i ? 'blue' : 'yellow') : dinoImg(no)} alt="" draggable={false} />
                {!baby && <span>{dinoName(no)}</span>}
              </Tap>
            ))}
          </div>
        </main>
      ) : (
        <main className={css.field}>
          <div className={css.sky} />
          <svg viewBox="0 0 400 200" className={css.clouds} preserveAspectRatio="xMidYMin slice" aria-hidden="true">
            <circle cx="340" cy="52" r="26" fill="#FFE38A" /><circle cx="340" cy="52" r="36" fill="#FFE38A" opacity=".3" />
            <g fill="#fff"><ellipse cx="80" cy="60" rx="44" ry="18" /><circle cx="66" cy="50" r="18" /><circle cx="92" cy="46" r="22" /></g>
            <g fill="#fff" opacity=".85"><ellipse cx="230" cy="104" rx="36" ry="14" /><circle cx="220" cy="96" r="14" /><circle cx="242" cy="92" r="17" /></g>
          </svg>
          <Props stage={si} />
          {st.id === 'egg' ? <Tap className={css.dinoTap + (grew ? ' ' + css.grow : '')} aria-label="내 공룡" onTap={tapDino}>
            <EggArt key={wiggle} className={css.egg + (wiggle ? ' ' + css.wiggle : '')} crack={stepFrac(s.xp) > 0} />
          </Tap> :
          <div className={css.dinoTap + (grew ? ' ' + css.grow : '')}>
            <Actor ref={act} rub who={`dino:${s.no}`} rest={asleep ? 'sleep' : 'basic'} className={css.dino} style={{ height: `${Math.round(st.scale * 100)}%`, aspectRatio: String(aspectOf(`dino:${s.no}`)) }} />
          </div>}
          <div className={css.card}>
            <b>{st.id === 'egg' ? `${dinoName(s.no)} 알` : `${st.name} ${dinoName(s.no)}`}</b>
            {nextStage(s.xp) ? <><Steps frac={stepFrac(s.xp)} />{!baby && <span className={css.hint}>오늘 하면 재밌는 놀이 · {dinoOn() ? '공룡 놀이' : '놀이터 놀이'}를 하면 발자국이 차요</span>}</> : <span className={css.hint}>다 자랐어요! 언제나 같이 놀아요</span>}
          </div>
        </main>
      )}
    </div>
  )
}

/** 메인 화면 위 작은 버튼 그림 (알 또는 내 공룡) */
export function MyDinoThumb({ className }: { className?: string }) {
  const s = myDinoStore.use()
  if (s.no == null || stageOf(s.xp).id === 'egg') return <EggArt className={className} crack={s.xp > 0} />
  return <img className={className} src={dinoImg(s.no)} alt="" draggable={false} />
}
