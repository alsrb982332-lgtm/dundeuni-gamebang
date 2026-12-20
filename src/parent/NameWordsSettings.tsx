import { Tap } from '../shared/Tap'
import { NAME_WHO, nameWordDefaults, nameWordsOf, settingsStore, useSettings, type NameWho, type NameWord } from '../shared/settings'

/* 19차: 부모 설정 「이름 쓰기 낱말」 — 따라 쓰기 「이름」 단계에서 쓸 낱말과 누구 이름인지
   이 태블릿에만 저장(dundeuni:settings nameWords — 두 방이 같이 씀). 비우면 기본 낱말로 돌아감 */
export function NameWordsSettings() {
  const s = useSettings()
  const list = nameWordsOf(s)
  const put = (next: NameWord[]) => settingsStore.patch({ nameWords: next })
  const edit = (i: number, p: Partial<NameWord>) => put(list.map((x, j) => (j === i ? { ...x, ...p } : x)))
  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= list.length) return
    const n = [...list]; [n[i], n[j]] = [n[j], n[i]]; put(n)
  }
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {list.map((x, i) => (
          <div key={i} style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', background: 'var(--chip)', borderRadius: 16, padding: '8px 10px' }}>
            <b style={{ width: 26, textAlign: 'center' }}>{i + 1}</b>
            <input className="text-in" style={{ width: 130 }} value={x.w} maxLength={6} aria-label={`${i + 1}번 낱말`}
              onChange={(e) => edit(i, { w: e.target.value.replace(/[^가-힣ㄱ-ㅎㅏ-ㅣ]/g, '') })} />
            <div className="seg">
              {NAME_WHO.map(([k, label]) => <Tap key={k} aria-pressed={x.who === k} onTap={() => edit(i, { who: k as NameWho })}>{label}</Tap>)}
            </div>
            <Tap className="toolbtn" aria-label="위로" onTap={() => move(i, -1)}>▲</Tap>
            <Tap className="toolbtn" aria-label="아래로" onTap={() => move(i, 1)}>▼</Tap>
            <Tap className="toolbtn" aria-label="빼기" onTap={() => put(list.filter((_, j) => j !== i))}>✕</Tap>
          </div>
        ))}
      </div>
      <div className="start-row" style={{ justifyContent: 'flex-start' }}>
        {list.length < 12 && <Tap className="toolbtn" onTap={() => put([...list, { w: '', who: 'etc' }])}>➕ 낱말 더하기</Tap>}
        <Tap className="toolbtn" onTap={() => put(nameWordDefaults())}>↩️ 처음 낱말로</Tap>
      </div>
      <p className="note">
        따라 쓰기 「📛 이름」에서 이 순서대로 이름 카드가 나와요. 어떤 한글이든 자음·모음 획순(시작점 초록 점 + 화살표)으로 한 글자씩 따라 쓰고,
        다 쓰면 한 줄로 합쳐지며 그 사람 아바타가 칭찬해 줘요. 낱말은 <b>이 태블릿에만</b> 저장되고 두 방이 같이 써요.
      </p>
    </>
  )
}
