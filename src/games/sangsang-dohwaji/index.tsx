import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { GameProps } from '../registry'
import { isBabyRoom } from '../../shared/room'
import { BabyDraw } from './BabyDraw'
import { Tap } from '../../shared/Tap'
import { useClay } from '../../shared/art/clay'
import { WaitDun } from '../../shared/actor/Live'
import { Dundeuni } from '../../shared/Dundeuni'
import { josa, registerLines, say, sayPieces, stopVoice } from '../../shared/useVoice'
import { sfx, unlockAudio } from '../../shared/sfx'
import { celebrate } from '../../shared/fx'
import { useProfile } from '../../shared/useProfile'
import { useSettings } from '../../shared/settings'
import { sleep, todayKey } from '../../shared/storage'
import { useAlive } from '../../shared/useAlive'
import { monsterInfo } from '../monster-maker/logic'
import { sharedMonsters } from '../monster-maker/progress'
import { bring, canvasMonsters, labStore, moveOldDex, sentName } from '../monster-lab/store'
import { countWord, isNew, makeQuiz, MON_K, newScene, W, PROJECTS, rules, stickerById, storyOf, type Mode, type Project, type Quiz, type Scene, type World } from './logic'
import { SceneView } from './Canvas'
import { Decorate } from './Decorate'
import { TellStory } from './TellStory'
import { canTell } from './tell'
import { WorldPicker } from './WorldPicker'
import { afterToday, dohwajiStore, drawnToday, finishedDrawing, finishedProject, foundSpecial, galleryOf, kidKey, levelFor, savePicture, type Picture } from './progress'
import { countAloud } from '../../shared/numerals'
import { fishingStore, seenFish } from './fishing/progress'
import css from './dohwaji.module.css'
import VOICE from './data/voice.json'

/* 🎨 상상도화지 — 계절·땅·하늘로 나라를 만들고 스티커·크레용으로 꾸미는 그림판 (따라 쓰기 놀이 안에 들어가는 게임)
   기준: 추가 개발 앱/06_상상도화지_앱제작의뢰서.md (2026-11-30 새로 만듦)
   누가 놀까: 동생 = 동생 모드(땅만 고르기, 서랍 4개·6장, 탭으로만), 형 = 형 모드(레벨), 둘이 같이 = 형 모드 규칙으로 한 도화지 */
registerLines(VOICE, '상상도화지')
/* 앱개선 D: 🎣 풍덩 낚시 놀이 — 처음 들어갈 때만 불러옴 */
const Fishing = lazy(() => import('./fishing/Fishing'))

type Screen =
  | { s: 'start' }
  | { s: 'world'; n: number }
  | { s: 'deco'; n: number; scene: Scene; pid: string; project?: Project; hello?: string; plan?: boolean }
  | { s: 'frame'; n: number; scene: Scene; pid: string; project?: Project }
  | { s: 'gallery' }
  | { s: 'view'; pic: Picture }
  | { s: 'projects' }
  | { s: 'finish' }
  | { s: 'fishing' }

