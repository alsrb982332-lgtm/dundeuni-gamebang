import { useState } from 'react'
import { BUDDY_LOCAL, buddyAddress, buddyUrl } from '../shared/buddyLink'
import { settingsStore, useSettings } from '../shared/settings'
import { Tap } from '../shared/Tap'

/* 내 친구 버디 연결 (이 기기에만 저장) */
export function BuddySettings() {
  const s = useSettings()
  const [v, setV] = useState(s.buddyUrl ?? '')
  const [msg, setMsg] = useState('')
  const save = () => {
    if (!v.trim()) { settingsStore.patch({ buddyUrl: '' }); return setMsg('비워 두었어요 — 이 기기(PC)에서 켠 버디를 열어요.') }
    const u = buddyAddress(v)
    if (!u) return setMsg('버디 주소가 아니에요. https:// 로 시작해서 .ts.net 으로 끝나는 주소를 넣어 주세요.')
    settingsStore.patch({ buddyUrl: u }); setV(u); setMsg('저장했어요. 이제 버디 카드를 누르면 이 주소로 열려요.')
  }
  return (
    <>
      <div className="name-row">
        <input className="text-in" style={{ flex: 1, minWidth: 260 }} type="url" inputMode="url" autoComplete="off" placeholder="https://….ts.net" value={v} onChange={(e) => setV(e.target.value)} />
        <Tap className="big-btn soft" onTap={save}>저장</Tap>
      </div>
      {msg && <p className="note"><b>{msg}</b></p>}
      <p className="note">
        버디는 <b>집 PC 에서 도는 영어 대화 친구</b>예요. PC 가 켜져 있고 버디(start.bat)가 켜져 있어야 놀 수 있어요. 꺼져 있으면 「버디가 자고 있어」가 나와요.
        PC 에서 게임방을 열면 이 칸을 비워 두면 되고, 태블릿은 Tailscale 을 연결한 뒤 버디를 한 번 직접 열어 「게임방에 버디 연결하기」를 누르면 저절로 채워져요.
        주소는 이 기기에만 저장돼요. 지금 여는 주소: {buddyUrl(s) === BUDDY_LOCAL ? '이 기기(PC)' : buddyUrl(s)}
      </p>
      <p className="note">처음 열 때 브라우저가 마이크 · 카메라 · 「로컬 네트워크」 허락을 물으면 어른이 한 번 허용해 주세요. 거울(내 얼굴)은 화면에 비추기만 하고 찍거나 저장하지 않아요.</p>
    </>
  )
}
