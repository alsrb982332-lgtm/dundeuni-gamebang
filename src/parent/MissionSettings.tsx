import { Tap } from '../shared/Tap'
import { settingsStore, useSettings, type Settings } from '../shared/settings'
import { missionStore, myName, nameLeft, openNow, today } from '../shared/mission'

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
      <h3>그날 처음 「내 이름 쓰기」 횟수</h3>
      <Seg value={s.missionName ?? 3} options={[[1, '1번'], [3, '3번'], [5, '5번']]} onChange={(v) => set({ missionName: v })} />
      <h3>미션 간격 (다른 놀이를 한 시간)</h3>
      <Seg value={s.writeEveryMin} options={[[10, '10분'], [15, '15분'], [20, '20분'], [30, '30분']]} onChange={(v) => set({ writeEveryMin: v })} />
      <h3>미션 하나에 쓸 개수</h3>
      <Seg value={s.writeGoal} options={[[1, '1개'], [3, '3개'], [5, '5개']]} onChange={(v) => set({ writeGoal: v })} />
      {!name && <p className="note" style={{ color: '#C0392B' }}>⚠️ 이름을 넣어 주세요 — 「아이·가족 › 이름 쓰기 낱말」이나 「성까지 쓴 이름」에 이 방 아이 이름이 없어서 지금은 ㄱ·ㄴ·ㄷ 로 대신 써요.</p>}
      <p className="note">
        그날 처음 「놀러 가기」를 누르면 메인을 거치지 않고 이름 쓰기가 바로 열려요 (1번째 점선과 화살표 · 2번째 점선만 · 3번째 흐린 글자만). 다 쓰면 메인이 열려요.
        다른 놀이를 {s.writeEveryMin}분 하면 하던 판이 끝난 뒤(5분이 더 지나면 저장하고) 「똑똑! 쓰기 미션이 왔어!」 봉투가 나오고, {s.writeGoal}개를 쓰면 하던 놀이로 돌아가요.
        미션은 한글 → 숫자 → 영어 차례로 바뀌어요. 마음일기는 잠그지 않고 시간도 세지 않아요. 잘 시간 알림 뒤에는 새 미션이 없어요.
      </p>
      <p className="note">오늘: 이름 쓰기 {m.nameDone}번{nameLeft() > 0 ? ` (${nameLeft()}번 남음)` : ''} · 미션 {m.count}번 · 다른 놀이 {Math.floor(m.otherSec / 60)}분{m.cur ? ` · 지금 미션 ${m.cur.done}/${m.cur.items.length}` : ''}</p>
      <div className="seg">
        <Tap className="toolbtn" onTap={openNow}>지금 바로 열어 주기</Tap>
        {nameLeft() > 0 && <Tap className="toolbtn" onTap={() => missionStore.set({ ...today(), nameDone: s.missionName ?? 3, cur: null })}>오늘 이름 쓰기 건너뛰기</Tap>}
      </div>
    </section>
  )
}
