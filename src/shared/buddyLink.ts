/* 내 친구 버디 (2026-12-31, 형 방): 집 PC 에서 따로 도는 영어 대화 친구를 게임방 안에 띄움
   - 버디는 이 저장소에 없음. 여기에는 「어디로 여는지」만 — 주소는 이 기기에만 저장(settings.buddyUrl), 코드·커밋에는 넣지 않음
   - 비어 있으면 PC 자기 주소(localhost). 태블릿은 버디 첫 화면의 「게임방에 버디 연결하기」 → ?buddy= 로 넘어와 어른이 한 번 확인 */
import { settingsStore } from './settings'

export const BUDDY_LOCAL = 'http://localhost:8790/'
/** 받아 주는 주소: 이 기기 자신(localhost) 또는 우리 집 사설 연결(https://기기.이름.ts.net) 만 */
export function buddyAddress(raw: string | null | undefined): string {
  const v = (raw ?? '').trim()
  const s = v && !/^[a-z]+:\/\//i.test(v) ? 'https://' + v : v
  try {
    const u = new URL(s)
    if (u.username || u.password) return ''
    if (u.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(u.hostname)) return u.origin + '/'
    if (u.protocol === 'https:' && /^[a-z0-9-]+\.[a-z0-9-]+\.ts\.net$/.test(u.hostname)) return u.origin + '/'
  } catch { /* 주소가 아님 */ }
  return ''
}
export const buddyUrl = (s = settingsStore.get()) => buddyAddress(s.buddyUrl) || BUDDY_LOCAL

/** 처음 열 때 ?buddy=주소 로 왔으면 어른에게 묻고 저장 (주소 칸에서는 바로 지움) */
export function takeBuddyLink() {
  const q = new URLSearchParams(location.search), raw = q.get('buddy')
  if (raw === null) return
  q.delete('buddy')
  const rest = q.toString()
  history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash)
  const url = buddyAddress(raw)
  if (!url || url === buddyUrl()) return
  if (confirm(`어른 확인: 이 태블릿의 「내 친구 버디」를 우리 집 PC 에 연결할까요?\n\n${url}`)) settingsStore.patch({ buddyUrl: url })
}
