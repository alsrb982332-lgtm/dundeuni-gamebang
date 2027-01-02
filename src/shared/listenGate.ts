import { onVoicePlay } from './audioBus'

/* 2027-01-02 부모: 「동생 방도 다 듣고 고르게 — 그냥 막 눌러 버림」 → 문제 말이 끝날 때까지 답 카드를 흐리게 하고 안 눌리게 (두 방)
   - 닫힘: 새 문제가 나왔을 때(freshAsk) · 목소리가 나오는 동안. 열림: 조용해지고 0.45초 뒤, 소리가 아예 없으면 2.5초 뒤, 길어도 12초
   - 답 카드(또는 카드 상자)에는 data-hear. 닫힌 동안 누르면 듣기 버튼이 통통 (「들어 봐」). 듣기·집 버튼은 늘 눌림 */
const QUIET = 450, SILENT = 2500, LONG = 12000
let t: ReturnType<typeof setTimeout> | undefined, cap: ReturnType<typeof setTimeout> | undefined, shut = false, speaking = false
const html = () => document.documentElement
function open() { clearTimeout(t); clearTimeout(cap); cap = undefined; shut = false; delete html().dataset.hearing }
function close() { if (!shut) { shut = true; html().dataset.hearing = 'wait' } if (!cap) cap = setTimeout(open, LONG) }
export function freshAsk() { clearTimeout(cap); cap = undefined; close(); clearTimeout(t); if (!speaking) t = setTimeout(open, SILENT) }
if (typeof document !== 'undefined') {
  onVoicePlay((on) => { speaking = on; clearTimeout(t); if (on) close(); else t = setTimeout(open, QUIET) })
  document.addEventListener('pointerdown', (e) => {
    if (!shut || !(e.target as Element | null)?.closest?.('[data-hear]')) return
    e.stopPropagation(); e.preventDefault()
    document.querySelector('.dd-listen')?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }], 320)
  }, true)
}
