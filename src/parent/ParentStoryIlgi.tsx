import { useEffect, useState } from 'react'
import { Tap } from '../shared/Tap'
import { kidConfig } from '../shared/kidConfig'
import { ilgiOn, settingsStore, useSettings } from '../shared/settings'
import { ilgiStore, allClips, deleteClip, getClip } from '../games/maeum-ilgi/store'
import { fetchWeather, MOODS, PLACES } from '../games/maeum-ilgi/logic'
import { storyStore, patchBook, removeBook, ageOfRoom } from '../games/storybook/progress'
import { LEVEL_RANGE, type ActKind } from '../games/storybook/logic'
import { theme } from '../games/storybook/data'

/* 18차-C: 부모 설정 — 🌙 마음일기 · 📚 내가 주인공 동화책 (부모 설정을 열 때만 불러옴) */
export default function ParentStoryIlgi() {
  return (<><Ilgi /><Story /></>)
}

export function Ilgi() {
  const r = ilgiStore.use()
  const c = r.cfg
  const put = (p: Partial<typeof c>) => ilgiStore.patch({ cfg: { ...c, ...p } })
  const [clips, setClips] = useState<{ id: string; day: string; q: string; ms: number; size: number; mime: string }[]>([])
  const [est, setEst] = useState('')
  const [wxMsg, setWxMsg] = useState('')
  const [freeGB, setFreeGB] = useState<number | null>(null)
  const shown = ilgiOn(useSettings())
  const [view, setView] = useState<{ id: string; url: string; mime: string } | null>(null)
  useEffect(() => () => { if (view) URL.revokeObjectURL(view.url) }, [view])
  /** 23번: 마음일기가 숨어 있어도 찍어 둔 것을 여기서 봄 */
  const play = async (id: string) => { const c = await getClip(id); if (c) setView({ id, url: URL.createObjectURL(c.blob), mime: c.mime }) }
  const drop = async (x: { id: string; day: string }) => {
    if (!confirm('이 영상을 태블릿에서 지울까요? 기분·질문 기록과 달력 사진은 남아요.')) return
    setView(null)
    await deleteClip(x.id)
    ilgiStore.set((v) => { const rec = v.days[x.day]; return rec ? { ...v, days: { ...v.days, [x.day]: { ...rec, clips: rec.clips.filter((c) => c !== x.id), qs: rec.qs.map((q) => (q.clip === x.id ? { ...q, clip: undefined } : q)) } } } : v })
    reload()
  }
  const reload = () => void allClips().then((l) => setClips(l as never))
  useEffect(() => {
    reload()
    void navigator.storage?.estimate?.().then((e) => { setFreeGB(((e.quota ?? 0) - (e.usage ?? 0)) / 1073741824); return e }).then((e) => setEst(`${((e.usage ?? 0) / 1048576).toFixed(0)}MB / ${((e.quota ?? 0) / 1073741824).toFixed(1)}GB`)).catch(() => undefined)
  }, [])
  const months = [...new Set(clips.map((x) => x.day.slice(0, 7)))].sort().reverse()
  const total = clips.reduce((s, x) => s + x.size, 0)
  const download = async (month: string) => {
    for (const x of clips.filter((y) => y.day.startsWith(month))) {
      const full = await getClip(x.id)
      if (!full) continue
      const a = document.createElement('a')
      a.href = URL.createObjectURL(full.blob)
      a.download = `마음일기-${x.day}-${x.id}.${full.mime.includes('mp4') ? 'mp4' : 'webm'}`
      document.body.appendChild(a); a.click(); a.remove()
      setTimeout(() => URL.revokeObjectURL(a.href), 4000)
      await new Promise((res) => setTimeout(res, 600))
    }
    ilgiStore.patch({ cfg: { ...ilgiStore.get().cfg, ...({ [`saved:${month}`]: true } as object) } })
  }
  const saved = (m: string) => !!(c as unknown as Record<string, boolean>)[`saved:${m}`]
  const clean = async (month: string) => {
    if (!confirm(`${month} 영상을 이 태블릿에서 지울까요? 기분·질문 기록과 달력 사진은 남아요.`)) return
    for (const x of clips.filter((y) => y.day.startsWith(month))) await deleteClip(x.id)
    ilgiStore.set((v) => ({ ...v, days: Object.fromEntries(Object.entries(v.days).map(([d, rec]) => [d, d.startsWith(month) ? { ...rec, clips: [], qs: rec.qs.map((q) => ({ ...q, clip: undefined })) } : rec])) }))
    reload()
  }
  const moodCount: Record<string, number> = {}
  const since = Date.now() - 7 * 86400000
  for (const [d, rec] of Object.entries(r.days)) if (Date.parse(d) >= since && rec.mood) moodCount[rec.mood] = (moodCount[rec.mood] ?? 0) + 1
  const sadRun = (() => { let n = 0; const d = new Date(); for (let i = 0; i < 7; i++) { const k = d.toISOString().slice(0, 10); const m = r.days[k]?.mood; if (m === 'sad' || m === 'angry') n++; else if (m) break; d.setDate(d.getDate() - 1) } return n })()
  return (
    <section className="row">
      <h3>마음일기 보이기 {shown ? '' : '(지금은 쉬는 중)'}</h3>
      <div className="seg">{([[1, '보이기'], [0, '숨기기']] as const).map(([v, l]) => <Tap key={v} aria-pressed={shown === (v === 1)} onTap={() => settingsStore.patch({ ilgiShow: v === 1 })}>{l}</Tap>)}</div>
      <p className="note">아이 대답을 알아듣고 받아 줄 수 있을 때까지 쉬어요. 숨겨도 찍어 둔 영상과 달력은 그대로 남아 있고, 켜면 메인 맨 끝에 다시 나와요. (이 방만 바뀌어요)</p>
      <h3>잘 시간 알려 주기</h3>
      <div className="seg">{([[1, '켜기'], [0, '끄기']] as const).map(([v, l]) => <Tap key={v} aria-pressed={c.bedOn === (v === 1)} onTap={() => put({ bedOn: v === 1 })}>{l}</Tap>)}</div>
      <div className="name-row">
        <label>평일 <input className="text-in" type="time" value={c.weekday} onChange={(e) => put({ weekday: e.target.value })} /></label>
        <label>주말 <input className="text-in" type="time" value={c.weekend} onChange={(e) => put({ weekend: e.target.value })} /></label>
      </div>
      <p className="note">게임방을 쓰는 동안 10분 전·3분 전에 마음이가 알려 주고, 시각이 되면 화면이 어두워지며 {shown ? '마음일기로 가요.' : '「잘 자, 내일 또 놀자!」 하고 30초 뒤 메인으로 돌아가요.'} 웹앱이라 다른 앱 위로 뜨거나 화면을 잠그지는 못해요 — 완전히 막으려면 구글 패밀리 링크의 취침 시간을 함께 쓰세요.</p>
      <details className="fold" open={shown || undefined}>
      <summary>마음일기 설정 · 찍어 둔 영상 {clips.length}개</summary>
      <h3>날씨 인사 동네</h3>
      <div className="name-row">
        <select className="text-in" value={c.place} onChange={(e) => { put({ place: e.target.value }); setWxMsg('') ; if (e.target.value) void fetchWeather(e.target.value).then((w) => { if (w) { ilgiStore.patch({ wx: w }); setWxMsg('날씨를 받아 왔어요.') } else setWxMsg('지금은 날씨를 못 받아요 (인터넷 확인).') }) }}>
          <option value="">날씨 인사 안 함</option>
          {PLACES.map((p) => <option key={p.id} value={p.id}>{p.ko}</option>)}
        </select>
      </div>
      <p className="note">Open-Meteo(무료)에 고른 도시의 좌표만 보내서 날씨를 받아요 (아이 정보는 보내지 않음). 12시간 넘게 못 받으면 요일 인사만 해요. {wxMsg}</p>
      <h3>요술 거울 녹화</h3>
      <div className="seg">{([[1, '영상'], [0, '소리만']] as const).map(([v, l]) => <Tap key={v} aria-pressed={c.video === (v === 1)} onTap={() => put({ video: v === 1 })}>{l}</Tap>)}</div>
      <div className="seg">{[10, 15, 20].map((s) => <Tap key={s} aria-pressed={(c.maxSec ?? (ageOfRoom() === 3 ? 10 : 15)) === s} onTap={() => put({ maxSec: s })}>최대 {s}초</Tap>)}</div>
      {freeGB !== null && freeGB < kidConfig().diary.lowSpaceGB && <p className="note" role="alert">⚠️ 태블릿에 남은 공간이 {freeGB.toFixed(1)}GB 밖에 없어요. 영상을 내려받은 뒤 아래 「정리」로 지워 주세요. (앱은 영상을 저절로 지우지 않아요)</p>}
      <p className="note">영상은 이 태블릿에만 저장돼요 (인터넷·기록 백업 파일에 안 들어감). 지금 영상 {clips.length}개 · {(total / 1048576).toFixed(1)}MB{est && ` · 앱 전체 ${est}`}</p>
      {months.map((m) => (
        <div key={m} className="name-row">
          <b>{m}</b> <span>{clips.filter((x) => x.day.startsWith(m)).length}개</span>
          <Tap className="toolbtn" onTap={() => void download(m)}>⬇️ 내려받기</Tap>
          <Tap className="toolbtn" disabled={!saved(m)} onTap={() => void clean(m)}>🧹 정리</Tap>
          <details className="fold" style={{ flexBasis: '100%' }}>
            <summary>▶ 영상 보기</summary>
            {clips.filter((x) => x.day.startsWith(m)).sort((a, b) => (a.day < b.day ? 1 : -1)).map((x) => (
              <div key={x.id} className="name-row">
                <span>{x.day} · {x.q}</span>
                <Tap className="toolbtn" onTap={() => void play(x.id)}>▶ 보기</Tap>
                <Tap className="toolbtn" onTap={() => void drop(x)}>지우기</Tap>
                {view?.id === x.id && (view.mime.startsWith('audio') ? <audio src={view.url} controls autoPlay /> : <video src={view.url} controls autoPlay playsInline style={{ width: 'min(100%, 420px)', borderRadius: 18 }} />)}
              </div>
            ))}
          </details>
        </div>
      ))}
      {months.length > 0 && <p className="note">정리는 그 달을 내려받은 뒤에만 할 수 있어요. 정리해도 달력의 기분·질문·사진은 남아요.</p>}
      <h3>지난 7일 마음</h3>
      <p className="note">{MOODS.filter((m) => moodCount[m.id]).map((m) => `${m.e} ${m.ko} ${moodCount[m.id]}일`).join(' · ') || '아직 기록이 없어요'}{sadRun >= 3 && ' — ⚠️ 슬퍼요·화나요가 3일 넘게 이어졌어요. 한번 이야기 나눠 보세요.'}</p>
      </details>
    </section>
  )
}

