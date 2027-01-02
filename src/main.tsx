import './shared/roomMigrate' /* 18차: 방을 처음 열 때 예전 기록을 이 방으로 (저장소가 값을 읽기 전에) */
import { createRoot } from 'react-dom/client'
import './shared/styles/base.css'
import './shared/fx' /* 공통 축하 연출 (1단계 복사본도 window.ddCelebrate 로 씀) */
import { startFpsMeter } from './shared/effects/fps'
import { startPerfLog } from './shared/effects/perf'
import { profileStore } from './shared/useProfile'
import { settingsStore } from './shared/settings'
import { setArtStyle, dundunSVG, applyClayArt } from './shared/art/svg'
import { installPics, loadPics } from './shared/art/pics'
import { setRestyle, watchRestyle } from './shared/art/restyle'
import { ROOM } from './shared/room'
import { has } from './shared/roomFeatures'
import { installNoTTS } from './shared/noTTS'
import { k } from './shared/storage'
import { restartAll, setParentStage } from './shared/learn/engine'
import { setStep } from './shared/learn/firstWords'
import { dropRedo, resumeGet } from './shared/voiceCache'
import { takeBuddyLink } from './shared/buddyLink'

/* 4차: 「누가 놀까」 고르기 없앰 · 18차: 방이 아이를 정함 (형 방 = 형, 동생 방 = 동생 모드) — 방 안에서는 바꿀 수 없음 */
if (profileStore.get().who !== ROOM) profileStore.patch({ who: ROOM })
/* 14차: 방마다 다른 겉모양(형 방 새 그림·화면)을 CSS 에서 고를 수 있게 */
if (ROOM) document.documentElement.dataset.room = ROOM
if (has('bigUi')) document.documentElement.dataset.ui = 'big'
if (ROOM === 'dong') document.documentElement.dataset.age = 'baby' /* 17차: 아기 방은 누르는 것을 더 크게 */
if (has('noTTS')) installNoTTS() /* 14차 C-2: 기계 목소리 0 */
import App from './App'
if (ROOM === 'hyeong') takeBuddyLink() /* 버디 첫 화면의 「게임방에 버디 연결하기」 로 왔을 때 */
import { installNoZoom } from './kids-mode/noZoom'
import { installAutoFullscreen } from './kids-mode/device'
import { loadPremade, registerLines } from './shared/useVoice'
import { installTapGuard } from './shared/audioBus'
import './shared/presence' /* 18차 12번: 저절로 나오는 소리의 문지기 (아무도 없으면 조용히) */
import { installPoke } from './shared/baby/poke'
import { installAnimGovernor } from './shared/animGovernor'
import './shared/kidConfig' /* window.ddKidCfg — 아이(방)별 판정 기준 */
import './shared/actor/bridge' /* 15차: 캐릭터(배우) — 공룡나라 복사본이 부르는 window.ddActor */
import './shared/learnWords' /* 13차: 학습 엔진 (window.ddLearn) + 예전 낱말 기록 옮기기 */
import './shared/namePics' /* 24차: 이름 쓰기 그림 모음 (window.ddNamePic) */
import { loadRecordings } from './shared/recordings'
import { stickerStore } from './shared/useStickers'
import { rescueStore } from './parent/rescueSettings'
import APP_LINES from './app/voice.json'
import MAEUM_LINES from './games/maeum-nalssi/data/voice.json'
import HYEONGA_LINES from './games/hyeonga-rang/data/voice.json'
import BANJJAK_LINES from './games/banjjak-habits/data/voice.json'

/* 실수 조작 막기: 두 손가락 확대, 당겨서 새로고침, 길게 눌러 메뉴, 글자 선택, 그림 끌기 */
installNoZoom()
/* 브라우저로 열었을 때 주소창 없이 꽉 찬 화면 (아무 데나 한 번 누르면) */
installAutoFullscreen()

registerLines(APP_LINES)
/* 2단계로 옮긴 게임의 문장도 미리 등록 → 부모 녹음 화면에 나옴 (게임 코드는 열 때 불러옴) */
registerLines(MAEUM_LINES, '마음 날씨')
registerLines(HYEONGA_LINES, '형아랑 같이')
registerLines(BANJJAK_LINES, '반짝반짝 습관 놀이')
void loadRecordings()
void loadPremade() /* 구글 고급 목소리 파일 목록 */
installTapGuard(document) /* 형 방: 누른 때 기록·연타 막기 (소리 관리자) */
/* 14차 A-1: 「켜고 20초 뒤 소리 파일 전부 받기」 없앰 (노는 중 렉 원인) — 부모 설정 「소리 모두 받아 두기」에서만 */
/* 2026-12-08: 「쓰기 먼저」는 우선 꺼 둠 (이미 켜져 있던 태블릿도 한 번만 끔 — 부모 설정 맨 위에서 다시 켤 수 있음) */
/* 19차 B: 그림체 (부모 설정 「든든이 그림체」) — 그림 함수들이 이 값을 보고 새 그림/예전 그림을 그림 */
const applyArt = () => { const a = settingsStore.get().dunArt; setArtStyle(a); setRestyle(a !== 'old') }
applyArt()
settingsStore.subscribe(applyArt)
watchRestyle(document) /* 19차 B 3단계: 옛 그림도 화면에 붙을 때 새 그림체 테두리·음영으로 */
if (!localStorage.getItem(k('writeFirstOff1'))) { settingsStore.patch({ writeFirst: false }); localStorage.setItem(k('writeFirstOff1'), '1') }
/* 21차 (2026-12-22, 부모 요청): 형 방은 「쓰기 먼저」 다시 켬 — 하루 처음 5개, 다른 놀이 10분마다 다시 5개 (한 번만 켜고, 그 뒤엔 부모 설정을 따름) */
if (ROOM === 'hyeong' && !localStorage.getItem(k('writeFirstOn2'))) { settingsStore.patch({ writeFirst: true, writeGoal: 5, writeEveryMin: 10 }); localStorage.setItem(k('writeFirstOn2'), '1') }