/* 17차 D-6: 동생 방은 아기 도화지 */
export default function Sangsang(p: GameProps) { return isBabyRoom() ? <BabyDraw {...p} /> : <Big {...p} /> }
function Big({ onExit, openGuest }: GameProps) {
  const { who, names: nm, avatars } = useProfile()
  const app = useSettings()
  const st = dohwajiStore.use()
  const fishOn = fishingStore.use().settings.on !== false
  const sentRaw = sharedMonsters.use().list
  const lab = useClay()
  /* 16차: 형 방은 예전에 보낸 괴물도 새 모습으로 */
  /* 21차 1-5: 앨범의 괴물은 모두 저절로 (하트 → 최근 12마리) + 예전에 보낸 괴물 */
  const mine = labStore.use().album
  useMemo(moveOldDex, [])
  const sent = useMemo(() => (lab ? canvasMonsters(12, mine, sentRaw) : sentRaw), [lab, sentRaw, mine])
  const mName = lab ? sentName : (id: string) => monsterInfo(id).name
  const kid = kidKey(who)
  const mode: Mode = who === 'dong' ? 'dong' : 'hyeong'
  const level = mode === 'dong' ? 1 : levelFor(kid)
  const R = rules(mode, level)
  const monsterOn = !app.gamesOff.includes('monster-maker')
  const monsters = monsterOn ? sent : []
  const names = useMemo(() => {
    const m: Record<string, string> = { 형: nm.hyeong, 동생: nm.dong, 'fam-hyeong': nm.hyeong, 'fam-dong': nm.dong }
    for (const s of sent) m['monster:' + s.id] = mName(s.id)
    return m
  }, [nm.hyeong, nm.dong, sent])
  const ctx = useMemo(() => ({ avatars }), [avatars])
  const [screen, setScreen] = useState<Screen>(() => (bring.id && monsterOn ? { s: 'deco', n: Date.now(), scene: { ...newScene({ season: 'spring', land: 'field', sky: 'day' }), stickers: [{ u: 1, id: 'monster', x: W / 2, y: 800, s: 1, f: false, k: MON_K, m: { id: bring.id } }] }, pid: 'p' + Date.now().toString(36), hello: bring.id } : { s: 'start' }))
  useEffect(() => { bring.id = '' }, [])
  const last = mine.at(-1)?.r ?? null
  const toLab = monsterOn && openGuest ? (sc: Scene, pid: string) => {
    if (sc.stickers.length || sc.ink.length) savePicture(kid, { id: pid, at: Date.now(), day: todayKey(), scene: { ...sc, done: Date.now() } }) /* 그리던 그림은 갤러리에 */
    openGuest('monster-maker')
  } : undefined
  const [world, setWorld] = useState<World>({ season: 'spring', land: 'field', sky: 'day' })

  const go = (n: Screen) => { stopVoice(); setScreen(n) }
  const newId = () => 'p' + Date.now().toString(36)

  const startDraw = () => {
    unlockAudio()
    const w: World = { ...world, ...(mode === 'dong' ? { season: 'spring', sky: 'day' } : {}), ...(R.pickSky ? {} : { sky: 'day' }) }
    setWorld(w)
    go({ s: 'world', n: Date.now() })
  }
  const startProject = (p: Project) => {
    const sc = newScene(p.world)
    let u = 1
    sc.stickers = p.preset.map((x) => ({ u: u++, id: x.id, x: x.x, y: x.y, s: 1 as const, f: false, a: true as const }))
    sc.project = p.id
    go({ s: 'deco', n: Date.now(), scene: sc, pid: newId(), project: p })
  }
  const done = (scene: Scene, pid: string, project?: Project) => {
    const ok = savePicture(kid, { id: pid, at: Date.now(), day: todayKey(), scene: { ...scene, done: Date.now() } })
    finishedDrawing(kid, who)
    setTimeout(() => celebrate(), 300)
    go({ s: 'frame', n: Date.now(), scene, pid, project })
    if (!ok) setTimeout(() => void say('dh_full_gallery', { text: '갤러리가 꽉 찼어. 어른한테 정리해 달라고 하자!' }), 9000)
  }

  return (
    <div className={css.root}>
      {screen.s === 'start' && (
        <StartScreen mode={mode} onDraw={startDraw} onProjects={() => { unlockAudio(); go({ s: 'projects' }) }} onGallery={() => { unlockAudio(); go({ s: 'gallery' }) }}
          onFishing={fishOn ? () => { unlockAudio(); go({ s: 'fishing' }) } : undefined}
          onBye={drawnToday() > 0 ? () => go({ s: 'finish' }) : undefined} />
      )}
      {screen.s === 'fishing' && <Suspense fallback={<WaitDun />}><Fishing kid={kid} who={who} mode={mode} ctx={{ ...ctx, season: 'summer' }} onExit={() => go({ s: 'start' })} /></Suspense>}
      {screen.s === 'world' && (
        <div className={css.worldScreen}>
          <WorldPicker value={world} mode={mode} level={level} onPick={setWorld} scene={newScene(world)} ctx={ctx}
            onSpecial={(id) => { const r = foundSpecial(kid, id, who); if (r.explorer) setTimeout(() => { sfx.fanfare(); void say('dh_explorer') }, 4000) }}
            onDone={() => { void say('dh_go'); go({ s: 'deco', n: Date.now(), scene: newScene(world), pid: newId(), plan: true }) }} />
        </div>
      )}
      {screen.s === 'deco' && (
        <Decorate key={screen.n} start={screen.scene} mode={mode} level={level} rules={R} ctx={ctx} names={names}
          monsters={monsters} lastMonster={last} hello={screen.hello} onLab={toLab && ((sc) => toLab(sc, screen.pid))} myFish={fishOn ? seenFish(kid) : []} habitatOn={st.settings.habitat}
          drawersOff={st.settings.drawersOff} off={st.settings.off} project={screen.project} plan={screen.plan}
          onDone={(sc) => done(sc, screen.pid, screen.project)}
          onProjectDone={(p) => finishedProject(kid, p.id, p.badge, who)} />
      )}
      {screen.s === 'frame' && (
        <FrameScreen key={screen.n} scene={screen.scene} ctx={ctx} names={names} mode={mode} quizOn={st.settings.quiz && R.quiz} countOn={R.quizCount} countMax={R.countMax}
          onGallery={() => go({ s: 'gallery' })}
          onTell={(tell) => savePicture(kid, { id: screen.pid, at: Date.now(), day: todayKey(), scene: { ...screen.scene, done: Date.now(), tell } })}
          onContinue={() => go({ s: 'deco', n: Date.now(), scene: screen.scene, pid: screen.pid, project: undefined })}
          onBye={() => go({ s: 'finish' })} />
      )}
      {screen.s === 'gallery' && <Gallery kid={kid} ctx={ctx} names={names} onOpen={(pic) => go({ s: 'view', pic })} onBack={() => go({ s: 'start' })} />}
      {screen.s === 'view' && (
        <ViewPic pic={screen.pic} ctx={ctx} names={names} onBack={() => go({ s: 'gallery' })}
          onContinue={() => go({ s: 'deco', n: Date.now(), scene: screen.pic.scene, pid: screen.pic.id })} />
      )}
      {screen.s === 'projects' && <ProjectPick allowed={R.projects} done={st.kids[kid]?.projects ?? []} onPick={startProject} onBack={() => go({ s: 'start' })} />}
      {screen.s === 'finish' && <Finish kid={kid} ctx={ctx} names={names} onHome={onExit} onStart={() => go({ s: 'start' })} />}
    </div>
  )
}

