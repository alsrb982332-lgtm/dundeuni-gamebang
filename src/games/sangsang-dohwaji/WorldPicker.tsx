/* effects-ok-file: 세계 고르기 화면 (완료 연출 없음) */
import { useEffect, useState } from 'react'
import { Tap } from '../../shared/Tap'
import { say } from '../../shared/useVoice'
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

  const set = (p: Partial<World>, speak?: string) => {
    const n = { ...w, ...p }
    setW(n); onPick(n); sfx.swish()
    const sp = specialOf(n)
    void say('dh_world', { text: speak ?? '' }).then(() => {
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
        const names = [WORLDS.seasons.find((s) => s.id === nw.season)!.name, WORLDS.lands.find((l) => l.id === nw.land)!.name]
        set(nw, names.join('! ') + '!')
      }
    }, 120)
  }
  useEffect(() => { if (!overlay) void say(r.pickSeason ? 'dh_pick_season' : 'dh_pick_land') }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const body = (
    <div className={css.picker}>
      <div className={css.preview}><SceneView scene={{ ...scene, world: w }} ctx={ctx} /></div>
      {r.pickSeason && (
        <div className={css.pickRow} role="group" aria-label="계절">
          {WORLDS.seasons.map((s) => <Tap key={s.id} className={css.pickCard + (w.season === s.id ? ' ' + css.pickOn : '')} aria-label={s.name} onTap={() => set({ season: s.id }, s.name + '!')}><span className={css.pickIc}>{s.icon}</span><span>{s.name}</span></Tap>)}
        </div>
      )}
      <div className={css.pickRow} role="group" aria-label="땅">
        {WORLDS.lands.map((l) => <Tap key={l.id} className={css.pickCard + (w.land === l.id ? ' ' + css.pickOn : '')} aria-label={l.name} onTap={() => set({ land: l.id }, l.name + '!')}><span className={css.pickIc}>{l.icon}</span><span>{l.name}</span></Tap>)}
      </div>
      {r.pickSky && (
        <div className={css.pickRow} role="group" aria-label="하늘">
          {WORLDS.skies.map((k) => <Tap key={k.id} className={css.pickCard + (w.sky === k.id ? ' ' + css.pickOn : '')} aria-label={k.name} onTap={() => set({ sky: k.id }, k.name + '!')}><span className={css.pickIc}>{k.icon}</span><span>{k.name}</span></Tap>)}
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
