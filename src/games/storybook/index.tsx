import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { readsKo } from '../../shared/learn/engine'
import type { GameProps } from '../registry'
import { Tap } from '../../shared/Tap'
import { registerLines, say, sayText, speakParts, stopVoice } from '../../shared/useVoice'
import { kidConfig } from '../../shared/kidConfig'
import { Review } from './Review'
import { sfx, unlockAudio } from '../../shared/sfx'
import { celebrate } from '../../shared/fx'
import { useAlive } from '../../shared/useAlive'
import { nameOf, useSettings } from '../../shared/settings'
import { isBabyRoom, roomKid } from '../../shared/room'
import BabyStory from './BabyStory'
import { critter, cry } from '../../shared/critters'
import { noteUse } from '../../parent/usage'
import { FRIEND_WHO, THEMES, theme } from './data'
import { Scenery, type SceneId } from './Scenery'
import {
  adjust, buildStory, chooseTitle, completeChoice, englishAct, nameAct, nativeNum, numAnswerSay, numberAct, numSay, partsOf, render, screenOptions,
  STEP_ASK, STEPS, voiceText, type ActKind, type Choice, type Parts, type Scene,
} from './logic'
import { ageOfRoom, newId, patchBook, saveBook, shelfSplit, storyStore, type Book, type BookAct } from './progress'
import { Hero } from './Hero'
import { Actor, type ActorHandle } from '../../shared/actor/Actor'
import { TitleFriend } from '../../shared/actor/Live'
import { TAP_LIMIT } from '../../shared/actor/react'
import { aspectOf } from '../../shared/actor/moves'
import { useClay } from '../../shared/art/clay'
import VOICE from './voice.json'
import css from './story.module.css'

/* 📚 내가 주인공 동화책 — 18차-C (2026-12-11, 부모 의뢰서 「내가 주인공 동화책」을 게임방 안 놀이로)
   책장 → 이야기 고르기(동생 3단계·형 6단계) → 표지(제목 자동 짓기) → 읽기(장면마다 만지기 + 학습 활동) → 끝 (다음 이야기는 저절로 시작하지 않음)
   - 주인공 얼굴 = 부모 설정 「내 얼굴 친구」 사진 + 테마 모자 (사진은 기기에만)
   - 그림은 지금은 이모지·SVG — 나중에 AI 그림(OpenArt)을 넣을 자리는 장면 배경(place.bg) */
registerLines(VOICE, '내가 주인공 동화책')

type Screen =
  | { s: 'shelf' }
  | { s: 'build'; from?: Partial<Choice> }
  | { s: 'cover'; book: Book; fresh: boolean }
  | { s: 'read'; book: Book }
  | { s: 'end'; book: Book }

/* 17차 D-7: 동생 방은 아기 동화책 */
export default function Storybook(p: GameProps) { return isBabyRoom() ? <BabyStory {...p} /> : <Big {...p} /> }
function Big(_: GameProps) {
  const [sc, setSc] = useState<Screen>({ s: 'shelf' })
  const go = (n: Screen) => { stopVoice(); setSc(n) }
  return (
    <div className={css.root}>
      {sc.s === 'shelf' && <Shelf onNew={(from) => { unlockAudio(); noteUse('storybook', 'new', '새 이야기'); go({ s: 'build', from }) }} onOpen={(book) => go({ s: 'cover', book, fresh: false })} />}
      {sc.s === 'build' && <Build from={sc.from} onDone={(book) => go({ s: 'cover', book, fresh: true })} onBack={() => go({ s: 'shelf' })} />}
      {sc.s === 'cover' && <Cover book={sc.book} fresh={sc.fresh} onRead={(book) => { if (sc.fresh) saveBook(book); patchBook(book.id, { reads: book.reads + 1, lastRead: Date.now() }); go({ s: 'read', book: { ...book, reads: book.reads + 1 } }) }} onBack={() => go({ s: 'shelf' })} />}
      {sc.s === 'read' && <Read book={sc.book} onEnd={(book) => go({ s: 'end', book })} />}
      {sc.s === 'end' && <End book={sc.book} onShelf={() => go({ s: 'shelf' })} onAgain={() => go({ s: 'read', book: sc.book })} />}
    </div>
  )
}

