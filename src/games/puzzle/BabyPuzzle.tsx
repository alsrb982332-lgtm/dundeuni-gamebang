import { bounceLast, onRepeat } from '../../shared/audioBus'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import type { GameProps } from '../registry'
import { BabyMenu, BackButton } from '../../shared/baby/BabyMenu'
import babyCss from '../../shared/baby/baby.module.css'
import { useIdle } from '../../shared/baby/useIdle'
import { dinoURL, dunURL, friendURL } from '../../shared/art/clay'
import { Pic } from '../../shared/art/Pic'
import { picURL } from '../../shared/art/pics'
import { ListenButton } from '../../shared/ListenButton'
import { SceneBg, type Scene } from '../../shared/SceneBg'
import { Tap } from '../../shared/Tap'
import { Finish } from '../../shared/learn/Quiz'
import { useSettings } from '../../shared/settings'
import { createStore, pick, shuffle, sleep } from '../../shared/storage'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { say, sayText, stopVoice } from '../../shared/useVoice'
import { sfx } from '../../shared/sfx'
import { noteUse } from '../../parent/usage'
import { galleryOf } from '../sangsang-dohwaji/progress'
import { BABY_PICS, picSay } from './baby-data'
import { babyJob, cachedUrl, ensureUrls, sceneJob, type Job } from './pictures'
import { familyPhotos, loadFamily, subscribeFamily } from './photos'
import { finishSticker, puzzleStore, recordDone } from './progress'
import type { Count } from './logic'
import css from './baby-puzzle.module.css'

/* 17차 D-6 아기 퍼즐 (동생 방): 2 → 3 → 4조각, 물결 없는 곧은 조각, 진한 그림자, 조각 톡 → 자리 톡.
   혼자 3번 맞추면 다음 조각 수. 5조각은 부모 설정에서만. 예전 기록(dundeuni:dong:puzzle)은 그대로 두고 이어서 씀 */
export const babyPuzzle = createStore<{ version: 1; n: number; solo: number }>('babyPuzzle', { version: 1, n: 2, solo: 0 })
/** 줄마다 조각 수 */
export const ROWS: Record<number, number[]> = { 2: [2], 3: [3], 4: [2, 2], 5: [2, 3] }
export type Cell = { x: number; y: number; w: number; h: number }
export const cells = (n: number): Cell[] => { const rows = ROWS[n]; return rows.flatMap((c, r) => Array.from({ length: c }, (_, i) => ({ x: i / c, y: r / rows.length, w: 1 / c, h: 1 / rows.length }))) }
/** 혼자 맞추면 +1, 세 번이면 다음 조각 수 (줄어들지는 않음) */
export function nextSolo(s: { n: number; solo: number }, helped: boolean) {
  if (helped) return s
  return s.solo + 1 >= 3 && s.n < 4 ? { n: s.n + 1, solo: 0 } : { n: s.n, solo: Math.min(3, s.solo + 1) }
}

type Src = { id: string; name: string; say?: string; art: ReactNode; bg: string }
const urlOf = (p: (typeof BABY_PICS)[number]) => ('dino' in p ? dinoURL(p.dino!) : 'friend' in p ? friendURL(p.friend!) : 'dun' in p ? dunURL('stand') : picURL(p.e!) ?? '')
/** 동물 한 마리를 크게 + 땅 (모두 점토·Fluent 그림) */
function Scenery({ p }: { p: (typeof BABY_PICS)[number] }) {
  return <span className={css.art} style={{ background: `linear-gradient(${p.sky} 0 62%, ${p.land} 62%)` }}>{p.deco && <img src={picURL(p.deco) ?? undefined} alt="" draggable={false} className={css.deco} />}<img src={urlOf(p)} alt="" draggable={false} className={css.big} /></span>
}
const Photo = ({ url }: { url: string }) => <span className={css.art}><img src={url} alt="" draggable={false} className={css.photo} /></span>
/** 그림에서 한 조각만 보이게 */
const Bit = ({ c, art }: { c: Cell; art: ReactNode }) => <span className={css.bit}><span className={css.whole} style={{ width: 100 / c.w + '%', height: 100 / c.h + '%', left: -(c.x / c.w) * 100 + '%', top: -(c.y / c.h) * 100 + '%' }}>{art}</span></span>

