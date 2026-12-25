import { useEffect, useMemo, useState } from 'react'
import type { GameProps } from '../registry'
import { Tap } from '../../shared/Tap'
import { Actor } from '../../shared/actor/Actor'
import { CharTap } from '../../shared/actor/Live'
import { Dundeuni } from '../../shared/Dundeuni'
import { registerLines, say, stopVoice } from '../../shared/useVoice'
import { sfx, unlockAudio } from '../../shared/sfx'
import { useProfile } from '../../shared/useProfile'
import { useSettings } from '../../shared/settings'
import { pick as pickOne } from '../../shared/storage'
import { comboId, copySlots, levelOf, parseId, randomId, SLOTS, type Full, type Mode } from './logic'
import { Maker, type CopyTask } from './Maker'
import { Born } from './Born'
import { Dex } from './Dex'
import { Monster } from './MonsterArt'
import { useClay } from '../../shared/art/clay'
import { finishSticker, kidKey, monsterStore, recordCopyOk, recordMonster, sendToCanvas, todayMonsters } from './progress'
import css from './monster.module.css'
import VOICE from './data/voice.json'

/* 👾 괴물 그림판 — 머리·몸통·다리·팔·날개·뿔을 골라 합쳐서 나만의 괴물 만들기 (상상 놀이 안에 들어가는 게임)
   기준: 추가 개발 앱/05_괴물그림판_앱제작의뢰서.md (2026-11-30 새로 만듦)
   - 누가 놀까: 동생 = 동생 모드(부위마다 카드 2개, 빈 부위 자동), 형 = 형 모드(레벨), 둘이 같이 = 형 모드 + 「형아 괴물 맞히기」
   - 도감·레벨은 아이별 (dundeuni:monster) */
registerLines(VOICE, '괴물 그림판')

type Screen =
  | { s: 'lab' }
  | { s: 'make'; n: number; copy?: CopyTask; bro?: 'hyeong' | 'dong' }
  | { s: 'born'; n: number; id: string; color?: string; intro?: string; copyOk?: boolean; bro?: 'hyeong' | 'dong'; twin?: { id: string; color?: string } }
  | { s: 'dex' }
  | { s: 'finish' }

export default function MonsterMaker({ onExit }: GameProps) {
  const { who } = useProfile()
  const app = useSettings()
  const st = monsterStore.use()
  const kid = kidKey(who)
  const rec = st.kids[kid]
  const mode: Mode = who === 'dong' ? 'dong' : 'hyeong'
  const hy = st.kids.hyeong
  const level = mode === 'dong' ? 1 : kid === 'hyeong' ? levelOf(hy.made, hy.copyOk, st.settings.level) : levelOf(rec.made, rec.copyOk, st.settings.level)
  const canvasOn = !app.gamesOff.includes('sangsang-dohwaji') && !app.gamesOff.includes('trace')
  const [screen, setScreen] = useState<Screen>({ s: 'lab' })
  const [sent, setSent] = useState<string | null>(null)

  const go = (n: Screen) => { stopVoice(); setScreen(n) }
  const make = (extra: Partial<Extract<Screen, { s: 'make' }>> = {}) => go({ s: 'make', n: Date.now(), ...extra })

  /* 합체! → 도감에 넣고 탄생 화면 */
  const merged = (p: Full, color: string | undefined, from: Extract<Screen, { s: 'make' }>) => {
    const id = comboId(p)
    const r = recordMonster(kid, id, color)
    let intro = r.isNew ? 'mon_new' : 'mon_again'
    let copyOk = false
    if (from.copy && !from.bro) { recordCopyOk(kid); intro = 'mon_copy_ok'; copyOk = true }
    if (from.bro === 'dong') intro = 'mon_bro_ok'
    if (r.badges.length) setTimeout(() => sfx.fanfare(), 200)
    go({
      s: 'born', n: Date.now(), id, color, intro, copyOk, bro: from.bro,
      twin: from.bro === 'dong' && from.copy ? { id: comboId(from.copy.target), color: from.copy.color } : undefined,
    })
  }

  /* 따라 만들기: 도감에 있는 괴물(없으면 아무 괴물) 하나를 견본으로 */
  const copyTask = (): CopyTask => {
    const seen = Object.keys(rec.dex)
    const id = seen.length >= 3 && Math.random() < 0.5 ? pickOne(seen) : randomId()
    return { target: parseId(id)!, color: rec.dex[id]?.color, slots: copySlots(level) }
  }

  return (
    <div className={css.root}>
      {screen.s === 'lab' && (
        <Lab
          mode={mode} level={level} who={who} todayCount={todayMonsters().length}
          onMake={() => { unlockAudio(); make(who === 'both' ? {} : {}) }}
          onDex={() => { unlockAudio(); go({ s: 'dex' }) }}
          onCopy={() => { unlockAudio(); make({ copy: copyTask() }) }}
          onBro={() => { unlockAudio(); void say('mon_bro_make'); make({ bro: 'hyeong' }) }}
          onBye={() => go({ s: 'finish' })}
        />
      )}
      {screen.s === 'make' && (
        <Maker key={screen.n} mode={screen.bro === 'dong' ? 'dong' : mode} level={screen.bro === 'dong' ? 1 : level} settings={st.settings} copy={screen.copy}
          onMerge={(p, c) => merged(p, c, screen)} />
      )}
      {screen.s === 'born' && (
        <Born key={screen.n} id={screen.id} color={screen.color} intro={screen.intro} prank={st.settings.prank} twin={screen.twin}
          guess={mode === 'hyeong' && level >= 4 && !screen.bro}
          buttons={
            <>
              {screen.bro === 'hyeong' ? (
                <Tap className={'big-btn ' + css.btnGo} onTap={() => {
                  void say('mon_bro_turn')
                  make({ bro: 'dong', copy: { target: parseId(screen.id)!, color: screen.color, slots: [...SLOTS], two: true } })
                }}>👶 동생 차례!</Tap>
              ) : (
                <Tap className={'big-btn ' + css.btnGo} onTap={() => make()}>✨ 또 만들기</Tap>
              )}
              <Tap className="big-btn soft" onTap={() => go({ s: 'dex' })}>📖 도감</Tap>
              {canvasOn && (
                <Tap className={'big-btn soft' + (sent === screen.id + screen.n ? ' ' + css.done : '')} disabled={sent === screen.id + screen.n}
                  onTap={() => { sendToCanvas(screen.id, screen.color); setSent(screen.id + screen.n); sfx.sparkle(); void say('mon_sent') }}>
                  {sent === screen.id + screen.n ? '✔ 보냈어' : '🖼️ 상상도화지로'}
                </Tap>
              )}
              <Tap className="big-btn soft" onTap={() => go({ s: 'finish' })}>🌙 그만</Tap>
            </>
          }
        />
      )}
      {screen.s === 'dex' && (
        <div className={css.dexWrap}>
          <Dex dex={rec.dex} kid={kid} prank={st.settings.prank} />
          <div className={css.mergeRow}><Tap className="big-btn" onTap={() => go({ s: 'lab' })}>👾 연구소로</Tap></div>
        </div>
      )}
      {screen.s === 'finish' && <Finish who={who} onHome={onExit} onLab={() => go({ s: 'lab' })} />}
    </div>
  )
}

