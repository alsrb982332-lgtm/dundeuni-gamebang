import { useEffect, useMemo, useRef, useState } from 'react'
import { Tap } from '../../../shared/Tap'
import { Dundeuni } from '../../../shared/Dundeuni'
import { enVoices, josa, registerLines, say, stopVoice } from '../../../shared/useVoice'
import { sfx } from '../../../shared/sfx'
import { isHeld, isStrictAudio } from '../../../shared/audioBus'
import { celebrate } from '../../../shared/fx'
import { useAlive } from '../../../shared/useAlive'
import { countAloud, english } from '../../../shared/numerals'
import { Background, WorldDefs } from '../WorldArt'
import { StickerArt, type ArtCtx } from '../StickerArt'
import type { World } from '../logic'
import {
  BITE_R, canBite, colorById, DATA, ensureTarget, fishById, fishLabel, isSwipeUp, makeFish, matches, missionText, pickMission, roundSticker,
  SEA, SIZE_SCALE, trashTurns, type Fish, type Mission, type Pt, type TrashDef, fishRules,
  aOrAn, fishLabelEn, isToy, missionTextEn, type MissionKind,
} from './logic'
import VOICE_EN from './voice-en.json'
import { halfOf, mouthOf, ToyFish, TrashArt } from './FishArt'
import type { FishingSettings, RoundResult } from './progress'
import css from './fishing.module.css'

/* 낚시 화면 (앱개선 D-4) — 위 = 하늘·모래밭(아이·낚싯대·양동이), 아래 = 바다(물고기 4~8마리)
   - 물고기 움직임은 requestAnimationFrame 하나에서 transform 만 바꿈 (React 다시 그리기 없음), 입 뻐끔은 class 바꿔 끼우기
   - ① 물 위 탭 = 줄 내리기 ② 입 열린 물고기가 자석 근처에 오면 덥석 ③ 찌가 쏙·「!」·툭툭(·진동 50ms) ④ 위로 휙 / 「휙!」 버튼 = 낚아채기
   - 놓치면 「메롱~」 하고 도망갔다가 다시 옴 (벌 없음). 실패가 두 번 이어지면 부탁한 물고기가 자석 쪽으로 천천히 다가옴 */

type Live = {
  x: number; y: number; dir: 1 | -1; flip?: boolean; v: number; ph: number; homeY: number; sc: number; open: boolean
  st: 'swim' | 'bite' | 'flee' | 'gone' | 'fly' | 'reel'; t: number; fx?: { x0: number; y0: number; t0: number }; rise: number
  toy?: boolean /* 장난감은 고리가 늘 열려 있음 */
}
type Trash = { uid: number; def: TrashDef }
const BUCKET = { x: 860, y: 400 }
const ROD_TIP = { x: 430, y: 236 }
let trashUid = -1
/* 영어 마을 「영어 낚시」: 같은 낚시터를 영어로 (en) — 말은 fse_* (영어 목소리), 부탁은 missionTextEn */
registerLines(VOICE_EN, '영어 낚시', 'en-US')
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

