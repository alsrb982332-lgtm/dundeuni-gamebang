/* effects-ok-file: 세계 고르기 화면 (완료 연출 없음) */
import { useEffect, useState } from 'react'
import { Tap } from '../../shared/Tap'
import { say } from '../../shared/useVoice'
import { BigWord, useBigWord } from '../../shared/BigWord'
import { usePace } from '../../shared/pace'
import { LAND_EN, SEASON_EN, SKY_EN } from './words'
import { sayEn } from './wordTalk'
import { sfx } from '../../shared/sfx'
import { pick as pickOne } from '../../shared/storage'
import { useAlive } from '../../shared/useAlive'
import { rules, specialOf, WORLDS, type Mode, type Scene, type World } from './logic'
import { SceneView } from './Canvas'
import type { ArtCtx } from './StickerArt'
import css from './dohwaji.module.css'

/* 나라 고르기: 계절 · 땅 · 하늘 카드 (고를 때마다 도화지가 1초 동안 부드럽게 바뀜, 붙인 스티커는 그대로)
   동생 모드 = 땅만 (봄·낮), 형 레벨 1~2 = 계절 + 땅, 3~ = 계절 + 땅 + 하늘 */
export function WorldPicker({ value, mode, level, onPick, onClose, onDone, overlay, scene, ctx, onSpecial }: {
  value: World; mode: Mode; level: number
  onPick: (w: World) => void; onClose?: () => void; onDone?: () => void
  overlay?: boolean; scene: Scene; ctx: Omit<ArtCtx, 'season' | 'night' | 'rain'>
  onSpecial?: (id: string, line: string) => void
}) {
  const alive = useAlive()
  const r = rules(mode, level)
  const [w, setW] = useState(value)
  const [spin, setSpin] = useState(false)
  useEffect(() => { setW(value) }, [value])

  const pace = usePace(), big = useBigWord()
  /* 25번 2장: 「Spring!」 — 특별한 나라 한마디는 그 뒤에 우리말로 */
  const set = (p: Partial<World>, en: string[], ko: string) => {
    const n = { ...w, ...p }
    setW(n); onPick(n); sfx.swish()
    const sp = specialOf(n)
    const said = sayEn(en, ko)
    big.show(en.join(', '), said)
    void said.then(() => {
      if (sp && alive()) { onSpecial?.(sp.id, sp.line); void say('dh_special', { text: sp.line }) }
    })
  }
  const dice = () => {
    if (spin) return
    setSpin(true); void say('dh_dice')
    let n = 0
    const t = setInterval(() => {
      const nw: World = {
        season: r.pickSeason ? pickOne(WORLDS.seasons).id : w.season,
        land: pickOne(WORLDS.lands).id,
        sky: r.pickSky ? pickOne(WORLDS.skies).id : w.sky,
      }
      setW(nw); sfx.click()
      if (++n >= 9) {
        clearInterval(t); setSpin(false); onPick(nw); sfx.ding()
        set(nw, [SEASON_EN[nw.season], LAND_EN[nw.land]], WORLDS.lands.find((l) => l.id === nw.land)!.name)
      }
    }, 120)
  }
  useEffect(() => { if (!overlay) void say(r.pickSeason ? 'dh_pick_season' : 'dh_pick_land') }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const body = (
    <div className={css.picker}>
      <div className={css.preview}><SceneView scene={{ ...scene, world: w }} ctx={ctx} /><BigWord word={big.word} /></div>
      {r.pickSeason && (
        <div className={css.pickRow} role="group" aria-label="계절">
          {WORLDS.seasons.map((s) => <Tap key={s.id} data-paced="" className={css.pickCard + (w.season === s.id ? ' ' + css.pickOn : '')} aria-label={s.name} onTap={() => { if (pace.open()) set({ season: s.id }, [SEASON_EN[s.id]], s.name) }}><span className={css.pickIc}>{s.icon}</span><b lang="en">{SEASON_EN[s.id]}</b></Tap>)}
        </div>
      )}
      <div className={css.pickRow} role="group" aria-label="땅">
        {WORLDS.lands.map((l) => <Tap key={l.id} data-paced="" className={css.pickCard + (w.land === l.id ? ' ' + css.pickOn : '')} aria-label={l.name} onTap={() => { if (pace.open()) set({ land: l.id }, [LAND_EN[l.id]], l.name) }}><span className={css.pickIc}>{l.icon}</span><b lang="en">{LAND_EN[l.id]}</b></Tap>)}
      </div>
      {r.pickSky && (
        <div className={css.pickRow} role="group" aria-label="하늘">
          {WORLDS.skies.map((k) => <Tap key={k.id} data-paced="" className={css.pickCard + (w.sky === k.id ? ' ' + css.pickOn : '')} aria-label={k.name} onTap={() => { if (pace.open()) set({ sky: k.id }, [SKY_EN[k.id]], k.name) }}><span className={css.pickIc}>{k.icon}</span><b lang="en">{SKY_EN[k.id]}</b></Tap>)}
        </div>
      )}
      <div className="start-row">
        <Tap className={css.diceBtn + (spin ? ' ' + css.spin : '')} aria-label="뒤죽박죽 나라" onTap={dice}>🎲</Tap>
        <Tap className="big-btn" disabled={spin} onTap={() => { sfx.pop(); if (overlay) onClose?.(); else onDone?.() }}>{overlay ? '✔ 다 골랐어' : '✔ 다 골랐어'}</Tap>
      </div>
    </div>
  )
  if (!overlay) return body
  return <div className={'overlay ' + css.pickOverlay} onPointerDown={(e) => { if (e.target === e.currentTarget) onClose?.() }}><div className={css.pickSheet}>{body}</div></div>
}
