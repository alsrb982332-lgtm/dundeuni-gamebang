import { Tap } from '../shared/Tap'
import { settingsStore, useSettings } from '../shared/settings'
import { autoLogStore, WHY } from '../shared/presence'

/* 18차 12번: 조용한 시간 + 저절로 나온 소리 기록 (부모 설정 「시간·규칙」) */
const HOURS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`)

export function QuietSettings() {
  const s = useSettings()
  const on = s.quietOn !== false
  const set = (p: Partial<typeof s>) => settingsStore.set((v) => ({ ...v, ...p }))
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <Tap className={'toolbtn' + (on ? ' on' : '')} onTap={() => set({ quietOn: !on })}>{on ? '🌙 켜짐' : '꺼짐'}</Tap>
        <label>부터 <select value={s.quietFrom ?? '22:00'} onChange={(e) => set({ quietFrom: e.target.value })} disabled={!on}>{HOURS.map((h) => <option key={h}>{h}</option>)}</select></label>
        <label>까지 <select value={s.quietTo ?? '07:00'} onChange={(e) => set({ quietTo: e.target.value })} disabled={!on}>{HOURS.map((h) => <option key={h}>{h}</option>)}</select></label>
      </div>
      <p className="note">이 시간에는 저절로 나오는 말(쉬는 시간 · 잘 시간 · 쓰기 미션 · 다시 말하기 · 인사)이 그림으로만 나와요. 아이가 직접 누른 소리는 나요.
        시간과 상관없이, 5분 동안 아무도 누르지 않으면 소리가 모두 꺼지고 놀이 시간도 세지 않아요. 화면 꺼짐 방지도 풀려서 태블릿이 스스로 꺼져요.</p>
    </div>
  )
}

const fmt = (t: number) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }

export function AutoLogPanel() {
  const { list } = autoLogStore.use()
  if (!list.length) return <p className="note">아직 기록이 없어요. 아이가 누르지 않았는데 나온(또는 막은) 말이 여기에 최근 50개까지 남아요.</p>
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <div style={{ maxHeight: 320, overflow: 'auto', display: 'grid', gap: 4, fontSize: 15 }}>
        {list.map((e, i) => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: '92px 22px 1fr', gap: 6, alignItems: 'baseline', opacity: e.played ? 1 : 0.75 }}>
            <span>{fmt(e.at)}</span>
            <span aria-label={e.played ? '소리 남' : '소리 안 남'}>{e.played ? '🔊' : '🔇'}</span>
            <span><b>{WHY[e.why] ?? '그 밖의 말'}</b> · {e.text || '(효과음)'}{e.note ? <small> — {e.note}</small> : null}</span>
          </div>
        ))}
      </div>
      <Tap className="toolbtn" onTap={() => autoLogStore.set({ version: 1, list: [] })}>기록 비우기</Tap>
    </div>
  )
}
