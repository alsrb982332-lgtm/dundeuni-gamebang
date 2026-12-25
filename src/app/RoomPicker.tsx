import { Tap } from '../shared/Tap'
import { sfx, unlockAudio } from '../shared/sfx'
import { roomTitle, useSettings, type Role } from '../shared/settings'
import css from './app.module.css'

/* 18차 (2026-12-10): 예전 주소(/dundeuni-gamebang/) = 부모용 「방 고르기」 (11번 의뢰서 A-5)
   - 두 아이 아바타 카드 → 누르면 그 방 주소로 이동 (방 안에는 다른 방으로 가는 버튼이 없음)
   - 아래에 「이 방을 홈 화면에 추가하는 방법」
   - 예전에 홈 화면에 추가한 아이콘도 이 화면을 엶 */
const ROOMS: { id: Role; bg: string; sub: string }[] = [
  { id: 'hyeong', bg: '#E3F4DA', sub: '형아 방 · 초록 든든이 아이콘' },
  { id: 'dong', bg: '#FFF0B3', sub: '아기 방 · 알껍질 든든이 아이콘' },
]

/* 14차: 방 고르기 그림도 점토 그림 (아바타 동물이 점토 그림에 있으면 그 동물, 없으면 든든이) */
const CLAY: Record<string, string> = { bear: 'friends/bear-joy', bunny: 'friends/rabbit-joy', rabbit: 'friends/rabbit-joy', chick: 'friends/chick-joy' }
const clayPic = (kind: string, id: Role) => `./art/clay/${CLAY[kind] ?? (id === 'hyeong' ? 'dundun/cheer' : 'dundun/wave')}.webp`

export function RoomPicker() {
  const s = useSettings()
  const open = (id: Role) => { unlockAudio(); sfx.pop(); window.location.href = `./${id}/` }
  return (
    <main className={css.picker}>
      <h1 className={css.pickerTitle}>어느 방으로 갈까요?</h1>
      <div className={css.pickerRooms}>
        {ROOMS.map((r) => {
          const a = s.avatars[r.id]
          return (
            <Tap key={r.id} className={css.pickerRoom} style={{ background: r.bg }} aria-label={roomTitle(s, r.id)} onTap={() => open(r.id)}>
              <img src={clayPic(a.kind, r.id)} alt="" draggable={false} className={css.pickerPic} style={{ objectFit: 'contain', width: '100%', height: 'min(24vh, 240px)' }} />
              <b>{roomTitle(s, r.id)}</b>
              <small>{r.sub}</small>
            </Tap>
          )
        })}
      </div>
      <section className={css.pickerHelp}>
        <h2>📱 홈 화면에 방 아이콘 만들기 (어른용)</h2>
        <ol>
          <li>위에서 방을 눌러 그 방을 엽니다.</li>
          <li><b>안드로이드 크롬</b>: 오른쪽 위 ⋮ → 「홈 화면에 추가」(또는 「앱 설치」) → 「설치」.</li>
          <li><b>아이패드 사파리</b>: 공유 버튼(네모에 위 화살표) → 「홈 화면에 추가」 → 이름을 아이 이름으로 바꿔도 돼요 → 「추가」.</li>
          <li>두 방을 모두 추가하면 아이콘이 두 개 생겨요 (초록 든든이 = 형아 방, 노란 바탕 아기 든든이 = 아기 방).</li>
        </ol>
        <p>기록은 방마다 따로 저장돼요. 아이 이름·목소리·소리 크기는 두 방이 같이 써요.</p>
      </section>
    </main>
  )
}
