import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { GameProps } from '../registry'
import { Tap } from '../../shared/Tap'
import { Dundeuni } from '../../shared/Dundeuni'
import { Dundun } from '../../shared/art/Art'
import { registerLines, say, stopVoice } from '../../shared/useVoice'
import { sfx, unlockAudio } from '../../shared/sfx'
import { useSettings } from '../../shared/settings'
import { isBabyRoom } from '../../shared/room'
import { whenIdle } from '../../shared/effects'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { critter, cry } from '../../shared/critters'
import { noteUse } from '../../parent/usage'
import {
  BABY_EFFECTS, cameraErrorKind, detectMode, effect, EFFECTS, GROUPS, magicEdges, MISSIONS, MISSION_WAIT_MS, NO_MAGIC, SHADER_MODE, sortByUse,
  type EffectId, type Group, type Magic, type Mission,
} from './logic'
import { addPhoto, mirrorStore, usePhotos } from './photos'
import { GLMirror } from './gl'
import { drawEffect, Particles } from './draw'
import { faceInfo, fixedFace, loadLandmarker, mapper, smooth, type FaceInfo, type P } from './vision'
import css from './mirror.module.css'

/* 🪞 매직미러 (19차 E) — 형 방: 상상 놀이 안 / 동생 방: 동물 소리 놀이 안 「아기 매직미러」
   개인정보·안전 (00번 위에 추가)
   - 카메라 화면·얼굴 정보는 태블릿 밖으로 나가지 않음. 얼굴 인식도 태블릿 안(MediaPipe, 앱 안 파일)
   - 얼굴 점 좌표·표정 값은 그 프레임 그림에만 쓰고 저장하지 않음
   - 사진만 (녹화·녹음 없음, 마이크 권한 안 물음), 이 기기·이 방에만 30장. 아이 화면에 공유·전송·지우기 버튼 없음
   - 매직미러 화면에 있을 때만 카메라 켬, 나가거나 앱이 뒤로 가면 바로 끔. 켜져 있는 동안 구석에 📷 표시
   - 외모 보정(갸름하게·눈 키우기·피부 보정)·무서운 효과·번쩍임 없음 */
registerLines({
  mm_hello: '매직미러에 온 걸 환영해! 거울을 보면서 그림을 톡 눌러 봐!',
  mm_hello_baby: '거울 속에 누가 있지? 화면을 톡 눌러 봐!',
  mm_wipe: '거울을 반짝반짝 닦는 중이야. 조금만 기다려!',
  mm_three: '셋!', mm_two: '둘!', mm_one: '하나!', mm_snap: '찰칵! 멋진 사진이다!',
  mm_saved: '사진첩에 쏙 넣었어!',
  mm_mission_start: '표정 마법사 놀이! 든든이가 말하는 얼굴을 해 봐!',
  mm_mission_ok: '멋진 얼굴이다!', mm_mission_end: '표정 마법사 대성공! 짝짝짝!',
  mm_sleepy: '거울이 졸리대~ 내일 또 놀자!',
  mm_paper: '든든이 얼굴에 귀랑 모자를 붙여 볼까? 그림을 눌러서 끌어 봐!',
  mm_two_faces: '둘이 같이 왔구나! 같이 웃어 봐!',
  mm_hearts: '둘이 같이 웃었다! 하트가 퐁퐁!',
  ...Object.fromEntries(EFFECTS.map((e) => ['mm_' + e.id, e.line])),
  ...Object.fromEntries(MISSIONS.map((m) => ['mm_ms_' + m.id, m.ask])),
  ...Object.fromEntries(MISSIONS.map((m) => ['mm_mp_' + m.id, m.praise])),
}, '매직미러')

/** 카메라 화면은 화면 배율 1.5 까지 (얼굴 인식과 같이 돌아서 2 보다 낮게) */
const dprCap = () => Math.min(1.5, window.devicePixelRatio || 1) // effects-ok