const useName = () => nameOf(useSettings(), roomKid())

/* ---------- 책장 ---------- */
function Shelf({ onNew, onOpen }: { onNew: (from?: Partial<Choice>) => void; onOpen: (b: Book) => void }) {
  const rec = storyStore.use()
  const name = useName()
  const [tab, setTab] = useState<'all' | 'fav' | 'box' | string>('all')
  const [pop, setPop] = useState<Book | null>(null)
  useEffect(() => { const t = setTimeout(() => void say('sb_shelf'), 300); return () => clearTimeout(t) }, [])
  const { shelf, box } = shelfSplit(rec.books)
  const list = tab === 'fav' ? shelf.filter((b) => b.fav) : tab === 'box' ? box : tab === 'all' ? shelf : shelf.filter((b) => b.choice.theme === tab)
  return (
    <div className={css.page}>
      <h1 className={css.title}><TitleFriend />📚 {name}의 책장</h1>
      <Tap className={css.bigBtn} onTap={() => { sfx.pop(); onNew() }}>✨ 새 이야기 만들기</Tap>
      {/* 21차 3장: 아직 책이 없으면 주제 카드로 화면을 채움 — 누르면 그 주제로 바로 시작 */}
      {rec.books.length === 0 && (
        <div className={css.themes}>
          {THEMES.map((t) => (
            <Tap key={t.id} className={css.themeCard} style={{ ['--kc' as string]: t.color }} aria-label={t.ko} onTap={() => { sfx.pop(); onNew({ theme: t.id }) }}><span>{t.e}</span><b>{t.ko}</b></Tap>
          ))}
        </div>
      )}
      {rec.books.length > 0 && (
        <div className={css.tabs}>
          {[['all', '📖'], ['fav', '⭐'], ...THEMES.map((t) => [t.id, t.e]), ...(box.length ? [['box', '📦']] : [])].map(([id, e]) => (
            <Tap key={id} className={css.tab} aria-pressed={tab === id} aria-label={id} onTap={() => { sfx.pop(); setTab(id); if (id === 'box') void say('sb_box') }}>{e}</Tap>
          ))}
        </div>
      )}
      <div className={css.shelf}>
        {list.map((b) => <CoverCard key={b.id} book={b} onTap={() => { sfx.pop(); setPop(b); void sayTitle(b) }} />)}
      </div>
      {pop && (
        <div className={css.pop} onClick={() => setPop(null)}>
          <div className={css.popBox} onClick={(e) => e.stopPropagation()}>
            <CoverCard book={pop} big />
            <div className={css.popRow}>
              <Tap className={css.popBtn} onTap={() => { setPop(null); onOpen(pop) }}>📖 다시 읽기</Tap>
              <Tap className={css.popBtn} onTap={() => { void say('sb_more'); setPop(null); onNew({ theme: pop.choice.theme, friend: pop.choice.friend }) }}>✨ 새 모험</Tap>
              <Tap className={css.popBtn} aria-pressed={!!pop.fav} onTap={() => { patchBook(pop.id, { fav: !pop.fav }); if (!pop.fav) void say('sb_fav'); setPop({ ...pop, fav: !pop.fav }) }}>{pop.fav ? '⭐' : '☆'}</Tap>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function sayTitle(b: Book) { return sayText(voiceText(b.tpl, { name: '' }) + '!') }

function CoverCard({ book, big, onTap }: { book: Book; big?: boolean; onTap?: () => void }) {
  const p = partsOf(book.choice)
  const inner = (
    <>
      <span className={css.coverArt} style={{ background: `linear-gradient(${p.place.bg[0]}, ${p.place.bg[1]})` }}>
        <Hero outfit={p.outfit} className={css.coverHero} />
        <span className={css.coverFriend} aria-hidden="true">{p.friend.e}</span>
        {book.reads >= 5 && <span className={css.crown} aria-label="많이 읽은 책">👑</span>}
        {book.fav && <span className={css.favMark} aria-hidden="true">⭐</span>}
      </span>
      <b className={css.coverTitle}>{book.title}</b>
    </>
  )
  if (!onTap) return <div className={[css.cover, big && css.coverBig].filter(Boolean).join(' ')} style={{ ['--kc' as string]: p.t.color }}>{inner}</div>
  return <Tap className={css.cover} style={{ ['--kc' as string]: p.t.color }} aria-label={book.title} onTap={onTap}>{inner}</Tap>
}

/* ---------- 이야기 고르기 ---------- */
function Build({ from, onDone, onBack }: { from?: Partial<Choice>; onDone: (b: Book) => void; onBack: () => void }) {
  const age = ageOfRoom()
  const steps = STEPS[age].filter((s) => !(from && from[s] && s === 'theme'))
  const [i, setI] = useState(0)
  const [pick, setPick] = useState<Partial<Choice>>(from?.theme ? { theme: from.theme } : {})
  const step = steps[i]
  const themeId = pick.theme ?? THEMES[0].id
  const opts = useMemo(() => screenOptions(step, themeId, age), [step, themeId, age]) // eslint-disable-line react-hooks/exhaustive-deps
  const alive = useAlive()
  const name = useName()
  useEffect(() => { const t = setTimeout(() => void sayText(STEP_ASK[step]), 250); return () => clearTimeout(t) }, [step])
  const choose = async (id: string, ko: string) => {
    sfx.pop()
    const next = { ...pick, [step]: id }
    setPick(next)
    await sayText(ko + '!')
    if (!alive()) return
    if (i + 1 < steps.length) { setI(i + 1); return }
    const c = completeChoice(next)
    const rec = storyStore.get()
    const t = chooseTitle(c, age, name, rec.books.map((b) => ({ title: b.title, struct: b.struct, words: b.words, at: b.at })))
    onDone({ id: newId(), at: Date.now(), title: t.text, tpl: t.tpl, struct: t.struct, words: t.words, choice: c, reads: 0, finished: 0, lastRead: 0, acts: [] })
  }
  return (
    <div className={css.page}>
      <div className={css.dots} aria-hidden="true">{steps.map((s, k) => <i key={s} className={k < i ? css.dotDone : k === i ? css.dotNow : ''} />)}</div>
      <h2 className={css.ask}>{STEP_ASK[step]}</h2>
      <div className={css.opts + ' ' + (opts.length >= 4 ? css.opts4 : '')}>
        {opts.map((o) => (
          <Tap key={o.id} className={css.opt} style={{ ['--kc' as string]: step === 'theme' ? theme(o.id).color : theme(themeId).color } as CSSProperties} aria-label={o.ko} onTap={() => void choose(o.id, o.ko)}>
            <span className={css.optPic} aria-hidden="true">{o.e}</span>
            <b>{o.ko}</b>
          </Tap>
        ))}
      </div>
      <div className={css.row}>
        <Tap className={css.smallBtn} aria-label="뒤로" onTap={() => { sfx.pop(); if (i > 0) setI(i - 1); else onBack() }}>◀</Tap>
        <Tap className={css.smallBtn} aria-label="아무거나" onTap={() => { void say('sb_dice'); const o = opts[Math.floor(Math.random() * opts.length)]; void choose(o.id, o.ko) }}>🎲 아무거나</Tap>
      </div>
    </div>
  )
}

/* ---------- 표지 (제목) ---------- */
function Cover({ book, fresh, onRead, onBack }: { book: Book; fresh: boolean; onRead: (b: Book) => void; onBack: () => void }) {
  const [b, setB] = useState(book)
  const [rolls, setRolls] = useState(0)
  const name = useName()
  const alive = useAlive()
  const alts = useRef<{ text: string; tpl: string; struct: number; words: string[] }[]>([])
  useEffect(() => {
    if (fresh) {
      const rec = storyStore.get()
      alts.current = chooseTitle(book.choice, ageOfRoom(), name, rec.books.map((x) => ({ title: x.title, struct: x.struct, words: x.words, at: x.at }))).alts
    }
    const t = setTimeout(async () => { await say('sb_title'); if (alive()) { sfx.ding(); await sayTitle(b) } }, 350)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const reroll = async () => {
    const n = alts.current[rolls % Math.max(1, alts.current.length)]
    if (!n || rolls >= 3) return
    sfx.pop(); setRolls(rolls + 1)
    alts.current = [...alts.current.filter((x) => x !== n), { text: b.title, tpl: b.tpl, struct: b.struct, words: b.words }]
    const nb = { ...b, title: n.text, tpl: n.tpl, struct: n.struct, words: n.words }
    setB(nb)
    await say('sb_other_title'); if (alive()) await sayTitle(nb)
  }
  return (
    <div className={css.page}>
      <CoverCard book={b} big />
      <div className={css.row}>
        {!fresh && <Tap className={css.smallBtn} aria-label="책장으로" onTap={onBack}>📚</Tap>}
        {fresh && alts.current.length > 0 && rolls < 3 && <Tap className={css.smallBtn} aria-label="다른 제목" onTap={() => void reroll()}>🎲 다른 제목</Tap>}
        <Tap className={css.bigBtn} onTap={() => { sfx.pop(); void say('sb_start'); onRead(b) }}>▶ 읽기</Tap>
      </div>
    </div>
  )
}

/* ---------- 읽기 ---------- */
function Read({ book, onEnd }: { book: Book; onEnd: (b: Book) => void }) {
  const age = ageOfRoom()
  const scenes = useMemo(() => buildStory(book.choice, age).filter((x) => x.kind !== 'act' || x.act !== 'name' || readsKo()) /* 「내 이름 찾기」는 글자를 읽을 때만 (2027-01-02) */, [book.choice, age])
  const p = useMemo(() => partsOf(book.choice), [book.choice])
  const name = useName()
  const [i, setI] = useState(0)
  const acts = useRef<BookAct[]>([])
  const count = useRef<number | undefined>(book.count)
  const sc = scenes[i]
  const [review, setReview] = useState(false)
  const next = () => {
    if (i + 1 < scenes.length) { setI(i + 1); return }
    /* 23차: 다 읽은 뒤 질문·순서·낱말 (건너뛰기 가능) */
    if (kidConfig().story.review && !review) { stopVoice(); setReview(true); return }
    const finished = { ...book, finished: book.finished + 1, acts: [...book.acts, ...acts.current], count: count.current ?? book.count }
    patchBook(book.id, { finished: finished.finished, acts: finished.acts.slice(-30), count: finished.count })
    onEnd(finished)
  }
  const actDone = (act: ActKind, tries: number, n?: number) => {
    acts.current.push({ act, tries, right: tries <= 1 })
    if (n) count.current = n
    const rec = storyStore.get()
    let lv = rec.levels, st = rec.streaks
    for (let k = 1; k < tries; k++) ({ levels: lv, streaks: st } = adjust(lv, st, act, false, age))
    ;({ levels: lv, streaks: st } = adjust(lv, st, act, tries <= 1, age))
    storyStore.patch({ levels: { ...lv, ...rec.lock }, streaks: st })
    celebrate('stars', { big: false, sound: true })
    window.setTimeout(next, 1400)
  }
  return (
    <div className={css.read}>
      <div className={css.progress} aria-hidden="true"><i style={{ width: `${((i + 1) / scenes.length) * 100}%` }} /></div>
      {review
        ? <Review p={p} name={name} scenes={scenes.filter((x): x is Extract<Scene, { kind: 'story' }> => x.kind === 'story')} onDone={() => next()} />
        : sc.kind === 'story'
        ? <StoryScene key={i} sc={sc} p={p} name={name} onNext={next} onPrev={i > 0 ? () => setI(i - 1) : undefined} />
        : <Act key={i} act={sc.act} p={p} name={name} onDone={actDone} />}
    </div>
  )
}

/* 15차 E (형 방): 이야기 친구가 점토 그림이면 움직임 — 장을 넘기면 한 번, 읽는 동안은 깜빡임만 */
function StoryScene({ sc, p, name, onNext, onPrev }: { sc: Extract<Scene, { kind: 'story' }>; p: Parts; name: string; onNext: () => void; onPrev?: () => void }) {
  const [line, setLine] = useState(-1)
  const [gone, setGone] = useState<number[]>([])
  const [bump, setBump] = useState(0)
  const alive = useAlive()
  const ctx = { name, p }
  const who = useClay() ? FRIEND_WHO[p.friend.id] : undefined
  const act = useRef<ActorHandle>(null)
  const nTap = useRef(0)
  useEffect(() => {
    let stop = false
    void (async () => {
      await new Promise((r) => setTimeout(r, 350))
      for (let k = 0; k < sc.lines.length && !stop; k++) {
        if (!alive()) return
        setLine(k)
        await sayText(voiceText(sc.lines[k], ctx))
        await new Promise((r) => setTimeout(r, 120))
      }
      if (!stop && alive()) setLine(sc.lines.length)
    })()
    return () => { stop = true }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const tapFriend = () => {
    setBump((b) => b + 1)
    /* 움직임·울음소리는 한 장면에서 두 번까지, 낱말은 언제나 */
    const more = !who || nTap.current < TAP_LIMIT
    if (who && more) { nTap.current++; void act.current?.play(nTap.current === 1 ? 'cheer' : 'laugh') }
    const c = p.friend.cry ? critter(p.friend.cry) : undefined
    if (!more) { /* 낱말만 */ } else if (c) void cry(c, { voice: false }); else { sfx.pop(); void sayText(p.friend.hello) }
    /* 23차: 그림 속 친구 이름을 우리말·영어로 — 읽어 주는 중이면 그 문장이 끝난 뒤 (소리 관리자 대기 1개) */
    if (kidConfig().story.tapWords && p.friend.en) void speakParts([[(p.friend.short ?? p.friend.ko) + ',', 'ko-KR'], [p.friend.en + '!', 'en-US']], 'storybook')
  }
  const tapProp = () => {
    const pe = p.deed.propEn
    sfx.pop(); setBump((b) => b + 1)
    if (kidConfig().story.tapWords && pe) void speakParts([[pe.ko + ',', 'ko-KR'], [pe.en + '!', 'en-US']], 'storybook')
  }
  const touch = sc.show.touch
  const night = sc.show.night
  return (
    <div className={css.scene + (night ? ' ' + css.night : '')} style={{ background: night ? 'linear-gradient(#2E3A6B, #46508A)' : `linear-gradient(${p.place.bg[0]}, ${p.place.bg[1]})` }}>
      <Scenery place={(sc.show.home ? 'home' : night ? 'night' : p.place.id) as SceneId} />
      <div className={css.stage}>
        <Tap className={css.heroBox} aria-label="주인공" onTap={() => { sfx.pop(); setBump((b) => b + 1) }}>
          <Hero outfit={p.outfit} mood={night ? 'sleep' : 'happy'} className={css.hero + (bump % 2 ? ' ' + css.hop : '')} />
        </Tap>
        {sc.show.friend && <Tap className={css.friend + (bump % 2 ? ' ' + css.hop : '')} aria-label={p.friend.ko} onTap={tapFriend}>{who ? <Actor ref={act} who={who} play={night ? undefined : 'wave'} rest={night ? 'sleep' : 'basic'} mouth={false} onTap="none" className={css.friendAct} style={{ aspectRatio: String(aspectOf(who)) }} /> : p.friend.e}</Tap>}
        {sc.show.prop && (kidConfig().story.tapWords && p.deed.propEn ? <Tap className={css.prop + ' ' + css.propTap} aria-label={p.deed.propEn.ko} onTap={tapProp}>{sc.show.prop}</Tap> : <span className={css.prop} aria-hidden="true">{sc.show.prop}</span>)}
        {touch && (
          <div className={css.touchRow}>
            {[0, 1, 2].map((k) => (
              <Tap key={k} className={css.touchItem + (gone.includes(k) ? ' ' + css.touchGone : '')} aria-label="눌러 봐" onTap={(e) => {
                if (gone.includes(k)) return
                sfx.pop(); setGone([...gone, k]); celebrate('sparkle', { origin: e?.currentTarget as Element, big: false })
              }}>{touch}</Tap>
            ))}
          </div>
        )}
      </div>
      <div className={css.text}>
        {sc.lines.map((l, k) => <p key={k} className={k === line ? css.now : k < line ? css.past : css.later}>{render(l, { name, p })}</p>)}
      </div>
      <div className={css.nav}>
        {onPrev ? <Tap className={css.navBtn} aria-label="앞 장" onTap={() => { stopVoice(); sfx.pop(); onPrev() }}>◀</Tap> : <span />}
        <Tap className={css.navBtn + (line >= sc.lines.length ? ' ' + css.ready : '')} aria-label="다음 장" onTap={() => { stopVoice(); sfx.swish(); onNext() }}>▶</Tap>
      </div>
    </div>
  )
}

/* ---------- 학습 활동 ---------- */
function Act({ act, p, name, onDone }: { act: ActKind; p: Parts; name: string; onDone: (a: ActKind, tries: number, n?: number) => void }) {
  const level = storyStore.get().levels[act]
  if (act === 'name') return <NameAct name={name} level={level} onDone={(t) => onDone('name', t)} />
  if (act === 'english') return <EnglishAct p={p} level={level} onDone={(t) => onDone('english', t)} />
  return <NumberAct p={p} level={level} onDone={(t, n) => onDone('number', t, n)} />
}

function NameAct({ name, level, onDone }: { name: string; level: number; onDone: (tries: number) => void }) {
  const q = useRef(nameAct(name, level)).current
  const [tries, setTries] = useState(1)
  const [placed, setPlaced] = useState(0)
  const [used, setUsed] = useState<number[]>([])
  const [shake, setShake] = useState(-1)
  const [ok, setOk] = useState(false)
  useEffect(() => { const t = setTimeout(() => void say(q.mode === 'card' ? 'sb_name_card' : 'sb_name_letters'), 300); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const win = () => { setOk(true); void say('sb_name_ok'); onDone(tries) }
  const miss = (k: number) => { setShake(k); setTries((t) => t + 1); sfx.hmm(); void say('sb_again'); window.setTimeout(() => setShake(-1), 500) }
  return (
    <div className={css.actPage}>
      <h2 className={css.ask}>✏️ 내 이름 찾기</h2>
      {q.mode === 'card' ? (
        <div className={css.opts}>
          {q.cards.map((c, k) => (
            <Tap key={k} className={css.nameCard + (shake === k ? ' ' + css.shake : '') + (ok && c === q.answer ? ' ' + css.right : '')} aria-label={'이름 카드 ' + (k + 1)} onTap={() => (ok ? undefined : c === q.answer ? win() : miss(k))}>{c}</Tap>
          ))}
        </div>
      ) : (
        <>
          <div className={css.slots}>{q.letters.map((l, k) => <span key={k} className={css.slot + (k < placed ? ' ' + css.slotOn : '')}>{k < placed ? l : ''}</span>)}</div>
          <div className={css.tiles}>
            {q.tiles.map((l, k) => (
              <Tap key={k} className={css.tile + (used.includes(k) ? ' ' + css.tileUsed : '') + (shake === k ? ' ' + css.shake : '')} aria-label={'글자 ' + (k + 1)} onTap={() => {
                if (ok || used.includes(k)) return
                if (l !== q.letters[placed]) return miss(k)
                sfx.pop(); setUsed([...used, k])
                const n = placed + 1; setPlaced(n)
                if (n >= q.letters.length) win()
              }}>{l}</Tap>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
function EnglishAct({ p, level, onDone }: { p: Parts; level: number; onDone: (tries: number) => void }) {
  const q = useRef(englishAct(p.t, level)).current
  const [tries, setTries] = useState(1)
  const [shake, setShake] = useState('')
  const [ok, setOk] = useState(false)
  const hear = () => say('__text__', { text: cap(q.target.en) + '!', lang: 'en-US' })
  useEffect(() => { const t = setTimeout(async () => { await say('sb_en_ask'); await hear() }, 300); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={css.actPage}>
      <h2 className={css.ask}>🔤 영어 단어</h2>
      <Tap className={css.smallBtn} aria-label="다시 듣기" onTap={() => void hear()}>🔈 다시 듣기</Tap>
      <div className={css.opts + (q.options.length >= 4 ? ' ' + css.opts4 : '')}>
        {q.options.map((w) => (
          <Tap key={w.en} className={css.opt + (shake === w.en ? ' ' + css.shake : '') + (ok && w.en === q.target.en ? ' ' + css.right : '')} aria-label={w.en} onTap={async () => {
            if (ok) return
            if (w.en !== q.target.en) { setShake(w.en); setTries(tries + 1); await say('__text__', { text: cap(w.en) + '!', lang: 'en-US' }); window.setTimeout(() => setShake(''), 400); await hear(); return }
            setOk(true); await hear(); await sayText(`${w.ko}! 맞았어!`); onDone(tries)
          }}>
            <span className={css.optPic} aria-hidden="true">{w.e}</span>
            <b className={css.en}>{w.en}</b>
          </Tap>
        ))}
      </div>
    </div>
  )
}

function NumberAct({ p, level, onDone }: { p: Parts; level: number; onDone: (tries: number, n: number) => void }) {
  const q = useRef(numberAct(ageOfRoom(), level)).current
  const [tapped, setTapped] = useState<number[]>([])
  const [tries, setTries] = useState(1)
  const [shake, setShake] = useState(-1)
  const [ok, setOk] = useState(false)
  useEffect(() => { const t = setTimeout(() => void sayText(numSay(p.t, q)), 300); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const total = q.op === 'sub' ? q.a : q.a + q.b
  const e = p.t.count.e
  return (
    <div className={css.actPage}>
      <h2 className={css.ask}>🔢 {q.op === 'count' ? '세어 보자' : q.op === 'add' ? '모두 몇 개?' : '몇 개 남았지?'}</h2>
      <div className={css.things}>
        {Array.from({ length: total }, (_, k) => {
          const away = q.op === 'sub' && k >= q.a - q.b
          const gap = q.op === 'add' && k === q.a
          return (
            <span key={k} className={css.thingWrap}>
              {gap && <span className={css.plus}>+</span>}
              <Tap className={css.thing + (tapped.includes(k) ? ' ' + css.thingOn : '') + (away ? ' ' + css.away : '')} aria-label={'물건 ' + (k + 1)} onTap={() => {
                if (away || tapped.includes(k)) return
                const n = tapped.length + 1; setTapped([...tapped, k]); sfx.pop(); void sayText(nativeNum(n))
              }}>{e}{tapped.includes(k) && <i>{tapped.indexOf(k) + 1}</i>}</Tap>
            </span>
          )
        })}
      </div>
      <div className={css.numRow}>
        {q.options.map((n, k) => (
          <Tap key={n} className={css.numCard + (shake === k ? ' ' + css.shake : '') + (ok && n === q.answer ? ' ' + css.right : '')} aria-label={String(n)} onTap={async () => {
            if (ok) return
            if (n !== q.answer) { setShake(k); setTries(tries + 1); void say('sb_again'); window.setTimeout(() => setShake(-1), 400); return }
            setOk(true); await sayText(numAnswerSay(p.t, n)); onDone(tries, q.answer)
          }}>
            <b>{n}</b><span className={css.numDots} aria-hidden="true">{'●'.repeat(n)}</span>
          </Tap>
        ))}
      </div>
    </div>
  )
}

/* ---------- 끝 ---------- */
function End({ book, onShelf, onAgain }: { book: Book; onShelf: () => void; onAgain: () => void }) {
  useEffect(() => { celebrate({ big: true }); const t = setTimeout(() => void say('sb_end'), 600); return () => clearTimeout(t) }, [])
  return (
    <div className={css.page}>
      <CoverCard book={book} big />
      <p className={css.endNote}>⭐ 끝까지 읽었어요!</p>
      <div className={css.row}>
        <Tap className={css.smallBtn} onTap={() => { sfx.pop(); onAgain() }}>🔁 다시 읽기</Tap>
        <Tap className={css.bigBtn} onTap={() => { sfx.pop(); onShelf() }}>📚 책장으로</Tap>
      </div>
    </div>
  )
}
