import { useEffect, useState } from 'react'
import { Tap } from '../shared/Tap'
import { loadPremade, sayText } from '../shared/useVoice'
import { unlockAudio } from '../shared/sfx'
import { getState, missingVoices, onGet, startGet, stopGet, TTS_CACHE, type GetState } from '../shared/voiceCache'

/* 🎙️ 고급 목소리 (구글 클라우드 음성으로 미리 만든 파일, 2026-12-08)
   14차 A-1: 노는 중에는 뒤에서 받지 않음 — 「소리 모두 받아 두기」는 여기서만.
   받는 일은 shared/voiceCache.ts 가 함 (이 화면을 나가도 메인에서는 계속, 놀이 중에는 쉼) */

/* 14차 C-1: 괴물·공룡 목소리 후보 비교 듣기 (「안녕! 나랑 놀자.」) — public/audio/compare (scripts/make-voices.mjs --compare) */
const TONE_NAME: Record<string, string> = { low: '큰 공룡·괴물', mid: '다정한 친구', high: '아기 공룡' }
function VoiceCompare() {
  const [list, setList] = useState<{ tone: string; voice: string; chosen: boolean }[]>([])
  useEffect(() => { fetch(import.meta.env.BASE_URL + 'audio/compare/list.json').then((r) => (r.ok ? r.json() : [])).then(setList).catch(() => {}) }, [])
  if (!list.length) return null
  const play = (v: string) => { unlockAudio(); void new Audio(import.meta.env.BASE_URL + 'audio/compare/' + v + '.mp3').play().catch(() => {}) } /* effects-ok: 부모 설정 비교 듣기 */
  return (
    <>
      <p className="note"><b>목소리 비교 듣기</b> — 괴물·공룡 목소리 후보예요. ✅ 가 지금 쓰는 목소리 (높낮이를 바꾸지 않은 자연스러운 목소리).</p>
      <div className="name-row" style={{ flexWrap: 'wrap' }}>
        {list.map((x) => <Tap key={x.tone + x.voice} className="toolbtn" onTap={() => play(x.voice)}>{x.chosen ? '✅ ' : '🔈 '}{TONE_NAME[x.tone] ?? x.tone} · {x.voice}</Tap>)}
      </div>
    </>
  )
}

const WHY: Record<GetState['why'], string> = { '': '', play: '아이가 노는 동안 잠깐 쉬어요. 놀이에서 나오면 저절로 이어 받아요.', hidden: '', offline: '인터넷이 끊겼어요. 다시 이어지면 저절로 받아요.', cell: '와이파이가 아니어서 쉬고 있어요.', full: '태블릿 저장 공간이 모자라요. 사진·앱을 조금 지운 뒤 다시 눌러 주세요.' }
export function PremadePanel() {
  const [s, setS] = useState(getState()), [have, setHave] = useState<{ n: number; total: number } | null>(null)
  useEffect(() => onGet(setS), [])
  useEffect(() => {
    if (s.on) return
    let live = true
    void (async () => { try { await loadPremade(); const { total, left } = await missingVoices(await caches.open(TTS_CACHE)); if (live) setHave({ n: total - left.length, total }) } catch { /* 캐시를 못 쓰는 브라우저 */ } })()
    return () => { live = false }
  }, [s.on])
  const n = s.on && s.total ? s.done : have?.n ?? 0, total = s.on && s.total ? s.total : have?.total ?? 0, all = total > 0 && n >= total
  const pct = total ? Math.floor((n / total) * 100) : 0
  return (
    <>
      <p className="note">
        게임 안내 말은 모두 <b>구글 고급 목소리</b>로 나와요. 놀이 중에는 그 놀이에 필요한 소리만 그때그때 받아요.
        비행기 모드에서도 다 나오게 하려면 와이파이에서 한 번에 받아 두세요 (모두 약 290MB).
      </p>
      <div className="name-row">
        <Tap className="toolbtn" onTap={() => { unlockAudio(); void sayText('안녕! 나는 든든이야. 오늘도 재미있게 놀자!') }}>🔈 고급 목소리 들어 보기</Tap>
        {s.on ? <Tap className="toolbtn" onTap={stopGet}>⏸️ 그만 받기</Tap>
          : all ? <span className="note">✅ 모두 받았어요</span>
          : <Tap className="toolbtn" onTap={() => void startGet()}>{n ? '⬇️ 남은 소리 이어 받기' : '⬇️ 소리 모두 받아 두기'}</Tap>}
      </div>
      {total > 0 && !all && <>
        <div style={{ height: 14, borderRadius: 7, background: '#eee6d8', overflow: 'hidden', margin: '6px 0' }}>
          <div style={{ height: '100%', width: pct + '%', background: '#7bc67e', transition: 'width .3s' }} />
        </div>
        <p className="note" data-voiceget={s.on ? 'on' : 'off'}><b>{pct}%</b> · {total.toLocaleString()}개 중 {n.toLocaleString()}개를 받았어요.{s.on && !s.why && ' 부모 설정을 나가도 메인 화면에서는 계속 받고, 앱을 껐다 켜도 이어서 받아요.'} {WHY[s.why]}{!s.on && s.fail > 0 && ` ${s.fail}개는 못 받았어요. 한 번 더 눌러 주세요.`}</p>
      </>}
      <VoiceCompare />
    </>
  )
}
