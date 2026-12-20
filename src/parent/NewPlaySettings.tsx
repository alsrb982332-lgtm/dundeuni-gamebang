import { Tap } from '../shared/Tap'
import { settingsStore, useSettings } from '../shared/settings'

/* 19차: 부모 설정 — 💃 든든 댄스파티 · 🪞 매직미러 (방마다 켜고 끄기는 「켜고 끄기」 탭) */
function Seg<T extends string | number>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return <div className="seg">{options.map(([v, label]) => <Tap key={String(v)} aria-pressed={v === value} onTap={() => onChange(v)}>{label}</Tap>)}</div>
}

export default function NewPlaySettings() {
  const s = useSettings()
  const set = settingsStore.patch
  return (
    <>
      <h3>💃 댄스파티</h3>
      <div className="name-row">시작 안전 안내<Seg value={s.danceSafety === false ? 0 : 1} options={[[1, '켜기'], [0, '끄기']]} onChange={(v) => set({ danceSafety: v === 1 })} /></div>
      <div className="name-row">노래 가사 글자<Seg value={s.danceLyrics ? 1 : 0} options={[[0, '숨기기'], [1, '보이기']]} onChange={(v) => set({ danceLyrics: v === 1 })} /></div>
      <p className="note">노래는 모두 작곡가가 알려지지 않은 전래 동요·옛 민요 멜로디(+ 새로 지은 가사)와 든든이 주제곡이에요. 음원 파일 없이 앱 안에서 악보로 연주해요. 점수·채점은 없어요.</p>
      <h3>🪞 매직미러</h3>
      <div className="name-row">한 번에 놀 시간<Seg value={s.mirrorMin ?? 10} options={[[5, '5분'], [10, '10분'], [15, '15분'], [20, '20분']]} onChange={(v) => set({ mirrorMin: v })} /></div>
      <div className="name-row">표정 마법사 미션<Seg value={s.mirrorMission === false ? 0 : 1} options={[[1, '켜기'], [0, '끄기']]} onChange={(v) => set({ mirrorMission: v === 1 })} /></div>
      <p className="note">카메라 화면과 얼굴 정보는 태블릿 밖으로 나가지 않아요. 얼굴 인식도 태블릿 안에서만 하고, 얼굴 점 좌표는 저장하지 않아요. 찍은 사진은 이 태블릿·이 방에만 (최대 30장) 저장돼요.</p>
    </>
  )
}
