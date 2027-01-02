import { useEffect, useMemo, useState } from 'react'
import { Tap } from '../../../../shared/Tap'
import { Dundeuni } from '../../../../shared/Dundeuni'
import { celebrate } from '../../../../shared/fx'
import { sfx, unlockAudio } from '../../../../shared/sfx'
import { useAlive } from '../../../../shared/useAlive'
import { useProfile } from '../../../../shared/useProfile'
import { english } from '../../../../shared/numerals'
import { say } from '../../../../shared/useVoice'
import { Pond } from '../../../sangsang-dohwaji/fishing/Pond'
import { ToyFish } from '../../../sangsang-dohwaji/fishing/FishArt'
import { easyEn } from '../../../../shared/learn/engine'
import { ALL_ON, EN_ONE, colorById, fishById, fishLabelEn, fishRules, type Fish, type MissionKind } from '../../../sangsang-dohwaji/fishing/logic'
import { fishingSettings, meetFish } from '../../../sangsang-dohwaji/fishing/progress'
import { hasWord, word, type Word } from '../../logic'
import { wordByEn } from '../../course'
import { finishPlay, type KidId } from '../../progress'
import { sayEn } from '../../voice'
import type { PlayProps } from '../../index'
import fcss from '../../../sangsang-dohwaji/fishing/fishing.module.css'

/* 🎣 영어 낚시 (영어 마을) — 상상도화지 「풍덩 낚시」 낚시터를 영어로
   낚시 (부탁: Catch a red one! · Find number 3! · Find the letter B! · Catch the robot!) → 영어로 세어 보기 → Bye-bye 놓아주기
   물고기 12종 + 장난감 6개(로봇·곰 인형·자동차·공·고무 오리·로켓). 만난 친구는 상상도화지 「내 수족관」과 같이 씀
   아기 모드(동생) = 물고기를 콕 누르면 줄이 내려가는 쉬운 낚시, 부탁 없이 이름만 영어로. 자동으로 다음 판이 시작되지 않음 */

const KINDS: MissionKind[] = ['color', 'number', 'letter', 'species', 'shape']
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const Pic = ({ f }: { f: Fish }) => <svg viewBox="-125 -92 250 184" aria-hidden="true"><ToyFish sp={f.sp} color={f.color} st={f.st} /></svg>

/** 잡은 친구에서 영어 마을 낱말 (fish·duck·ball·car … + 색깔) */
export function metWords(caught: Fish[]): Word[] {
  const out: Word[] = []
  for (const f of caught) {
    const w = wordByEn(fishById(f.sp).en)
    if (w) out.push(w)
    const cid = 'color-' + f.color
    if (hasWord(cid)) out.push(word(cid))
  }
  return out.filter((w, i) => out.findIndex((x) => x.id === w.id) === i)
}

type Step = { s: 'pond'; n: number } | { s: 'count' } | { s: 'bye' }

export default function EnFishing({ who, onDone }: PlayProps) {
  const k: KidId = who === 'both' ? 'hyeong' : who
  const mode = k === 'dong' ? 'dong' : 'hyeong'
  const level = mode === 'dong' ? 1 : 3
  const { avatars } = useProfile()
  const settings = useMemo(() => ({ ...fishingSettings(), missions: ALL_ON, clean: false, english: false }), [])
  const [step, setStep] = useState<Step>({ s: 'pond', n: Date.now() })
  const [caught, setCaught] = useState<Fish[]>([])
  useEffect(() => { unlockAudio(); void say('fse_hello') }, [])

  if (step.s === 'pond') return (
    <div className={fcss.root}>
      <Pond key={step.n} en kinds={easyEn() ? EN_ONE : KINDS} world={{ season: 'summer', land: 'sea', sky: 'day' }} mode={mode} level={level} settings={settings}
        ctx={{ season: 'summer', avatars }} isNew={(sp) => meetFish(who, sp)}
        onDone={(list) => { setCaught(list); setTimeout(() => setStep({ s: 'count' }), 900) }} />
    </div>
  )
  if (step.s === 'count') return <Count caught={caught.slice(0, fishRules(mode, level).countMax)} onDone={() => setStep({ s: 'bye' })} />
  return <Bye caught={caught} onDone={() => { finishPlay(who, 'fishing'); onDone(metWords(caught)) }} />
}

/* ---------- One, two, three! ---------- */
function Count({ caught, onDone }: { caught: Fish[]; onDone: () => void }) {
  const alive = useAlive()
  const [out, setOut] = useState<number[]>([])
  const [all, setAll] = useState(false)
  useEffect(() => { const t = setTimeout(() => void say('fse_count'), 500); return () => clearTimeout(t) }, [])
  const take = (i: number) => {
    if (out.includes(i) || all) return
    const next = [...out, i]
    setOut(next); sfx.pop()
    const last = next.length === caught.length
    if (last) setAll(true)
    void (async () => {
      await sayEn(cap(english(next.length)) + '!')
      if (!last || !alive()) return
      celebrate('stars', { big: false, sound: false })
      await sayEn(`${cap(english(caught.length))} friends! Great counting!`)
    })()
  }
  return (
    <div className={fcss.root}>
      <div className={'screen ' + fcss.bucketScr}>
        <h2 className={fcss.title} lang="en">Let's count!</h2>
        <div className={fcss.lineUp}>{out.map((i, n) => <div key={i} className={fcss.outFish}><Pic f={caught[i]} /><b>{n + 1}</b></div>)}</div>
        {all
          ? <div className="start-row"><Tap className="big-btn" onTap={onDone}>👋 Bye-bye ▶</Tap></div>
          : <div className={fcss.pail}>{caught.map((f, i) => !out.includes(i) && <Tap key={f.uid} className={fcss.pailFish} style={{ ['--i' as string]: i }} aria-label="하나 꺼내기" onTap={() => take(i)}><Pic f={f} /></Tap>)}</div>}
      </div>
    </div>
  )
}

/* ---------- Bye-bye, red crab! ---------- */
function Bye({ caught, onDone }: { caught: Fish[]; onDone: () => void }) {
  const alive = useAlive()
  const [gone, setGone] = useState<number[]>([])
  useEffect(() => { const t = setTimeout(() => void say('fse_release'), 400); return () => clearTimeout(t) }, [])
  const free = (f: Fish) => {
    if (gone.includes(f.uid)) return
    const next = [...gone, f.uid]
    setGone(next); sfx.bubble()
    void sayEn(`Bye-bye, ${fishLabelEn(f)}!`)
    /* 말이 끝나기를 기다리지 않음 (목소리가 없는 기기에서도 넘어가게) */
    if (next.length === caught.length) setTimeout(() => { if (!alive()) return; void say('fse_bye'); setTimeout(() => alive() && onDone(), 1800) }, 1600)
  }
  return (
    <div className={fcss.root}>
      <div className={'screen ' + fcss.releaseScr}>
        <Dundeuni face="cheer" style={{ width: 120, height: 120 }} />
        <h2 className={fcss.title} lang="en">Bye-bye! 👋</h2>
        <div className={fcss.releaseSea}>
          {caught.map((f, i) => (
            <Tap key={f.uid} className={fcss.relFish + (gone.includes(f.uid) ? ' ' + fcss.freed : '')} style={{ ['--i' as string]: i }} aria-label={colorById(f.color).name + ' ' + fishById(f.sp).name + ' 보내 주기'} onTap={() => free(f)}><Pic f={f} /></Tap>
          ))}
        </div>
      </div>
    </div>
  )
}