export function BabyPuzzle(_: GameProps) {
  const app = useSettings()
  const st = puzzleStore.use()
  const lv = babyPuzzle.use()
  const family = useSyncExternalStore(subscribeFamily, familyPhotos, familyPhotos)
  const drawings = galleryOf('dong').use().list
  const [tab, setTab] = useState<'pic' | 'family' | 'mine'>('pic')
  const [play, setPlay] = useState<{ src: Src; k: number } | null>(null)
  const [fin, setFin] = useState(false)
  const [, tick] = useState(0)
  useEffect(() => { void loadFamily() }, [])
  const jobs = useMemo(() => [...drawings].reverse().map((d) => ({ d, job: sceneJob(d.id, d.scene, app.avatars) })), [drawings, app.avatars])
  useEffect(() => { let on = true; if (tab === 'mine') void ensureUrls(jobs.map((x) => x.job)).then((m) => { if (m && on) tick((t) => t + 1) }); return () => { on = false } }, [tab, jobs])
  /* 24차: 그림 퍼즐 = 점토 캐릭터 + 3D 소품 + 칠한 배경 (clayPictures.ts) — 그리는 동안만 예전 배치 */
  useEffect(() => { let on = true; void ensureUrls(BABY_PICS.map((p) => babyJob(p.id)).filter((j): j is Job => !!j)).then((m) => { if (m && on) tick((t) => t + 1) }); return () => { on = false } }, [])
  const n = app.babyPuzzle5 && lv.n >= 4 && lv.solo >= 3 ? 5 : lv.n
  const list: Src[] = tab === 'family' ? family.map((f) => ({ id: f.id, name: '우리 가족', art: <Photo url={f.url} />, bg: '#fff' }))
    : tab === 'mine' ? jobs.flatMap(({ d, job }) => { const u = cachedUrl(job.key); return u ? [{ id: 'mine-' + d.id, name: '내 그림', art: <Photo url={u} />, bg: '#fff' }] : [] })
      : BABY_PICS.map((p) => { const u = cachedUrl('baby:' + p.id); return { id: p.id, name: p.name, say: picSay(p), art: u ? <Photo url={u} /> : <Scenery p={p} />, bg: p.sky } })
  const start = (src: Src) => { noteUse('puzzle', 'baby' + n, `${n}조각 퍼즐`); setFin(false); setPlay({ src, k: Date.now() }) }
  const back = () => { stopVoice(); setPlay(null); setFin(false) }
  if (play && fin) return <><Finish onAgain={() => start(pick(list.filter((x) => x.id !== play.src.id).concat(list.length > 1 ? [] : [play.src])))} onExit={back} /><BackButton onTap={back} /></>
  if (play) return <><Board key={play.k} src={play.src} n={n} onDone={(helped) => {
    babyPuzzle.set((s) => ({ ...s, ...nextSolo(s, helped) }))
    recordDone('dong', play.src.id, n as unknown as Count, helped ? 1 : 0); finishSticker('dong')
    setFin(true)
  }} /><BackButton onTap={back} /></>
  const tabs = [['pic', '🧩', '그림'], ...(family.length ? [['family', '📷', '우리 가족']] : []), ...(drawings.length ? [['mine', '🎨', '내 그림']] : [])] as ['pic' | 'family' | 'mine', string, string][]
  return <BabyMenu key={tab} title="쏙쏙 퍼즐" intro="pz_hello" items={list.map((s) => ({ id: s.id, name: s.name, art: <span className={css.thumb}>{s.art}</span>, badge: st.kids.dong?.done?.[s.id]?.length ? <Pic e="⭐" /> : undefined }))} onOpen={(id) => start(list.find((x) => x.id === id)!)}
    corner={tabs.length > 1 ? <span className={css.tabs}>{tabs.filter(([t]) => t !== tab).map(([t, e, nm]) => <Tap key={t} className={css.tab} aria-label={nm} onTap={() => { sfx.pop(); setTab(t) }}><Pic e={e} /></Tap>)}</span> : undefined} />
}

