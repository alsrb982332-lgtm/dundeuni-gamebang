import { useState } from 'react'
import { Tap } from '../shared/Tap'
import { GAMES, hostOf, inRoom } from '../games/registry'
import { isBabyRoom } from '../shared/room'
import { minutesText, recentOpens, resetUsage, usageStore, type GameUse } from './usage'
import css from './parent.module.css'

/* 부모 설정 맨 위: 어떤 놀이를 많이 했을까? (12차) — 기록은 src/parent/usage.ts */
type Row = { id: string; name: string; sub: boolean; g?: GameUse }

const inside = (g: (typeof GAMES)[number]) => GAMES.find((h) => h.id === (isBabyRoom() ? hostOf(g) : g.host))?.name
export function UsagePanel() {
  const u = usageStore.use()
  const [sort, setSort] = useState<'opens' | 'sec' | 'week'>('opens')
  const [armed, setArmed] = useState(false)
  const [open, setOpen] = useState(false)
  const key = (g?: GameUse) => (!g ? 0 : sort === 'opens' ? g.opens : sort === 'sec' ? g.sec : recentOpens(g))

  const rows: Row[] = []
  const tops = GAMES.filter((g) => !isBabyRoom() || inRoom(g)).map((g) => ({ id: g.id, name: g.name + (inside(g) ? ` (${inside(g)} 안)` : ''), sub: false, g: u.games[g.id] }))
    .sort((a, b) => key(b.g) - key(a.g))
  for (const t of tops) {
    rows.push(t)
    if (!open) continue
    Object.entries(u.games).filter(([id]) => id.startsWith(t.id + '/'))
      .sort((a, b) => key(b[1]) - key(a[1]))
      .forEach(([id, g]) => rows.push({ id, name: g.name || id.split('/')[1], sub: true, g }))
  }
  const hasSub = Object.keys(u.games).some((id) => id.includes('/'))
  const quiet = tops.filter((t) => recentOpens(t.g) === 0).map((t) => t.name.replace(/ \(.*\)$/, ''))

  return (
    <>
      <div className="name-row">순서<div className="seg">
        {([['opens', '많이 연 순'], ['week', '최근 7일'], ['sec', '오래 논 순']] as const).map(([v, l]) => <Tap key={v} aria-pressed={sort === v} onTap={() => setSort(v)}>{l}</Tap>)}
      </div></div>
      <table className={css.usage}>
        <thead><tr><th>놀이</th><th>연 횟수</th><th>최근 7일</th><th>논 시간</th><th>마지막</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className={(r.sub ? css.usageSub : '') + (!r.sub && recentOpens(r.g) === 0 ? ' ' + css.usageQuiet : '')}>
              <td>{r.sub ? '└ ' : ''}{r.name}</td>
              <td>{r.g?.opens ?? 0}번</td>
              <td>{recentOpens(r.g)}번</td>
              <td>{r.sub ? '' : minutesText(r.g?.sec ?? 0)}</td>
              <td>{r.g?.last ? r.g.last.slice(5).replace('-', '/') : '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {hasSub && <Tap className="toolbtn" onTap={() => setOpen(!open)}>{open ? '게임 안 놀이 접기' : '게임 안 놀이도 보기 (영어 마을 놀이 5개 등)'}</Tap>}
      <p className="note">
        {u.since} 부터 센 기록이에요. 「연 횟수」는 메인 화면이나 상상 놀이에서 그 게임을 연 횟수, 「논 시간」은 그 게임 화면에 있던 시간이에요.
        {quiet.length > 0 && <> 최근 7일 동안 열지 않은 놀이: <b>{quiet.join(', ')}</b>.</>}
      </p>
      <Tap className="danger" onTap={() => {
        if (!armed) { setArmed(true); setTimeout(() => setArmed(false), 3000); return }
        setArmed(false); resetUsage()
      }}>{armed ? '한 번 더 누르면 처음부터 다시 세요' : '놀이 기록 처음부터 다시 세기'}</Tap>
    </>
  )
}
