import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Tap } from '../shared/Tap'
import { fill, registerLines, say, sayRecorded, stopVoice } from '../shared/useVoice'
import { recordedKeys, saveRecording, subscribeRecordings } from '../shared/recordings'
import { heardStore } from '../shared/heard'
import { GAMES, gameById } from '../games/registry'
import { lines as alphaLines } from '../games/alpha-monster/logic'
import css from './parent.module.css'
import { PH_GROUP, PH_LINES, WORD_GROUP, WORD_LINES } from '../games/english-town/lines'

/* 부모 목소리 녹음
   태블릿에서 직접 녹음 → 이 기기(IndexedDB)에만 저장. 서버로 보내지 않고 저장소에도 들어가지 않음
   녹음한 문장은 기계 목소리 대신 부모 목소리로 나옴
   9차 (2026-12-03): 녹음할 수 있는 말을 최대한 늘림
   - 「게임 안내 문장」: 모든 게임의 voice.json 을 미리 다 보여 줌 (그 게임을 열어 보지 않아도) + 알파벳 몬스터 영어 문장
   - 「놀이 중에 들은 문장」: 기계 목소리로 나온 문장을 모아 둠 (공룡나라·따라 쓰기·블록 놀이, 괴물 이름 등) → 문장 그대로 녹음 */
const MAX_MS = 12000
const canRecord = () => typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia

type Line = { k: string; text: string; lang: string; byText?: boolean; n?: number }
type Group = { id: string; name: string; lines: Line[] }

const VOICE_FILES = import.meta.glob('../**/voice.json', { eager: true, import: 'default' }) as Record<string, Record<string, string>>
const order = (id: string) => (id === 'app' ? -1 : GAMES.findIndex((g) => g.id === id))
const nameOf = (id: string) => (id === 'app' ? '게임방 (공통)' : id === 'alpha-monster-en' ? '알파벳 몬스터 (영어)' : gameById(id)?.name ?? (id || '그 밖의 문장'))

