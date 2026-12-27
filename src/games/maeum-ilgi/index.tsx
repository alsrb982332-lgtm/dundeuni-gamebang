import { useEffect, useRef, useState } from 'react'
import { learnState } from '../../shared/learn/engine'
import { wordOf as hangulWord } from '../hangul-town/data'
import type { GameProps } from '../registry'
import { Tap } from '../../shared/Tap'
import { isSpeaking, registerLines, say, sayText, stopVoice } from '../../shared/useVoice'
import { sfx, unlockAudio } from '../../shared/sfx'
import { celebrate } from '../../shared/fx'
import { useAlive } from '../../shared/useAlive'
import { nameOf, useSettings } from '../../shared/settings'
import { todayKey } from '../../shared/storage'
import { noteUse } from '../../parent/usage'
import {
  ATTN, BRIDGE, COMFORT, fetchWeather, freshWx, HELP, MOODS, MOODS_FOR, NIGHT, pickFresh, planGreeting, planQuestions, QUIET, REACT, REACT_MOOD,
  show, STICKER, STREAK7, THANKS, voice, WX_TOMORROW, type Attn, type Line, type MoodId,
} from './logic'
import { isBabyRoom } from '../../shared/room'
import { Pic } from '../../shared/art/Pic'
import { shuffle } from '../../shared/storage'
import { BABY_MOODS, BABY_QS, BT } from './baby'
import { kidConfig } from '../../shared/kidConfig'
import { setQuiet } from '../../shared/audioBus'
import { holdPresence } from '../../shared/presence'
import { clipsOf, deleteClip, ilgiStore, kid, markUsed, maxSec, patchDay, saveClip, saveThumb, streak, thumbOf, today, type Clip, type DayRec } from './store'
import { useMirror, VOICE_RMS } from './useMirror'
import type { Rest } from '../../shared/actor/engine'
import { Maeumi, type Pose } from './Maeumi'
import VOICE from './voice.json'
import css from './ilgi.module.css'

/* 🦖 마음일기 — 18차-C (2026-12-11, 부모 의뢰서 「마음일기」 v6 를 게임방 안 놀이로)
   아기 공룡 마음이와 잠자리 대화: 인사(요일·날씨) → 기분 카드 → (주의 환기 놀이 → 질문 → 요술 거울 자동 녹화) → 스티커 → 잘 자
   - 녹화 버튼·REC 표시 없음: 질문이 끝나면 저절로 녹화, 말한 뒤 2.5초 조용하면 / 최대 시간(동생 10초·형 15초) / 마음이를 누르면 끝
   - 아무 말도 안 한 클립은 저장하지 않음. 영상은 이 태블릿에만 (부모 설정에서 내려받기·정리)
   - 웹앱이라 다른 앱 위로 뜨거나 화면을 잠그지는 못함 → 게임방을 쓰는 중이면 취침 시각에 마음이가 알려 줌 (BedtimeWatch) */
registerLines(VOICE, '마음일기')

type Screen = { s: 'home' } | { s: 'talk' } | { s: 'sleep' } | { s: 'cal' } | { s: 'day'; day: string }

export default function MaeumIlgi(_: GameProps) {
  const [sc, setSc] = useState<Screen>({ s: 'home' })
  const go = (n: Screen) => { stopVoice(); setSc(n) }
  /* 날씨 (6시간 지났으면 새로) */
  useEffect(() => {
    const r = ilgiStore.get()
    if (r.cfg.place && (!r.wx || Date.now() - r.wx.at > 6 * 3600 * 1000 || r.wx.place !== r.cfg.place)) void fetchWeather(r.cfg.place).then((w) => { if (w) ilgiStore.patch({ wx: w }) })
  }, [])
  return (
    <div className={css.root + (sc.s === 'talk' || sc.s === 'sleep' ? ' ' + css.nightBg : '')}>
      {sc.s === 'home' && <Home onTalk={() => { unlockAudio(); noteUse('maeum-ilgi', 'talk', '마음이랑 이야기'); go({ s: 'talk' }) }} onCal={() => go({ s: 'cal' })} />}
      {sc.s === 'talk' && <Talk onDone={() => go({ s: 'sleep' })} />}
      {sc.s === 'sleep' && <Sleep onCal={() => go({ s: 'cal' })} />}
      {sc.s === 'cal' && <Calendar onDay={(day) => go({ s: 'day', day })} onBack={() => go({ s: 'home' })} />}
      {sc.s === 'day' && <DayView day={sc.day} onBack={() => go({ s: 'cal' })} />}
    </div>
  )
}