/* ---------- 시작 고르기 ---------- */
function StartScreen({ mode, onDraw, onProjects, onGallery, onFishing, onBye }: { mode: Mode; onDraw: () => void; onProjects: () => void; onGallery: () => void; onFishing?: () => void; onBye?: () => void }) {
  useEffect(() => { const t = setTimeout(() => void say('dh_hello'), 350); return () => clearTimeout(t) }, [])
  const title = '상상도화지'
  const clay = useClay()
  return (
    <div className={'start ' + css.startScr}>
      <div className="maker">🎨 우리들의 그림판</div>
      <h1 className="title" aria-label={title}>{[...title].map((ch, i) => <span key={i} style={{ ['--i' as string]: i }}>{ch}</span>)}</h1>
      <Tap className={css.easel} aria-label="든든이" onTap={() => { sfx.boing(); void say('dh_hello') }}>
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <path d="M60 196 L84 140 M140 196 L116 140" stroke="#A8744A" strokeWidth="10" strokeLinecap="round" />
          <rect x="24" y="20" width="152" height="124" rx="10" fill="#fff" stroke="#3B3651" strokeWidth="5" />
          <rect x="32" y="28" width="136" height="64" fill="#BFE3FF" /><circle cx="140" cy="50" r="13" fill="#FFCB2F" />
          <path d="M32 104 L70 66 L100 96 L120 80 L168 112 V136 H32Z" fill="#9FD89A" />
          <rect x="52" y="112" width="40" height="16" rx="6" fill="#FF8AB8" stroke="#3B3651" strokeWidth="3" /><circle cx="60" cy="132" r="6" fill="#3B3651" /><circle cx="84" cy="132" r="6" fill="#3B3651" />
        </svg>
      </Tap>
      {clay && <Dundeuni act="point" className={css.easelDun} />}
      <Tap className="big-btn" onTap={onDraw}>🎨 마음대로 그리기</Tap>
      <div className="start-row">
        <Tap className="big-btn soft" onTap={onProjects}>🏗️ 만들기 놀이</Tap>
        <Tap className="big-btn soft" onTap={onGallery}>🖼️ 우리 갤러리</Tap>
        {onFishing && <Tap className="big-btn soft" onTap={onFishing}>🎣 낚시 놀이</Tap>}
        {onBye && <Tap className="big-btn soft" onTap={onBye}>🌙 그만</Tap>}
      </div>
      {mode === 'dong' && <span className="sub" aria-hidden="true" />}
    </div>
  )
}

