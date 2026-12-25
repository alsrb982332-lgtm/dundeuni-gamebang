import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { Start } from './app/Start'
import { Main } from './app/Main'

import { Play } from './app/Play'
import { Sleepy } from './app/Sleepy'
/* 14차 A-4: 첫 화면 코드를 가볍게 — 부모 설정·스티커판·내 공룡·화면 고정 안내는 열 때 받음 */
const StickerBoard = lazy(() => import('./app/StickerBoard').then((m) => ({ default: m.StickerBoard })))
const MyDino = lazy(() => import('./app/MyDino').then((m) => ({ default: m.MyDino })))
const ParentHome = lazy(() => import('./parent/ParentHome').then((m) => ({ default: m.ParentHome })))
const PinGuide = lazy(() => import('./parent/PinGuide').then((m) => ({ default: m.PinGuide })))
const L = ({ children }: { children: ReactNode }) => <Suspense fallback={<div className="dd-wait" />}>{children}</Suspense>
import { isParentOpen } from './parent/access'
import { BackGuard } from './kids-mode/BackGuard'
import { PlayClock } from './kids-mode/PlayClock'
import { WritingClock } from './kids-mode/WritingClock'
const BedtimeWatch = lazy(() => import('./kids-mode/BedtimeWatch').then((m) => ({ default: m.BedtimeWatch })))
import { UpdateWatcher } from './kids-mode/UpdateWatcher'
import { useSettings } from './shared/settings'
import { profileStore, whoName } from './shared/useProfile'
import { nameOf } from './shared/settings'
import { setVoicePrefs, setVoiceVars, setVoiceVolume } from './shared/useVoice'
import { setSfxVolume } from './shared/sfx'
import { ROOM } from './shared/room'
import { RoomPicker } from './app/RoomPicker'

/* 화면 이동 (해시 주소: GitHub Pages 에서 새로고침해도 깨지지 않음)
   /            시작 화면
   /who         (없앰 — 4차) → /main
   /main        게임방 메인
   /stickers    우리 스티커판
   /play/:id    게임 (src/games/registry.ts)
   /sleep       놀이 시간 끝
   /parent      부모 설정 (어른 확인 후), /parent/pin 화면 고정 안내
   /pin         화면 고정 안내 (처음 설치 안내에서 바로 열기, 설정은 못 바꿈) */

function ParentOnly({ children }: { children: ReactNode }) {
  return isParentOpen() ? <>{children}</> : <Navigate to="/main" replace />
}

/* 이름·소리 크기를 목소리 안내에 반영 */
function VoiceSync() {
  const s = useSettings()
  const { who } = profileStore.use()
  useEffect(() => {
    setVoiceVars({ 형: nameOf(s, 'hyeong'), 동생: nameOf(s, 'dong'), 이름: whoName(s, who) })
  }, [s, who])
  useEffect(() => { setVoiceVolume(s.volume); setSfxVolume(s.volume * 0.9) }, [s.volume])
  useEffect(() => { setVoicePrefs({ name: s.voiceName || '', rate: s.voiceRate || 0.92, enName: s.enVoiceName || '', enRate: s.enVoiceRate || 0.9 }) }, [s.voiceName, s.voiceRate, s.enVoiceName, s.enVoiceRate])
  return null
}

/* 개발용 점검 페이지 (/dev/monsters · /dev/worlds · /dev/stickers) — npm run dev 에서만, 배포 빌드에서는 빠짐 */
const DevPages = import.meta.env.DEV || import.meta.env.MODE === 'check' /* npm run check:monster 용 빌드 (배포본에는 안 들어감) */ ? lazy(() => import('./dev/DevPages')) : null

export default function App() {
  /* 18차: 예전 주소(방이 없는 입구) = 방 고르기만 */
  if (!ROOM) return (
    <HashRouter>
      <UpdateWatcher />
      <Routes>
        {DevPages && <Route path="/dev/:page" element={<Suspense fallback={null}><DevPages /></Suspense>} />}
        <Route path="*" element={<RoomPicker />} />
      </Routes>
    </HashRouter>
  )
  return (
    <HashRouter>
      <BackGuard />
      <PlayClock />
      <WritingClock />
      {ROOM && <Suspense fallback={null}><BedtimeWatch /></Suspense>}
      <UpdateWatcher />
      <VoiceSync />
      <Routes>
        <Route path="/" element={<Start />} />
        <Route path="/who" element={<Navigate to="/main" replace />} />
        <Route path="/main" element={<Main />} />
        <Route path="/stickers" element={<L><StickerBoard /></L>} />
        <Route path="/mydino" element={<L><MyDino /></L>} />
        <Route path="/play/:id" element={<Play />} />
        <Route path="/sleep" element={<Sleepy />} />
        <Route path="/pin" element={<L><PinGuide /></L>} />
        <Route path="/parent/*" element={<ParentOnly><L><ParentHome /></L></ParentOnly>} />
        {DevPages && <Route path="/dev/:page" element={<Suspense fallback={null}><DevPages /></Suspense>} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}