const ACT_KO: Record<ActKind, string> = { name: '이름', english: '영어', number: '숫자' }
export function Story() {
  const r = storyStore.use()
  const age = ageOfRoom()
  const books = [...r.books].sort((a, b) => b.at - a.at)
  const month = new Date().toISOString().slice(0, 7)
  const themeCount: Record<string, number> = {}
  for (const b of books) themeCount[b.choice.theme] = (themeCount[b.choice.theme] ?? 0) + 1
  const favTheme = Object.entries(themeCount).sort((a, b) => b[1] - a[1])[0]?.[0]
  const top = [...books].sort((a, b) => b.reads - a.reads).slice(0, 5).filter((b) => b.reads > 0)
  const rate = (k: ActKind) => { const l = books.flatMap((b) => b.acts).filter((a) => a.act === k); return l.length ? `${Math.round((l.filter((a) => a.right).length / l.length) * 100)}% (${l.length}번)` : '-' }
  const lockSet = (k: ActKind, v: number | null) => {
    const lock = { ...r.lock }
    if (v == null) delete lock[k]; else lock[k] = v
    storyStore.patch({ lock, levels: v == null ? r.levels : { ...r.levels, [k]: v } })
  }
  return (
    <section className="row">
      <h3>📚 내가 주인공 동화책</h3>
      <p className="note">만든 책 {books.length}권 · 이번 달 {books.filter((b) => new Date(b.at).toISOString().startsWith(month)).length}권{favTheme && ` · 좋아하는 테마 ${theme(favTheme).e} ${theme(favTheme).ko}`}</p>
      <p className="note">첫 번째 활동부터 맞힌 비율 — 이름 {rate('name')} · 영어 {rate('english')} · 숫자 {rate('number')}</p>
      {top.length > 0 && <p className="note">많이 읽은 책: {top.map((b) => `${b.title}(${b.reads})`).join(', ')}</p>}
      <h3>난이도 (자동: 3번 연속 맞히면 올리고 2번 연속 다시 하면 내림)</h3>
      {(['name', 'english', 'number'] as ActKind[]).map((k) => {
        const [lo, hi] = LEVEL_RANGE[age][k]
        return (
          <div key={k} className="seg">
            <b style={{ minWidth: 60 }}>{ACT_KO[k]}</b>
            <Tap aria-pressed={r.lock?.[k] == null} onTap={() => lockSet(k, null)}>자동({r.levels[k]})</Tap>
            {Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((v) => <Tap key={v} aria-pressed={r.lock?.[k] === v} onTap={() => lockSet(k, v)}>{v}단계</Tap>)}
          </div>
        )
      })}
      <h3>책 목록</h3>
      {books.slice(0, 40).map((b) => (
        <div key={b.id} className="name-row">
          <span>{new Date(b.at).toLocaleDateString('ko-KR')} {theme(b.choice.theme).e}</span>
          <input className="text-in" defaultValue={b.title} maxLength={24} onBlur={(e) => { const t = e.target.value.trim(); if (t && t !== b.title) patchBook(b.id, { title: t }) }} />
          <span>📖{b.reads}</span>
          <Tap className="toolbtn" onTap={() => patchBook(b.id, { hidden: !b.hidden })}>{b.hidden ? '보이기' : '숨기기'}</Tap>
          <Tap className="toolbtn" onTap={() => { if (confirm(`「${b.title}」을 지울까요?`)) removeBook(b.id) }}>지우기</Tap>
        </div>
      ))}
      <p className="note">책은 고른 것(조합)만 저장돼서 아주 작아요. 기록 백업 파일에 함께 들어가요. 직접 고친 제목은 목소리 대신 글자로만 보여요.</p>
    </section>
  )
}
