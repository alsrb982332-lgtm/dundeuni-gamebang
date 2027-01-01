import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import { ROOM, type RoomId } from '../shared/room'
import { dinoOn, ilgiOn } from '../shared/settings'

/* 게임 목록 — 여기에 한 줄만 추가하면 메인 화면에 게임이 나옵니다.

   1단계(그대로 넣기) 게임:  { id, name, kind: 'legacy', src: 'legacy/<id>/index.html' }
     → public/legacy/<id>/index.html 을 게임 화면에 띄움
   2단계(옮긴) 게임:        { id, name, kind: 'module', component: lazy(() => import('./<id>')) }
     → src/games/<id>/index.tsx 의 기본 내보내기 컴포넌트 (필요할 때만 불러옴: React.lazy)

   art: 카드 그림 (src/shared/art/svg.ts 의 GAME_ART 이름, 보통 id 와 같음)
   together: 「둘이 같이」를 골랐을 때 강조할 게임
   host: 메인 카드 없이 다른 게임 「안에」 들어가는 게임 — 그 게임 첫 화면의 입구 버튼으로 열고, 집 버튼을 누르면 그 게임으로 돌아감
         (1단계 복사본의 입구 버튼은 postMessage {type:'dundeuni:open', id} 로 게임방에 부탁함 — LegacyFrame) */

/** openGuest: 이 게임 안에 들어가는 게임(host)을 열기 — 2단계 게임의 입구 버튼용 */
export type GameProps = { onExit: () => void; openGuest?: (id: string) => void }

type Base = {
  id: string
  name: string
  art?: string
  color: string
  together?: boolean
  host?: string
  /** 메인 화면에서 한 줄을 다 차지하는 카드 (12차: 상상 놀이) — 18차 방에서는 쓰지 않음 (2열 카드) */
  wide?: boolean
  /** 18차: 이 게임이 나오는 방 (없으면 두 방 모두) */
  rooms?: RoomId[]
  /** 18차: 방마다 들어가는 곳이 다를 때 (null = 그 방에서는 메인 카드) */
  /** 1단계 복사본에서 모은 별이 있는 게임 (17차: 동생 방 공룡나라는 새 게임이지만 예전 별도 셈) */
  oldStars?: boolean
  roomHost?: Partial<Record<RoomId, string | null>>
}
export type LegacyGame = Base & { kind: 'legacy'; src: string }
export type ModuleGame = Base & { kind: 'module'; component: LazyExoticComponent<ComponentType<GameProps>> }
export type Game = LegacyGame | ModuleGame

/* 18차 (2026-12-11, 부모 요청 「아이마다 할 만한 게임만」 — 11번 의뢰서 B-2·B-3)
   형 방 메인: 공룡나라 · 따라 쓰기 · 블록 · 영어 마을(+ 알파벳 몬스터 집) · 상상 놀이(상상도화지·괴물 그림판·퍼즐·누구 소리일까? + 같이 놀이) · 마음·습관 놀이
   동생 방 메인: 아기 공룡나라 · 동물 소리 놀이 · 상상도화지 · 괴물 그림판 · 쏙쏙 퍼즐 · 마음·습관 놀이 (모두 동생 모드) */