function Board({ src, n, onDone }: { src: Src; n: number; onDone: (helped: boolean) => void }) {
  const alive = useAlive()
  const complete = useComplete()
  const cs = useMemo(() => cells(n), [n])
  const order = useMemo(() => { let o = shuffle(cs.map((_, i) => i)); if (n > 1 && o.every((x, i) => x === i)) o = [...o].reverse(); return o }, [cs, n])
  const [put, setPut] = useState<number[]>([])
  const [sel, setSel] = useState<number | null>(null)
  const [glow, setGlow] = useState<number | null>(null)
  const [no, setNo] = useState(0)
  const miss = useRef(0), helped = useRef(false), busy = useRef(false)
  const left = order.filter((i) => !put.includes(i))
  const ask = () => say(sel === null ? 'bz_pick' : 'bz_put')
  useEffect(() => { const t = setTimeout(() => void ask(), 350); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const hint = useIdle((k) => { if (k === 1) void ask(); else helped.current = true }, [put.length, sel], put.length < n)
  const place = async (i: number) => {
    const p = [...put, i]
    setPut(p); setSel(null); setGlow(null); miss.current = 0; sfx.ding(); stopVoice()
    if (p.length < n) { void say('pz_ok1'); return }
    busy.current = true
    complete({ type: 'confetti', big: true, sound: 'clap' })
    await sleep(500); if (!alive()) return
    if (src.say) await sayText(src.say)
    await sleep(1300); if (alive()) onDone(helped.current)
  }
  const pickBit = (i: number) => { if (busy.current) return; sfx.pop(); stopVoice(); setSel(i); setGlow(null); miss.current = 0; void say('bz_put') }
  const slot = async (i: number) => {
    if (busy.current || put.includes(i)) return
    /* 조각을 안 고르고 자리부터 눌러도: 하나뿐이면 그 조각, 아니면 첫 조각을 골라 줌 */
    if (sel === null) { pickBit(left.length === 1 ? left[0] : left.includes(i) ? i : left[0]); return }
    if (sel === i) { void place(i); return }
    miss.current++; sfx.boing(); setNo((x) => x + 1); setGlow(null); setTimeout(() => alive() && setGlow(sel), 30)
    if (miss.current < 2) return
    helped.current = true; busy.current = true
    void say('bb_together'); await sleep(1500); if (!alive()) return
    busy.current = false; void place(sel)
  }
  /* 22차 4-3: 같은 조각을 자꾸 누르면 말 대신 넣을 자리가 통통 */
  useEffect(() => onRepeat(() => { bounceLast(); if (sel !== null) setGlow(sel) }), [sel])
  const show = hint === 2 ? (sel ?? left[0]) : null
  return (
    <div className={css.play}>
      <SceneBg scene={'field' as Scene} />
      <ListenButton wiggle={hint === 1} onTap={() => { stopVoice(); void ask() }} />
      <div className={css.boardBox}>
        <div className={css.board} data-done={put.length >= n ? '' : undefined}>
          <span className={css.shadow}>{src.art}</span>
          {cs.map((c, i) => (
            <Tap key={i} className={[css.slot, put.includes(i) ? css.full : '', glow === i || (hint === 2 && sel === i) ? css.glow : ''].join(' ')} data-slot={i} aria-label={`자리 ${i + 1}`} disabled={put.includes(i)}
              style={{ left: c.x * 100 + '%', top: c.y * 100 + '%', width: c.w * 100 + '%', height: c.h * 100 + '%' }} onTap={() => void slot(i)}>
              {put.includes(i) && <Bit c={c} art={src.art} />}
              {hint === 2 && sel === i && <Pic e="👆" className={css.finger} />}
            </Tap>
          ))}
        </div>
      </div>
      <div className={css.tray} data-same-pic="">
        {left.map((i) => (
          <Tap key={i} className={[css.piece, babyCss.card, sel === i ? css.sel : '', sel === i && no ? css.no : ''].join(' ')} data-piece={i} aria-label={`조각 ${i + 1}`} onTap={() => pickBit(i)}>
            <span key={no} className={css.pieceBox} style={{ aspectRatio: String((cs[i].w * 4) / (cs[i].h * 3)), '--ar': (cs[i].w * 4) / (cs[i].h * 3) } as CSSProperties}><Bit c={cs[i]} art={src.art} /></span>
            {show === i && sel === null && <Pic e="👆" className={css.finger} />}
          </Tap>
        ))}
      </div>
    </div>
  )
}