/* 17차 E-3: 동생 방 하루 놀이 시간 — 「제한 없음」이면 처음 한 번만 30분 (부모가 정한 값·나중에 다시 없앤 것은 그대로 둠) */
if (ROOM === 'dong' && !localStorage.getItem(k('playLimit17'))) { if (!settingsStore.get().dailyLimitMin) settingsStore.patch({ dailyLimitMin: 30 }); localStorage.setItem(k('playLimit17'), '1') }

/* 13차 A-2: 형 방 쓰기 미션 — 예전 「5개」 설정은 한 번만 새 기본값(이름 3번 · 10분 · 미션 3개)으로 */
if (ROOM === 'hyeong' && !localStorage.getItem(k('mission13'))) { const s = settingsStore.get(); settingsStore.patch({ writeFirst: true, writeGoal: s.writeGoal === 5 ? 3 : s.writeGoal, writeEveryMin: s.writeEveryMin || 10, missionName: 3 }); localStorage.setItem(k('mission13'), '1') }

/* 2027-01-02 부모 요청: 미션이 너무 자주 나와 힘들어함 → 지금 값에서 한 번만 5분 늘림 (그 뒤엔 부모 설정을 따름). 쉬는 시간은 playtime.ts 에서 15분 */
if (ROOM === 'hyeong' && !localStorage.getItem(k('writeEvery5more'))) { settingsStore.patch({ writeEveryMin: settingsStore.get().writeEveryMin + 5 }); localStorage.setItem(k('writeEvery5more'), '1') }
/* 2027-01-02 부모 요청: 형 방은 미션이 있으니 쉬는 시간은 뺌 (한 번만 끔 — 부모 설정에서 다시 켤 수 있음. 미션이 없는 동생 방은 그대로) */
if (ROOM === 'hyeong' && !localStorage.getItem(k('restOff1'))) { settingsStore.patch({ restReminder: false }); localStorage.setItem(k('restOff1'), '1') }

/* 33번 2-1: 영어 문제는 1단계(낱말 하나)부터 — 한 번만 (부모 설정 배움 기록에서 바꿀 수 있음) */
if (ROOM === 'hyeong' && !localStorage.getItem(k('enOne33'))) { setParentStage('en', 1); localStorage.setItem(k('enOne33'), '1') }

/* 2027-01-02 부모 요청 「전체 문제 수준을 더 낮춰 줘」: 한글·수·생각도 1단계부터 (듣고 그림 고르기) — 한 번만 */
if (ROOM === 'hyeong' && !localStorage.getItem(k('koOne33'))) { setParentStage('ko', 1); setParentStage('num', 1); setParentStage('think', 1); localStorage.setItem(k('koOne33'), '1') }

/* 2027-01-02 부모 요청 「우선 최하로 맞추고 한글·영어 균형 있게 다시」: 모두 1단계에서 시작해 해내면 저절로 (한글·영어는 같이) 오름 — 한 번만 */
if (ROOM === 'hyeong' && !localStorage.getItem(k('allOne35'))) { restartAll(); setStep(1); localStorage.setItem(k('allOne35'), '1') }

void dropRedo().then(resumeGet) /* 받다가 만 소리 이어 받기 · */ /* 다시 만든 소리의 옛 파일 지우기 */

/* 게임 화면(공룡나라 등) 안에서 바뀐 기록을 게임방에도 바로 반영 (같은 주소의 다른 창에서만 storage 이벤트가 옴) */
window.addEventListener('storage', (e) => {
  if (e.key === stickerStore.key) stickerStore.reload()
  if (e.key === rescueStore.key) rescueStore.reload()
})

/* 안내 음성·스티커 주기 같은 흐름이 두 번 실행되지 않도록 StrictMode 는 쓰지 않음 */
/* 형 방에서만 쓰는 창구(스펠링·한글 낱말)는 형 방에서만 받아서 먼저 준비 (17차). 못 받아도 화면은 뜸 */
const hyeongReady: Promise<unknown> = ROOM === 'dong' ? Promise.resolve() : import('./hyeongBoot').catch(() => undefined)
const boot = () => createRoot(document.getElementById('root')!).render(<App />)
/* 14차 E · 17차 두 방: 그림 목록(Fluent 이모지 그림 index.json, 미리 받아 둔 작은 파일)을 읽은 뒤 시작 — 첫 화면부터 새 그림 */
if (has('clay')) void Promise.race([Promise.all([loadPics(), hyeongReady]), new Promise((r) => setTimeout(r, 1500))]).then(() => { applyClayArt(); installPics(); boot() })
else boot()
startFpsMeter() /* ?fps=1 일 때만 화면 구석에 fps 표시 (점검용) */
startPerfLog() /* 19차: ?perf=1 일 때만 50ms 넘는 긴 작업 기록 (점검용) */
if (ROOM === 'dong') installPoke() /* 17차: 빈 곳을 눌러도 작은 반응 */
if (has('calm')) installAnimGovernor() /* 14차 A-3: 무한 반복 움직임 한 화면 3개까지 · 말하는 동안 배경 멈춤 */

/* 13차 H: 로봇 안내 → 든든이 — 1단계 복사본(따라 쓰기)이 친구 그림을 게임방 든든이로 (그림체 설정을 따름) */
;(window as unknown as { ddDundun?: (s: number) => string }).ddDundun = (size) => `<svg width="${size}" height="${size}" viewBox="0 0 200 160" aria-hidden="true">${dundunSVG('happy', true)}</svg>`
