import { useEffect, useMemo, useState } from 'react'
import { Tap } from '../../../shared/Tap'
import { Dundeuni } from '../../../shared/Dundeuni'
import { josa, registerLines, say, stopVoice } from '../../../shared/useVoice'
import { sfx, unlockAudio } from '../../../shared/sfx'
import { celebrate } from '../../../shared/fx'
import { useAlive } from '../../../shared/useAlive'
import { NumberCard } from '../../../shared/NumberCard'
import { countAloud, countWord } from '../../../shared/numerals'
import type { Who } from '../../../shared/useProfile'
import { WORLDS, type Season, type SkyId, type World } from '../logic'
import type { ArtCtx } from '../StickerArt'
import type { KidKey } from '../progress'
import { bucketGame, colorById, colorsOf, FISH, fishById, fishRules, orderPick, sortTanks, type BucketGame, type Fish } from './logic'
import { ToyFish } from './FishArt'
import { Pond } from './Pond'
import { finishRound, fishingSettings, fishLevel, kidFishing, meetFish, type RoundResult } from './progress'
import VOICE from './voice.json'
import css from './fishing.module.css'

/* 🎣 풍덩 낚시 놀이 (상상도화지 안의 놀이) — 앱개선 D
   낚시터 고르기(계절) → 낚시 5마리(동생 3마리) → 양동이 놀이 하나 → 놓아주기 → 오늘은 여기까지 (내 수족관에 쏙)
   자동으로 다음 판이 시작되지 않음 */
registerLines(VOICE, '풍덩 낚시')
for (const f of FISH) registerLines({ ['fs_fact_' + f.id]: f.fact }, '풍덩 낚시')

type Screen =
  | { s: 'pick' }
  | { s: 'pond'; n: number; world: World }
  | { s: 'bucket'; game: BucketGame }
  | { s: 'release' }
  | { s: 'aquarium'; from: 'pick' | 'done' }
  | { s: 'done'; badges: string[] }

export default function Fishing({ kid, who, mode, ctx, onExit }: { kid: KidKey; who: Who | null; mode: 'dong' | 'hyeong'; ctx: ArtCtx; onExit: () => void }) {
  const settings = fishingSettings()
  const level = mode === 'dong' ? 1 : fishLevel(kid)
  const R = fishRules(mode, level)
  const [screen, setScreen] = useState<Screen>({ s: 'pick' })
  const [caught, setCaught] = useState<Fish[]>([])
  const [result, setResult] = useState<RoundResult | null>(null)
  const go = (n: Screen) => { stopVoice(); setScreen(n) }

  const roundEnd = (list: Fish[], r: RoundResult) => {
    setCaught(list); setResult(r)
    const plays = kidFishing(kid).get().plays
    setTimeout(() => go({ s: 'bucket', game: bucketGame(R.games, plays, list) }), 900)
  }
  const released = () => {
    const r = result ?? { caught: caught.length, trash: 0, missions: 0, firstTry: 0, misses: 0 }
    const { badges } = finishRound(kid, who, r)
    celebrate({ big: true })
    go({ s: 'done', badges })
  }

  return (
    <div className={css.root}>
      {screen.s === 'pick' && <Pick skies={R.skies} onPick={(w) => { unlockAudio(); go({ s: 'pond', n: Date.now(), world: w }) }} onAquarium={() => go({ s: 'aquarium', from: 'pick' })} onBack={onExit} />}
      {screen.s === 'pond' && <Pond key={screen.n} world={screen.world} mode={mode} level={level} settings={settings} ctx={{ ...ctx, season: screen.world.season }} isNew={(sp) => meetFish(kid, sp)} onDone={roundEnd} />}
      {screen.s === 'bucket' && <Bucket game={screen.game} caught={caught} countMax={R.countMax} tapOnly={R.tapFish} onDone={() => go({ s: 'release' })} />}
      {screen.s === 'release' && <Release caught={caught} onDone={released} />}
      {screen.s === 'aquarium' && <Aquarium kid={kid} onBack={() => go(screen.from === 'pick' ? { s: 'pick' } : { s: 'done', badges: [] })} />}
      {screen.s === 'done' && <Done n={caught.length} trash={result?.trash ?? 0} badges={screen.badges} onAgain={() => go({ s: 'pick' })} onAquarium={() => go({ s: 'aquarium', from: 'done' })} onExit={onExit} />}
    </div>
  )
}