const MonsterLab = lazy(() => import('./monster-lab'))
export const GAMES: Game[] = [
  /* 17차 D-1: 동생 방은 새로 만든 「아기 공룡나라」(baby-dino), 형 방은 1단계 복사본 그대로 */
  ROOM === 'dong'
    ? { id: 'dino', name: '든든 공룡나라', color: '#5DBB6B', kind: 'module', component: lazy(() => import('./baby-dino')), oldStars: true }
    : { id: 'dino', name: '든든 공룡나라', color: '#5DBB6B', kind: 'legacy', src: 'legacy/dino/index.html', oldStars: true, roomHost: { hyeong: 'hyeonga-rang' } /* 28번: 켜면 상상 놀이 안 여섯 번째 칸 */ },
  /* 28번 의뢰서: 로봇·동물 놀이터 — 형 방 메인 첫 자리 (공룡나라가 있던 곳) */
  { id: 'playground', name: '로봇·동물 놀이터', color: '#5DBB6B', kind: 'module', component: lazy(() => import('./playground')), rooms: ['hyeong'] },
  /* 19차: 따라 쓰기는 두 방 모두 — 동생 방은 마음·습관 놀이 묶음 안에서 「📛 이름 쓰기」만 */
  /* 17차 D-6: 동생 방은 「쭉쭉 선 긋기」 (이름 쓰기는 그 안 두 번째 칸) */
  ROOM === 'dong'
    ? { id: 'trace', name: '쭉쭉 선 긋기', color: '#5C9FDA', kind: 'module', component: lazy(() => import('./baby-lines')), roomHost: { hyeong: 'hangul-town', dong: 'baby-imagine' }, oldStars: true }
    : { id: 'trace', name: '따라 쓰기 놀이', color: '#5C9FDA', kind: 'legacy', src: 'legacy/trace/index.html', roomHost: { hyeong: 'hangul-town', dong: 'baby-imagine' } }, /* 13차: 형 방은 한글 마을 안 「쓰기 집」 */
  /* 13차 B: 한글 마을 (형 방 메인) */
  { id: 'hangul-town', name: '한글 마을', color: '#F2A65A', kind: 'module', component: lazy(() => import('./hangul-town')), rooms: ['hyeong'] },
  { id: 'blocks', name: '든든 블록 놀이', color: '#E58F3E', kind: 'legacy', src: 'legacy/blocks/index.html', rooms: ['hyeong'], roomHost: { hyeong: 'num-think' } }, /* 13차 C: 수·생각 놀이터 안 첫 칸 */
  /* 13차 F: 오늘의 학습 — 메인 카드가 아니라 메인 위 띠에서 엶 (host '__main' = 집 버튼은 메인으로) */
  { id: 'today-learn', name: '오늘 하면 재밌는 놀이', color: '#F2B84B', kind: 'module', component: lazy(() => import('./today-learn')), rooms: ['hyeong'], host: '__main' },
  { id: 'num-think', name: '수·생각 놀이터', color: '#6FA8E0', kind: 'module', component: lazy(() => import('./num-think')), rooms: ['hyeong'] },
  { id: 'english-town', name: '든든 영어 마을', color: '#4FB6C9', kind: 'module', component: lazy(() => import('./english-town')), rooms: ['hyeong'] },
  { id: 'hyeonga-rang', name: '상상 놀이', color: '#DE7BA8', kind: 'module', component: lazy(() => import('./hyeonga-rang')), art: 'sangsang-nori', wide: true, rooms: ['hyeong'] },
  /* 17차: 동생 방 — 아기 말놀이 · 아기 수·모양 놀이 · 상상 놀이 묶음 · 오늘의 놀이 길(메인 위 띠) */
  { id: 'baby-words', name: '아기 말놀이', color: '#F2A65A', kind: 'module', component: lazy(() => import('./baby-play/Menus').then((m) => ({ default: m.BabyWords }))), rooms: ['dong'] },
  { id: 'baby-nums', name: '아기 수·모양 놀이', color: '#6FA8E0', kind: 'module', component: lazy(() => import('./baby-play/Menus').then((m) => ({ default: m.BabyNums }))), rooms: ['dong'] },
  { id: 'baby-imagine', name: '상상 놀이', color: '#DE7BA8', kind: 'module', component: lazy(() => import('./baby-play/Imagine')), rooms: ['dong'] },
  { id: 'play-path', name: '오늘의 놀이 길', color: '#F2B84B', kind: 'module', component: lazy(() => import('./play-path')), rooms: ['dong'], host: '__main' },
  /* 29번: 공룡 마을 (형 방 메인, 마음·습관 놀이 자리) — 옛 마음·습관 놀이는 형 방에서만 숨김 (코드·별·스티커 기록은 그대로) */
  { id: 'dino-village', name: '공룡 마을', color: '#E9B92A', kind: 'module', component: lazy(() => import('./dino-village')), rooms: ['hyeong'] },
  /* 18차: 마음·습관 놀이 묶음 (src/games/heart-hub — 공통 묶음 화면 HubScreen) */
  { id: 'heart-hub', name: '마음·습관 놀이', color: '#E9B92A', kind: 'module', component: lazy(() => import('./heart-hub')), rooms: ['dong'] },
  /* 18차-C: 부모 의뢰서 두 개 — 내가 주인공 동화책 · 마음일기 (두 방 모두, 동생 방은 3살 맞춤) */
  { id: 'storybook', name: '내가 주인공 동화책', color: '#F2A65A', kind: 'module', component: lazy(() => import('./storybook')) },
  { id: 'maeum-ilgi', name: '마음일기', color: '#7CC47F', kind: 'module', component: lazy(() => import('./maeum-ilgi')) },
  /* 2026-12-31 (부모 요청): 내 친구 버디 — 집 PC 의 영어 대화 친구를 화면 안에 띄움 (shared/buddyLink.ts). 마음일기를 쉬는 동안 그 자리, 켜면 상상 놀이 안 */
  { id: 'buddy-talk', name: '내 친구 버디', color: '#E8574F', kind: 'module', component: lazy(() => import('./buddy-talk')), host: 'hyeonga-rang', rooms: ['hyeong'] },
  /* 다른 게임 안에 들어가는 게임 (메인 카드 없음 — 방마다 다르면 roomHost) */
  { id: 'maeum-nalssi', name: '마음 날씨', color: '#E9B92A', kind: 'module', component: lazy(() => import('./maeum-nalssi')), host: 'heart-hub', rooms: ['dong'] },
  { id: 'banjjak-habits', name: '반짝반짝 습관 놀이', color: '#9D7FDA', kind: 'module', component: lazy(() => import('./banjjak-habits')), host: 'heart-hub', rooms: ['dong'] },
  { id: 'sound-quiz', name: '누구 소리일까?', color: '#E58F3E', kind: 'module', component: lazy(() => import('./sound-quiz')), host: 'hyeonga-rang', roomHost: { dong: null } },
  { id: 'sangsang-dohwaji', name: '상상도화지', color: '#5DBB6B', kind: 'module', component: lazy(() => import('./sangsang-dohwaji')), host: 'hyeonga-rang', roomHost: { dong: 'baby-imagine' } },
  /* 16차: 새로 만든 「괴물 연구소」(monster-lab — 점토 부품 74개) · 17차: 동생 방도 같은 연구소에 아기 규칙(roomFeatures lab). id 는 같이 씀(켜고 끄기·사용 기록) */
  { id: 'monster-maker', name: '괴물 연구소', color: '#9D7FDA', kind: 'module', component: MonsterLab, host: 'hyeonga-rang', roomHost: { dong: 'baby-imagine' } },
  { id: 'puzzle', name: '쏙쏙 퍼즐', color: '#DE7BA8', kind: 'module', component: lazy(() => import('./puzzle')), host: 'hyeonga-rang', roomHost: { dong: 'baby-imagine' } },
  /* 19차: 든든 댄스파티 · 매직미러 — 형 방 상상 놀이 안 / 동생 방 동물 소리 놀이(누구 소리일까?) 안 (아기 버전, 위치는 roomHost 한 줄로 바꿈) */
  { id: 'dance-party', name: '든든 댄스파티', color: '#9D7FDA', kind: 'module', component: lazy(() => import('./dance-party')), host: 'hyeonga-rang', roomHost: { dong: 'sound-quiz' } },
  { id: 'magic-mirror', name: '매직미러', color: '#4FB6C9', kind: 'module', component: lazy(() => import('./magic-mirror')), host: 'hyeonga-rang', roomHost: { dong: 'sound-quiz' }, rooms: [] /* 21차: 형 방 숨김 · 22차: 동생 방도 숨김 (부모 요청) — 코드는 남겨 둠, 다시 켜려면 rooms 에 방을 넣기 */ },
  /* 18차: 알파벳 몬스터는 형 방 영어 마을 지도 안으로 (11번 의뢰서 B-2) */
  { id: 'alpha-monster', name: '알파벳 몬스터', color: '#8CC56F', kind: 'module', component: lazy(() => import('./alpha-monster')), host: 'english-town', rooms: ['hyeong'] },
]

