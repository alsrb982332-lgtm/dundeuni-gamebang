import { Tap } from '../shared/Tap'
import { settingsStore, useSettings, type Settings } from '../shared/settings'
import { missionStore, myName, nameLeft, nameStages, openNow, surnameLen, today } from '../shared/mission'
import { ROOM } from '../shared/room'

/* 13번 A-2: 부모 설정 「✏️ 쓰기 미션」 (형 방) — 켜기·끄기 · 첫 이름 쓰기 횟수 · 미션 간격 · 미션 개수 · 지금 바로 열어 주기 */
function Seg({ value, options, onChange }: { value: number; options: [number, string][]; onChange: (v: number) => void }) {
  return <div className="seg">{options.map(([v, t]) => <Tap key={v} aria-pressed={value === v} onTap={() => onChange(v)}>{t}</Tap>)}</div>
}
export function MissionSettings() {
  const s = useSettings()
  missionStore.use()
  const m = today()
  const set = (p: Partial<Settings>) => settingsStore.patch(p)
  const name = myName(s)
  return (
    <section className="row">
      <h3>✏️ 쓰기 미션 (켜기 · 끄기)</h3>
      <Seg value={s.writeFirst ? 1 : 0} options={[[1, '켜기'], [0, '끄기']]} onChange={(v) => set({ writeFirst: v === 1 })} />
      {name && (<>
        <h3>그날 처음 이름 쓰기: 성 → 이름 → 성+이름</h3>
        <Seg value={surnameLen(name, s)} options={[...Array.from({ length: Math.min(2, [...name].length - 1) }, (_, i) => [i + 1, [...name].slice(0, i + 1).join('') + ' | ' + [...name].slice(i + 1).join('')] as [number, string]), [0, '성 없이 한 글자씩']]} onChange={(v) => set({ surname: { ...(s.surname ?? {}), [ROOM ?? 'hyeong']: v } })} />
        <p className="note">지금: {nameStages(name, surnameLen(name, s)).join(' → ')} (이름은 이 태블릿에만 있어요)</p>
      </>)}
      <h3>미션 간격 (다른 놀이를 한 시간)</h3>
      <Seg value={s.writeEveryMin} options={[[10, '10분'], [15, '15분'], [20, '20분'], [25, '25분'], [30, '30분'], [35, '35분']]} onChange={(v) => set({ writeEveryMin: v })} />
      <h3>한 번에 쓸 낱말 수</h3>
      <Seg value={s.missionWords ?? 1} options={[[1, '1개'], [2, '2개'], [3, '3개']]} onChange={(v) => set({ missionWords: v })} />
      {!name && <p className="note" style={{ color: '#C0392B' }}>⚠️ 이름을 넣어 주세요 — 「아이·가족 › 이름 쓰기 낱말」이나 「성까지 쓴 이름」에 이 방 아이 이름이 없어서 지금은 ㄱ·ㄴ·ㄷ 로 대신 써요.</p>}
      <p className="note">
        그날 처음 「놀러 가기」를 누르면 메인을 거치지 않고 이름 쓰기가 바로 열려요 (성 → 이름 → 성+이름). 다 쓰면 메인이 열려요.
        다른 놀이를 {s.writeEveryMin}분 하면 하던 판이 끝난 뒤(5분이 더 지나면 저장하고) 「똑똑! 쓰기 미션이 왔어!」 봉투가 나오고, 낱말 {s.missionWords ?? 1}개를 세 단계로 조금씩 완성하면 하던 놀이로 돌아가요
        (예: ㅅ → 사 → 산 · 시 → 소 → 시소 · c → ca → cat · 3 → 사과 3개 세기 → 1, 2, 3). 낱말 그림도 단계마다 또렷해져요. 맞는 그림이 있는 낱말만 나와요.
        미션은 한글 → 숫자 → 영어 차례로 바뀌어요. 마음일기는 잠그지 않고 시간도 세지 않아요. 잘 시간 알림 뒤에는 새 미션이 없어요.
      </p>
      <p className="note">오늘: 이름 쓰기 {m.nameDone}번{nameLeft() > 0 ? ` (${nameLeft()}번 남음)` : ''} · 미션 {m.count}번 · 다른 놀이 {Math.floor(m.otherSec / 60)}분{m.cur ? ` · 지금 미션 ${m.cur.done}/${m.cur.items.length}` : ''}</p>
      <div className="seg">
        <Tap className="toolbtn" onTap={openNow}>지금 바로 열어 주기</Tap>
        {nameLeft() > 0 && <Tap className="toolbtn" onTap={() => missionStore.set({ ...today(), nameDone: 3, cur: null })}>오늘 이름 쓰기 건너뛰기</Tap>}
      </div>
    </section>
  )
}