/* ---------- 낚시터 고르기 (계절 카드 4장, 레벨 3부터 노을·밤) ---------- */
function Pick({ skies, onPick, onAquarium, onBack }: { skies: boolean; onPick: (w: World) => void; onAquarium: () => void; onBack: () => void }) {
  const [sky, setSky] = useState<SkyId>('day')
  useEffect(() => {
    void (async () => { await say('fs_hello'); await say('fs_pick') })()
    return () => stopVoice()
  }, [])
  const SEA_COL: Record<Season, string> = { spring: '#FFE3EE', summer: '#D8F1FF', autumn: '#FFE7CC', winter: '#EEF2F8' }
  return (
    <div className={'screen ' + css.pick}>
      <h2 className={css.title}>🎣 풍덩 낚시 놀이</h2>
      <div className={css.seasons}>
        {WORLDS.seasons.map((s) => (
          <Tap key={s.id} className={css.season} style={{ background: SEA_COL[s.id] }} aria-label={s.name + ' 바다'} onTap={() => { sfx.pop(); onPick({ season: s.id, land: 'sea', sky }) }}>
            <span className={css.sIcon}>{s.icon}</span><span className={css.sWave}>🌊</span><span>{s.name} 바다</span>
          </Tap>
        ))}
      </div>
      {skies && (
        <div className={css.skies}>
          {WORLDS.skies.map((k) => <Tap key={k.id} className={css.sky + (sky === k.id ? ' ' + css.on : '')} aria-pressed={sky === k.id} onTap={() => { sfx.click(); setSky(k.id) }}>{k.icon} {k.name}</Tap>)}
        </div>
      )}
      <div className="start-row">
        <Tap className="big-btn soft" onTap={onAquarium}>🐠 내 수족관</Tap>
        <Tap className="big-btn soft" onTap={onBack}>🎨 상상도화지</Tap>
      </div>
    </div>
  )
}

const FishIcon = ({ f }: { f: Fish }) => <svg viewBox="-125 -92 250 184" aria-hidden="true"><ToyFish sp={f.sp} color={f.color} st={f.st} /></svg>

/* ---------- 양동이 놀이 (세어 보기 · 나눠 담기 · 줄 세우기 · 모두 몇 마리) ---------- */
function Bucket({ game, caught, countMax, tapOnly, onDone }: { game: BucketGame; caught: Fish[]; countMax: number; tapOnly: boolean; onDone: () => void }) {
  useEffect(() => { void say('fs_bucket'); return () => stopVoice() }, [])
  if (game === 'sort') return <Sort caught={caught} auto={tapOnly} onDone={onDone} />
  if (game === 'order') return <Order caught={caught} onDone={onDone} />
  if (game === 'total') return <Total caught={caught} onDone={onDone} />
  return <Count caught={caught.slice(0, countMax)} onDone={onDone} />
}