/* ---------- 첫 화면 ---------- */
function Home({ onTalk, onCal }: { onTalk: () => void; onCal: () => void }) {
  const rec = ilgiStore.use()
  const done = !!rec.days[today()]?.sticker
  useEffect(() => { const t = setTimeout(() => void say(done ? 'mi_home_done' : 'mi_home'), 300); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  if (isBabyRoom()) return (
    <div className={css.home + ' ' + css.bHome}>
      <h1 className={css.title}>마음일기</h1>
      <Maeumi pose="idle" tap className={css.homeDino} />
      <div className={css.bRow}>
        <Tap className={css.bBtn} aria-label="마음이랑 이야기하기" onTap={() => { sfx.pop(); onTalk() }}><Pic e="🎤" className={css.bIcon} /></Tap>
        <Tap className={css.bBtn} aria-label="마음 달력" onTap={() => { sfx.pop(); onCal() }}><Pic e="📅" className={css.bIcon} />{done && <Pic e="⭐" className={css.bStar} />}</Tap>
      </div>
    </div>
  )
  return (
    <div className={css.home}>
      <h1 className={css.title}>🌙 마음일기</h1>
      <Maeumi pose="idle" tap className={css.homeDino} />
      <Tap className={css.bigBtn} onTap={() => { sfx.pop(); onTalk() }}>🦖 {done ? '마음이랑 또 이야기하기' : '마음이랑 이야기하기'}</Tap>
      <Tap className={css.midBtn} onTap={() => { sfx.pop(); onCal() }}>📅 마음 달력</Tap>
      {done && <p className={css.note}>⭐ 오늘 이야기 스티커를 받았어요</p>}
    </div>
  )
}

/* ---------- 대화 ---------- */
type Phase = 'hello' | 'mood' | 'attn' | 'ask' | 'count' | 'rec' | 'preview' | 'react' | 'bye'
function Talk({ onDone }: { onDone: () => void }) {
  const s = useSettings()
  const name = nameOf(s, kid())
  const rec0 = useRef(ilgiStore.get()).current
  const [feel, setFeel] = useState<Rest | undefined>()
  const mirror = useMirror(rec0.cfg.video)
  const alive = useAlive()
  const [pose, setPose] = useState<Pose>('idle')
  const [bubble, setBubble] = useState('')
  const [phase, setPhase] = useState<Phase>('hello')
  const [attn, setAttn] = useState<Attn['act'] | ''>('')
  const [lvl, setLvl] = useState(0)
  const [sticker, setSticker] = useState(false)
  /* 23차 (형 방 요청 13): 단계별 녹화 — 셋·둘·하나 / 빨간 불 / 다 말했어 / 다시 찍을래 */
  const strictRec = kidConfig().diary.strict
  const baby = isBabyRoom() /* 17차 D-7: 인사 → 기분 2장 → 질문 하나 → 끝. 말을 안 해도 손 흔들고 끝 */
  const [count, setCount] = useState(0)
  const [recOn, setRecOn] = useState(false)
  const [doneOk, setDoneOk] = useState(false)
  const [cheer, setCheer] = useState(false)
  const [preview, setPreview] = useState('')
  const doneTap = useRef(false)
  const curQ = useRef('')
  const waiter = useRef<((v: string) => void) | null>(null)
  const wait = () => new Promise<string>((r) => { waiter.current = r })
  const poke = (v: string) => { const f = waiter.current; waiter.current = null; f?.(v) }
  const mirrorRef = useRef(mirror); mirrorRef.current = mirror

  const talk = async (t: string, p: Pose = 'talk') => {
    if (!alive()) return
    setBubble(show(t, name)); setPose(p)
    await sayText(voice(t))
    if (alive()) setPose('idle')
  }

  useEffect(() => {
    let gone = false
    const sleepMs = (ms: number) => new Promise((r) => setTimeout(r, ms))
    /* 녹화 중에 나가면(집 버튼·앱 닫힘) 그때까지 찍은 것 저장 */
    mirrorRef.current.lost.current = (r) => {
      const id = 'c' + Date.now().toString(36), d = today()
      void saveClip({ id, day: d, q: curQ.current, blob: r.blob, ms: r.ms, at: Date.now(), mime: r.mime }).then(() => {
        const cur = ilgiStore.get().days[d]
        patchDay(d, { clips: [...(cur?.clips ?? []), id], qs: [...(cur?.qs ?? []), { id: 'cut', t: curQ.current, clip: id }] })
      }).catch(() => undefined)
    }
    /** 23차: 질문 하나 녹화 — 단계를 하나씩 확실히 끝내고 넘어감 (숫자는 kidConfig().diary) */
    const recStrict = async (q: { t: string }, day: string, thumb: { done: boolean }): Promise<{ clipId?: string; started: boolean } | null> => {
      const D = kidConfig().diary
      const M = () => mirrorRef.current
      setPhase('count')
      await M().ready() /* ① 카메라·마이크 준비 (미리보기가 보임) */
      for (let retake = 0; ; retake++) {
        /* ② 질문 목소리가 실제로 끝남 → ③ 0.3초 → 셋, 둘, 하나 */
        while (isSpeaking()) { if (gone) return null; await sleepMs(50) }
        await sleepMs(D.preMs); if (gone) return null
        setPhase('count'); setPose('talk')
        for (const [n, t] of [[3, '셋!'], [2, '둘!'], [1, '하나!']] as const) { setCount(n); await sayText(t); if (gone) return null }
        while (isSpeaking()) { if (gone) return null; await sleepMs(30) }
        setCount(0); setPose('listen')
        /* ④ 앱 소리를 모두 끄고 녹화 → 「실제로 시작됨」 신호 뒤에 빨간 불 */
        curQ.current = q.t
        setQuiet(true); holdPresence('diary', true)
        const ok = M().canRecord() ? await M().startAsync() : false
        if (gone) { setQuiet(false); holdPresence('diary', false); return null }
        doneTap.current = false
        setPhase('rec'); setRecOn(ok); setDoneOk(false)
        const t0 = performance.now()
        let voiced = 0, started = false, last = 0, lastCheer = 0
        /* ⑤ 다 말했어(2초 뒤부터) · 말한 뒤 4초 조용 · 60초 */
        while (!gone) {
          await sleepMs(100)
          const now = performance.now() - t0
          if (now >= D.doneAfterMs) setDoneOk(true)
          const l = M().level()
          setLvl(l)
          if (l > VOICE_RMS) { voiced += 100; last = now; if (voiced >= 300) started = true }
          if (!thumb.done && started && M().state === 'video') { thumb.done = true; void M().snapshot().then((b) => b && saveThumb(day, b)) }
          if (doneTap.current && now >= D.doneAfterMs) break
          if (started && now - last > D.silenceMs) break
          if (now > D.maxSec * 1000) break
          if (document.hidden) break /* 전화·화면 꺼짐 → 지금까지 저장 */
          if (!started && now - lastCheer >= D.cheerMs) {
            /* 아직 말을 안 했으면 끊지 않고 손짓으로 응원 (소리 없음) */
            lastCheer = now; setCheer(true); setPose('clap')
            setTimeout(() => { if (alive()) { setCheer(false); setPose('listen') } }, 2200)
          }
        }
        setLvl(0); setDoneOk(false)
        /* ⑥ 0.5초 여유 → 녹화 종료 → 저장 완료 */
        if (!gone) await sleepMs(D.tailMs)
        if (gone) return null /* 나가면 lost 가 저장 */
        const res = ok ? await M().stop() : null
        setRecOn(false); setQuiet(false); holdPresence('diary', false); setCheer(false)
        if (gone) return null
        let clipId: string | undefined
        if (res && res.blob.size > 0 && started) {
          clipId = 'c' + Date.now().toString(36)
          await saveClip({ id: clipId, day, q: q.t, blob: res.blob, ms: res.ms, at: Date.now(), mime: res.mime }).catch(() => { clipId = undefined })
        }
        /* 찍은 것 미리 보기: 다시 찍을래 / 좋아! */
        if (clipId && res && retake < D.retakes && !document.hidden) {
          setPhase('preview')
          await talk(baby ? BT.see : '잘 나왔는지 볼까?', 'talk')
          if (gone) return null
          const url = URL.createObjectURL(res.blob)
          setPreview(url)
          const pick = await (baby ? Promise.race([wait(), sleepMs(Math.min(20000, res.ms) + 6000).then(() => 'ok')]) : wait())
          setPreview(''); URL.revokeObjectURL(url)
          if (gone) return null
          if (pick === 'again') { await deleteClip(clipId).catch(() => undefined); await talk(baby ? BT.redo : '좋아! 다시 해 보자!', 'clap'); continue }
        }
        return { clipId, started }
      }
    }
    void (async () => {
      const day = today()
      const used = { ...ilgiStore.get().used }
      const usedIds: string[] = []
      const take = <T extends { id: string }>(list: T[]) => { const x = pickFresh(list, used, day); used[x.id] = day; usedIds.push(x.id); return x }
      for (let i = 0; i < 40 && mirrorRef.current.state === 'ask'; i++) await sleepMs(100)
      const wx = freshWx(ilgiStore.get().wx)
      const year = new Date().getFullYear()
      const firstSnow = wx?.today === 'snow' && ilgiStore.get().snowYear !== year
      /* 인사 */
      setPose('hide'); await sleepMs(500); if (gone) return
      sfx.boing()
      const greet = baby ? [{ id: 'baby-hi', t: BT.hi }] : planGreeting({ kid: kid(), first: !rec0.met, date: new Date(), wx: wx?.today ?? null, firstSnow, used, today: day })
      for (const l of greet) { if (gone) return; usedIds.push(l.id); await talk(l.t, rec0.met ? 'talk' : l.id === 'in1s' ? 'wow' : 'talk') }
      ilgiStore.patch({ met: true, ...(firstSnow ? { snowYear: year } : {}) })
      /* 기분 카드 */
      setPhase('mood')
      const moodP = wait() /* 23차: 묻는 말이 끝나기 전에 눌러도 받음 */
      await talk(baby ? BT.mood : '오늘 하루 기분이 어땠어? 골라 줄래?')
      const mood = (await moodP) as MoodId
      if (gone) return
      const m = MOODS.find((x) => x.id === mood)!
      patchDay(day, { mood })
      setFeel(FEEL[mood])
      await talk(baby ? (mood === 'sad' ? BT.sad : BT.happy) : m.say, SAD_POSE(mood))
      /* 질문들 */
      const qs = baby ? shuffle(BABY_QS).slice(0, 1) : planQuestions(kid(), mood, used, day, wx?.today ?? null, Math.random, learnedMim())
      const thumb = { done: !!(await thumbOf(day)) }
      for (let qi = 0; qi < qs.length; qi++) {
        if (gone) return
        const q = qs[qi]
        usedIds.push(q.id)
        setFeel(undefined)
        if (!baby) {
        /* 주의 환기 놀이 (몸으로 하는 건 동생 먼저) */
        setPhase('attn')
        const pool = kid() === 'dong' ? ATTN.filter((a) => a.body) : ATTN
        const a = take(pool)
        setAttn(a.act)
        const attnText = a.t[Math.floor(Math.random() * a.t.length)]
        const talking = talk(attnText, a.act === 'clap' ? 'clap' : a.act === 'hide' ? 'hide' : a.act === 'wow' ? 'wow' : 'talk')
        if (a.act === 'clap') { for (let k = 0; k < 3; k++) { await sleepMs(700); celebrate('stars', { big: false }) } }
        await talking
        /* 반응(소리·누르기)을 기다리거나 8초 */
        await Promise.race([wait(), sleepMs(8000), (async () => { let n = 0; for (let k = 0; k < 80; k++) { await sleepMs(100); if (!isSpeaking() && mirrorRef.current.level() > VOICE_RMS) { if (++n >= 3) return } else n = 0 } })()])
        waiter.current = null
        setAttn('')
        }
        if (gone) return
        /* 질문 */
        setPhase('ask')
        if (!baby && (qi === 0 || Math.random() < 0.4)) await talk(take(BRIDGE).t)
        await talk(q.t)
        if (gone) return
        /* 녹화 (요술 거울) */
        let clipId: string | undefined, started = false
        if (strictRec) {
          const r = await recStrict(q, day, thumb)
          if (gone || !r) return
          clipId = r.clipId; started = r.started
        } else { /* 동생 방: 예전 녹화 그대로 */
          setPhase('rec'); setPose('listen')
          const M = mirrorRef.current
          const recording = M.start()
          const t0 = performance.now()
          let voiced = 0, last = 0, helped = false, stopped = false
          const tapStop = wait().then(() => { stopped = true })
          void tapStop
          while (!stopped && !gone) {
            await sleepMs(100)
            const now = performance.now() - t0
            const speakingNow = isSpeaking()
            const l = speakingNow ? 0 : M.level()
            setLvl(l)
            if (l > VOICE_RMS) { voiced += 100; last = now; if (voiced >= 300) started = true }
            if (!thumb.done && started && M.state === 'video') { thumb.done = true; void M.snapshot().then((b) => b && saveThumb(day, b)) }
            if (started && now - last > 2500 && !speakingNow) break
            if (now > maxSec() * 1000) break
            if (!started && !helped && now > 4000) { helped = true; void talk(take(HELP).t, 'listen').then(() => setPose('listen')) }
            if (!started && helped && now > 4000 + 7000) break
        }
        waiter.current = null
        setLvl(0)
        const res = recording ? await M.stop() : null
        if (gone) return
        if (res && started && res.blob.size > 0) {
          clipId = 'c' + Date.now().toString(36)
          await saveClip({ id: clipId, day, q: q.t, blob: res.blob, ms: res.ms, at: Date.now(), mime: res.mime }).catch(() => { clipId = undefined })
        }
        }
        const cur = ilgiStore.get().days[day]
        patchDay(day, { qs: [...(cur?.qs ?? []), { id: q.id, t: q.t, clip: clipId }], clips: clipId ? [...(cur?.clips ?? []), clipId] : cur?.clips ?? [] })
        /* 반응 */
        setPhase('react')
        if (baby) { await talk(started ? BT.react : BT.quiet, started ? 'clap' : 'hide') }
        else if (q.cat === 'dislike') await talk(COMFORT.t, 'clap')
        else if (!started) await talk(QUIET.t)
        else if (q.cat === 'mood' && REACT_MOOD[mood]) await talk(take(REACT_MOOD[mood]!).t, 'clap')
        else await talk(take(REACT).t, 'clap')
      }
      if (gone) return
      /* 마무리 */
      setPhase('bye')
      markUsed(usedIds)
      if (!baby) await talk(take(THANKS).t)
      patchDay(day, { sticker: true })
      setSticker(true); celebrate('confetti', { big: true, sound: 'clap' })
      await talk(baby ? BT.sticker : STICKER.t, 'clap')
      if (baby) { await talk(BT.night, 'talk'); setPose('sleep'); await sleepMs(1500); if (!gone) onDone(); return }
      const st = streak(ilgiStore.get().days)
      if (st > 0 && st % 7 === 0) await talk(STREAK7.t, 'clap')
      const tw = wx?.tomorrow ? WX_TOMORROW[wx.tomorrow] : undefined
      const night = take(NIGHT)
      if (tw) await talk(take(tw).t)
      await talk(night.t, 'talk')
      setPose('sleep'); await sleepMs(1500)
      if (!gone) onDone()
    })()
    return () => { gone = true; stopVoice(); setQuiet(false); holdPresence('diary', false) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const moods = MOODS.filter((m) => (baby ? BABY_MOODS : MOODS_FOR[kid()]).includes(m.id))
  return (
    <div className={css.talk}>
      <div className={css.stars} aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 40}%`, animationDelay: `${-i * 0.4}s` }} />)}</div>
      {/* 요술 거울 */}
      <Tap className={css.mirror + (attn ? ' ' + css.mirrorShine : '') + (phase === 'rec' ? ' ' + css.mirrorRec : '') + (recOn ? ' ' + css.mirrorOn : '')} aria-label="요술 거울" onTap={() => { if (phase === 'attn' || (phase === 'rec' && !strictRec)) poke('tap') }}>
        {mirror.state === 'video' ? <video ref={mirror.attach} className={css.mirrorVid} muted playsInline autoPlay /> : <span className={css.mirrorEmpty}>✨</span>}
        {attn === 'star' && <span className={css.starDrop} aria-hidden="true">⭐</span>}
        {strictRec && (phase === 'count' || phase === 'rec') && mirror.state === 'video' && <span className={css.faceFrame} aria-hidden="true" />}
        {count > 0 && <span key={count} className={css.countNum} aria-hidden="true">{count}</span>}
      </Tap>
      {strictRec && phase === 'rec' && (
        <div className={css.recPanel}>
          <span className={css.recTag + (recOn ? ' ' + css.recTagOn : '')}><i aria-hidden="true" />{recOn ? '지금 말해요' : '마음이가 듣고 있어요'}</span>
          <span className={css.meter} aria-hidden="true"><b style={{ transform: `scaleX(${Math.min(1, lvl * 8)})` }} /></span>
        </div>
      )}
      {cheer && <span className={css.cheerHand} aria-hidden="true">👋</span>}
      {/* 마음이 */}
      <Tap className={css.dinoBox} aria-label="마음이" onTap={() => { if (phase === 'rec' || phase === 'attn') poke('tap'); else sfx.pop() }}>
        <Maeumi pose={pose} level={lvl} feel={feel} className={css.dino + (attn === 'hide' ? ' ' + css.peek : '')} />
      </Tap>
      {phase === 'rec' && !strictRec && <div className={css.listenDots} aria-label="마음이가 듣고 있어요"><i /><i /><i /></div>}
      {bubble && phase !== 'mood' && phase !== 'rec' && phase !== 'preview' && <div className={css.bubble}>{bubble}</div>}
      {strictRec && phase === 'rec' && (
        <div className={css.recBottom}>
          <p className={css.recQ}>{bubble}</p>
          <Tap className={css.doneBtn} disabled={!doneOk} aria-label="다 말했어" onTap={() => { doneTap.current = true }}>{baby ? <Pic e="✅" className={css.bIcon} /> : '✅ 다 말했어'}</Tap>
        </div>
      )}
      {phase === 'preview' && (
        <div className={css.previewBox}>
          {preview ? <video key={preview} src={preview} className={css.previewVid + (mirror.state === 'video' ? '' : ' ' + css.audioOnly)} autoPlay playsInline /> : <div className={css.previewVid} />}
          <div className={css.previewBtns}>
            <Tap className={css.midBtn} disabled={!preview} onTap={() => { stopVoice(); poke('again') }} aria-label="다시 찍을래">{baby ? <Pic e="🔄" className={css.bIcon} /> : '🔄 다시 찍을래'}</Tap>
            <Tap className={css.bigBtn} disabled={!preview} onTap={() => { stopVoice(); poke('ok') }} aria-label="좋아">{baby ? <Pic e="👍" className={css.bIcon} /> : '👍 좋아!'}</Tap>
          </div>
        </div>
      )}
      {phase === 'mood' && (
        <div className={css.moods + (moods.length > 4 ? ' ' + css.moods6 : '')}>
          {moods.map((m) => (
            <Tap key={m.id} className={css.mood} aria-label={m.ko} onTap={() => { sfx.pop(); void sayText(m.ko + '!'); poke(m.id) }}>
              <span aria-hidden="true">{m.e}</span><b>{m.ko}</b>
            </Tap>
          ))}
        </div>
      )}
      {sticker && <div className={css.sticker} aria-hidden="true">⭐</div>}
    </div>
  )
}
/** 고른 마음을 마음이가 따라 함 */
const FEEL: Partial<Record<MoodId, Rest>> = { happy: 'smile', excited: 'smile', sad: 'cry' }
const SAD_POSE = (m: MoodId): Pose => (m === 'happy' || m === 'excited' ? 'clap' : 'listen')

/* ---------- 잠자는 화면 ---------- */
function Sleep({ onCal }: { onCal: () => void }) {
  return (
    <div className={css.sleep}>
      <div className={css.stars} aria-hidden="true">{Array.from({ length: 20 }, (_, i) => <i key={i} style={{ left: `${(i * 29) % 100}%`, top: `${(i * 17) % 60}%`, animationDelay: `${-i * 0.3}s` }} />)}</div>
      <span className={css.moon} aria-hidden="true">🌙</span>
      <Maeumi pose="sleep" tap className={css.sleepDino} />
      <p className={css.sleepText}>잘 자요 · 내일 또 만나요</p>
      <Tap className={css.midBtn} onTap={() => { sfx.pop(); onCal() }}>📅 마음 달력</Tap>
    </div>
  )
}

/* ---------- 마음 달력 ---------- */
const moodE = (m?: MoodId) => MOODS.find((x) => x.id === m)?.e
function Calendar({ onDay, onBack }: { onDay: (d: string) => void; onBack: () => void }) {
  const rec = ilgiStore.use()
  const [ym, setYm] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() } })
  const [thumbs, setThumbs] = useState<Record<string, string>>({})
  const first = new Date(ym.y, ym.m, 1), days = new Date(ym.y, ym.m + 1, 0).getDate()
  const keys = Array.from({ length: days }, (_, i) => todayKey(new Date(ym.y, ym.m, i + 1)))
  useEffect(() => { const t = setTimeout(() => void say('mi_cal'), 300); return () => clearTimeout(t) }, [])
  useEffect(() => {
    let gone = false
    const urls: string[] = []
    void (async () => {
      const out: Record<string, string> = {}
      for (const k of keys) if (rec.days[k]) { const b = await thumbOf(k); if (b) { const u = URL.createObjectURL(b); urls.push(u); out[k] = u } }
      if (!gone) setThumbs(out)
    })()
    return () => { gone = true; urls.forEach((u) => URL.revokeObjectURL(u)) }
  }, [ym.y, ym.m]) // eslint-disable-line react-hooks/exhaustive-deps
  const count: Partial<Record<MoodId, number>> = {}
  for (const k of keys) { const m = rec.days[k]?.mood; if (m) count[m] = (count[m] ?? 0) + 1 }
  const move = (d: number) => { sfx.pop(); setYm(({ y, m }) => { const n = new Date(y, m + d, 1); return { y: n.getFullYear(), m: n.getMonth() } }) }
  return (
    <div className={css.cal}>
      <div className={css.calHead}>
        <Tap className={css.round} aria-label="지난달" onTap={() => move(-1)}>◀</Tap>
        <h2>{ym.y}년 {ym.m + 1}월</h2>
        <Tap className={css.round} aria-label="다음 달" onTap={() => move(1)}>▶</Tap>
      </div>
      <div className={css.sum}>{MOODS.filter((m) => count[m.id]).map((m) => <span key={m.id}>{m.e} <b>{count[m.id]}</b>일</span>)}</div>
      <div className={css.week}>{['일', '월', '화', '수', '목', '금', '토'].map((w) => <b key={w}>{w}</b>)}</div>
      <div className={css.grid}>
        {Array.from({ length: first.getDay() }, (_, i) => <span key={'e' + i} />)}
        {keys.map((k, i) => {
          const d: DayRec | undefined = rec.days[k]
          return (
            <Tap key={k} className={css.cell + (d ? ' ' + css.cellOn : '') + (k === today() ? ' ' + css.cellToday : '')} aria-label={`${i + 1}일`} disabled={!d} onTap={() => { sfx.pop(); onDay(k) }}>
              <small>{i + 1}</small>
              {thumbs[k] && <img src={thumbs[k]} alt="" className={css.thumb} />}
              {d?.mood && <span className={css.cellMood}>{moodE(d.mood)}</span>}
              {d?.sticker && <span className={css.cellStar}>⭐</span>}
            </Tap>
          )
        })}
      </div>
      <Tap className={css.midBtn} onTap={() => { sfx.pop(); onBack() }}>🦖 마음이한테 가기</Tap>
    </div>
  )
}

/* ---------- 날짜 보기 (질문 → 대답 영상 이어 보기) ---------- */
function DayView({ day, onBack }: { day: string; onBack: () => void }) {
  const rec = ilgiStore.use()
  const d = rec.days[day]
  const [clips, setClips] = useState<Clip[]>([])
  const [i, setI] = useState(-1)
  const [url, setUrl] = useState('')
  const alive = useAlive()
  useEffect(() => { void clipsOf(day).then(setClips) }, [day])
  const play = async (k: number) => {
    const c = clips[k]
    if (!c) { setI(-1); setUrl(''); return }
    setI(k)
    setUrl('')
    await sayText(c.q)
    if (!alive()) return
    setUrl(URL.createObjectURL(c.blob))
  }
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  const [y, m, dd] = day.split('-')
  return (
    <div className={css.dayView}>
      <h2 className={css.title}>{+m}월 {+dd}일 {moodE(d?.mood) ?? ''}</h2>
      <div className={css.player}>
        {url ? <video key={url} src={url} className={css.playVid + (clips[i]?.mime.startsWith('audio') ? ' ' + css.audioOnly : '')} autoPlay playsInline onEnded={() => void play(i + 1)} />
          : <Maeumi pose={i >= 0 ? 'talk' : 'idle'} className={css.dayDino} />}
        {i >= 0 && clips[i] && <div className={css.qCap}>🦖 {clips[i].q}</div>}
      </div>
      {clips.length > 0
        ? <Tap className={css.bigBtn} onTap={() => { sfx.pop(); void play(0) }}>▶ 이어 보기</Tap>
        : <p className={css.note}>{d?.qs?.length ? '이날은 영상 없이 이야기만 했어요' : '이날 기록이 없어요'}</p>}
      <ul className={css.qList}>{(d?.qs ?? []).map((q, k) => <li key={k}>{q.clip ? '🎥' : '💬'} {q.t}</li>)}</ul>
      <Tap className={css.midBtn} onTap={() => { sfx.pop(); onBack() }}>📅 달력으로</Tap>
      <span hidden>{y}</span>
    </div>
  )
}
export type { Line }

/** 13차 E: 최근에 배운 흉내 말 (한글 마을 표현말 놀이터 기록) */
function learnedMim(): string | undefined {
  const its = Object.entries(learnState.get().items).filter(([, it]) => it.skill === 'ko.onomat').sort((a, b) => (a[1].last < b[1].last ? 1 : -1))
  return its.map(([k]) => hangulWord(k.split(':').pop()!)?.mim).find(Boolean)
}