/* ---------- 다 그렸어! 액자 → 이야기 → (형) 이름 짓기 · 찾기·세기 ---------- */
function FrameScreen({ scene, ctx, names, mode, quizOn, countOn, countMax, onGallery, onTell, onContinue, onBye }: {
  scene: Scene; ctx: { avatars: ReturnType<typeof useProfile>['avatars'] }; names: Record<string, string>; mode: Mode
  quizOn: boolean; countOn: boolean; countMax: number
  onGallery: () => void; onTell: (tell: string[]) => void; onContinue: () => void; onBye: () => void
}) {
  const alive = useAlive()
  const story = useMemo(() => storyOf(scene, names), [scene, names])
  const [line, setLine] = useState(0)
  const [phase, setPhase] = useState<'story' | 'name' | 'quiz' | 'tell' | 'end'>('story')
  const [told, setTold] = useState<string[] | null>(null)
  const [moving, setMoving] = useState(false)
  const [hl, setHl] = useState<number[]>([])
  const [q, setQ] = useState<Quiz | null>(null)
  const qs = useRef<Quiz[]>([])
  const qi = useRef(0)
  const busy = useRef(false)

  useEffect(() => {
    void (async () => {
      await sleep(600)
      void say('dh_saved')
      await sleep(1600)
      for (let i = 0; i < story.length; i++) {
        if (!alive()) return
        setLine(i)
        await say('dh_story', { text: story[i] })
      }
      if (!alive()) return
      if (mode === 'hyeong') {
        setPhase('name'); await say('dh_name_ask'); await sleep(5000); if (!alive()) return
      }
      /* 21차 4-3: 하루는 이야기 만들기, 하루는 찾기·세기 (끝나고 할 것이 길어지지 않게) */
      if (quizOn && canTell(scene) && afterToday() === 'tell') { setPhase('tell'); return }
      qs.current = quizOn ? makeQuiz(scene, { count: countOn, max: countMax, names }) : []
      if (qs.current.length) { setPhase('quiz'); ask(0) } else setPhase('end')
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const ask = (i: number) => {
    qi.current = i
    const cur = qs.current[i]
    if (!cur) { setQ(null); setPhase('end'); return }
    setQ(cur)
    if (cur.kind === 'find') void say('dh_find', { text: isNew(stickerById(cur.id)) ? `${cur.name} 어디 있지? 찾아서 콕!` : `${josa(cur.name, '은')} 어디 있지? 찾아서 콕!` })
    else void countTogether(cur)
  }
  const countTogether = async (c: Extract<Quiz, { kind: 'count' }>) => {
    busy.current = true
    await say('dh_count', { text: isNew(stickerById(c.id)) ? `${c.name}! 몇 마리일까? 같이 세어 보자!` : `${josa(c.name, '이')} 몇 ${c.counter}일까? 같이 세어 보자!` })
    const us = scene.stickers.filter((s) => s.id === c.id && !s.m).map((s) => s.u)
    for (let k = 0; k < us.length; k++) {
      if (!alive()) return
      setHl(us.slice(0, k + 1)); sfx.pop()
      await say('dh_num', { text: countAloud(k + 1) })
      await sleep(250)
    }
    if (!alive()) return
    sfx.ding()
    await say('dh_count_done', { text: `${countWord(us.length, c.counter)}!` })
    setHl([]); busy.current = false
    if (alive()) ask(qi.current + 1)
  }
  const tap = (u: number) => {
    if (phase !== 'quiz' || !q || q.kind !== 'find' || busy.current) return
    const p = scene.stickers.find((s) => s.u === u)
    if (!p) return
    if (p.id === q.id && !p.m) {
      busy.current = true
      setHl([u]); sfx.fanfare()
      void say('dh_find_ok').then(() => { busy.current = false; setHl([]); if (alive()) ask(qi.current + 1) })
    } else {
      sfx.pop(); setHl([u])
      const nm = p.m ? names['monster:' + p.m.id] ?? '괴물' : names[p.id] ?? STICKER_NAME(p.id)
      /* 17차: 두 마디로 (고급 목소리 파일) */
      void say('dh_hint', { text: isNew(stickerById(scene.stickers.find((s) => s.u === u)?.id ?? '')) ? nm + '!' : `이건 ${josa(nm, '이야')}.` }).then(() => { if (alive()) void say('dh_hint2', { text: q.hint ?? (isNew(stickerById(q.id)) ? `${q.name} 어디 있지?` : `${josa(q.name, '은')} 어디 있을까?`) }) })
      setTimeout(() => alive() && setHl([]), 1200)
    }
  }

  if (phase === 'tell') return <TellStory scene={scene} ctx={ctx} names={names} onDone={(t) => { if (t) { setTold(t); onTell(t) } setPhase('end') }} />
  return (
    <div className={css.frameScr}>
      <div className={css.frameWood}>
        <SceneView scene={scene} ctx={ctx} names={names} moving={moving} hl={hl}
          onPointerDown={(e) => { const el = (e.target as Element).closest?.('[data-u]'); if (el) tap(Number(el.getAttribute('data-u'))) }} />
      </div>
      <div className={css.storyBox}>
        {phase === 'quiz' && q ? <p className={css.storyLine}>{q.kind === 'find' ? `🔍 ${q.name}` : `🔢 ${q.name}`}</p>
          : phase === 'name' ? <p className={css.storyLine}>✨ 이 나라 이름은?</p>
          : <p className={css.storyLine}>{told ? told.join(' ') : story[line]}</p>}
      </div>
      <div className="start-row">
        <Tap className={'big-btn soft ' + css.small} aria-label="움직여라" onTap={() => { sfx.boing(); setMoving(!moving) }}>{moving ? '⏸️' : '▶️'}</Tap>
        {phase === 'end' && <>
          <Tap className={'big-btn ' + css.small} onTap={onGallery}>🖼️ 갤러리</Tap>
          <Tap className={'big-btn soft ' + css.small} onTap={onContinue}>✏️ 이어 그리기</Tap>
          <Tap className={'big-btn soft ' + css.small} onTap={onBye}>🌙 그만</Tap>
        </>}
      </div>
    </div>
  )
}
const STICKER_NAME = (id: string) => stickerById(id)?.name ?? ''

/* ---------- 우리 갤러리 (아이별) ---------- */
function Gallery({ kid, ctx, names, onOpen, onBack }: { kid: ReturnType<typeof kidKey>; ctx: { avatars: ReturnType<typeof useProfile>['avatars'] }; names: Record<string, string>; onOpen: (p: Picture) => void; onBack: () => void }) {
  const list = galleryOf(kid).use().list
  useEffect(() => { void say(list.length ? 'dh_gallery' : 'dh_gallery_empty') }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={css.gallery}>
      <div className={css.galGrid} data-scroll>
        {[...list].reverse().map((p) => (
          <Tap key={p.id} className={css.galItem} aria-label="그림 보기" onTap={() => { sfx.pop(); onOpen(p) }}>
            <SceneView scene={p.scene} ctx={ctx} names={names} />
          </Tap>
        ))}
        {!list.length && <div className={css.galEmpty}><Dundeuni face="joy" className={css.finDun} /></div>}
      </div>
      <div className="start-row"><Tap className="big-btn" onTap={onBack}>🎨 처음으로</Tap></div>
    </div>
  )
}

function ViewPic({ pic, ctx, names, onBack, onContinue }: { pic: Picture; ctx: { avatars: ReturnType<typeof useProfile>['avatars'] }; names: Record<string, string>; onBack: () => void; onContinue: () => void }) {
  const [moving, setMoving] = useState(false)
  const story = useMemo(() => storyOf(pic.scene, names), [pic, names])
  const tell = async () => { for (const s of story) await say('dh_story', { text: s }); if (pic.scene.tell) await sayPieces(pic.scene.tell) }
  useEffect(() => { void tell() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={css.frameScr}>
      <div className={css.frameWood}><SceneView scene={pic.scene} ctx={ctx} names={names} moving={moving} /></div>
      {pic.scene.tell && <p className={css.storyLine}>{pic.scene.tell.join(' ')}</p>}
      <div className="start-row">
        <Tap className={'big-btn soft ' + css.small} aria-label="움직여라" onTap={() => { sfx.boing(); setMoving(!moving) }}>{moving ? '⏸️' : '▶️'}</Tap>
        <Tap className={'big-btn soft ' + css.small} aria-label="이야기 다시 듣기" onTap={() => void tell()}>🔈 이야기</Tap>
        <Tap className={'big-btn soft ' + css.small} onTap={onContinue}>✏️ 이어 그리기</Tap>
        <Tap className={'big-btn ' + css.small} onTap={onBack}>🖼️ 갤러리</Tap>
      </div>
    </div>
  )
}

/* ---------- 만들기 놀이 고르기 ---------- */
function ProjectPick({ allowed, done, onPick, onBack }: { allowed: string[]; done: string[]; onPick: (p: Project) => void; onBack: () => void }) {
  useEffect(() => { void say('dh_projects') }, [])
  return (
    <div className={'screen ' + css.projects}>
      <div className={css.projGrid}>
        {PROJECTS.filter((p) => allowed.includes(p.id)).map((p) => (
          <Tap key={p.id} className={css.projCard} aria-label={p.name} onTap={() => { sfx.pop(); void say('dh_ask', { text: p.name + '!' }); onPick(p) }}>
            <span className={css.projIc}>{p.icon}</span><span>{p.name}</span>
            {done.includes(p.id) && <span className={css.medal} aria-label="배지">🏅</span>}
          </Tap>
        ))}
      </div>
      <Tap className="big-btn soft" onTap={onBack}>🎨 처음으로</Tap>
    </div>
  )
}

/* ---------- 오늘은 여기까지 — 오늘 그린 그림들이 액자로 벽에 걸림 ---------- */
function Finish({ kid, ctx, names, onHome, onStart }: { kid: ReturnType<typeof kidKey>; ctx: { avatars: ReturnType<typeof useProfile>['avatars'] }; names: Record<string, string>; onHome: () => void; onStart: () => void }) {
  const today = galleryOf(kid).get().list.filter((p) => p.day === todayKey())
  useEffect(() => { void say(today.length ? 'dh_bye' : 'dh_bye_none', { vars: { count: String(today.length) } }) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={'screen ' + css.finish}>
      <h2 className={css.finTitle}>오늘은 여기까지!</h2>
      <div className={css.wall}>
        {today.slice(-4).map((p, i) => <div key={p.id} className={css.wallPic} style={{ transform: `rotate(${(i % 2 ? 2 : -2)}deg)` }}><SceneView scene={p.scene} ctx={ctx} names={names} /></div>)}
        {!today.length && <Dundeuni face="joy" className={css.finDun} />}
      </div>
      <div className="start-row">
        <Tap className="big-btn" onTap={onHome}>🌈 상상 놀이로</Tap>
        <Tap className="big-btn soft" onTap={onStart}>🎨 처음으로</Tap>
      </div>
    </div>
  )
}
