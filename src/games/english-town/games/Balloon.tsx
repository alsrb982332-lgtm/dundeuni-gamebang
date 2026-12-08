import { useEffect, useRef, useState } from 'react'
import { Tap } from '../../../shared/Tap'
import { celebrate } from '../../../shared/fx'
import { sfx } from '../../../shared/sfx'
import { sleep } from '../../../shared/storage'
import { useAlive } from '../../../shared/useAlive'
import { balloonQ, nextLevel, pickWords, up, type BalloonOpt, type BalloonQ, type Word } from '../logic'
import { AGE4, englishSettings, finishPlay, kid, recordWord, setKidLevel, type KidId } from '../progress'
import { hushEnglish, sayEn, sayEnTwice, sayKo, sayMeaning, sayWord } from '../voice'
import { BalloonArt, Speaker, WordPic } from '../ui'
import { Bubble, poolFor, statsOf, TurnBanner, turnOf } from '../play'
import type { PlayProps } from '../index'
import css from '../english.module.css'

/* 🎈 놀이 1: 동물 풍선 팡 (Listen & Pop)
   영어 단어를 듣고 맞는 그림 풍선 누르기. 한 판 8문제 → 스티커
   1단계 「Lion!」 풍선 3 · 2단계 「Where is the lion?」 4 · 3단계 색깔·숫자 「The red balloon!」 「Three apples!」 4 · 아기 모드 동물·과일 2
   틀리면 그 풍선의 영어를 들려주고(That's a bear.) 다시 물음 — 풍선은 천천히 올라와서 멈춰 있음 */
const TOTAL = 8

export default function Balloon({ who, onDone }: PlayProps) {
  const alive = useAlive()
  const set = englishSettings.get()
  const cap = set.age4 === false ? 3 : AGE4.balloon /* 16차: 4세 맞춤 */
  const lv = (k: KidId) => Math.min(cap, set.balloonFix || kid(k).balloonLevel)
  /* 아이마다 미리 단어 8개 (별 적은 단어가 절반) */
  const targets = useRef<Record<KidId, Word[]>>({
    hyeong: pickWords(poolFor(false), statsOf('hyeong'), TOTAL),
    dong: pickWords(poolFor(true), statsOf('dong'), TOTAL),
  })
  const make = (i: number) => {
    const k = turnOf(who, i)
    const baby = k === 'dong'
    return balloonQ(targets.current[k][i], poolFor(baby), lv(k), baby, Math.random, i)
  }
  const [i, setI] = useState(0)
  const [q, setQ] = useState<BalloonQ>(() => make(0))
  const [popped, setPopped] = useState<string | null>(null)
  const [wobble, setWobble] = useState<{ key: string; n: number } | null>(null)
  const tries = useRef(0)
  const first = useRef<Record<KidId, number>>({ hyeong: 0, dong: 0 })
  const met = useRef<Word[]>([])
  const busy = useRef(false)
  const wrongSeq = useRef(0)
  const k = turnOf(who, i)

  const ask = async (qq: BalloonQ) => { await sayEnTwice(qq.ask, alive) }

  useEffect(() => {
    void (async () => {
      busy.current = false
      await sleep(i === 0 ? 300 : 500)
      if (!alive()) return
      if (i === 0) await sayKo(lv(k) >= 3 && !(who === 'dong') ? 'et_balloon_intro_color' : 'et_balloon_intro')
      if (!alive()) return
      if (who === 'both') await sayKo('et_turn_' + k)
      if (alive()) await ask(q)
    })()
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps

  const tap = async (o: BalloonOpt, el: HTMLElement | null) => {
    if (busy.current || popped) return
    if (o.key === q.answer) {
      busy.current = true
      hushEnglish()
      setPopped(o.key)
      sfx.pop()
      celebrate('stars', { origin: el })
      const firstTry = tries.current === 0
      if (firstTry) first.current[k]++
      if (q.kind !== 'count') recordWord(k, q.word.id, firstTry)
      met.current.push(q.word)
      await sleep(350)
      if (q.kind === 'word') { await sayWord(q.word); if (alive()) await sayMeaning(q.word) }
      else if (q.kind === 'color') { await sayEn(up(q.word.en) + '!'); if (alive()) await sayMeaning(q.word) }
      else await sayEn(q.ask)
      if (!alive()) return
      await sleep(400)
      if (!alive()) return
      if (i + 1 >= TOTAL) {
        if (!set.balloonFix && who !== 'both') setKidLevel(who, { balloonLevel: nextLevel(lv(who), first.current[who], TOTAL, cap) })
        finishPlay(who, 'balloon')
        onDone(met.current)
        return
      }
      tries.current = 0
      setPopped(null)
      setQ(make(i + 1))
      setI(i + 1)
      return
    }
    /* 틀림: 벌 없음 — 그 풍선의 영어 + 다시 묻기 */
    tries.current++
    sfx.boing()
    setWobble({ key: o.key, n: Date.now() })
    /* 틀린 말을 하는 동안에도 다음 풍선을 누를 수 있음 (말이 끝날 때까지 막지 않음) */
    const my = ++wrongSeq.current
    await sayEn(q.wrong(o))
    if (!alive() || my !== wrongSeq.current || busy.current) return
    await sleep(250)
    if (alive() && my === wrongSeq.current && !busy.current) await sayEn(q.ask)
  }

  return (
    <div className={css.play + ' ' + css.skyBg}>
      {who === 'both' && <TurnBanner kid={k} />}
      <Bubble text={q.ask} hi={q.kind === 'word' ? q.word.en : q.kind === 'color' ? q.word.en : undefined} />
      <Speaker onTap={() => void ask(q)} />
      <div className={css.dots}>{Array.from({ length: TOTAL }, (_, j) => <i key={j} className={j < i ? css.dotOn : ''} />)}</div>
      <div className={css.balloons + ' ' + (q.options.length <= 2 ? css.b2 : q.options.length === 3 ? css.b3 : css.b4)} key={i}>
        {q.options.map((o, j) => (
          <Tap key={o.key} className={css.balloon + (wobble?.key === o.key ? ' ' + css.wob : '')} style={{ animationDelay: j * 160 + 'ms' }}
            aria-label={o.label} onTap={(e) => void tap(o, (e?.currentTarget as HTMLElement) ?? null)}>
            <BalloonArt color={o.color} popped={popped === o.key}>
              {o.count ? <span className={css.countPics}>{Array.from({ length: o.count }, (_, c) => <WordPic key={c} pic={o.pic} className={css.countPic} />)}</span>
                : o.pic ? <WordPic pic={o.pic} className={css.bPic} /> : null}
            </BalloonArt>
            <span className={css.en} lang="en">{o.label}</span>
            {wobble?.key === o.key && <span key={wobble.n} className={css.sayBack} lang="en">{o.label}</span>}
          </Tap>
        ))}
      </div>
    </div>
  )
}