/* 괴물 연구소 첫 화면 */
function Lab({ mode, level, who, todayCount, onMake, onDex, onCopy, onBro, onBye }: {
  mode: Mode; level: number; who: string | null; todayCount: number
  onMake: () => void; onDex: () => void; onCopy: () => void; onBro: () => void; onBye: () => void
}) {
  const hero = useMemo(() => randomId(), [])
  const [jump, setJump] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => void say('mon_hello'), 350)
    return () => clearTimeout(t)
  }, [])
  const title = '괴물 그림판'
  return (
    <div className={'start ' + css.lab}>
      <div className="maker">🧪 괴물 연구소</div>
      <h1 className="title" aria-label={title}>{[...title].map((ch, i) => (ch === ' ' ? <span key={i} className="sp" /> : <span key={i} style={{ ['--i' as string]: i }}>{ch}</span>))}</h1>
      <CharTap className={css.hero} aria-label="괴물 친구" onTap={() => { sfx.boing(); setJump(Date.now()) }}>
        {useClay() /* 14차 E-3.5: 형 방 첫 화면 = 점토 괴물 친구 (만들기 놀이는 부품 그대로) */
          ? <Actor who="monster" play="wave" className={css.clayHero} />
          : <Monster key={jump} pick={parseId(hero)!} phase={jump ? 'show' : 'idle'} fx={jump ? { leg: true, head: true } : {}} />}
      </CharTap>
      <Tap className="big-btn" onTap={onMake}>🧪 괴물 만들기</Tap>
      <div className="start-row">
        <Tap className="big-btn soft" onTap={onDex}>📖 도감</Tap>
        {mode === 'hyeong' && who !== 'both' && <Tap className="big-btn soft" onTap={onCopy}>🔍 따라 만들기</Tap>}
        {who === 'both' && <Tap className="big-btn soft" onTap={onBro}>👦👶 형아 괴물 맞히기</Tap>}
        {todayCount > 0 && <Tap className="big-btn soft" onTap={onBye}>🌙 그만</Tap>}
      </div>
    </div>
  )
}

/* 오늘은 여기까지! — 오늘 만든 괴물들이 한 줄로 서서 인사 */
function Finish({ who, onHome, onLab }: { who: ReturnType<typeof useProfile>['who']; onHome: () => void; onLab: () => void }) {
  const list = useMemo(() => todayMonsters(), [])
  useEffect(() => {
    if (finishSticker(who)) sfx.fanfare()
    void say(list.length ? 'mon_bye' : 'mon_bye_none', { vars: { count: String(list.length) } })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={'screen ' + css.finish}>
      <h2 className={css.finTitle}>오늘은 여기까지!</h2>
      <div className={css.lineup}>
        {list.slice(-6).map((m, i) => (
          <span key={i} className={css.waver} style={{ animationDelay: i * 0.2 + 's' }}><Monster pick={parseId(m.id)!} color={m.color} phase="idle" /></span>
        ))}
        {!list.length && <Dundeuni face="joy" className={css.finDun} />}
      </div>
      <div className="start-row">
        <Tap className="big-btn" onTap={onHome}>🌈 상상 놀이로</Tap>
        <Tap className="big-btn soft" onTap={onLab}>👾 연구소로</Tap>
      </div>
    </div>
  )
}