function Count({ caught, onDone }: { caught: Fish[]; onDone: () => void }) {
  const alive = useAlive()
  const [out, setOut] = useState<number[]>([])
  const [card, setCard] = useState(false)
  useEffect(() => { const t = setTimeout(() => void say('fs_count'), 1800); return () => clearTimeout(t) }, [])
  const take = (i: number) => {
    if (out.includes(i)) return
    const next = [...out, i]
    setOut(next); sfx.pop()
    void say('nc_count', { text: countAloud(next.length) })
    if (next.length === caught.length) setTimeout(() => alive() && setCard(true), 900)
  }
  if (card) return (
    <div className={'screen ' + css.cardScr}>
      <NumberCard n={caught.length} name="물고기" counter="마리" item={(i) => <FishIcon f={caught[i]} />} onNext={onDone} nextLabel="놓아주러 가기 ▶" />
    </div>
  )
  return (
    <div className={'screen ' + css.bucketScr}>
      <h2 className={css.title}>🔢 하나씩 꺼내며 세어 보자!</h2>
      <div className={css.lineUp}>{out.map((i, k) => <div key={i} className={css.outFish}><FishIcon f={caught[i]} /><b>{k + 1}</b></div>)}</div>
      <div className={css.pail}>
        {caught.map((f, i) => !out.includes(i) && <Tap key={f.uid} className={css.pailFish} style={{ ['--i' as string]: i }} aria-label="물고기 꺼내기" onTap={() => take(i)}><FishIcon f={f} /></Tap>)}
      </div>
    </div>
  )
}

function Sort({ caught, auto, onDone }: { caught: Fish[]; auto: boolean; onDone: () => void }) {
  const alive = useAlive()
  const tanks = useMemo(() => sortTanks(caught), [caught])
  const list = useMemo(() => caught.filter((f) => tanks.includes(f.color)), [caught, tanks])
  const [where, setWhere] = useState<Record<number, string>>({})
  const [sel, setSel] = useState<number | null>(null)
  useEffect(() => { const t = setTimeout(() => void say('fs_sort'), 1800); return () => clearTimeout(t) }, [])
  const put = (uid: number, tank: string) => {
    const f = list.find((x) => x.uid === uid)!
    const right = f.color === tank
    if (!right) {
      sfx.hmm()
      void say('fs_sort_fix', { text: `이건 ${colorById(f.color).name} 물고기야~ ${colorById(f.color).name} 수조로 쏙!` })
    } else sfx.pop()
    const next = { ...where, [uid]: f.color }
    setWhere(next); setSel(null)
    if (Object.keys(next).length === list.length) setTimeout(() => { if (!alive()) return; celebrate('bubbles', { big: true, sound: false }); void say('fs_sort_done'); setTimeout(() => alive() && onDone(), 2600) }, right ? 500 : 1800)
  }
  return (
    <div className={'screen ' + css.bucketScr}>
      <h2 className={css.title}>🪣 같은 색 수조에 넣어 줘!</h2>
      <div className={css.tanks}>
        {tanks.map((c) => (
          <Tap key={c} className={css.tank} style={{ ['--c' as string]: colorById(c).hex }} aria-label={colorById(c).name + ' 수조'} onTap={() => sel != null && put(sel, c)}>
            <span className={css.tankLabel}>{colorById(c).noun}</span>
            <div className={css.tankFish}>{list.filter((f) => where[f.uid] === c).map((f) => <span key={f.uid}><FishIcon f={f} /></span>)}</div>
          </Tap>
        ))}
      </div>
      <div className={css.pail}>
        {list.map((f) => where[f.uid] ? null : (
          <Tap key={f.uid} className={css.pailFish + (sel === f.uid ? ' ' + css.sel : '')} aria-label={colorById(f.color).name + ' 물고기'} onTap={() => { sfx.click(); if (auto) put(f.uid, f.color); else setSel(f.uid) }}><FishIcon f={f} /></Tap>
        ))}
      </div>
    </div>
  )
}

