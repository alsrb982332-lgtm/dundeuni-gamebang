import { lazy, type ComponentType, type LazyExoticComponent } from 'react'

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
  /** 메인 화면에서 한 줄을 다 차지하는 카드 (12차: 상상 놀이) */
  wide?: boolean
}
export type LegacyGame = Base & { kind: 'legacy'; src: string }
export type ModuleGame = Base & { kind: 'module'; component: LazyExoticComponent<ComponentType<GameProps>> }
export type Game = LegacyGame | ModuleGame

export const GAMES: Game[] = [
  { id: 'dino', name: '든든 공룡나라', color: '#5DBB6B', kind: 'legacy', src: 'legacy/dino/index.html' },
  { id: 'trace', name: '따라 쓰기 놀이', color: '#5C9FDA', kind: 'legacy', src: 'legacy/trace/index.html' },
  { id: 'blocks', name: '든든 블록 놀이', color: '#E58F3E', kind: 'legacy', src: 'legacy/blocks/index.html' },
  { id: 'maeum-nalssi', name: '마음 날씨', color: '#E9B92A', kind: 'module', component: lazy(() => import('./maeum-nalssi')), host: 'hyeonga-rang' },
  /* 12차: 메인 2×2 + 맨 아래 한 줄 — 영어 마을이 상상 놀이 자리로, 상상 놀이는 맨 아래 넓은 카드 */
  { id: 'english-town', name: '든든 영어 마을', color: '#4FB6C9', kind: 'module', component: lazy(() => import('./english-town')) },
  { id: 'hyeonga-rang', name: '상상 놀이', color: '#DE7BA8', kind: 'module', component: lazy(() => import('./hyeonga-rang')), art: 'sangsang-nori', wide: true },
  { id: 'banjjak-habits', name: '반짝반짝 습관 놀이', color: '#9D7FDA', kind: 'module', component: lazy(() => import('./banjjak-habits')), host: 'hyeonga-rang' },
  /* 다른 게임 안에 들어가는 게임 (메인 카드 없음) */
  { id: 'monster-maker', name: '괴물 그림판', color: '#9D7FDA', kind: 'module', component: lazy(() => import('./monster-maker')), host: 'hyeonga-rang' },
  { id: 'sangsang-dohwaji', name: '상상도화지', color: '#5DBB6B', kind: 'module', component: lazy(() => import('./sangsang-dohwaji')), host: 'hyeonga-rang' },
  { id: 'puzzle', name: '쏙쏙 퍼즐', color: '#DE7BA8', kind: 'module', component: lazy(() => import('./puzzle')), host: 'hyeonga-rang' },
  { id: 'alpha-monster', name: '알파벳 몬스터', color: '#8CC56F', kind: 'module', component: lazy(() => import('./alpha-monster')), host: 'hyeonga-rang' },
  /* 16차: 소리로 노는 놀이 (동물·공룡·괴물 울음소리 맞히기 · 기억 · 합창단) */
  { id: 'sound-quiz', name: '누구 소리일까?', color: '#E58F3E', kind: 'module', component: lazy(() => import('./sound-quiz')), host: 'hyeonga-rang' },
]

/** 메인 화면에 카드로 나오는 게임 */
export const MAIN_GAMES = GAMES.filter((g) => !g.host)

export const gameById = (id: string | undefined) => GAMES.find((g) => g.id === id)
