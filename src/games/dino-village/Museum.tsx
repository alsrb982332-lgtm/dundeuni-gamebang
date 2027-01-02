import { useEffect, useMemo, useRef, useState } from 'react'
import { Pic } from '../../shared/art/Pic'
import { ART_DINOS, dinoImg, dinoName } from '../../shared/myDino'
import { SceneBg } from '../../shared/SceneBg'
import { sfx } from '../../shared/sfx'
import { Tap } from '../../shared/Tap'
import { canPress, sayName } from './pair'
import { introPair } from './rules'
import { metDinos, villageStore } from './store'
import { Dino, PairText, press, useLive, useWalker, type PlayProps } from './kit'
import { useLandscape } from '../../shared/useLandscape'
import css from './dino-village.module.css'

/* 29번 2-3: 공룡 박물관 — 옛 「나의 박물관」 기록 + 병원에서 도와준 공룡 + 뼈로 깨운 공룡. 누르면 자기소개 */
export default function Museum(_: PlayProps) {
  const live = useLive(), met = metDinos(villageStore.use()), wide = useLandscape(), per = wide ? 8 : 9
  /* 도감 차례대로 (아직 없으면 아무도 없는 대신 티라노가 기다림) */
  const list = useMemo(() => { const l = ART_DINOS.map((d) => d.no).filter((n) => met.includes(n)); return l.length ? l : [50] }, [met.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const [page, setPage] = useState(0), [cur, setCur] = useState<number | null>(list[0]), pages = Math.ceil(list.length / per), show = list.slice(page * per, page * per + per)
  const tap = async (no: number) => {
    if (!canPress()) return
    sfx.pop(); setCur(no)
    const id = introPair(no); await press(id ?? 'hello')
    if (!id && live()) await sayName(dinoName(no))
  }
  return (
    <div className={css.room} data-dv="museum" data-i={page}>
      <SceneBg scene="volcano" />
      <PairText />
      <div className={css.hall}>{cur !== null && <Guide key={cur} no={cur} />}</div>
      <div className={css.shelf}>
        {pages > 1 && <Tap className={css.turn} data-opt="prev" data-free="" aria-label="앞으로" onTap={() => { sfx.pop(); setPage((page + pages - 1) % pages) }}><Pic e="⬅️" /></Tap>}
        <div className={css.cells}>{show.map((n) => <Tap key={n} className={css.cell} data-opt={n} data-free="" data-on={cur === n ? '' : undefined} aria-label={dinoName(n)} onTap={() => void tap(n)}><img src={dinoImg(n)} alt="" draggable={false} /><b>{dinoName(n)}</b></Tap>)}</div>
        {pages > 1 && <Tap className={css.turn} data-opt="next" data-free="" aria-label="뒤로" onTap={() => { sfx.pop(); setPage((page + 1) % pages) }}><Pic e="➡️" /></Tap>}
      </div>
    </div>
  )
}
function Guide({ no }: { no: number }) {
  const d = useWalker(), on = useRef(true)
  useEffect(() => { on.current = true; const t = setTimeout(() => { if (on.current) void d.w.act('laugh') }, 250); return () => { on.current = false; clearTimeout(t) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <Dino no={no} walker={d} className={css.guide} rest="smile" />
}