function Order({ caught, onDone }: { caught: Fish[]; onDone: () => void }) {
  const alive = useAlive()
  const three = useMemo(() => orderPick(caught) ?? caught.slice(0, 3), [caught])
  const shuffled = useMemo(() => [...three].sort(() => Math.random() - 0.5), [three])
  const [placed, setPlaced] = useState<number[]>([])
  const [hint, setHint] = useState<number | null>(null)
  useEffect(() => { const t = setTimeout(() => void say('fs_order'), 1800); return () => clearTimeout(t) }, [])
  const tapFish = (f: Fish) => {
    const want = three[placed.length]
    if (f.uid !== want.uid) { sfx.hmm(); setHint(want.uid); setTimeout(() => alive() && setHint(null), 1600); void say('fs_order_hint'); return }
    const next = [...placed, f.uid]
    setPlaced(next); sfx.pop()
    if (next.length === 3) { celebrate('stars', { big: false, sound: false }); void (async () => { await say('fs_order_done'); if (alive()) setTimeout(() => alive() && onDone(), 800) })() }
  }
  return (
    <div className={'screen ' + css.bucketScr}>
      <h2 className={css.title}>📏 작은 친구부터 줄 서기!</h2>
      <div className={css.slots}>
        {[0, 1, 2].map((k) => {
          const f = three.find((x) => x.uid === placed[k])
          return <div key={k} className={css.slot} style={{ ['--s' as string]: 0.7 + k * 0.25 }}>{f ? <FishIcon f={f} /> : <span>{['작게', '중간', '크게'][k]}</span>}</div>
        })}
      </div>
      <div className={css.pail}>
        {shuffled.map((f) => placed.includes(f.uid) ? null : (
          <Tap key={f.uid} className={css.pailFish + (hint === f.uid ? ' ' + css.sel : '')} style={{ ['--sz' as string]: f.size === 's' ? 0.75 : f.size === 'm' ? 1 : 1.3 }} aria-label={fishById(f.sp).name} onTap={() => tapFish(f)}><FishIcon f={f} /></Tap>
        ))}
      </div>
    </div>
  )
}

