import { useEffect, useRef, useState } from 'react'
import { Tap } from '../../../../shared/Tap'
import { Dundeuni } from '../../../../shared/Dundeuni'
import { celebrate } from '../../../../shared/fx'
import { sfx, unlockAudio } from '../../../../shared/sfx'
import { useAlive } from '../../../../shared/useAlive'
import { SONG_LIST, type Song } from '../../course'
import { finishPlay, noteSong, type KidId, useKid } from '../../progress'
import { hasWord, word, type Word } from '../../logic'
import { hushEnglish, sayKo } from '../../voice'
import { WordPic } from '../../ui'
import type { PlayProps } from '../../index'
import { playSong, type Playback } from './engine'
import { RHYMES, type Rhyme } from './rhymes'
import { RhymePlayer } from './RhymePlayer'
import { wordByEn } from '../../course'
import css from '../courses.module.css'

/* 🎤 과정 A: 든든이 노래방 (Chant & Song)
   16차 (2026-12-08): 맨 위에 「영어 동요」(전래 동요 11곡 — rhymes.ts · RhymePlayer.tsx) 를 넣고 노래방을 켬 (course.ts SONG_ROOM = true)
   노래 고르기(알파벳 26 + 주제 6) → 가사 줄이 나올 때 글자에 불 + 그 줄 낱말 그림이 통통 → 「같이 손뼉」 누르면 든든이가 춤 (정확도 판정 없음)
   노래 한 곡 = 한 판 (끝나면 스티커, 다음 곡은 저절로 시작하지 않음) */
export default function SongRoom({ who, onDone }: PlayProps) {
  const k: KidId = who === 'both' ? 'hyeong' : who
  const [song, setSong] = useState<Song | null>(null)
  const [rhyme, setRhyme] = useState<Rhyme | null>(null)
  if (rhyme) return <RhymePlayer key={rhyme.id} rhyme={rhyme} onEnd={() => { noteSong(k, rhyme.id); finishPlay(k, 'song'); onDone(rhyme.vocab.map((v) => wordByEn(v.en)).filter((w): w is Word => !!w)) }} />
  if (!song) return <Pick kid={k} onPick={setSong} onRhyme={setRhyme} />
  return <Sing song={song} onEnd={() => { noteSong(k, song.id); finishPlay(k, 'song'); onDone(song.lines.flatMap((l) => l.words).filter(hasWord).map((id) => word(id))) }} />
}

function Pick({ kid, onPick, onRhyme }: { kid: KidId; onPick: (s: Song) => void; onRhyme: (r: Rhyme) => void }) {
  const heard = useKid(kid).songs
  useEffect(() => { const t = setTimeout(() => void sayKo('et_song_pick'), 300); return () => clearTimeout(t) }, [])
  const abc = SONG_LIST.filter((s) => s.kind === 'abc')
  const theme = SONG_LIST.filter((s) => s.kind === 'theme')
  return (
    <div className={css.page + ' ' + css.songBg}>
      <h2 className={css.title}>🎤 든든이 노래방</h2>
      <h3 className={css.shelfTitle}>🎶 영어 동요</h3>
      <div className={css.rhymeShelf}>
        {RHYMES.map((r) => (
          <Tap key={r.id} className={css.rhymeBtn} onTap={() => { unlockAudio(); sfx.pop(); onRhyme(r) }} aria-label={r.title}>
            <span aria-hidden="true">{r.pic}</span>
            <span><b lang="en">{r.title}</b><small>{r.ko}</small></span>
            {heard[r.id] ? <em>⭐</em> : null}
          </Tap>
        ))}
      </div>
      <h3 className={css.shelfTitle}>👏 든든이 챈트</h3>
      <div className={css.themeSongs}>
        {theme.map((s) => (
          <Tap key={s.id} className={css.songBtn} onTap={() => { unlockAudio(); sfx.pop(); onPick(s) }} aria-label={s.title}>
            <span lang="en">{s.title}</span>{heard[s.id] ? <small>⭐</small> : null}
          </Tap>
        ))}
      </div>
      <div className={css.abcSongs}>
        {abc.map((s) => (
          <Tap key={s.id} className={css.abcBtn} onTap={() => { unlockAudio(); sfx.pop(); onPick(s) }} aria-label={s.title} lang="en">
            {s.letter!.toUpperCase()}{s.letter}{heard[s.id] ? <small>⭐</small> : null}
          </Tap>
        ))}
      </div>
    </div>
  )
}

function Sing({ song, onEnd }: { song: Song; onEnd: () => void }) {
  const alive = useAlive()
  const [line, setLine] = useState(-1)
  const [beat, setBeat] = useState(0)
  const [dance, setDance] = useState(0)
  const [end, setEnd] = useState(false)
  const pb = useRef<Playback | null>(null)
  const start = () => {
    pb.current?.stop()
    setEnd(false); setLine(-1)
    const p = playSong(song, { onLine: (i) => alive() && setLine(i), onBeat: (b) => alive() && setBeat(b) })
    pb.current = p
    void p.done.then(() => { if (alive() && pb.current === p) { setEnd(true); setLine(-1); celebrate('stars', { big: true }) } })
  }
  useEffect(() => { const t = setTimeout(start, 400); return () => { clearTimeout(t); pb.current?.stop(); hushEnglish() } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const words: Word[] = line >= 0 ? song.lines[line].words.filter(hasWord).map((id) => word(id)) : []
  return (
    <div className={css.page + ' ' + css.songBg}>
      <h2 className={css.songTitle} lang="en">{song.title}</h2>
      <div className={css.stage}>
        <Dundeuni face="cheer" className={css.dancer + (dance % 2 ? ' ' + css.danceA : dance ? ' ' + css.danceB : '')} />
        <div className={css.bounce} key={line}>
          {words.map((w, j) => <WordPic key={w.id + j} pic={w.pic} className={css.bouncePic} style={{ animationDelay: j * 200 + 'ms' }} />)}
        </div>
      </div>
      <div className={css.lyrics} lang="en">
        {song.lines.map((l, i) => <p key={i} className={i === line ? css.lyricOn : i < line ? css.lyricPast : ''}>{l.text}</p>)}
      </div>
      <div className={css.beatDots}>{[0, 1, 2, 3].map((b) => <i key={b} className={b === beat % 4 && !end ? css.beatOn : ''} />)}</div>
      <div className={css.songBtns}>
        <Tap className={css.clap} onTap={() => { sfx.clap(); setDance((d) => d + 1) }} aria-label="같이 손뼉">👏 같이 손뼉</Tap>
        {end && <Tap className={css.next} onTap={start}>🔁 한 번 더</Tap>}
        {end && <Tap className={css.next} onTap={onEnd}>다 했어! 👍</Tap>}
      </div>
    </div>
  )
}
