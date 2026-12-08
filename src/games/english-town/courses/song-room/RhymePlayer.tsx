import { useEffect, useRef, useState } from 'react'
import { Tap } from '../../../../shared/Tap'
import { celebrate } from '../../../../shared/fx'
import { playTune, sfx } from '../../../../shared/sfx'
import { say } from '../../../../shared/useVoice'
import { sleep } from '../../../../shared/storage'
import { useAlive } from '../../../../shared/useAlive'
import { critter, crySound } from '../../../../shared/critters'
import { hushEnglish, sayEn } from '../../voice'
import { lineMs, parseNotes, spokenOf, syllables, type Rhyme } from './rhymes'
import css from '../courses.module.css'

/* 🎶 영어 동요 한 곡 (16차) — rhymes.ts 참고
   🗣️ 듣고 배우기: 목소리가 한 줄 읽기 → 오르골이 그 줄 가락 (소리마디마다 불) → 다음 줄
   🎵 같이 부르기: 오르골 가락만 쭉 (노래방처럼 불이 켜지는 글자를 보며 같이 부르기)
   - Old MacDonald 는 「moo moo」 줄이 끝나면 진짜(만든) 소 울음소리
   - 노래하는 목소리가 아님: 구글 목소리는 노래를 못 함 (노래 음원이 생기면 engine.ts 처럼 파일을 먼저) */
type Mode = 'learn' | 'sing'
const up = (s: string) => s[0].toUpperCase() + s.slice(1)

export function RhymePlayer({ rhyme, onEnd }: { rhyme: Rhyme; onEnd: () => void }) {
  const alive = useAlive()
  const [mode, setMode] = useState<Mode | null>(null)
  const [line, setLine] = useState(-1)
  const [syl, setSyl] = useState(-1)
  const [end, setEnd] = useState(false)
  const [dance, setDance] = useState(0)
  const run = useRef(0)
  const tune = useRef<{ stop: () => void } | null>(null)
  const lyrics = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const t = setTimeout(() => void (async () => { await sayEn(rhyme.title); if (alive()) await say('nr_ko', { text: rhyme.ko }) })(), 350)
    return () => { clearTimeout(t); stopAll() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { lyrics.current?.querySelector('[data-on="1"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, [line])

  const stopAll = () => { run.current++; tune.current?.stop(); tune.current = null; hushEnglish() }
  const playLine = async (i: number, my: number) => {
    const l = rhyme.lines[i]
    const t = playTune(parseNotes(l.notes), rhyme.bpm, (k) => { if (alive() && run.current === my) setSyl(k) })
    tune.current = t
    await t.done
    if (run.current !== my || !alive()) return
    if (l.cry) { const c = critter(l.cry); if (c) { crySound(c); await sleep(Math.min(c.ms, 900)) } }
  }
  const start = async (m: Mode) => {
    stopAll()
    const my = run.current
    setMode(m); setEnd(false); setLine(-1); setSyl(-1)
    sfx.pop()
    await sleep(300)
    for (let i = 0; i < rhyme.lines.length; i++) {
      if (run.current !== my || !alive()) return
      setLine(i); setSyl(-1)
      if (m === 'learn') {
        await sayEn(spokenOf(rhyme.lines[i]))
        if (run.current !== my || !alive()) return
        await sleep(250)
      }
      await playLine(i, my)
      if (m === 'learn') await sleep(400)
    }
    if (run.current !== my || !alive()) return
    setLine(-1); setSyl(-1); setEnd(true); setMode(null)
    celebrate('stars', { big: true })
  }
  const stop = () => { stopAll(); setMode(null); setLine(-1); setSyl(-1) }
  /* 낱말 카드: 영어 → 우리말 */
  const word = async (en: string, ko: string) => { stopAll(); setMode(null); setLine(-1); await sayEn(up(en) + '!'); if (alive()) await say('nr_word', { text: ko + '!' }) }

  const total = rhyme.lines.reduce((a, l) => a + lineMs(l, rhyme.bpm), 0)
  return (
    <div className={css.page + ' ' + css.songBg + ' ' + css.rhymePage}>
      <div className={css.rhymeHead}>
        <span className={css.rhymePic + (dance % 2 ? ' ' + css.danceA : dance ? ' ' + css.danceB : '')} aria-hidden="true">{rhyme.pic}</span>
        <div>
          <h2 className={css.songTitle} lang="en">{rhyme.title}</h2>
          <p className={css.rhymeKo}>{rhyme.ko} · 약 {Math.round(total / 1000)}초</p>
        </div>
      </div>
      <div className={css.learnBox}>
        <p className={css.learnLine}>📚 {rhyme.learn}</p>
        {rhyme.act && <p className={css.learnLine}>{rhyme.act}</p>}
        <div className={css.vocabRow}>
          {rhyme.vocab.map((v) => (
            <Tap key={v.en} className={css.vocab} aria-label={v.en} onTap={() => void word(v.en, v.ko)}>
              <span aria-hidden="true">{v.pic}</span><b lang="en">{v.en}</b><small>{v.ko}</small>
            </Tap>
          ))}
        </div>
      </div>
      <div className={css.rhymeLyrics} lang="en" ref={lyrics}>
        {rhyme.lines.map((l, i) => {
          let k = 0
          return (
            <p key={i} data-on={i === line ? '1' : undefined} className={i === line ? css.lyricOn : i < line ? css.lyricPast : ''}>
              {syllables(l.text).map((w, j) => (
                <span key={j} className={css.rw}>
                  {w.map((s, q) => { const idx = k++; const dash = q < w.length - 1 && /^[A-Z]$/.test(s) ? '-' : ''; return <span key={q} className={i === line && idx === syl ? css.sylOn : i === line && idx < syl ? css.sylPast : ''}>{s}{dash}</span> })}
                </span>
              ))}
            </p>
          )
        })}
      </div>
      <div className={css.songBtns}>
        {mode ? (
          <>
            <Tap className={css.clap} onTap={() => { sfx.clap(); setDance((d) => d + 1) }} aria-label="같이 손뼉">👏 손뼉</Tap>
            <Tap className={css.next} onTap={stop}>⏹ 멈추기</Tap>
          </>
        ) : (
          <>
            <Tap className={css.modeBtn} onTap={() => void start('learn')}>🗣️ 듣고 배우기<small>한 줄씩 듣고 → 가락</small></Tap>
            <Tap className={css.modeBtn} onTap={() => void start('sing')}>🎵 같이 부르기<small>오르골에 맞춰 노래해요</small></Tap>
            {end && <Tap className={css.next} onTap={onEnd}>다 했어! 👍</Tap>}
          </>
        )}
      </div>
    </div>
  )
}
