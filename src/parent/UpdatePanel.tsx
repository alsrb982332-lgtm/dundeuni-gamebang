import { useState } from 'react'
import { NOW_VER, updateNow, useUpdate } from '../kids-mode/update'
import { Tap } from '../shared/Tap'
import { errorStore } from '../app/gameErrors'
import css from './parent.module.css'

const when = (iso: string) => { const d = new Date(iso); return isNaN(+d) ? '-' : d.toLocaleString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) }
/** 부모 설정: 지금 버전 · 배포 시각 · 지금 업데이트 */
export function UpdatePanel() {
  const u = useUpdate()
  const errs = errorStore.use().l
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const go = async () => {
    setBusy(true); setMsg('새 버전을 확인하고 있어요…')
    const r = await updateNow()
    setBusy(false)
    setMsg(r === 'same' ? '지금이 가장 새 버전이에요.' : r === 'offline' ? '인터넷에 연결되지 않아 확인하지 못했어요. 지금 버전으로 계속 놀 수 있어요.' : '새 버전으로 바꾸는 중…')
  }
  const fresh = u.latest && u.latest.id !== NOW_VER.id
  return (
    <div data-update="">
      <p className={css.version}>지금 버전 <b>{NOW_VER.id}</b> · 배포 {when(NOW_VER.at)}</p>
      {fresh && <p className={css.version}>새 버전 <b>{u.latest!.id}</b> · 배포 {when(u.latest!.at)} — {u.phase === 'ready' ? '준비됐어요. 메인 화면으로 가면 바뀌어요.' : '받는 중이에요.'}</p>}
      <div className="start-row"><Tap className="toolbtn" disabled={busy} onTap={() => void go()}>🔄 지금 업데이트</Tap></div>
      {msg && <p className={css.version} role="status">{msg}</p>}
      {errs.length > 0 && <p className={css.version}>놀이가 멈춘 기록 (마지막 3개)<br />{errs.map((e, i) => <span key={i}>{e.day} · {e.game} · {e.text}<br /></span>)}</p>}
      <p className={css.version}>업데이트해도 스티커·놀이 기록·설정·녹음은 그대로 남아요.</p>
    </div>
  )
}