function Total({ caught, onDone }: { caught: Fish[]; onDone: () => void }) {
  const alive = useAlive()
  const [a, b] = colorsOf(caught)
  const list = caught.filter((f) => f.color === a || f.color === b).sort((x, y) => (x.color === a ? 0 : 1) - (y.color === a ? 0 : 1))
  const na = list.filter((f) => f.color === a).length, nb = list.length - na
  const [lit, setLit] = useState(0)
  const [done, setDone] = useState(false)
  const run = async () => {
    setLit(0); setDone(false)
    /* 17차: 세 마디로 (고급 목소리 파일) */
    await say('fs_total_q', { text: `${colorById(a).name} 물고기 ${countWord(na, '마리')},` })
    if (!alive()) return
    await say('fs_total_q', { text: `${colorById(b).name} 물고기 ${countWord(nb, '마리')}.` })
    if (!alive()) return
    await say('fs_total_q', { text: '모두 몇 마리일까?' })
    for (let i = 0; i < list.length; i++) {
      if (!alive()) return
      setLit(i + 1); sfx.pop()
      await say('nc_count', { text: countAloud(i + 1) })
    }
    if (!alive()) return
    setDone(true); celebrate('stars', { big: false, sound: false })
    await say('fs_total_a', { text: `모두 ${countWord(list.length, '마리')}!` })
  }
  useEffect(() => { const t = setTimeout(() => void run(), 1500); return () => { clearTimeout(t); stopVoice() } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={'screen ' + css.bucketScr}>
      <h2 className={css.title}>➕ 모두 몇 마리?</h2>
      <div className={css.totalRow}>
        {list.map((f, i) => <div key={f.uid} className={css.outFish + (i < lit ? ' ' + css.litFish : '')}><FishIcon f={f} />{i < lit && <b>{i + 1}</b>}</div>)}
      </div>
      <div className={css.totalSay + (done ? ' ' + css.on : '')}>{colorById(a).noun} {na} + {colorById(b).noun} {nb} = 모두 {list.length}</div>
      <div className="start-row">
        <Tap className="big-btn soft" onTap={() => void run()}>🔈 다시 세기</Tap>
        <Tap className="big-btn" onTap={onDone}>놓아주러 가기 ▶</Tap>
      </div>
    </div>
  )
}

/* ---------- 놓아주기 ---------- */
function Release({ caught, onDone }: { caught: Fish[]; onDone: () => void }) {
  const alive = useAlive()
  const [gone, setGone] = useState<number[]>([])
  useEffect(() => { const t = setTimeout(() => void say('fs_release'), 400); return () => clearTimeout(t) }, [])
  const free = (f: Fish) => {
    if (gone.includes(f.uid)) return
    const next = [...gone, f.uid]
    setGone(next); sfx.bubble()
    if (next.length === 1) void say('fs_bye')
    else void say('fs_bye_n', { text: `안녕, ${fishById(f.sp).name}!` })
    if (next.length === caught.length) setTimeout(() => alive() && onDone(), 1800)
  }
  return (
    <div className={'screen ' + css.releaseScr}>
      <h2 className={css.title}>🌊 바다 집으로 보내 주자</h2>
      <div className={css.releaseSea}>
        {caught.map((f, i) => (
          <Tap key={f.uid} className={css.relFish + (gone.includes(f.uid) ? ' ' + css.freed : '')} style={{ ['--i' as string]: i }} aria-label={fishById(f.sp).name + ' 보내 주기'} onTap={() => free(f)}><FishIcon f={f} /></Tap>
        ))}
      </div>
    </div>
  )
}

/* ---------- 내 수족관 (도감) ---------- */
function Aquarium({ kid, onBack }: { kid: KidKey; onBack: () => void }) {
  const rec = kidFishing(kid).use()
  useEffect(() => { void say(rec.seen.length ? 'fs_aquarium' : 'fs_aquarium_empty'); return () => stopVoice() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={'screen ' + css.aqScr}>
      <h2 className={css.title}>🐠 내 수족관 ({rec.seen.length}/{FISH.length})</h2>
      <div className={css.aqGrid}>
        {FISH.map((f) => {
          const seen = rec.seen.includes(f.id)
          return (
            <Tap key={f.id} className={css.aqCell + (seen ? '' : ' ' + css.unseen)} aria-label={seen ? f.name : '아직 못 만난 친구'}
              onTap={() => { if (!seen) return void sfx.hmm(); sfx.bubble(); void (async () => { await say('fs_name', { text: josa(f.name, '이') + '야!' }); await say('fs_fact_' + f.id, { text: f.fact }) })() }}>
              <svg viewBox="-150 -110 300 220" aria-hidden="true"><ToyFish sp={f.id} color={f.colors[0]} /></svg>
              <span>{seen ? f.name : '?'}</span>
            </Tap>
          )
        })}
      </div>
      <Tap className="big-btn soft" onTap={onBack}>◀ 돌아가기</Tap>
    </div>
  )
}

/* ---------- 오늘은 여기까지 ---------- */
function Done({ n, trash, badges, onAgain, onAquarium, onExit }: { n: number; trash: number; badges: string[]; onAgain: () => void; onAquarium: () => void; onExit: () => void }) {
  const alive = useAlive()
  useEffect(() => {
    void (async () => {
      await say('fs_done', { text: `오늘 물고기 ${countWord(n, '마리')}를 만났어!` })
      if (alive()) await say('fs_done2', { text: trash ? '바다도 깨끗하게 해 줬어!' : '바다 집으로 보내 줬어!' })
      for (const b of badges) await say('fs_badge', { text: `${b} 배지를 받았어!` })
    })()
    return () => stopVoice()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={'screen ' + css.doneScr}>
      <Dundeuni face="joy" className={css.doneDun} />
      <h2 className={css.title}>오늘은 여기까지!</h2>
      {badges.map((b) => <div key={b} className={css.badgeWon}>{b === '꼬마 어부' ? '🎣' : '🌊'} {b}</div>)}
      <div className="start-row">
        <Tap className="big-btn" onTap={onAgain}>🎣 또 낚시하기</Tap>
        <Tap className="big-btn soft" onTap={onAquarium}>🐠 내 수족관</Tap>
        <Tap className="big-btn soft" onTap={onExit}>🎨 상상도화지</Tap>
      </div>
    </div>
  )
}