type Screen = 'guide' | 'mirror' | 'paper' | 'album' | 'sleepy'

export default function MagicMirror(_: GameProps) {
  const baby = isBabyRoom()
  const set = useSettings()
  const [screen, setScreen] = useState<Screen>(mirrorStore.get().asked ? 'mirror' : 'guide')
  /* 한 번에 놀 수 있는 시간 (형 방 부모 설정, 동생 방 5분) */
  useEffect(() => {
    const min = baby ? 5 : set.mirrorMin ?? 10
    const t = setTimeout(() => { stopVoice(); setScreen('sleepy') }, min * 60000)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={css.root}>
      {screen === 'guide' && <Guide onOk={() => { mirrorStore.patch({ asked: true }); unlockAudio(); setScreen('mirror') }} />}
      {screen === 'mirror' && <Mirror baby={baby} mission={!baby && set.mirrorMission !== false} onPaper={() => setScreen('paper')} onAlbum={() => setScreen('album')} />}
      {screen === 'paper' && <Paper baby={baby} onAlbum={() => setScreen('album')} />}
      {screen === 'album' && <Album onBack={() => setScreen(mirrorStore.get().asked ? 'mirror' : 'paper')} />}
      {screen === 'sleepy' && <Sleepy />}
    </div>
  )
}

/* 처음 한 번: 어른 안내 뒤에 카메라 권한 */
function Guide({ onOk }: { onOk: () => void }) {
  return (
    <div className={css.page}>
      <Dundeuni face="cheer" className={css.bigDun} />
      <p className={css.note}>👨‍👩‍👦 어른께: 아이가 카메라 놀이를 하려면<br />다음에 뜨는 창에서 <b>「허용」</b>을 눌러 주세요.<br /><small>사진·얼굴 정보는 이 태블릿 밖으로 나가지 않아요.</small></p>
      <Tap className={css.bigBtn} onTap={() => { sfx.pop(); onOk() }}>📷 카메라 켜기</Tap>
    </div>
  )
}

function Sleepy() {
  useEffect(() => { const t = setTimeout(() => void say('mm_sleepy'), 300); return () => clearTimeout(t) }, [])
  return (
    <div className={css.page}>
      <Dundeuni face="sleep" className={css.bigDun} />
      <p className={css.bubble}>거울이 졸리대~ 내일 또 놀자! 🌙</p>
    </div>
  )
}

const FRAMES: { id: string; pic: string }[] = [{ id: 'none', pic: '⬜' }, { id: 'star', pic: '⭐' }, { id: 'heart', pic: '💖' }, { id: 'paw', pic: '🐾' }]

function Mirror({ baby, mission, onPaper, onAlbum }: { baby: boolean; mission: boolean; onPaper: () => void; onAlbum: () => void }) {
  const alive = useAlive()
  const done = useComplete()
  const rec = mirrorStore.use()
  const boxRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const glRef = useRef<HTMLCanvasElement>(null)
  const fxRef = useRef<HTMLCanvasElement>(null)
  const [status, setStatus] = useState<'starting' | 'wiping' | 'on' | 'paused'>('starting')
  const [group, setGroup] = useState<Group>('animal')
  const [fx, setFx] = useState<EffectId>(baby ? BABY_EFFECTS[0] : 'bunny')
  const fxNow = useRef(fx); fxNow.current = fx
  const [count, setCount] = useState(0)
  const [shot, setShot] = useState<HTMLCanvasElement | null>(null)
  const [frame, setFrame] = useState('none')
  const [ms, setMs] = useState<{ m: Mission; i: number } | null>(null)
  const msRef = useRef<{ m: Mission; i: number; at: number; ok: boolean } | null>(null)
  const drag = useRef<P | undefined>(undefined)
  const modeRef = useRef<'track' | 'fixed' | 'measuring'>('measuring')
  const stream = useRef<MediaStream | null>(null)
  const restart = useRef<() => void>(() => undefined)

  /* 카메라 켜기·끄기 (나가면·앱이 뒤로 가면 바로 끔) */
  useEffect(() => {
    let live = true, raf = 0, gl: GLMirror | null = null
    const parts = new Particles()
    let faces: FaceInfo[] = []
    let mag: Record<Magic, boolean>[] = [{ ...NO_MAGIC }, { ...NO_MAGIC }]
    let lastDet = 0, lastSound = 0, lastT = performance.now(), pairShown = false, bothSmile = false
    const samples: number[] = []
    let lm: Awaited<ReturnType<typeof loadLandmarker>> | null = null
    const stopCam = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; if (videoRef.current) videoRef.current.srcObject = null }

    const magic = (f: FaceInfo, fired: Magic[], idx: number) => {
      const e = effect(fxNow.current)
      const now = performance.now()
      for (const m of fired) {
        if (m === 'mouth' || m === 'bigMouth') {
          if (m === 'mouth' && (e.group === 'dino')) continue
          if (m === 'bigMouth' && e.group !== 'dino') continue
          if (e.group === 'dino') parts.spawn(Math.random() < 0.5 ? 'rainbow' : 'bubble', f.mouth, 8)
          else parts.spawn('note', f.mouth, 5)
          if (now - lastSound > 900 && (e.group === 'animal' || e.group === 'dino')) {
            lastSound = now
            const c = e.cry ? critter(e.cry) : undefined
            if (c) void cry(c, { voice: 'ko' }); else if (e.sound) void say('mm_snd_' + e.id, { text: e.sound })
          }
        }
        if (m === 'smile') parts.spawn('petal', { x: f.c.x, y: f.top.y }, 6, 1.4)
        if (m === 'blink') { parts.spawn('star', f.eyeL, 3, 0.6); parts.spawn('star', f.eyeR, 3, 0.6) }
        if (m === 'puff') parts.spawn('balloon', f.cheekR, 3, 0.7)
        if (m === 'brow') parts.spawn('question', { x: f.c.x, y: f.top.y - f.h * 0.3 }, 1, 0.2)
      }
      /* 표정 마법사 미션 */
      const cur = msRef.current
      if (idx === 0 && cur && !cur.ok && fired.includes(cur.m.magic)) {
        cur.ok = true
        parts.spawn('star', f.c, 10, 1.6)
        sfx.sparkle()
        void say('mm_mp_' + cur.m.id)
        setTimeout(() => alive() && nextMission(), 1800)
      }
    }

    const loop = (now: number) => {
      if (!live) return
      raf = requestAnimationFrame(loop)
      const v = videoRef.current, box = boxRef.current, gc = glRef.current, fc = fxRef.current
      if (!v || !box || !gc || !fc || v.readyState < 2 || !v.videoWidth) return
      const dpr = dprCap()
      const cw = Math.round(box.clientWidth * dpr), ch = Math.round(box.clientHeight * dpr)
      if (gc.width !== cw || gc.height !== ch) { gc.width = cw; gc.height = ch; fc.width = cw; fc.height = ch }
      const map = mapper(v.videoWidth, v.videoHeight, cw, ch)
      /* 얼굴 인식: 15fps 정도로 나눠서 (그리기는 매 프레임) */
      if (modeRef.current !== 'fixed' && lm && now - lastDet > 66) {
        lastDet = now
        const t0 = performance.now()
        try {
          const r = lm.detectForVideo(v, now)
          const next = (r.faceLandmarks ?? []).map((l, i) => faceInfo(l, r.faceBlendshapes?.[i]?.categories, map.to)).sort((a, b) => a.c.x - b.c.x)
          faces = next.map((f, i) => smooth(faces[i], f))
          faces.forEach((f, i) => { const { now: n, fired } = magicEdges(mag[i] ?? NO_MAGIC, f.expr); mag[i] = n; if (fired.length) magic(f, fired, i) })
          if (faces.length === 2) {
            if (!pairShown) { pairShown = true; void say('mm_two_faces') }
            const both = faces.every((f) => f.expr.smile > 0.55)
            if (both && !bothSmile) { parts.spawn('heart', { x: (faces[0].c.x + faces[1].c.x) / 2, y: faces[0].top.y }, 14, 1.8); void say('mm_hearts') }
            bothSmile = both
          }
        } catch { /* 한 프레임 실패는 넘어감 */ }
        samples.push(performance.now() - t0)
        if (samples.length > 30) samples.shift()
        if (modeRef.current === 'measuring') { const m = detectMode(samples); if (m !== 'measuring') modeRef.current = m }
      }
      const shown = modeRef.current === 'fixed' ? [fixedFace(cw, ch, drag.current)] : faces
      const e = effect(fxNow.current)
      const c0 = shown[0]?.c ?? { x: cw / 2, y: ch / 2 }
      const t = now / 1000
      if (!gl) { try { gl = new GLMirror(gc) } catch { gl = null } }
      gl?.draw(v, SHADER_MODE[e.id] ?? 0, t, { x: c0.x / cw, y: c0.y / ch }, Math.min(1, Math.abs(shown[0]?.roll ?? 0) * 3), map)
      const x = fc.getContext('2d')!
      x.clearRect(0, 0, cw, ch)
      if (e.group !== 'warp' && e.group !== 'color') {
        shown.forEach((f, i) => {
          let id = e.id
          /* 둘이 같이: 공룡이면 큰 얼굴(가까운 쪽)은 큰 공룡, 작은 얼굴은 아기 공룡 알껍질 */
          if (shown.length === 2 && e.group === 'dino') id = f.w >= shown[1 - i].w ? 'dinohat' : 'egg'
          drawEffect(x, id, f, t)
        })
      }
      if (e.id === 'snow') parts.snow(cw)
      const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now
      parts.step(dt, ch); parts.draw(x)
      /* 미션: 5초 안에 못 해도 「멋진 얼굴이다!」 하고 넘어감 (실패 표시 없음) */
      const cur = msRef.current
      if (cur && !cur.ok && performance.now() - cur.at > MISSION_WAIT_MS) { cur.ok = true; void say('mm_mission_ok'); setTimeout(() => alive() && nextMission(), 1500) }
    }

    const start = async () => {
      setStatus('starting')
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false })
        if (!live) { s.getTracks().forEach((t) => t.stop()); return }
        stream.current = s
        const v = videoRef.current!
        v.srcObject = s; v.muted = true; v.playsInline = true
        await v.play().catch(() => undefined)
        setStatus('wiping')
        void say(baby ? 'mm_hello_baby' : 'mm_hello')
        loadLandmarker().then((l) => { if (live) { lm = l; setStatus('on') } }).catch(() => { if (live) { modeRef.current = 'fixed'; setStatus('on') } })
        setTimeout(() => { if (live && !lm) void say('mm_wipe') }, 4000)
        if (!raf) raf = requestAnimationFrame(loop)
      } catch (err) {
        void cameraErrorKind(err)
        if (live) onPaper() /* 권한 거부·카메라 없음 → 오류 화면 없이 종이 거울 */
      }
    }
    restart.current = () => void start()
    const vis = () => { if (document.hidden) { stopCam(); setStatus('paused') } }
    document.addEventListener('visibilitychange', vis)
    if (!navigator.mediaDevices?.getUserMedia) onPaper(); else void start()
    noteUse('magic-mirror', baby ? 'baby' : 'mirror', baby ? '아기 매직미러' : '매직미러')
    return () => { live = false; cancelAnimationFrame(raf); stopCam(); gl?.dispose(); document.removeEventListener('visibilitychange', vis) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- 미션 ---------- */
  const startMission = () => {
    sfx.pop()
    msRef.current = null
    void say('mm_mission_start').then(() => alive() && nextMission(0))
  }
  function nextMission(i?: number) {
    const n = i ?? (msRef.current ? msRef.current.i + 1 : 0)
    if (n >= 4) {
      msRef.current = null; setMs(null)
      done({ origin: boxRef.current, say: () => say('mm_mission_end'), save: () => mirrorStore.patch({ missions: mirrorStore.get().missions + 1 }) })
      return
    }
    const m = MISSIONS[n]
    msRef.current = { m, i: n, at: performance.now() + 1800, ok: false }
    setMs({ m, i: n })
    void say('mm_ms_' + m.id)
  }

  const pick = (id: EffectId) => {
    sfx.pop(); setFx(id); void say('mm_' + id)
    whenIdle(() => mirrorStore.set((r) => ({ ...r, uses: { ...r.uses, [id]: (r.uses[id] ?? 0) + 1 } })))
  }
  const babyTap = () => {
    if (!baby || count || shot) return
    const next = BABY_EFFECTS[(BABY_EFFECTS.indexOf(fx) + 1) % BABY_EFFECTS.length]
    setFx(next); sfx.pop()
    const e = effect(next), c = e.cry ? critter(e.cry) : undefined
    if (c) void cry(c, { voice: 'ko' }); else void say('mm_snd_' + e.id, { text: e.sound ?? e.name })
  }
  /* 찰칵: 3·2·1 → 사진이 폴라로이드처럼 툭 */
  const shoot = async () => {
    if (count || shot) return
    sfx.pop()
    for (const [n, k] of [[3, 'mm_three'], [2, 'mm_two'], [1, 'mm_one']] as [number, string][]) {
      setCount(n); void say(k)
      await new Promise((r) => setTimeout(r, 900))
      if (!alive()) return
    }
    setCount(0)
    const gc = glRef.current, fc = fxRef.current
    if (!gc || !fc || !gc.width) return
    const out = document.createElement('canvas')
    const scale = Math.min(1, 900 / Math.max(gc.width, gc.height))
    out.width = Math.round(gc.width * scale); out.height = Math.round(gc.height * scale)
    const x = out.getContext('2d')!
    x.drawImage(gc, 0, 0, out.width, out.height); x.drawImage(fc, 0, 0, out.width, out.height)
    sfx.click?.()
    setShot(out); setFrame('none')
    done({ origin: boxRef.current, big: false, sound: false, say: () => say('mm_snap'), save: () => mirrorStore.patch({ shots: mirrorStore.get().shots + 1 }) })
    if (baby) setTimeout(() => alive() && keep(out, 'none'), 1600)
  }
  const keep = (c: HTMLCanvasElement, fr: string) => {
    const out = document.createElement('canvas'); out.width = c.width; out.height = c.height
    const x = out.getContext('2d')!; x.drawImage(c, 0, 0)
    const f = FRAMES.find((y) => y.id === fr)
    if (f && f.id !== 'none') {
      x.font = `${Math.round(out.width * 0.08)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'
      const n = 8
      for (let i = 0; i < n; i++) { x.fillText(f.pic, (out.width * (i + 0.5)) / n, out.width * 0.05); x.fillText(f.pic, (out.width * (i + 0.5)) / n, out.height - out.width * 0.05) }
    }
    out.toBlob((b) => { if (b) whenIdle(() => void addPhoto(b)) }, 'image/jpeg', 0.85)
    setShot(null); void say('mm_saved')
  }

  const groupIds = (g: Group) => sortByUse(EFFECTS.filter((e) => e.group === g).map((e) => e.id), rec.uses)
  const row = baby ? BABY_EFFECTS : groupIds(group)
  return (
    <div className={css.mirror}>
      <div ref={boxRef} className={css.view} onPointerDown={(e) => {
        if (baby) return babyTap()
        if (modeRef.current === 'fixed') { const r = boxRef.current!.getBoundingClientRect(), d = dprCap(); drag.current = { x: (e.clientX - r.left) * d, y: (e.clientY - r.top) * d } }
      }} onPointerMove={(e) => {
        if (modeRef.current === 'fixed' && e.buttons) { const r = boxRef.current!.getBoundingClientRect(), d = dprCap(); drag.current = { x: (e.clientX - r.left) * d, y: (e.clientY - r.top) * d } }
      }}>
        <video ref={videoRef} className={css.video} playsInline muted />
        <canvas ref={glRef} className={css.cv} />
        <canvas ref={fxRef} className={css.cv} />
        {status !== 'paused' && stream.current && <span className={css.camOn} aria-label="카메라 켜짐">📷</span>}
        {status === 'wiping' && <div className={css.wipe}><Dundeuni face="joy" className={css.wipeDun} /><span>거울을 반짝반짝 닦는 중…</span></div>}
        {status === 'paused' && <div className={css.wipe}><Tap className={css.bigBtn} onTap={() => restart.current()}>📷 다시 켜기</Tap></div>}
        {count > 0 && <div className={css.count} key={count}>{count}</div>}
        {ms && <div className={css.mission} key={ms.i}><span aria-hidden="true">🧙</span>{ms.m.ask}</div>}
        {shot && (
          <div className={css.shot} onPointerDown={(e) => e.stopPropagation()}>
            <div className={css.polaroid}><img src={shot.toDataURL('image/jpeg', 0.8)} alt="찍은 사진" />
              {frame !== 'none' && <div className={css.frameDeco} aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <span key={i}>{FRAMES.find((f) => f.id === frame)!.pic}</span>)}</div>}
            </div>
            {!baby && (
              <>
                <div className={css.frames}>{FRAMES.map((f) => <Tap key={f.id} className={css.fxBtn} aria-pressed={frame === f.id} aria-label={'테두리 ' + f.id} onTap={() => { sfx.pop(); setFrame(f.id) }}><span>{f.pic}</span></Tap>)}</div>
                <div className={css.shotBtns}>
                  <Tap className={css.bigBtn} onTap={() => keep(shot, frame)}>📒 사진첩에 넣기</Tap>
                  <Tap className={css.bigBtn + ' ' + css.soft} onTap={() => { sfx.pop(); setShot(null) }}>🔁 다시 찍기</Tap>
                </div>
              </>
            )}
          </div>
        )}
      </div>
      <div className={css.bar}>
        {!baby && (
          <div className={css.groups}>
            {GROUPS.map((g) => <Tap key={g.id} className={css.groupBtn} aria-pressed={group === g.id} aria-label={g.name} onTap={() => { sfx.pop(); setGroup(g.id); pick(groupIds(g.id)[0]) }}><span aria-hidden="true">{g.pic}</span></Tap>)}
          </div>
        )}
        <div className={css.fxRow}>
          {row.map((id) => <Tap key={id} className={css.fxBtn} aria-pressed={fx === id} aria-label={effect(id).name} onTap={() => pick(id)}><span aria-hidden="true">{effect(id).pic}</span></Tap>)}
        </div>
        <div className={css.actions}>
          <Tap className={css.side} aria-label="내 사진첩" onTap={() => { sfx.pop(); onAlbum() }}><span aria-hidden="true">📒</span></Tap>
          <Tap className={css.shutter} aria-label="사진 찍기" onTap={() => void shoot()}><span aria-hidden="true">📸</span></Tap>
          {mission ? <Tap className={css.side} aria-label="표정 마법사" onTap={startMission}><span aria-hidden="true">🧙</span></Tap> : <span className={css.side} style={{ visibility: 'hidden' }} />}
        </div>
      </div>
    </div>
  )
}

/* ---------- 종이 거울 (카메라가 없거나 권한을 안 줬을 때) — 든든이 얼굴에 귀·모자 끌어다 붙이기 ---------- */
const PAPER_ITEMS: EffectId[] = ['bunny', 'bear', 'cat', 'puppy', 'chick', 'egg', 'crown', 'chef', 'glasses', 'mustache']
function Paper({ baby, onAlbum }: { baby: boolean; onAlbum: () => void }) {
  const [items, setItems] = useState<{ k: number; id: EffectId; x: number; y: number }[]>([])
  const dragging = useRef<{ k: number; dx: number; dy: number } | null>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  useEffect(() => { const t = setTimeout(() => void say('mm_paper'), 300); return () => clearTimeout(t) }, [])
  const list = baby ? BABY_EFFECTS : PAPER_ITEMS
  const add = (id: EffectId) => {
    sfx.pop(); void say('mm_' + id)
    setItems((l) => [...l.slice(-7), { k: Date.now(), id, x: 50 + (Math.random() - 0.5) * 20, y: 22 + Math.random() * 10 }])
  }
  const move = (clientX: number, clientY: number) => {
    const d = dragging.current, r = boxRef.current?.getBoundingClientRect()
    if (!d || !r) return
    const x = ((clientX - r.left) / r.width) * 100, y = ((clientY - r.top) / r.height) * 100
    setItems((l) => l.map((it) => (it.k === d.k ? { ...it, x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) } : it)))
  }
  return (
    <div className={css.mirror}>
      <div ref={boxRef} className={css.paper} onPointerMove={(e) => move(e.clientX, e.clientY)} onPointerUp={() => { dragging.current = null }}>
        <Dundun mood="happy" className={css.paperDun} />
        {items.map((it) => (
          <span key={it.k} className={css.sticker} style={{ left: it.x + '%', top: it.y + '%' } as CSSProperties}
            onPointerDown={(e) => { e.preventDefault(); (e.target as HTMLElement).setPointerCapture?.(e.pointerId); dragging.current = { k: it.k, dx: 0, dy: 0 } }}
            onPointerMove={(e) => move(e.clientX, e.clientY)} onPointerUp={() => { dragging.current = null }}>
            {effect(it.id).pic}
          </span>
        ))}
      </div>
      <div className={css.bar}>
        <div className={css.fxRow}>{list.map((id) => <Tap key={id} className={css.fxBtn} aria-label={effect(id).name} onTap={() => add(id)}><span aria-hidden="true">{effect(id).pic}</span></Tap>)}</div>
        <div className={css.actions}>
          <Tap className={css.side} aria-label="내 사진첩" onTap={() => { sfx.pop(); onAlbum() }}><span aria-hidden="true">📒</span></Tap>
          <Tap className={css.side} aria-label="모두 떼기" onTap={() => { sfx.pop(); setItems([]) }}><span aria-hidden="true">🧽</span></Tap>
        </div>
      </div>
    </div>
  )
}

/* ---------- 내 사진첩 (크게 넘겨 보기 — 지우기·공유 버튼 없음) ---------- */
function Album({ onBack }: { onBack: () => void }) {
  const list = usePhotos()
  const [i, setI] = useState<number | null>(null)
  return (
    <div className={css.page}>
      <h1 className={css.title}>📒 내 사진첩</h1>
      {!list.length && <p className={css.bubble}>아직 사진이 없어요. 찰칵 찍어 볼까?</p>}
      {i === null ? (
        <div className={css.album}>{list.map((p, j) => <Tap key={p.id} className={css.thumb} aria-label={`사진 ${j + 1}`} onTap={() => { sfx.pop(); setI(j) }}><img src={p.url} alt="" /></Tap>)}</div>
      ) : (
        <div className={css.big}>
          <img src={list[i]?.url} alt={`사진 ${i + 1}`} />
          <div className={css.shotBtns}>
            <Tap className={css.side} aria-label="앞 사진" onTap={() => setI((i - 1 + list.length) % list.length)}><span>◀</span></Tap>
            <Tap className={css.side} aria-label="모아 보기" onTap={() => setI(null)}><span>🔳</span></Tap>
            <Tap className={css.side} aria-label="다음 사진" onTap={() => setI((i + 1) % list.length)}><span>▶</span></Tap>
          </div>
        </div>
      )}
      <Tap className={css.bigBtn + ' ' + css.soft} onTap={() => { sfx.pop(); onBack() }}>🪄 거울로 돌아가기</Tap>
    </div>
  )
}