export function Pond({ world, mode, level, settings, ctx, isNew, onDone, en = false, kinds }: {
  world: World; mode: 'dong' | 'hyeong'; level: number; settings: FishingSettings; ctx: ArtCtx
  en?: boolean; kinds?: MissionKind[]
  isNew: (sp: string) => boolean
  onDone: (caught: Fish[], r: RoundResult) => void
}) {
  const alive = useAlive()
  const R = fishRules(mode, level)
  const rnd = Math.random
  const missionsOn = R.missions && Object.values(settings.missions).some(Boolean)
  const stKind = useMemo(() => roundSticker(level, settings.missions, rnd, kinds, en), []) // eslint-disable-line react-hooks/exhaustive-deps
  const [sea, setSea] = useState<Fish[]>(() => Array.from({ length: R.count }, () => makeFish(rnd, stKind)))
  const [trash, setTrashS] = useState<Trash | null>(null)
  const trashRef = useRef<Trash | null>(null) /* rAF·말 이어가기는 처음 만든 함수를 계속 쓰므로 ref 로 */
  const setTrash = (t: Trash | null) => { trashRef.current = t; setTrashS(t) }
  const [bubble, setBubble] = useState('')
  const [biting, setBiting] = useState(false)
  const [reel, setReel] = useState<number | null>(null)
  const [bin, setBin] = useState<TrashDef | null>(null)
  const [caughtN, setCaughtN] = useState(0)
  const [murk, setMurk] = useState(0)
  const [yank, setYank] = useState(0)

  const svg = useRef<SVGSVGElement>(null)
  const seaRef = useRef(sea); seaRef.current = sea
  const live = useRef(new Map<number, Live>())
  const els = useRef(new Map<number, SVGGElement>())
  const lineEl = useRef<SVGPathElement>(null), magEl = useRef<SVGGElement>(null), bobEl = useRef<SVGGElement>(null), exEl = useRef<SVGGElement>(null)
  const hook = useRef<{ x: number; y: number; cy: number; settled: boolean } | null>(null)
  const bite = useRef<{ uid: number; t0: number } | null>(null)
  const phase = useRef<'intro' | 'wait' | 'bite' | 'reel' | 'fly' | 'talk' | 'trash' | 'end'>('intro')
  const mission = useRef<Mission | null>(null)
  const missionMiss = useRef(0) /* 이번 부탁에서 놓친 횟수 (첫 번 성공 판정) */
  const streak = useRef(0) /* 이어서 놓친 횟수 */
  const helpUid = useRef<number | null>(null)
  const caught = useRef<Fish[]>([])
  const stats = useRef<RoundResult>({ caught: 0, trash: 0, missions: 0, firstTry: 0, misses: 0 })
  const turns = useMemo(() => (settings.clean ? trashTurns(R.perRound, rnd) : []), []) // eslint-disable-line react-hooks/exhaustive-deps
  const bigAt = useMemo(() => (R.bigFish && rnd() < 0.35 ? 2 : -1), []) // eslint-disable-line react-hooks/exhaustive-deps
  const big = useRef<Fish | null>(null)
  const pts = useRef<Pt[] | null>(null)
  const tipShown = useRef(false)

  /* 말하기: 영어 낚시면 영어 문장 (fse_*), 아니면 그대로 */
  const V = (key: string, ko?: string, enT?: string) => en
    ? say('fse_' + key.slice(3), enT !== undefined ? { text: enT, lang: 'en-US' } : undefined)
    : say(key, ko !== undefined ? { text: ko } : undefined)
  const mText = (m: Mission, r = rnd) => (en ? missionTextEn(m, r) : missionText(m, r))

  useEffect(() => setMurk(turns.length * 0.08), [turns.length])

  /* 새 물고기는 화면 옆에서 헤엄쳐 들어옴 */
  const enter = (f: Fish, fromEdge: boolean) => {
    const def = fishById(f.sp)
    const sc = SIZE_SCALE[f.size]
    const hh = halfOf(f.sp)
    const dir: 1 | -1 = rnd() < 0.5 ? 1 : -1
    const homeY = SEA.TOP + 40 + rnd() * (SEA.BOTTOM - SEA.TOP - 80 - hh.h * sc)
    live.current.set(f.uid, {
      x: fromEdge ? (dir === 1 ? -hh.w * sc : SEA.W + hh.w * sc) : 120 + rnd() * (SEA.W - 240), y: homeY, homeY, dir,
      v: (55 + rnd() * 45) * def.speed * R.speed, ph: rnd() * 6, sc, open: false, st: 'swim', t: 0, rise: 0, toy: isToy(f.sp),
    })
  }
  useEffect(() => { for (const f of sea) enter(f, false) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const missionFish = () => seaRef.current.filter((f) => matches(f, mission.current)).map((f) => f.uid)
  const newMission = async (first = false) => {
    if (!missionsOn) { mission.current = null; return }
    const m = pickMission(level, seaRef.current, settings.missions, rnd, mission.current, kinds)
    mission.current = m; missionMiss.current = 0; helpUid.current = null
    if (!m) return
    const next = ensureTarget(seaRef.current, m, rnd)
    if (next !== seaRef.current) { swapFish(next); }
    const t = mText(m)
    setBubble(t)
    if (!first) await V('fs_mission', t, t)
  }
  /* 물고기 바꾸기 (같은 uid 의 모양이 바뀌면 그 자리에서 새로 그림) */
  const swapFish = (next: Fish[]) => { seaRef.current = next; setSea(next) }

  /* 시작: 안내 → 첫 부탁 */
  useEffect(() => {
    void (async () => {
      await V(R.tapFish ? 'fs_drop_dong' : 'fs_drop')
      if (!alive()) return
      if (missionsOn) {
        await newMission(true)
        if (!alive()) return
        if (mission.current) { const t0 = mText(mission.current, () => 0); await V('fs_mission', t0, t0) }
      }
      if (alive() && phase.current === 'intro') phase.current = 'wait'
    })()
    const t = setTimeout(() => { if (phase.current === 'intro') phase.current = 'wait' }, 6000)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- 화면 좌표 ---------- */
  const toSea = (cx: number, cy: number) => {
    const s = svg.current, m = s?.getScreenCTM()
    if (!s || !m) return { x: 0, y: 0 }
    const p = s.createSVGPoint(); p.x = cx; p.y = cy
    const r = p.matrixTransform(m.inverse())
    return { x: r.x, y: r.y }
  }
  const toScreen = (x: number, y: number) => {
    const s = svg.current, m = s?.getScreenCTM()
    if (!s || !m) return { x: innerWidth / 2, y: innerHeight / 2 }
    const p = s.createSVGPoint(); p.x = x; p.y = y
    const r = p.matrixTransform(m)
    return { x: r.x, y: r.y }
  }
  const mouthAt = (uid: number, L: Live) => {
    const sp = uid < 0 ? null : seaRef.current.find((f) => f.uid === uid)?.sp ?? big.current?.sp
    if (!sp) return { x: L.x, y: L.y }
    const m = mouthOf(sp)
    return { x: L.x + m.x * L.sc * L.dir, y: L.y + m.y * L.sc }
  }

  /* ---------- 움직임 (rAF 하나) ---------- */
  useEffect(() => {
    let raf = 0, last = performance.now()
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame) /* 22차: 먼저 예약 — 한 장이 틀려도 멈추지 않게 */
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      if (isHeld()) return /* 쉬는 시간 창이 떠 있으면 멈춤 */
      const h = hook.current
      if (h && !h.settled) { h.cy = Math.min(h.y, h.cy + 520 * dt); if (h.cy >= h.y) h.settled = true }
      for (const [uid, L] of live.current) {
        const el = els.current.get(uid)
        L.t += dt
        if (L.st === 'swim') {
          const hw = uid < 0 ? 60 : halfOf(seaRef.current.find((f) => f.uid === uid)?.sp ?? big.current?.sp ?? 'dongle').w * L.sc
          if (helpUid.current === uid && h?.settled && phase.current === 'wait') {
            /* 부드러운 힌트: 부탁한 물고기가 자석 쪽으로 천천히 */
            const m = mouthAt(uid, L)
            L.dir = h.x >= L.x ? 1 : -1
            L.x += Math.sign(h.x - m.x) * Math.min(Math.abs(h.x - m.x), 70 * dt)
            L.y += Math.sign(h.y - m.y) * Math.min(Math.abs(h.y - m.y), 50 * dt)
            L.homeY = L.y
          } else {
            L.x += L.dir * L.v * dt
            if (L.x > SEA.W - hw * 0.6 && L.dir === 1) L.dir = -1
            if (L.x < hw * 0.6 && L.dir === -1) L.dir = 1
            L.y = L.homeY + Math.sin(L.t * 1.3 + L.ph) * 12
          }
          const open = uid < 0 || L.toy ? true : Math.sin(L.ph + now / 380) > 0.1
          if (open !== L.open) { L.open = open; el?.classList.toggle(css.open, open) }
          /* 입질 */
          if (phase.current === 'wait' && h?.settled) {
            const m = uid < 0 ? { x: L.x, y: L.y } : mouthAt(uid, L)
            if (uid < 0 ? Math.hypot(m.x - h.x, m.y - h.y) < BITE_R * 1.3 : canBite(m, L.open, h, true)) startBite(uid, L)
          }
        } else if (L.st === 'bite') {
          const m = uid < 0 ? { x: L.x, y: L.y } : mouthAt(uid, L)
          if (h) { L.x += h.x - m.x; L.y += h.y - m.y + Math.sin(now / 60) * 1.5 }
          if (R.windowMs && bite.current && now - bite.current.t0 > R.windowMs) missFish(uid, L)
        } else if (L.st === 'reel') {
          const target = SEA.SURFACE + 60 + (1 - L.rise) * 260
          L.y += (target - L.y) * Math.min(1, dt * 4)
          L.x += Math.sin(now / 90) * 0.8
        } else if (L.st === 'flee') {
          L.x += L.dir * L.v * 3.2 * dt
          if (L.x < -260 || L.x > SEA.W + 260) { L.st = 'gone'; setTimeout(() => { if (live.current.get(uid) === L && phase.current !== 'end') { L.st = 'swim'; L.dir = L.x < 0 ? 1 : -1 } }, 2600) }
        } else if (L.st === 'fly' && L.fx) {
          const k = Math.min(1, (now - L.fx.t0) / 900)
          const cx = (L.fx.x0 + BUCKET.x) / 2, cy = Math.min(L.fx.y0, BUCKET.y) - 380
          L.x = (1 - k) * (1 - k) * L.fx.x0 + 2 * (1 - k) * k * cx + k * k * BUCKET.x
          L.y = (1 - k) * (1 - k) * L.fx.y0 + 2 * (1 - k) * k * cy + k * k * BUCKET.y
          if (k >= 1) { L.st = 'gone'; landed(uid) }
        }
        if (el) {
          const fl = L.dir < 0
          if (fl !== L.flip) { L.flip = fl; el.classList.toggle(css.flip, fl) }
          const rot = L.st === 'fly' && L.fx ? Math.min(1, (now - L.fx.t0) / 900) * 360 : L.st === 'bite' || L.st === 'reel' ? -14 * L.dir : 0
          const sc = L.st === 'fly' && L.fx ? L.sc * (1 - 0.55 * Math.min(1, (now - L.fx.t0) / 900)) : L.sc
          el.setAttribute('transform', `translate(${L.x.toFixed(1)} ${L.y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${(sc * L.dir).toFixed(3)} ${sc.toFixed(3)})`)
          el.style.display = L.st === 'gone' ? 'none' : ''
        }
      }
      /* 낚싯줄·찌·자석 */
      const line = lineEl.current, mag = magEl.current, bob = bobEl.current
      if (line && mag && bob) {
        if (h) {
          const dip = phase.current === 'bite' ? 16 + Math.sin(now / 70) * 4 : Math.sin(now / 500) * 3
          line.setAttribute('d', `M${ROD_TIP.x} ${ROD_TIP.y} Q${(ROD_TIP.x + h.x) / 2} ${SEA.SURFACE - 60} ${h.x} ${SEA.SURFACE + dip} L${h.x} ${h.cy}`)
          bob.setAttribute('transform', `translate(${h.x} ${SEA.SURFACE + dip})`)
          mag.setAttribute('transform', `translate(${h.x} ${h.cy})`)
          line.style.display = bob.style.display = mag.style.display = ''
        } else {
          line.setAttribute('d', `M${ROD_TIP.x} ${ROD_TIP.y} Q${ROD_TIP.x + 30} ${ROD_TIP.y + 80} ${ROD_TIP.x + 20} ${ROD_TIP.y + 150}`)
          bob.style.display = mag.style.display = 'none'
        }
      }
      const ex = exEl.current
      if (ex) {
        const b = bite.current && live.current.get(bite.current.uid)
        if (b && (phase.current === 'bite')) { const m = mouthAt(bite.current!.uid, b); ex.setAttribute('transform', `translate(${m.x} ${m.y - 110 * b.sc})`); ex.style.display = '' }
        else ex.style.display = 'none'
      }
    }
    raf = requestAnimationFrame(frame)
    const vis = () => { if (document.hidden) cancelAnimationFrame(raf); else { last = performance.now(); raf = requestAnimationFrame(frame) } }
    document.addEventListener('visibilitychange', vis)
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', vis) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- 입질 → 낚아채기 / 놓침 ---------- */
  const startBite = (uid: number, L: Live) => {
    phase.current = 'bite'
    L.st = 'bite'
    bite.current = { uid, t0: performance.now() }
    setBiting(true)
    sfx.tong(); setTimeout(() => sfx.tong(), 160) /* 툭툭 */
    if (settings.vibrate) try { navigator.vibrate?.(50) } catch { /* 무시 */ }
    if (uid < 0) return void V('fs_bite', '앗, 뭔가 걸렸다! 휙!', 'Something is biting! Swipe up!')
    void V(R.tapFish ? 'fs_bite_dong' : 'fs_bite')
  }
  const missFish = (uid: number, L: Live) => {
    phase.current = 'wait'
    bite.current = null; setBiting(false)
    const h = hook.current
    L.st = 'flee'; L.dir = h && L.x < h.x ? -1 : 1
    stats.current.misses++; missionMiss.current++; streak.current++
    sfx.boing()
    void (async () => {
      await V('fs_miss')
      if (!alive()) return
      if (!tipShown.current || streak.current >= 3) { tipShown.current = true; await V('fs_miss_tip') }
    })()
    if (streak.current >= 2 && mission.current) helpUid.current = missionFish().find((u) => u !== uid && live.current.get(u)?.st === 'swim') ?? null
  }
  const doYank = () => {
    if (phase.current !== 'bite' || !bite.current) return
    const uid = bite.current.uid
    const L = live.current.get(uid)
    if (!L) return
    bite.current = null; setBiting(false)
    streak.current = 0; helpUid.current = null
    setYank((n) => n + 1)
    if (big.current && uid === big.current.uid) {
      phase.current = 'reel'; L.st = 'reel'; L.rise = 0; setReel(0)
      void V('fs_big'); return
    }
    fly(uid, L)
  }
  const fly = (uid: number, L: Live) => {
    phase.current = 'fly'
    const h = hook.current
    hook.current = null
    L.st = 'fly'; L.fx = { x0: L.x, y0: L.y, t0: performance.now() }
    sfx.whoosh(); setTimeout(() => sfx.water(), 120)
    const o = toScreen(h?.x ?? L.x, SEA.SURFACE)
    celebrate('splash', { origin: o, big: false })
  }
  const reelTap = () => {
    if (phase.current !== 'reel' || !big.current) return
    const L = live.current.get(big.current.uid)
    if (!L) return
    const n = (reel ?? 0) + 1
    setReel(n); setYank((k) => k + 1)
    L.rise = n / 3
    sfx.click(); sfx.pop()
    if (n >= 3) { setReel(null); setTimeout(() => alive() && fly(big.current!.uid, L), 350) }
    else void V('fs_heave', n === 1 ? '으샤!' : '으샤으샤!', n === 1 ? 'Pull!' : 'Pull, pull!')
  }

  /* ---------- 양동이에 퐁 ---------- */
  const landed = (uid: number) => {
    sfx.pop()
    if (uid < 0) return void onTrash()
    const f = seaRef.current.find((x) => x.uid === uid) ?? (big.current?.uid === uid ? big.current : null)
    if (!f) return
    live.current.delete(uid); els.current.delete(uid)
    caught.current.push(f)
    stats.current.caught++
    setCaughtN(caught.current.length)
    const done = caught.current.length >= R.perRound
    const isBig = big.current?.uid === uid
    let next = seaRef.current.filter((x) => x.uid !== uid)
    if (!isBig && !done) { const nf = makeFish(rnd, stKind); next = [...next, nf]; enter(nf, true) }
    if (isBig) big.current = null
    const m = mission.current
    const hit = !!m && matches(f, m)
    if (m && hit) { stats.current.missions++; if (missionMiss.current === 0) stats.current.firstTry++ }
    swapFish(m && !hit ? ensureTarget(next, m, rnd) : next)
    phase.current = 'talk'
    void (async () => {
      const label = fishLabel(f)
      if (isBig) await V('fs_big_got')
      else await V('fs_got', pickLine(label), pickLineEn(f))
      if (!alive()) return
      if (isNew(f.sp)) { await V('fs_new'); if (!alive()) return; if (!en) await say('fs_fact_' + f.sp, { text: fishById(f.sp).fact }) }
      if (!alive()) return
      if (m && hit) {
        await V('fs_thanks')
        if (!en && settings.english && enVoices().length) await englishLine(m)
      } else if (m && !isBig) await V('fs_other', `${josa(label, '이')}네! 예쁘다~ ${missionText(m, rnd)}`, `${cap(aOrAn(fishLabelEn(f)))}! Nice! ${missionTextEn(m, rnd)}`)
      if (!alive()) return
      if (done) { phase.current = 'end'; return onDone(caught.current, stats.current) }
      /* 쓰레기 차례 · 왕물고기 */
      if (turns.includes(caught.current.length) && !trashRef.current) spawnTrash()
      if (caught.current.length === bigAt && !big.current) spawnBig()
      if (hit || !m) await newMission()
      if (alive() && phase.current === 'talk') phase.current = 'wait'
    })()
  }
  const englishLine = async (m: Mission) => {
    if (m.kind === 'color' || m.kind === 'two') {
      const c = colorById(m.color!)
      await say('fs_en_ko', { text: c.noun + ',' }); await say('fs_en', { text: c.en + '!', lang: 'en-US' })
    }
    if ((m.kind === 'number' || m.kind === 'two') && Number(m.n) <= 10) {
      await say('fs_en_ko', { text: countAloud(Number(m.n)) + ',' }); await say('fs_en', { text: english(Number(m.n)) + '!', lang: 'en-US' })
    }
  }
  const spawnTrash = () => {
    const def = DATA.trash[Math.floor(rnd() * DATA.trash.length)]
    const uid = trashUid--
    setTrash({ uid, def })
    live.current.set(uid, { x: 200 + rnd() * 600, y: SEA.BOTTOM - 80, homeY: SEA.BOTTOM - 80, dir: rnd() < 0.5 ? 1 : -1, v: 30, ph: 0, sc: 0.9, open: true, st: 'swim', t: 0, rise: 0 })
  }
  const spawnBig = () => {
    const f = makeFish(rnd, stKind, { sp: 'babywhale' }, [fishById('babywhale')])
    big.current = f
    setSea((s) => { const n = [...s, f]; seaRef.current = n; return n })
    enter(f, true)
  }
  const onTrash = () => {
    const t = trashRef.current
    if (!t) return
    live.current.delete(t.uid)
    phase.current = 'trash'
    setBin(t.def)
    void say(R.bins3 ? 'fs_trash_sort' : 'fs_trash')
  }
  const putTrash = (binId: string) => {
    if (!bin) return
    const right = !R.bins3 || binId === bin.bin
    if (!right) {
      const b = DATA.bins.find((x) => x.id === bin.bin)!
      sfx.hmm()
      void say('fs_bin_fix', { text: `이건 ${josa(b.name, '이')}야~ 이쪽 통!` })
      setTimeout(() => alive() && putTrash(bin.bin), 1600)
      return
    }
    sfx.sseuk(); sfx.sparkle()
    stats.current.trash++
    setBin(null); setTrash(null)
    setMurk((m) => Math.max(0, m - 0.08))
    celebrate('bubbles', { big: false, sound: false })
    void (async () => {
      await say('fs_trash_ok')
      if (alive() && phase.current === 'trash') phase.current = 'wait'
    })()
  }

  /* ---------- 손가락 ---------- */
  const down = (e: React.PointerEvent) => {
    try { svg.current?.setPointerCapture(e.pointerId) } catch { /* 무시 */ }
    pts.current = [{ x: e.clientX, y: e.clientY, t: performance.now() }]
  }
  const move = (e: React.PointerEvent) => {
    const p = pts.current
    if (!p) return
    p.push({ x: e.clientX, y: e.clientY, t: performance.now() })
    if (p.length > 12) p.splice(1, 1)
    if (phase.current === 'bite' && isSwipeUp(p)) { pts.current = null; doYank() }
  }
  const up = (e: React.PointerEvent) => {
    const p = pts.current
    pts.current = null
    if (!p) return
    if (phase.current === 'bite' && isSwipeUp([...p, { x: e.clientX, y: e.clientY, t: performance.now() }])) return doYank()
    if (Math.hypot(e.clientX - p[0].x, e.clientY - p[0].y) > 16) return
    tap(toSea(e.clientX, e.clientY))
  }
  const tap = (q: { x: number; y: number }) => {
    if (phase.current === 'bite') { if (!R.windowMs) doYank(); return }
    if (phase.current === 'reel') return reelTap()
    if (!['wait', 'talk', 'intro'].includes(phase.current) || q.y < SEA.SURFACE + 10) return
    let x = q.x, y = q.y
    if (R.tapFish) {
      /* 동생: 물고기를 누르면 자석이 그 물고기 입으로 */
      let best: [number, Live] | null = null, bd = 1e9
      for (const [uid, L] of live.current) {
        if (L.st !== 'swim') continue
        const d = Math.hypot(L.x - q.x, L.y - q.y)
        if (d < bd) { bd = d; best = [uid, L] }
      }
      if (!best || bd > 170) return
      const m = mouthAt(best[0], best[1])
      x = m.x; y = m.y
      best[1].homeY = best[1].y
      best[1].v *= 0.25
    }
    y = Math.max(SEA.TOP, Math.min(SEA.BOTTOM - 30, y)); x = Math.max(40, Math.min(SEA.W - 40, x))
    const was = hook.current
    hook.current = { x, y, cy: was ? Math.min(was.cy, y) : SEA.SURFACE, settled: false }
    sfx.pop() /* 퐁 */
  }

  const pickLineEn = (f: Fish) => { const l = aOrAn(fishLabelEn(f)); return [`I got ${l}!`, `Wow! ${cap(l)}!`, `${cap(l)}! Into the bucket!`][Math.floor(rnd() * 3)] }
  const pickLine = (label: string) => [`잡았다! ${josa(label, '이')}야!`, `우와, ${josa(label, '이')} 날아올랐어!`, `${label}! 양동이에 퐁!`, `${josa(label, '을')} 잡았어!`][Math.floor(rnd() * 4)]

  return (
    <div className={css.pond}>
      <svg ref={svg} className={css.pondSvg} viewBox={`0 0 ${SEA.W} ${SEA.H}`} preserveAspectRatio="xMidYMid slice"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { pts.current = null }}>
        <WorldDefs />
        <defs>
          <linearGradient id="fsDeep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7FCBEC" /><stop offset="1" stopColor="#3E8CC4" /></linearGradient>
        </defs>
        {/* 하늘·모래밭: 상상도화지 바다 나라 배경을 잘라 씀 */}
        <svg x="0" y="0" width={SEA.W} height={SEA.SURFACE} viewBox={`300 130 1000 ${SEA.SURFACE}`} preserveAspectRatio="xMidYMax slice">
          <Background w={{ season: world.season, land: 'sea', sky: world.sky }} />
        </svg>
        <rect x="0" y={SEA.SURFACE} width={SEA.W} height={SEA.H - SEA.SURFACE} fill="url(#fsDeep)" />
        <path d={`M0 ${SEA.SURFACE} ` + Array.from({ length: 11 }, () => 'q50 -16 100 0').join(' ') + ` V${SEA.SURFACE + 24} H0Z`} fill="#fff" opacity=".7" className={css.waveTop} />
        <g opacity=".5">{[[120, 1250], [330, 1300], [690, 1280], [880, 1240]].map(([x, y], i) => <path key={i} d={`M${x} ${y + 80} Q${x - 20} ${y + 20} ${x} ${y - 40} M${x + 26} ${y + 80} Q${x + 46} ${y + 20} ${x + 24} ${y - 20}`} stroke="#5FB07A" strokeWidth="12" fill="none" strokeLinecap="round" />)}</g>
        <ellipse cx="500" cy={SEA.H + 30} rx="640" ry="90" fill="#F6E1A8" />
        {/* 물고기 */}
        {sea.map((f) => (
          <g key={f.uid + f.sp + f.color + f.st.v} ref={(el) => { if (el) els.current.set(f.uid, el); else els.current.delete(f.uid) }} style={{ display: 'none' }}>
            <ToyFish sp={f.sp} color={f.color} st={f.st} />
          </g>
        ))}
        {trash && <g ref={(el) => { if (el) els.current.set(trash.uid, el); else els.current.delete(trash.uid) }} style={{ display: 'none' }}><TrashArt id={trash.def.id} /></g>}
        {/* 흐린 바다 (쓰레기를 치우면 맑아짐) */}
        <rect x="0" y={SEA.SURFACE} width={SEA.W} height={SEA.H - SEA.SURFACE} fill="#6E7A6A" opacity={murk} style={{ transition: 'opacity 1.2s ease' }} pointerEvents="none" />
        {/* 낚싯줄·찌·자석 */}
        <path ref={lineEl} fill="none" stroke="#3B3651" strokeWidth="3" />
        <g ref={bobEl} style={{ display: 'none' }}><ellipse rx="16" ry="20" fill="#F47C7C" stroke="#3B3651" strokeWidth="4" /><path d="M-16 0 H16" stroke="#fff" strokeWidth="6" /></g>
        <g ref={magEl} style={{ display: 'none' }}>
          <path d="M-20 -6 V8 Q-20 26 0 26 Q20 26 20 8 V-6 H8 V8 Q8 14 0 14 Q-8 14 -8 8 V-6Z" fill="#F47C7C" stroke="#3B3651" strokeWidth="4" strokeLinejoin="round" />
          <rect x="-20" y="-6" width="12" height="9" fill="#E3E7EF" stroke="#3B3651" strokeWidth="3" /><rect x="8" y="-6" width="12" height="9" fill="#E3E7EF" stroke="#3B3651" strokeWidth="3" />
        </g>
        <g ref={exEl} style={{ display: 'none' }}><g className={css.bang}><circle r="30" fill="#FFE27A" stroke="#3B3651" strokeWidth="4" /><text y="14" textAnchor="middle" fontSize="44" fontFamily="Jua, sans-serif" fill="#3B3651">!</text></g></g>
        {/* 모래밭: 아이 · 낚싯대 · 양동이 */}
        <g transform="translate(60 250) scale(.9)"><StickerArt id="fam-hyeong" ctx={ctx} /></g>
        <g key={yank} className={yank ? css.rodYank : undefined} style={{ transformOrigin: '200px 360px' }}>
          <path d={`M200 360 Q320 250 ${ROD_TIP.x} ${ROD_TIP.y}`} fill="none" stroke="#A8744A" strokeWidth="12" strokeLinecap="round" />
          <circle cx="232" cy="330" r="18" fill="#C9CEDA" stroke="#3B3651" strokeWidth="4" />
        </g>
        <g transform={`translate(${BUCKET.x} ${BUCKET.y + 6})`}>
          {caught.current.slice(-3).map((f, i) => <g key={f.uid} transform={`translate(${(i - 1) * 34} ${-50 - i * 4}) rotate(${(i - 1) * 25}) scale(.32)`}><ToyFish sp={f.sp} color={f.color} /></g>)}
          <path d="M-70 -40 L-56 60 Q0 74 56 60 L70 -40Z" fill="#6BB3F0" stroke="#3B3651" strokeWidth="5" strokeLinejoin="round" />
          <ellipse cy="-40" rx="70" ry="16" fill="#4A90D0" stroke="#3B3651" strokeWidth="5" />
          <path d="M-66 -40 Q0 -120 66 -40" fill="none" stroke="#3B3651" strokeWidth="5" />
          <g transform="translate(0 18)">{Array.from({ length: R.perRound }, (_, i) => <circle key={i} cx={(i - (R.perRound - 1) / 2) * 22} r="8" fill={i < caughtN ? '#FFE27A' : '#fff'} stroke="#3B3651" strokeWidth="3" />)}</g>
        </g>
      </svg>

      {/* 든든이 말풍선 (부탁) */}
      {bubble && (
        <Tap className={css.bubble} aria-label="부탁 다시 듣기" onTap={() => { if (!isStrictAudio()) stopVoice(); void V('fs_mission', bubble, bubble) }}>
          <Dundeuni face="cheer" className={css.bubbleDun} /><span>{bubble}</span>
        </Tap>
      )}
      {/* 휙! 버튼 (늘 같은 자리, 오른쪽 아래) / 왕물고기 릴 */}
      {reel != null ? (
        <Tap className={css.yankBtn + ' ' + css.reelBtn} aria-label="릴 감기" onTap={reelTap}>
          <span className={css.reelIcon} style={{ transform: `rotate(${reel * 120}deg)` }}>⚙️</span>
          <span className={css.dots}>{[0, 1, 2].map((i) => <i key={i} className={i < reel ? css.on : ''} />)}</span>
        </Tap>
      ) : !R.tapFish && (
        <Tap className={css.yankBtn + (biting ? ' ' + css.ready : '')} aria-label="휙 낚아채기" onTap={doYank}>휙!</Tap>
      )}
      {/* 쓰레기통 */}
      {bin && (
        <div className={css.binLayer}>
          <div className={css.binCard}>
            <svg viewBox="-60 -90 120 170" className={css.trashBig}><TrashArt id={bin.id} /></svg>
            <div className={css.bins}>
              {(R.bins3 ? DATA.bins : [{ id: bin.bin, name: '쓰레기통', color: '#9AD3B5' }]).map((b) => (
                <Tap key={b.id} className={css.bin} style={{ background: b.color }} aria-label={b.name} onTap={() => putTrash(b.id)}>
                  <svg viewBox="-50 -60 100 120"><path d="M-36 -30 L-28 50 H28 L36 -30Z" fill="#fff" opacity=".85" stroke="#3B3651" strokeWidth="4" /><rect x="-42" y="-44" width="84" height="14" rx="6" fill="#fff" stroke="#3B3651" strokeWidth="4" />
                    {b.id === 'can' && <rect x="-12" y="-14" width="24" height="40" rx="4" fill="#F47C7C" stroke="#3B3651" strokeWidth="3" />}
                    {b.id === 'plastic' && <path d="M-6 -20 H6 V-12 Q14 -6 14 4 V30 H-14 V4 Q-14 -6 -6 -12Z" fill="#CFEBFF" stroke="#3B3651" strokeWidth="3" />}
                    {b.id === 'vinyl' && <path d="M-18 -8 Q-16 30 0 32 Q16 30 18 -8 Q8 -4 0 -8 Q-8 -4 -18 -8Z" fill="#F4F6FA" stroke="#3B3651" strokeWidth="3" />}
                  </svg>
                  <span>{b.name}</span>
                </Tap>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
