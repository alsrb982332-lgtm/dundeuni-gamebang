import { cx } from '../cx'
import { guestsOf } from '../../registry'
import { useEffect, useState, type CSSProperties } from 'react'
import { Tap } from '../../../shared/Tap'
import { TitleFriend } from '../../../shared/actor/Live'
import { GameArt, StarSticker } from '../../../shared/art/Art'
import { goThenSay, say, stopVoice } from '../../../shared/useVoice'
import { useAlive } from '../../../shared/useAlive'
import { sfx } from '../../../shared/sfx'
import type { GameId, Settings } from '../progress'

/* 함께 하는 놀이 4가지 (형아랑 같이 시절부터 있던 놀이) */
export const GAMES: { id: GameId; name: string; pic: string; kc: string }[] = [ /* pic 이모지는 놀이 안 제목 띠에만 — 카드는 그림(GAME_ART tg-*) */
  { id: 'bridge', name: '동시에 꾹!', pic: '🌉', kc: '#5C9FDA' },
  { id: 'tower', name: '차례차례 탑', pic: '🧱', kc: '#E58F3E' },
  { id: 'coloring', name: '같이 색칠', pic: '🎨', kc: '#DE7BA8' },
  { id: 'moving', name: '짐 나르기', pic: '📦', kc: '#97BE48' },
]

/* 5차 (2026-12-01): 「상상 놀이」 안에 들어가는 다른 게임들 — 누르면 게임방이 그 게임을 엶 (집 버튼을 누르면 여기로 돌아옴) */
export const GUESTS: { id: string; name: string; pic: string; kc: string; line: string }[] = [
  { id: 'maeum-nalssi', name: '마음 날씨', pic: '🌤️', kc: '#E9B92A', line: '마음 날씨' },
  { id: 'banjjak-habits', name: '반짝반짝 습관 놀이', pic: '🧼', kc: '#9D7FDA', line: '반짝반짝 습관 놀이' },
  { id: 'sangsang-dohwaji', name: '상상도화지', pic: '🖍️', kc: '#5DBB6B', line: '상상도화지' },
  { id: 'puzzle', name: '쏙쏙 퍼즐', pic: '🧩', kc: '#DE7BA8', line: '쏙쏙 퍼즐' },
  { id: 'monster-maker', name: '괴물 연구소', pic: '👾', kc: '#8E6CE0', line: '괴물 연구소!' },
  { id: 'alpha-monster', name: '알파벳 몬스터', pic: '🍽️', kc: '#8CC56F', line: '알파벳 몬스터' },
  { id: 'sound-quiz', name: '누구 소리일까?', pic: '👂', kc: '#E58F3E', line: '누구 소리일까?' },
  { id: 'dance-party', name: '든든 댄스파티', pic: '💃', kc: '#9D7FDA', line: '든든 댄스파티' },
  { id: 'dino', name: '든든 공룡나라', pic: '🦕', kc: '#5DBB6B', line: '든든 공룡나라' }, /* 28번: 부모 설정에서 켰을 때만 (여섯 번째 칸) */
  { id: 'buddy-talk', name: '내 친구 버디', pic: '🤖', kc: '#E8574F', line: '내 친구 버디!' },
  { id: 'magic-mirror', name: '매직미러', pic: '🤳', kc: '#4FB6C9', line: '매직미러' },
]

/* 함께 놀이 하나를 하고 오면 함께 놀이 목록으로 돌아옴 */
let backToTogether = false

type Props = {
  s: Settings; played: number; stars: number; guestsOff: string[]
  onPick: (g: GameId) => void; onGuest?: (id: string) => void; onEnd: () => void; onSettings: () => void
}

/* 상상 놀이 첫 화면: 들어오면 바로 모든 놀이를 고름 (시작 버튼·누가 할까 없음)
   13차 H: 카드는 게임방 그림(이모지 대신), 함께 놀이 4가지는 「함께 놀이」 한 칸 → 누르면 4가지 */
export function Select({ s, played, stars, guestsOff, onPick, onGuest, onEnd, onSettings }: Props) {
  const alive = useAlive()
  const [together, setTogether] = useState(backToTogether)
  const list = GAMES.filter((g) => !s.off.includes(g.id))
  /* 18차: 이 방에서 상상 놀이 안에 들어가는 게임만 (registry 의 hostOf) */
  const mine = new Set(guestsOf('hyeonga-rang').map((g) => g.id))
  const guests = onGuest ? GUESTS.filter((g) => mine.has(g.id) && !guestsOff.includes(g.id)) : []
  useEffect(() => { say(played ? 'more' : 'pick_game') }, [played])
  const openTogether = () => { sfx.pop(); stopVoice(); setTogether(true); say('g_together') }
  const pickGame = async (g: GameId) => {
    backToTogether = true
    sfx.pop()
    stopVoice()
    await goThenSay(() => { if (alive()) onPick(g) }, 'g_' + g)
  }
  const pickGuest = async (id: string, line: string) => {
    backToTogether = false
    sfx.pop()
    stopVoice()
    await goThenSay(() => { if (alive()) onGuest?.(id) }, 'guest_' + id, { text: line })
  }
  return (
    <>
      <header className={cx('top sel-top')}>
        {together && <Tap className={cx('icon small')} aria-label="상상 놀이로" onTap={() => { stopVoice(); backToTogether = false; setTogether(false) }}>◀</Tap>}
        <h1 className={cx('sel-title')}><TitleFriend who="monster" size={1.8} />{together ? '함께 놀이' : '상상 놀이'}</h1>
        <div className={cx('right')}>
          {played > 0 && <Tap className={cx('icon small')} aria-label="오늘은 그만" onTap={onEnd}>🌙</Tap>}
          <div className={cx('stars')}><StarSticker /> {stars}</div>
          <Tap className={cx('icon small')} aria-label="어른 설정" onTap={onSettings}>⚙️</Tap>
        </div>
      </header>
      <main className={cx('screen sel-screen')} data-scroll>
        <div className={cx('games all-games')} data-n={together ? list.length : guests.length + (list.length ? 1 : 0)}>
          {!together && guests.map((g) => (
            <Tap key={g.id} className={cx('gcard')} style={{ '--kc': g.kc } as CSSProperties} aria-label={g.name} onTap={() => pickGuest(g.id, g.line)}>
              <GameArt id={g.id} className={cx('gart')} />
              <span className={cx('gn')}>{g.name}</span>
            </Tap>
          ))}
          {!together && list.length > 0 && (
            <Tap className={cx('gcard g-together')} style={{ '--kc': '#DE7BA8' } as CSSProperties} aria-label="함께 놀이" onTap={openTogether}>
              <GameArt id="hyeonga-rang" className={cx('gart')} />
              <span className={cx('gn')}>함께 놀이</span>
            </Tap>
          )}
          {together && list.map((g) => (
            <Tap key={g.id} className={cx('gcard g-' + g.id)} style={{ '--kc': g.kc } as CSSProperties} aria-label={g.name} onTap={() => pickGame(g.id)}>
              <GameArt id={'tg-' + g.id} className={cx('gart')} />
              <span className={cx('gn')}>{g.name}</span>
            </Tap>
          ))}
        </div>
      </main>
    </>
  )
}