/** 18차: 이 방에 있는 게임인가 (방 고르기·시험에서는 모두) */
export const inRoom = (g: Game, room: RoomId | null = ROOM, ilgi = ilgiOn(), dino = dinoOn(room)) => (g.id !== 'dino' || !room || dino) && (g.id !== 'maeum-ilgi' || !room || ilgi) && (!room || !g.rooms || g.rooms.includes(room))
/** 23번 의뢰서 4장: 마음일기를 쉬는 동안 그 자리(메인 맨 끝)에 나오는 놀이 — 마음일기를 켜면 원래 있던 놀이 안으로 돌아감. 어느 때나 8장 */
const STAND_IN: Record<RoomId, string> = { hyeong: 'buddy-talk', dong: 'dance-party' }
/** 18차: 이 방에서 이 게임이 들어가는 곳 (없으면 메인 카드) */
export const hostOf = (g: Game, room: RoomId | null = ROOM, ilgi = ilgiOn()): string | undefined =>
  room && !ilgi && STAND_IN[room] === g.id ? undefined : room && g.roomHost && room in g.roomHost ? g.roomHost[room] ?? undefined : g.host
/** 방마다 이름이 다른 게임 (17차: 동생 방 카드 이름) */
const DONG_NAME: Record<string, string> = { dino: '아기 공룡나라', 'sound-quiz': '동물 소리 놀이', trace: '쭉쭉 선 긋기', 'dance-party': '아기 댄스파티', 'monster-maker': '괴물 연구소' }
if (ROOM === 'dong') for (const g of GAMES) if (DONG_NAME[g.id]) g.name = DONG_NAME[g.id]
/** 18차: 방마다 메인 카드 순서 */
const ORDER: Record<RoomId, string[]> = {
  hyeong: ['playground', 'hangul-town', 'num-think', 'english-town', 'hyeonga-rang', 'dino-village', 'storybook', 'maeum-ilgi', STAND_IN.hyeong],
  dong: ['dino', 'baby-words', 'baby-nums', 'sound-quiz', 'baby-imagine', 'heart-hub', 'storybook', 'maeum-ilgi', STAND_IN.dong], /* 17차 C-1 */
}
/** 메인 화면에 카드로 나오는 게임 (마음일기 보이기에 따라 바뀌므로 그릴 때마다 부름) */
export const mainGames = (room: RoomId | null = ROOM, ilgi = ilgiOn(), dino = dinoOn(room)) => {
  const list = GAMES.filter((g) => inRoom(g, room, ilgi, dino) && !hostOf(g, room, ilgi))
  if (!room) return list
  return [...list].sort((a, b) => ORDER[room].indexOf(a.id) - ORDER[room].indexOf(b.id))
}
/** 이 게임 안에 들어가는 게임 (지금 방) */
export const guestsOf = (hostId: string, room: RoomId | null = ROOM, ilgi = ilgiOn(), dino = dinoOn(room)) => GAMES.filter((g) => inRoom(g, room, ilgi, dino) && hostOf(g, room, ilgi) === hostId)

export const gameById = (id: string | undefined) => GAMES.find((g) => g.id === id)
