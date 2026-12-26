import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { GameProps } from '../registry'
import { BabyMenu, BackButton, CardPics } from '../../shared/baby/BabyMenu'
import babyCss from '../../shared/baby/baby.module.css'
import { useIdle } from '../../shared/baby/useIdle'
import { Actor, type ActorHandle } from '../../shared/actor/Actor'
import type { Who } from '../../shared/actor/moves'
import { dinoURL, friendURL } from '../../shared/art/clay'
import { Pic } from '../../shared/art/Pic'
import { ListenButton } from '../../shared/ListenButton'
import { SceneBg } from '../../shared/SceneBg'
import { Tap } from '../../shared/Tap'
import { Finish, QuizRun, type Q } from '../../shared/learn/Quiz'
import { celebrate } from '../../shared/fx'
import { sfx } from '../../shared/sfx'
import { critter, cry } from '../../shared/critters'
import { roomKid } from '../../shared/room'
import { nameOf, useSettings } from '../../shared/settings'
import { shuffle, sleep } from '../../shared/storage'
import { useAlive } from '../../shared/useAlive'
import { useComplete } from '../../shared/useComplete'
import { useFace } from '../../shared/face'
import { sayText, stopVoice } from '../../shared/useVoice'
import { noteUse } from '../../parent/usage'
import type { Friend } from './data'
import { Hero } from './Hero'
import { buildStory, chooseTitle, completeChoice, optionsOf, partsOf, render, voiceText, type Choice, type Parts, type Scene, type Step } from './logic'
import { newId, patchBook, saveBook, shelfSplit, storyStore, type Book } from './progress'
import { Scenery, type SceneId } from './Scenery'
import { BABY_ASK, WHO_MET } from './baby'
import css from './baby-story.module.css'

/* 17차 D-7 아기 동화책 (동생 방): 고르기 3단계(그림 = 이름과 같은 점토·3D 그림) → 짧은 이야기 6쪽 → 「누구 만났지?」 한 번
   책장·읽은 수는 예전 기록 그대로 이어짐 (이름·숫자 놀이의 단계 기록도 지우지 않음) */
const FRIEND_WHO: Record<string, Who> = { trex: 'dino:50', tri: 'dino:71', ptera: 'dino:98', maeumi: 'maeumi', moonrabbit: 'rabbit' }
const clayOf = (id: string) => { const w = FRIEND_WHO[id]; return !w ? null : w.startsWith('dino:') ? dinoURL(Number(w.slice(5))) : friendURL(w as 'rabbit') }
const FriendPic = ({ f, className }: { f: { id: string; e: string }; className?: string }) => { const u = clayOf(f.id); return u ? <img src={u} alt="" draggable={false} className={className} /> : <Pic e={f.e} className={className} /> }
/* 이름과 그림이 어긋나던 것: 호수 = 물방울, 동물 = 발자국 … → 뜻이 보이는 그림으로 */
const PIC: Record<string, string> = { lake: '🏞️', nest: '🪺', reef: '🪸', animal: '🦁', sea: '🐠' }
const optArt = (step: Step, o: { id: string; e: string }): ReactNode => step === 'friend' ? <FriendPic f={o} /> : step === 'theme' && o.id === 'dino' ? <img src={dinoURL(50) ?? undefined} alt="" draggable={false} /> : <Pic e={PIC[o.id] ?? o.e} />

type Scr = { s: 'shelf' } | { s: 'build' } | { s: 'cover'; book: Book; fresh: boolean } | { s: 'read'; book: Book } | { s: 'quiz'; book: Book } | { s: 'end'; book: Book }
export default function BabyStory(_: GameProps) {
  const [scr, setScr] = useState<Scr>({ s: 'shelf' })
  const go = (n: Scr) => { stopVoice(); setScr(n) }
  const shelf = () => go({ s: 'shelf' })
  const read = (book: Book, fresh: boolean) => { if (fresh) saveBook(book); patchBook(book.id, { reads: book.reads + 1, lastRead: Date.now() }); go({ s: 'read', book: { ...book, reads: book.reads + 1 } }) }
  if (scr.s === 'shelf') return <Shelf onNew={() => { noteUse('storybook', 'new', '새 이야기'); go({ s: 'build' }) }} onOpen={(book) => go({ s: 'cover', book, fresh: false })} />
  return <>
    {scr.s === 'build' && <Build onDone={(book) => go({ s: 'cover', book, fresh: true })} />}
    {scr.s === 'cover' && <Cover book={scr.book} onRead={() => read(scr.book, scr.fresh)} />}
    {scr.s === 'read' && <Read book={scr.book} onEnd={() => go({ s: 'quiz', book: scr.book })} />}
    {scr.s === 'quiz' && <Met book={scr.book} onExit={shelf} onDone={() => { patchBook(scr.book.id, { finished: scr.book.finished + 1 }); go({ s: 'end', book: scr.book }) }} />}
    {scr.s === 'end' && <Finish onAgain={() => read(scr.book, false)} onExit={shelf} />}
    <BackButton onTap={shelf} />
  </>
}

