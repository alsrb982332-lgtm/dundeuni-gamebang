import { useEffect, useRef, useState, type PointerEvent as RPE } from 'react'
import { Tap } from '../../../shared/Tap'
import { celebrate } from '../../../shared/fx'
import { sfx } from '../../../shared/sfx'
import { nameOf, useSettings } from '../../../shared/settings'
import { say } from '../../../shared/useVoice'
import { sleep } from '../../../shared/storage'
import { useAlive } from '../../../shared/useAlive'
import { itemsFor, letterText, LETTERS_PER_ITEM, lettersToNext } from '../course'
import { dailyOf, englishSettings, pathFor, PLAY_NAME, placeItem, readMail, type KidId, type PlayId, useKid } from '../progress'
import { sayEn, sayKo } from '../voice'
import { TownItemArt } from './TownItem'
import css from './daily.module.css'
import { HouseIcon } from '../HouseIcon'

/* 오늘의 학습 (Daily Path) · 든든이 우체통 · 마을 꾸미기
   - 지도 위 「오늘 갈 길」: 배우기 1개 + 복습 1개 (노래방이 켜지면 노래 1곡 먼저) → 끝에 선물 상자
   - 안 해도 다른 놀이는 자유. 놓친 날은 쌓지 않음 (매일 새로). 연속 일수는 어디에도 안 보임
   - 길을 다 가면 우체통에 편지 1통(든든이의 영어 칭찬), 편지 5통마다 마을 꾸미기 아이템 → 지도에 끌어다 놓기 */

export function DailyPath({ kid, onPick }: { kid: KidId; onPick: (p: PlayId) => void }) {
  const st = useKid(kid)
  englishSettings.use()
  const path = pathFor(kid) as PlayId[]
  if (!path.length) return null
  const d = dailyOf(st)
  return (
    <div className={css.path} aria-label="오늘 갈 길">
      <span className={css.pathLabel}>오늘 갈 길</span>
      <div className={css.steps}>
        {path.map((p, i) => {
          const done = d.done.includes(p)
          return (
            <span key={p + i} className={css.stepWrap}>
              {i > 0 && <i className={css.dash + (done ? ' ' + css.dashDone : '')} />}
              <Tap className={css.step + (done ? ' ' + css.stepDone : '')} aria-label={PLAY_NAME[p]} onTap={() => onPick(p)}>
                <HouseIcon id={p} className={css.stepIc} />
                {done && <span className={css.check}>✔</span>}
              </Tap>
            </span>
          )
        })}
        <i className={css.dash + (d.got ? ' ' + css.dashDone : '')} />
        <span className={css.gift + (d.got ? ' ' + css.giftOpen : '')} aria-label={d.got ? '편지를 받았어요' : '선물 상자'}>{d.got ? '💌' : '🎁'}</span>
      </div>
    </div>
  )
}

/** 지도 위 우체통 버튼 (새 편지가 있으면 깃발이 올라감) */
export function MailboxBtn({ kid, onOpen }: { kid: KidId; onOpen: () => void }) {
  const st = useKid(kid)
  return (
    <Tap className={css.mailbox + (st.newMail ? ' ' + css.mailNew : '')} aria-label="든든이 우체통" onTap={() => { sfx.pop(); onOpen() }}>
      <svg viewBox="0 0 100 100" className={css.mailSvg} aria-hidden="true">
        <path d="M50 96 V60" stroke="#3B3651" strokeWidth="6" />
        <path d="M18 60 V36 a20 20 0 0 1 20 -20 h30 a16 16 0 0 1 16 16 V60 Z" fill="#F07C6C" stroke="#3B3651" strokeWidth="4" strokeLinejoin="round" />
        <rect x="30" y="34" width="32" height="8" rx="4" fill="#3B3651" />
        <path d={st.newMail ? 'M84 30 V6 h14 v10 h-14' : 'M84 54 V30 h14 v10 h-14'} fill="#FFE27A" stroke="#3B3651" strokeWidth="3.5" strokeLinejoin="round" />
      </svg>
      <span className={css.mailName}>우체통</span>
    </Tap>
  )
}

