import { useEffect, useMemo, useState } from 'react'
import { Tap } from '../shared/Tap'
import { deleteNamePic, listNamePics, type NamePic } from '../shared/namePics'

/* 24차 (2026-12-26): 부모 설정 「✏️ 이름 쓰기 그림 모음」 — 날마다 그 낱말을 처음 쓴 그림을 날짜순으로
   연한 글씨(본보기) 위에 아이가 그은 선. 낱말마다 묶어서 첫날과 최근을 나란히 → 나아지는지 한눈에 */
const HINT = ['점선+화살표', '점선만', '흐린 글자만']
const dayLabel = (d: string) => { const [, m, dd] = d.split('-'); return `${+m}월 ${+dd}일` }

export function NamePicsPanel() {
  const [rows, setRows] = useState<NamePic[] | null>(null)
  const [word, setWord] = useState<string>('')
  const [big, setBig] = useState<NamePic | null>(null)
  useEffect(() => { void listNamePics().then(setRows) }, [])
  const words = useMemo(() => [...new Set((rows ?? []).map((r) => r.w))], [rows])
  const w = word && words.includes(word) ? word : words[0] ?? ''
  const list = (rows ?? []).filter((r) => r.w === w)
  if (!rows) return <p className="note">불러오는 중…</p>
  if (!rows.length) return <p className="note">아직 모인 그림이 없어요. 따라 쓰기에서 이름을 다 쓰면 <b>그날 처음 쓴 그림</b>이 여기에 날짜별로 모여요.</p>
  const first = list[0], last = list[list.length - 1]
  return (
    <>
      {words.length > 1 && (
        <div className="seg" style={{ flexWrap: 'wrap' }}>
          {words.map((x) => <Tap key={x} aria-pressed={x === w} onTap={() => setWord(x)}>{x}</Tap>)}
        </div>
      )}
      {list.length > 1 && (
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', margin: '10px 0' }}>
          {[['처음', first], ['최근', last]].map(([label, r]) => (
            <figure key={label as string} style={{ margin: 0, flex: '1 1 260px', background: 'var(--chip)', borderRadius: 16, padding: 10 }}>
              <figcaption style={{ marginBottom: 6 }}><b>{label as string}</b> · {dayLabel((r as NamePic).day)}</figcaption>
              <img src={(r as NamePic).pic} alt="" style={{ width: '100%', background: '#fff', borderRadius: 10 }} />
            </figure>
          ))}
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 10 }}>
        {[...list].reverse().map((r) => (
          <Tap key={r.id} onTap={() => setBig(r)} style={{ background: 'var(--chip)', borderRadius: 14, padding: 8, display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'stretch', border: 0 }}>
            <img src={r.pic} alt={`${dayLabel(r.day)} ${r.w}`} style={{ width: '100%', background: '#fff', borderRadius: 8 }} />
            <small>{dayLabel(r.day)}{r.stars ? ' · ' + '⭐'.repeat(r.stars) : ''}</small>
          </Tap>
        ))}
      </div>
      <p className="note">날마다 낱말마다 <b>그날 처음 쓴 그림 한 장</b>만 모아요(한 방 400장까지). 연한 회색이 본보기 글씨, 색 선이 아이가 그은 선이에요. 그림은 <b>이 태블릿에만</b> 있고 기록 백업 파일에는 들어가지 않아요.</p>
      {big && (
        <div role="dialog" onClick={() => setBig(null)} style={{ position: 'fixed', inset: 0, zIndex: 90, background: 'rgba(40,30,20,.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: 22, padding: 18, maxWidth: 'min(94vw, 900px)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <b>{dayLabel(big.day)} · {big.w}</b>
            <img src={big.pic} alt="" style={{ width: '100%', borderRadius: 12 }} />
            <small>도움: {HINT[big.hint] ?? '—'}{big.stars ? ' · 별 ' + big.stars + '개' : ''}</small>
            <div className="start-row" style={{ justifyContent: 'flex-end' }}>
              <Tap className="toolbtn" onTap={() => { const a = document.createElement('a'); a.href = big.pic; a.download = `이름쓰기-${big.day}.png`; a.click() }}>⬇️ 내려받기</Tap>
              <Tap className="toolbtn" onTap={() => { if (!confirm('이 그림을 지울까요?')) return; void deleteNamePic(big.id).then(() => { setBig(null); return listNamePics().then(setRows) }) }}>🗑️ 지우기</Tap>
              <Tap className="toolbtn" onTap={() => setBig(null)}>닫기</Tap>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