const useName = () => nameOf(useSettings(), roomKid())
function Cover0({ book }: { book: Book }) {
  const p = partsOf(book.choice)
  return <span className={css.cover} style={{ background: `linear-gradient(${p.place.bg[0]}, ${p.place.bg[1]})` }}><Pic e={PIC[p.place.id] ?? p.place.e} className={css.coverPlace} /><FriendPic f={p.friend} className={css.coverFriend} /></span>
}
function Shelf({ onNew, onOpen }: { onNew: () => void; onOpen: (b: Book) => void }) {
  const { shelf } = shelfSplit(storyStore.use().books)
  return <BabyMenu title="동화책" intro="bs_hi" items={[{ id: 'new', name: '새 이야기', art: <CardPics e={['📖', '✨']} /> }, ...shelf.map((b) => ({ id: b.id, name: b.title, art: <Cover0 book={b} />, badge: b.reads >= 5 ? <Pic e="👑" /> : undefined }))]}
    onOpen={(id) => { if (id === 'new') onNew(); else onOpen(shelf.find((b) => b.id === id)!) }} />
}

const STEPS: Step[] = ['theme', 'friend', 'place']
function Build({ onDone }: { onDone: (b: Book) => void }) {
  const [i, setI] = useState(0)
  const [pick, setPick] = useState<Partial<Choice>>({})
  const alive = useAlive()
  const name = useName()
  const busy = useRef(false)
  const step = STEPS[i]
  const opts = useMemo(() => shuffle(optionsOf(step, pick.theme ?? 'dino').filter((o) => o.id !== 'sub') /* 잠수함 그림이 없음 */).slice(0, 4), [step, pick.theme])
  const choose = async (id: string) => {
    if (busy.current) return
    busy.current = true
    const o = opts.find((x) => x.id === id)!, next = { ...pick, [step]: id }
    await sayText(o.ko + '!'); if (!alive()) return
    busy.current = false; setPick(next)
    if (i + 1 < STEPS.length) { setI(i + 1); return }
    const c = completeChoice(next), t = chooseTitle(c, 3, name, storyStore.get().books.map((b) => ({ title: b.title, struct: b.struct, words: b.words, at: b.at })))
    onDone({ id: newId(), at: Date.now(), title: t.text, tpl: t.tpl, struct: t.struct, words: t.words, choice: c, reads: 0, finished: 0, lastRead: 0, acts: [] })
  }
  return <BabyMenu key={step} title={BABY_ASK[step as 'theme']} intro={'bs_' + step} items={opts.map((o) => ({ id: o.id, name: o.short ?? o.ko, art: optArt(step, o) }))} onOpen={(id) => void choose(id)} />
}