/** 게임 안내 문장 모음 (이름표로 녹음) */
function catalog(): Group[] {
  const out: Group[] = []
  for (const [path, lines] of Object.entries(VOICE_FILES)) {
    const id = path.match(/games\/([^/]+)\//)?.[1] ?? 'app'
    registerLines(lines, nameOf(id))
    const ls = Object.entries(lines).map(([k, text]) => ({ k, text, lang: 'ko-KR' }))
    /* 한 게임에 voice.json 이 여럿이면(상상도화지 + 낚시 놀이) 한 묶음으로 */
    const same = out.find((g) => g.id === id)
    if (same) same.lines.push(...ls)
    else out.push({ id, name: nameOf(id), lines: ls })
  }
  /* 12차: 영어 마을 낱말·첫소리 (영어) */
  for (const [gid, name, lines] of [['english-town-w', WORD_GROUP, WORD_LINES], ['english-town-p', PH_GROUP, PH_LINES]] as const) {
    registerLines(lines, name, 'en-US')
    out.push({ id: gid, name, lines: Object.entries(lines).map(([k, text]) => ({ k, text, lang: 'en-US' })) })
  }
  const en = alphaLines()
  registerLines(en, nameOf('alpha-monster-en'), 'en-US')
  out.push({ id: 'alpha-monster-en', name: nameOf('alpha-monster-en'), lines: Object.entries(en).map(([k, text]) => ({ k, text, lang: 'en-US' })) })
  const base = (id: string) => (id === 'alpha-monster-en' ? 'alpha-monster' : id.startsWith('english-town') ? 'english-town' : id)
  return out.sort((a, b) => order(base(a.id)) - order(base(b.id)))
}

export function Recorder() {
  const recorded = useSyncExternalStore(subscribeRecordings, () => recordedKeys().join('\u0001'))
  const set = useMemo(() => new Set(recorded.split('\u0001')), [recorded])
  const has = (k: string) => set.has(k)
  const heard = heardStore.use().list
  const groups = useMemo(catalog, [])
  const [rec, setRec] = useState<string | null>(null)
  const [err, setErr] = useState('')
  const [armed, setArmed] = useState(false)
  const mr = useRef<MediaRecorder | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => { stop(); stopVoice() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* 놀이 중에 들은 문장: 게임별로, 아직 녹음 안 한 것 → 자주 나온 것 먼저 */
  const heardGroups = useMemo(() => {
    const by = new Map<string, Line[]>()
    for (const [k, h] of Object.entries(heard)) {
      const g = h.g || ''
      by.set(g, [...(by.get(g) ?? []), { k, text: h.t, lang: h.lang, byText: true, n: h.n }])
    }
    return [...by.entries()]
      .map(([id, lines]) => ({ id, name: nameOf(id), lines: lines.sort((a, b) => Number(has(a.k)) - Number(has(b.k)) || (b.n ?? 0) - (a.n ?? 0)) }))
      .sort((a, b) => order(a.id) - order(b.id))
  }, [heard, set]) // eslint-disable-line react-hooks/exhaustive-deps

  async function start(key: string) {
    setErr('')
    stopVoice()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      const chunks: Blob[] = []
      const m = new MediaRecorder(stream)
      m.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
      m.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop())
        setRec(null)
        if (chunks.length) {
          try { await saveRecording(key, new Blob(chunks, { type: m.mimeType || 'audio/webm' })) } catch { setErr('녹음을 저장하지 못했어요.') }
        }
      }
      mr.current = m
      m.start()
      setRec(key)
      timer.current = setTimeout(stop, MAX_MS)
    } catch {
      setErr('마이크를 쓸 수 없어요. 브라우저에서 마이크 허용을 눌러 주세요.')
    }
  }
  function stop() {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    if (mr.current && mr.current.state !== 'inactive') mr.current.stop()
    mr.current = null
  }

  if (!canRecord()) return <p className="note">이 기기(브라우저)는 녹음을 지원하지 않아요. 기계 목소리로 읽어 줘요.</p>

  const row = (l: Line) => (
    <div key={l.k} className={css.recRow}>
      <span className={css.recText}>
        {has(l.k) ? '🎙️ ' : ''}{l.lang.startsWith('en') ? '🔤 ' : ''}{l.byText ? l.text : fill(l.text)}
        {l.n && l.n > 1 ? <small> ({l.n}번)</small> : null}
      </span>
      {rec === l.k ? (
        <Tap className={'toolbtn ' + css.recOn} onTap={stop}>⏹ 그만</Tap>
      ) : (
        <Tap className="toolbtn" disabled={!!rec} onTap={() => start(l.k)}>🔴 녹음</Tap>
      )}
      <Tap className="toolbtn" disabled={!!rec} onTap={() => void (l.byText ? sayRecorded(l.k, l.text, l.lang) : say(l.k))}>🔈</Tap>
      {has(l.k) && <Tap className="toolbtn" disabled={!!rec} onTap={() => void saveRecording(l.k, null)}>지우기</Tap>}
    </div>
  )
  const group = (g: Group, key: string) => (
    <details key={key} className={css.recGroup}>
      <summary>{g.name} <small>({g.lines.filter((l) => has(l.k)).length}/{g.lines.length})</small></summary>
      {g.lines.map(row)}
    </details>
  )
  const total = recorded ? recorded.split('\u0001').filter(Boolean).length : 0

  return (
    <div className={css.recList}>
      <p className="note">
        녹음은 이 태블릿에만 저장돼요 (인터넷에 올라가지 않아요). 한 문장에 12초까지. 녹음한 문장은 🎙️ 표시가 생기고 기계 목소리 대신 부모님 목소리로 나와요.
        지금 녹음한 문장 {total}개. 🔤 는 영어 문장이에요 (알파벳 몬스터).
      </p>
      {err && <p className={css.err}>{err}</p>}
      <h3>게임 안내 문장</h3>
      {groups.map((g) => group(g, 'c:' + g.id))}
      <h3>놀이 중에 들은 문장</h3>
      <p className="note">
        아이가 놀 때 기계 목소리로 나온 문장이 여기에 모여요 (공룡나라·따라 쓰기·블록 놀이의 말, 괴물 이름 등). 자주 나온 문장이 위에 있어요.
        녹음하면 다음부터 그 문장은 부모님 목소리로 나와요. 한 판 놀아 보고 와서 녹음하면 좋아요.
      </p>
      {heardGroups.length ? heardGroups.map((g) => group(g, 'h:' + g.id)) : <p className="note">아직 모인 문장이 없어요.</p>}
      {heardGroups.length > 0 && (
        <Tap className="toolbtn" onTap={() => {
          if (!armed) { setArmed(true); setTimeout(() => setArmed(false), 3000); return }
          setArmed(false); heardStore.set({ version: 1, list: Object.fromEntries(Object.entries(heard).filter(([k]) => has(k))) })
        }}>{armed ? '한 번 더 누르면 녹음 안 한 문장 목록을 비워요' : '녹음 안 한 문장 목록 비우기'}</Tap>
      )}
    </div>
  )
}