/** 우체통 열기: 편지(영어 칭찬) + 다음 선물까지 남은 편지(빈 봉투) + 받은 아이템 놓기 */
export function MailOverlay({ kid, onClose, onDecorate }: { kid: KidId; onClose: () => void; onDecorate: () => void }) {
  const alive = useAlive()
  const app = useSettings()
  const st = useKid(kid)
  const en = englishSettings.get().enName[kid]?.trim()
  const name = en || nameOf(app, kid)
  const fresh = useRef(st.newMail).current
  const items = itemsFor(st.letters)
  const unplaced = items.length > st.town.length
  const left = lettersToNext(st.letters)
  const have = LETTERS_PER_ITEM - left
  const text = st.letters ? letterText(st.letters - 1, name) : ''
  const [open, setOpen] = useState(!fresh)
  useEffect(() => {
    void (async () => {
      await sleep(300)
      if (!alive()) return
      if (fresh) { sfx.sparkle(); await sayKo('et_mail'); if (!alive()) return; setOpen(true); celebrate('stars', { big: true }); await readLetter() }
      if (alive() && fresh && unplaced) { await sleep(300); await sayKo('et_item') }
      readMail(kid)
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const readLetter = async () => {
    if (!text) return
    if (en || !text.includes(name)) return sayEn(text)
    const [a, b] = text.split(name)
    if (a.trim()) await sayEn(a.trim().replace(/,$/, ''))
    await say('__ko__', { text: name, lang: 'ko-KR' })
    if (b.replace(/[.!?,\s]/g, '')) await sayEn(b.trim())
  }
  return (
    <div className={css.overlay} role="dialog" aria-label="든든이 우체통">
      <div className={css.sheet}>
        {st.letters === 0 ? (
          <p className={css.empty}>오늘 갈 길을 다 가면<br />든든이가 편지를 보내 줘요 💌</p>
        ) : (
          <Tap className={css.letter + (open ? ' ' + css.letterOpen : '')} aria-label="편지 읽기" onTap={() => { setOpen(true); void readLetter() }}>
            <span className={css.letterText} lang="en">{open ? text : '💌'}</span>
          </Tap>
        )}
        <div className={css.envs} aria-label={`다음 선물까지 편지 ${left}통`}>
          {Array.from({ length: LETTERS_PER_ITEM }, (_, i) => <span key={i} className={i < have ? css.envOn : css.envOff}>✉️</span>)}
          <span className={css.envGift}>➜ 🎁</span>
        </div>
        <div className={css.sheetBtns}>
          {unplaced && <Tap className={css.btn} onTap={onDecorate}>🎁 마을에 놓기</Tap>}
          {items.length > 0 && !unplaced && <Tap className={css.btn + ' ' + css.btnAlt} onTap={onDecorate}>🎨 옮기기</Tap>}
          <Tap className={css.btn + ' ' + css.btnAlt} onTap={onClose}>닫기</Tap>
        </div>
      </div>
    </div>
  )
}

/** 지도 위 아이템들. decorate 면 끌어서 옮길 수 있음 (아직 안 놓은 아이템은 가운데에서 시작) */
export function TownLayer({ kid, decorate, onDone }: { kid: KidId; decorate: boolean; onDone: () => void }) {
  const st = useKid(kid)
  const items = itemsFor(st.letters)
  const box = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<{ n: number; x: number; y: number } | null>(null)
  const placed = items.map((it, n) => {
    const t = st.town.find((x) => x.n === n)
    return { it, n, x: t?.x ?? 50, y: t?.y ?? 50, fresh: !t }
  }).filter((p) => decorate || !p.fresh)
  const at = (e: RPE) => { const r = box.current!.getBoundingClientRect(); return { x: Math.max(4, Math.min(96, ((e.clientX - r.left) / r.width) * 100)), y: Math.max(4, Math.min(96, ((e.clientY - r.top) / r.height) * 100)) } }
  return (
    <div ref={box} className={css.layer + (decorate ? ' ' + css.layerOn : '')}>
      {placed.map((p) => {
        const pos = drag?.n === p.n ? drag : p
        return (
          <div key={p.n} className={css.item + (p.fresh && drag?.n !== p.n ? ' ' + css.itemFresh : '')} style={{ left: pos.x + '%', top: pos.y + '%' }}
            onPointerDown={(e) => { if (!decorate) return; try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* 무시 */ } sfx.pop(); setDrag({ n: p.n, ...at(e) }) }}
            onPointerMove={(e) => { if (drag?.n === p.n) setDrag({ n: p.n, ...at(e) }) }}
            onPointerUp={(e) => { if (drag?.n !== p.n) return; const q = at(e); placeItem(kid, p.n, p.it.id, q.x, q.y); setDrag(null); sfx.thunk(); void sayEn(p.it.en + '!') }}
            onPointerCancel={() => setDrag(null)}>
            <TownItemArt id={p.it.id} className={css.itemArt} />
          </div>
        )
      })}
      {decorate && <Tap className={css.doneBtn} onTap={() => { sfx.pop(); onDone() }}>다 했어 👍</Tap>}
    </div>
  )
}