function Cover({ book, onRead }: { book: Book; onRead: () => void }) {
  useEffect(() => { const t = setTimeout(() => { sfx.ding(); void sayText(voiceText(book.tpl, { name: '' }) + '!') }, 350); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const idle = useIdle(() => undefined, [])
  return (
    <div className={css.page}>
      <SceneBg scene="room" />
      <div className={css.bigCover}><Cover0 book={book} /><b>{book.title}</b></div>
      <Tap className={[babyCss.arrow, css.bounce].join(' ')} data-next="" aria-label="읽기" onTap={() => { sfx.pop(); onRead() }}><Pic e="➡️" className={babyCss.arrowPic} />{idle === 2 && <Pic e="👆" className={css.finger} />}</Tap>
    </div>
  )
}

type Story = Extract<Scene, { kind: 'story' }>
function Read({ book, onEnd }: { book: Book; onEnd: () => void }) {
  const pages = useMemo(() => buildStory(book.choice, 3).filter((x): x is Story => x.kind === 'story'), [book.choice])
  const p = useMemo(() => partsOf(book.choice), [book.choice])
  const [i, setI] = useState(0)
  return <Page key={i} sc={pages[i]} p={p} onNext={() => { stopVoice(); sfx.swish(); if (i + 1 < pages.length) setI(i + 1); else onEnd() }} />
}
function Page({ sc, p, onNext }: { sc: Story; p: Parts; onNext: () => void }) {
  const name = useName()
  const face = useFace(roomKid())
  const [done, setDone] = useState(false)
  const alive = useAlive()
  const ctx = { name, p }
  const read = async () => { await sayText(voiceText(sc.lines[0], ctx)); if (alive()) setDone(true) }
  useEffect(() => { const t = setTimeout(() => void read(), 350); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const idle = useIdle(() => undefined, [done], done)
  const night = !!sc.show.night, who = FRIEND_WHO[p.friend.id], hero: Who = who === 'rabbit' ? 'bear' : 'rabbit'
  const fr = useRef<ActorHandle>(null), n = useRef(0), [hop, setHop] = useState(0)
  const tapFriend = () => {
    setHop((h) => h + 1)
    if (who && n.current < 2) { n.current++; void fr.current?.play(n.current === 1 ? 'cheer' : 'laugh') }
    if (!done) { sfx.pop(); return } /* 읽어 주는 중에는 움직임만 */
    const c = p.friend.cry ? critter(p.friend.cry) : undefined
    if (c && !who) void cry(c, { voice: false }); else sfx.boing()
    void sayText(p.friend.ko + '!')
  }
  return (
    <div className={css.read} style={{ background: night ? 'linear-gradient(#2E3A6B, #46508A)' : `linear-gradient(${p.place.bg[0]}, ${p.place.bg[1]})` }}>
      <Scenery place={(sc.show.home ? 'home' : night ? 'night' : p.place.id) as SceneId} />
      <ListenButton wiggle={idle === 1} onTap={() => { stopVoice(); void read() }} />
      <div className={css.cast}>
        <div className={css.hero}>{face ? <Hero outfit={p.outfit} mood={night ? 'sleep' : 'happy'} className={css.fill} /> : <Actor who={hero} rest={night ? 'sleep' : 'basic'} play={night ? undefined : 'wave'} style={{ width: '100%', height: '100%' }} />}
          {sc.key === 'start' && !face && <Pic e={p.outfit.e} className={css.outfit} />}</div>
        {sc.show.friend && <Tap className={css.friend} aria-label={p.friend.ko} onTap={tapFriend}>{who
          ? <Actor ref={fr} who={who} onTap="none" play="wave" style={{ width: '100%', height: '100%' }} />
          : <span key={hop} className={css.fPic}><Pic e={p.friend.e} className={css.fill} /></span>}</Tap>}
        {sc.show.prop && <Tap className={css.prop} aria-label="반짝" onTap={(e) => { sfx.pop(); celebrate('sparkle', { origin: e?.currentTarget as Element }) }}><Pic e={sc.show.prop} className={css.fill} /></Tap>}
      </div>
      <p className={css.line}>{render(sc.lines[0], ctx)}</p>
      <Tap className={[babyCss.arrow, css.next, done ? css.bounce : ''].join(' ')} data-next="" aria-label="다음" onTap={onNext}><Pic e="➡️" className={babyCss.arrowPic} />{idle === 2 && <Pic e="👆" className={css.finger} />}</Tap>
    </div>
  )
}

/** 다 읽은 뒤 한 번만: 그림 2장 */
function Met({ book, onDone, onExit }: { book: Book; onDone: () => void; onExit: () => void }) {
  const complete = useComplete()
  const qs = useMemo<Q[]>(() => {
    const p = partsOf(book.choice), all: Friend[] = p.t.friends, o = shuffle(all.filter((f) => f.id !== p.friend.id && f.e !== p.friend.e))[0] ?? all.find((f) => f.id !== p.friend.id)!
    return [{ skill: 'ko.baby.word', item: 'met', noRecord: true, ask: () => sayText(WHO_MET), ans: p.friend.id, cols: 2, after: () => sayText(p.friend.ko + '!'), nameOf: (id) => all.find((f) => f.id === id)!.ko,
      opts: shuffle([p.friend, o]).map((f) => ({ id: f.id, pic: <FriendPic f={f} className={css.met} /> })) }]
  }, [book])
  return <QuizRun qs={qs} game="storybook" scene="room" onExit={onExit} onDone={async () => { complete({ type: 'confetti', big: true, sound: 'clap' }); await sleep(900); onDone() }} />
}
