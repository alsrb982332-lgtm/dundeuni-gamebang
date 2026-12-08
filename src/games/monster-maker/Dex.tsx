import { useEffect, useState } from 'react'
import { Tap } from '../../shared/Tap'
import { say } from '../../shared/useVoice'
import { sfx } from '../../shared/sfx'
import { dexPages, FOODS, introParts, likesFood, monsterInfo, parseId, partOf } from './logic'
let playN = 0
import { Monster, PartIcon, type Fx } from './MonsterArt'
import { recordFeed, type DexEntry, type KidKey } from './progress'
import css from './monster.module.css'

/* 괴물 도감: 머리별 4쪽. 만난 괴물만 차례로 채워지고 뒤에 물음표 칸 (조합이 5천 가지가 넘어서 전부 보여 주지 않음)
   숫자·퍼센트 대신 채워진 칸 그림만. 한 쪽에 12마리를 모으면 그 쪽에 왕관 */
export function Dex({ dex, kid, prank }: { dex: Record<string, DexEntry>; kid: KidKey; prank: boolean }) {
  const pages = dexPages(Object.keys(dex))
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState<string | null>(null)
  useEffect(() => { void say('mon_dex') }, [])
  const pg = pages[page]
  const full = (i: number) => pages[i].ids.length >= 12
  /* 물음표 칸: 최소 6칸, 마지막 줄을 채우고 한 줄 더 */
  const n = pg.ids.length
  const blanks = n < 6 ? 6 - n : ((3 - (n % 3)) % 3) + 3

  return (
    <div className={css.dex}>
      <div className={css.dexTabs} role="group" aria-label="도감 쪽">
        {pages.map((p, i) => (
          <Tap key={p.head.id} className={css.dexTab + (i === page ? ' ' + css.tabOn : '')} aria-label={p.head.name} aria-pressed={i === page}
            onTap={() => { sfx.pop(); setPage(i) }}>
            <PartIcon slot="head" id={p.head.id} />
            {full(i) && <span className={css.crown} aria-label="왕관">👑</span>}
          </Tap>
        ))}
      </div>
      <div className={css.dexGrid} data-scroll>
        {pg.ids.map((id) => (
          <Tap key={id} className={css.cell + ' ' + css.cellOn} aria-label={monsterInfo(id).name} onTap={() => { sfx.pop(); setOpen(id) }}>
            <Monster pick={parseId(id)!} color={dex[id].color} phase="still" />
          </Tap>
        ))}
        {Array.from({ length: blanks }, (_, i) => <div key={'q' + i} className={css.cell} aria-label="아직 못 만난 괴물"><span className={css.q}>?</span></div>)}
      </div>
      {open && <DexCard id={open} color={dex[open]?.color} kid={kid} prank={prank} onClose={() => setOpen(null)} />}
    </div>
  )
}

/* 도감에서 괴물을 누르면: 이름·대사 다시 듣기 + 고유 동작, 괴물 밥 주기 */
function DexCard({ id, color, kid, prank, onClose }: { id: string; color?: string; kid: KidKey; prank: boolean; onClose: () => void }) {
  const pick = parseId(id)!
  const info = monsterInfo(id, { prank })
  const head = partOf('head', pick.head)
  const [fx, setFx] = useState<Fx>({})
  const [n, setN] = useState(0)
  const play = () => {
    const my = ++playN
    setFx({ head: true, body: true, leg: true, arm: true, wing: true, horn: true }); setN(Date.now())
    void (async () => { for (const t of introParts(info, false)) { if (my !== playN) return; await say('monster.' + id, { text: t, pitch: head?.pitch, rate: head?.rate }) } })()
    setTimeout(() => setFx({}), 3200)
  }
  useEffect(() => { play() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const feed = (food: string) => {
    recordFeed(kid)
    const yes = likesFood(id, food)
    setFx(yes ? { leg: true, head: true } : { head: true }); setN(Date.now())
    if (yes) sfx.fanfare(); else sfx.nyam()
    void say(yes ? 'mon_yum' : 'mon_thanks', { pitch: head?.pitch, rate: head?.rate })
    setTimeout(() => setFx({}), 2600)
  }
  return (
    <div className="overlay" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className={'sheet ' + css.dexCard}>
        <div className="sheet-head"><h2>{info.name}</h2><Tap className="icon small" aria-label="닫기" onTap={onClose}>✕</Tap></div>
        <Tap className={css.dexBig} aria-label="다시 듣기" onTap={play}>
          <Monster key={n} pick={pick} color={color} phase={fx.head ? 'show' : 'idle'} fx={fx} />
        </Tap>
        <div className={css.foods} role="group" aria-label="괴물 밥 주기">
          {FOODS.map((f) => <Tap key={f.id} className={css.food} aria-label={f.name} onTap={() => feed(f.id)}>{f.icon}</Tap>)}
        </div>
      </div>
    </div>
  )
}
