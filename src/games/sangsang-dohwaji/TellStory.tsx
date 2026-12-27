import { useEffect, useRef, useState } from 'react'
import { areaStage, mastered, recordAnswer } from '../../shared/learn/engine'
import { celebrate } from '../../shared/fx'
import { sfx } from '../../shared/sfx'
import { sleep } from '../../shared/storage'
import { Pic } from '../../shared/art/Pic'
import { ListenButton } from '../../shared/ListenButton'
import { Tap } from '../../shared/Tap'
import { useAlive } from '../../shared/useAlive'
import { useIdle } from '../../shared/baby/useIdle'
import { say, sayPieces, stopVoice } from '../../shared/useVoice'
import { spotFor, begin } from './asks'
import { SceneView } from './Canvas'
import type { Placed, Scene } from './logic'
import { StickerArt, type ArtCtx } from './StickerArt'
import { ACT, actsOf, canBe, canPlace, tellLevel, whereOf, wherePiece, whoPiece, type Act } from './tell'
import css from './dohwaji.module.css'

/* 21차 4-3: 「다 그렸어!」 뒤 — 내 그림으로 이야기 만들기: 누가(그림에서 콕) → 뭐 해(그림 3개) → 어디에서(그림에서 콕) → 완성되면 정말로 그렇게 움직임 */
export function TellStory({ scene, ctx, names, onDone }: { scene: Scene; ctx: Omit<ArtCtx, 'season' | 'night' | 'rain'>; names: Record<string, string>; onDone: (tell: string[] | null) => void }) {
  const alive = useAlive()
  const lv = useRef(tellLevel(areaStage('ko'), mastered('ko.sentence.3'))).current
  const [who, setWho] = useState<Placed | null>(null)
  const [act, setAct] = useState<Act | null>(null)
  const [end, setEnd] = useState<{ words: string[]; sc: Scene } | null>(null)
  const [hl, setHl] = useState<number[]>([])
  const step = end ? 'end' : !who ? 'who' : !act ? 'act' : 'where'
  const ask = () => say(step === 'who' ? 'dh_tell_who' : step === 'act' ? 'dh_tell_act' : 'dh_tell_where')
  useEffect(() => { if (step === 'end') return; const t = setTimeout(() => void ask(), step === 'who' ? 300 : 900); return () => clearTimeout(t) }, [step]) // eslint-disable-line react-hooks/exhaustive-deps
  const want = step === 'who' ? scene.stickers.filter((s) => !s.m && !s.b && canBe(s.id)) : step === 'where' ? scene.stickers.filter((s) => s.u !== who!.u && !s.b && canPlace(s.id)) : []
  const idle = useIdle((k) => { if (k === 1) void ask(); else setHl(want.slice(0, 3).map((s) => s.u)) }, [step], step !== 'end')
  const p1 = who ? whoPiece(who.id, lv === 4 ? who.s : 1) : ''

  const finish = async (words: string[], sc: Scene) => {
    setEnd({ words, sc })
    sfx.ding(); celebrate('stars', { big: false })
    if (areaStage('ko') >= 3) recordAnswer({ skill: 'ko.sentence.3', item: words.join(' '), firstTry: true, game: 'dohwaji-tell' })
    await sleep(300)
    await sayPieces(words)
    await sleep(1600)
    if (alive()) onDone(words)
  }
  const pickAct = (a: Act) => {
    if (step !== 'act') return
    sfx.pop(); setAct(a)
    const places = scene.stickers.some((s) => s.u !== who!.u && !s.b && canPlace(s.id))
    if (lv < 3 || !places) void finish([p1, ACT[a] + '.'], scene)
    else { stopVoice(); void sayPieces([ACT[a] + '.']) }
  }
  const tap = (u: number) => {
    const p = scene.stickers.find((s) => s.u === u)
    if (!p || end) return
    setHl([u]); setTimeout(() => alive() && setHl([]), 900)
    if (!want.includes(p)) { sfx.pop(); return }
    sfx.boing()
    if (step === 'who') { setWho(p); stopVoice(); void sayPieces([whoPiece(p.id, lv === 4 ? p.s : 1)]) }
    else if (step === 'where') {
      let z = whereOf(who!, p), sc = scene
      if (z === 'far') { /* 멀리 있으면 그 옆으로 데려다 줌 (그림은 그대로, 이야기에서만) */
        const at = spotFor(begin({ id: '', c: 'space', skill: '', rule: { k: 'rel', m: who!.id, r: 'side', a: p.id } }, scene), { ...scene, stickers: [p] })
        if (at) sc = { ...scene, stickers: scene.stickers.map((s) => (s.u === who!.u ? { ...s, ...at } : s)) }
        z = 'side'
      }
      void finish([p1, wherePiece(p.id, z), ACT[act!] + '.'], sc)
    }
  }
  const words = end?.words ?? [p1, ...(lv >= 3 ? [''] : []), act ? ACT[act] + '.' : '']
  return (
    <div className={css.frameScr + ' ' + css.tellScr}>
      <div className={css.frameWood}>
        <SceneView scene={end?.sc ?? scene} ctx={ctx} names={names} hl={hl} acts={end && act ? { [who!.u]: act } : undefined}
          over={<g pointerEvents="none">{!end && (step === 'who' || step === 'where') && idle > 0 && want.slice(0, 4).map((s) => <ellipse key={s.u} className={css.spot} cx={s.x} cy={s.y - 6} rx="80" ry="34" fill="none" stroke="#FFCB2F" strokeWidth="10" />)}</g>}
          onPointerDown={(e) => { const el = (e.target as Element).closest?.('[data-u]'); if (el) tap(Number(el.getAttribute('data-u'))) }} />
      </div>
      <div className={css.tellWords} aria-live="polite">{words.map((w, i) => <span key={i} className={css.tellCar + (w ? ' ' + css.tellOn : '')}>{w || (i === 0 ? '누가?' : i === words.length - 1 ? '뭐 해?' : '어디에서?')}</span>)}</div>
      <div className={css.tellActs}>
        {step === 'act' && actsOf(who!.id).map((a) => (
          <Tap key={a} className={css.tellAct} aria-label={ACT[a]} data-opt="" onTap={() => pickAct(a)}>
            <svg viewBox="-50 -60 300 290"><g className={css['act_' + a]}><StickerArt id={who!.id} ctx={{ ...ctx, season: scene.world.season }} /></g></svg><b>{ACT[a]}</b>
          </Tap>
        ))}
        {step !== 'act' && !end && <Tap className={css.missionX} aria-label="이야기 그만" onTap={() => { stopVoice(); onDone(null) }}><Pic e="✖️" className={css.askX} /></Tap>}
      </div>
      {!end && <ListenButton wiggle={idle === 1} onTap={() => { stopVoice(); void ask() }} />}
    </div>
  )
}
