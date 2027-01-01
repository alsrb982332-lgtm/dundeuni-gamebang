import { lazy, Suspense, useRef, useState, type ReactNode } from 'react'
import { Route, Routes } from 'react-router'
import { Tap } from '../shared/Tap'
import { Friend, PALETTE } from '../shared/art/Art'
import type { Kind } from '../shared/art/svg'
import { BuddySettings } from './BuddySettings'
import { DEFAULT_NAMES, dinoOn, ilgiOn, settingsStore, useSettings, type ColorKey, type Role } from '../shared/settings'
import { isBabyRoom, ROOM } from '../shared/room'
import { has } from '../shared/roomFeatures'
import { stickerStore } from '../shared/useStickers'
import { profileStore } from '../shared/useProfile'
import { enVoices, hasKoreanVoice, koVoices, sayRecorded, sayText } from '../shared/useVoice'
import { sfx, unlockAudio } from '../shared/sfx'
import { celebrate } from '../shared/fx'
import { fxStore } from '../shared/effects'
import { GAMES, hostOf, inRoom } from '../games/registry'
import { useGo } from '../kids-mode/BackGuard'
import { lockParent } from './access'
import { playTimeStore } from './playtime'
import { current, writingStore } from '../shared/writing'
import { alphaStore, setAlphaLevel } from '../games/alpha-monster/progress'
import { applyBackup, downloadBackup, parseBackup } from './backup'
import { Recorder } from './Recorder'
import { rescueStore } from './rescueSettings'
import { PinGuide } from './PinGuide'
import { UsagePanel } from './UsagePanel'
import { UpdatePanel } from './UpdatePanel'
import { BabyLearn } from './BabyLearn'
import { LearnSummary } from './LearnSummary'
import { MissionSettings } from './MissionSettings'
import { missionRoom } from '../shared/mission'
import { PremadePanel } from './PremadePanel'
import { FaceSettings } from './FaceSettings'
import { NameWordsSettings } from './NameWordsSettings'
import { NamePicsPanel } from './NamePicsPanel'
import { AutoLogPanel, QuietSettings } from './QuietPanel'
import css from './parent.module.css'

/* 블록 놀이 안 「괴물 그림판」, 따라 쓰기 안 「상상도화지」 설정 (부모 설정을 열 때만 불러옴) */
const NewGamesSettings = lazy(() => import('./NewGamesSettings'))
const ParentEnglish = lazy(() => import('../games/english-town/ParentEnglish'))
const ParentPhonics = lazy(() => import('../games/english-town/ParentPhonics'))
const StorySettings = lazy(() => import('./ParentStoryIlgi').then((m) => ({ default: m.Story })))
const IlgiSettings = lazy(() => import('./ParentStoryIlgi').then((m) => ({ default: m.Ilgi })))
const NewPlaySettings = lazy(() => import('./NewPlaySettings'))

/* 19차: 설정을 묶음으로 — 처음엔 묶음 목록만, 누르면 그 묶음만 보임 */
type GroupId = 'kids' | 'time' | 'sound' | 'games' | 'record'
const GROUPS: [GroupId, string, string][] = [
  ['kids', '👨‍👩‍👦 아이 · 가족', '이름 · 이름 쓰기 낱말 · 얼굴 친구 · 아바타 · 든든이 그림체'],
  ['time', '⏰ 시간 · 규칙', isBabyRoom() ? '하루 놀이 시간 · 쉬는 시간' : '하루 놀이 시간 · 쉬는 시간 · 쓰기 먼저'],
  ['sound', '🔊 소리 · 목소리 · 효과', '소리 크기 · 목소리 · 축하 효과 · 녹음'],
  ['games', '🎮 놀이별 설정', '게임 켜고 끄기 · 공룡나라 · 영어 마을 · 상상 놀이 · 댄스파티 · 매직미러 · 동화책 · 마음일기'],
  ['record', '📊 기록 · 백업', '많이 한 놀이 · 이름 쓰기 그림 모음 · 기록 내보내기 · 화면 고정'],
]
type GameTab = 'onoff' | 'dino' | 'english' | 'sangsang' | 'dance' | 'story'
const GAME_TABS: [GameTab, string][] = [['onoff', '켜고 끄기'], ['dino', '🦖 공룡나라'], ['english', '🏡 영어 마을'], ['sangsang', '🎨 상상 놀이'], ['dance', '💃 댄스 · 🪞 거울'], ['story', '📚 동화책 · 🌙 잘 시간·일기']]

/* 부모 설정 (어른 확인을 통과해야 들어옴)
   /parent       설정
   /parent/pin   화면 고정 설정 방법 */
export function ParentHome() {
  return (
    <Routes>
      <Route path="pin" element={<PinGuide />} />
      <Route path="*" element={<Settings />} />
    </Routes>
  )
}

function Seg<T extends string | number>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="seg">
      {options.map(([v, label]) => <Tap key={String(v)} aria-pressed={v === value} onTap={() => onChange(v)}>{label}</Tap>)}
    </div>
  )
}

const Row = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="row"><h3>{title}</h3>{children}</section>
)

const KINDS: Kind[] = ['bear', 'bunny', 'chick', 'cat', 'puppy']
const COLORS: ColorKey[] = ['sky', 'lime', 'pink', 'yellow', 'purple', 'orange']
const ROLE_LABEL: Record<Role, string> = { hyeong: '형', dong: '동생' }

function Settings() {
  const go = useGo()
  const s = useSettings()
  const pt = playTimeStore.use()
  const wr = current(writingStore.use(), s.writeGoal)
  const al = alphaStore.use()
  const set = settingsStore.patch
  const [soundNote, setSoundNote] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [armed, setArmed] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const rs = rescueStore.use()
  const vol = s.volume === 0 ? 0 : s.volume <= 0.45 ? 0.4 : s.volume <= 0.75 ? 0.7 : 1
  const close = () => { lockParent(); go('/main') }
  const [tab, setTab] = useState<GroupId | null>(null)
  const [gtab, setGtab] = useState<GameTab>('onoff')

  const importFile = async (f: File | undefined) => {
    if (!f) return
    try {
      const b = parseBackup(await f.text())
      if (!confirm(`${b.exportedAt.slice(0, 10)}에 내보낸 기록으로 바꿀까요? 지금 기록은 파일 내용으로 바뀌어요.`)) return
      const n = applyBackup(b)
      settingsStore.reload(); stickerStore.reload(); profileStore.reload(); playTimeStore.reload()
      setMsg({ ok: true, text: `기록 ${n}개를 가져왔어요.` })
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message })
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className={css.page} role="dialog" aria-modal="true" aria-label="어른 설정">
      <div className={css.sheet}>
        <div className={css.head}>
          {tab && <Tap className="icon small" aria-label="목록으로" onTap={() => setTab(null)}>◀</Tap>}
          <h2>{tab ? GROUPS.find((x) => x[0] === tab)?.[1] : '⚙️ 어른 설정'}</h2>
          <Tap className="icon small" aria-label="닫기" onTap={close}>✕</Tap>
        </div>
        <div className={css.body} data-scroll>
          {!tab && (
            <div className={css.groups}>
              {GROUPS.map(([k, label, sub]) => (
                <Tap key={k} className={css.group} onTap={() => setTab(k)}><b>{label}</b><small>{sub}</small></Tap>
              ))}
            </div>
          )}
            {tab === 'kids' && (<>
            <Row title="👦 아이 이름 (부르는 이름)">
              <div className="name-row">
                {(['hyeong', 'dong'] as Role[]).map((r) => (
                  <label key={r}>{ROLE_LABEL[r]} <input className="text-in" value={s.names[r]} placeholder={DEFAULT_NAMES[r]} maxLength={8}
                    onChange={(e) => set({ names: { ...s.names, [r]: e.target.value } })} /></label>
                ))}
              </div>
              <p className="note">부르는 이름 그대로 써 주세요. 이름은 <b>이 태블릿에만</b> 저장되고 인터넷에 올라가지 않아요. 비워 두면 「형」「동생」으로 불러요. 목소리 안내와 모든 게임에 같은 이름이 쓰여요.</p>
            </Row>
            <Row title="📛 이름 쓰기 낱말 (따라 쓰기 「이름」)">
              <NameWordsSettings />
            </Row>
            <Row title="😊 내 얼굴 친구">
              <FaceSettings />
            </Row>
            <Row title="아바타 (동물 · 색)">
              {(['hyeong', 'dong'] as Role[]).map((r) => {
                const a = s.avatars[r]
                const put = (p: Partial<typeof a>) => set({ avatars: { ...s.avatars, [r]: { ...a, ...p } } })
                return (
                  <div key={r} className={css.roleBox}>
                    <Friend kind={a.kind} color={PALETTE[a.color]} mood="happy" className={css.roleAvatar} />
                    <div className={css.roleCol}>
                      <b>{s.names[r].trim() || DEFAULT_NAMES[r]}</b>
                      <div className={css.pickRow}>
                        {KINDS.map((k) => <Tap key={k} className={css.pick} aria-pressed={a.kind === k} aria-label={k} onTap={() => put({ kind: k })}><Friend kind={k} color={PALETTE[a.color]} mood="happy" /></Tap>)}
                      </div>
                      <div className={css.pickRow}>
                        {COLORS.map((c) => <Tap key={c} className={css.swatch} style={{ background: PALETTE[c].b }} aria-pressed={a.color === c} aria-label={c} onTap={() => put({ color: c })} />)}
                      </div>
                    </div>
                  </div>
                )
              })}
            </Row>
            {has('actors') && <Row title="🦖 캐릭터 움직임">
              <Seg value={s.motion ?? 'many'} options={[['many', '많이'], ['some', '조금'], ['off', '끄기']]} onChange={(v) => set({ motion: v })} />
              <p className="note">「조금」은 눈 깜빡임과 말하는 입만 움직여요. 태블릿의 「동작 줄이기」가 켜져 있으면 저절로 「조금」이에요. 캐릭터를 눌렀을 때 반응은 한 화면에서 두 번까지만 해요.</p>
            </Row>}
            <Row title="🎨 든든이 그림체">
              <Seg value={s.dunArt ?? 'jelly'} options={[['jelly', '말랑 젤리'], ['book', '동화책 수채'], ['toy', '통통 장난감'], ['old', '예전 그림']]} onChange={(v) => set({ dunArt: v })} />
              <p className="note">세 가지를 한눈에 비교하려면 <a href={import.meta.env.BASE_URL + 'art-preview.html'} target="_blank" rel="noreferrer">그림체 시안 보기</a>. 아이들이 좋아하는 쪽으로 골라 주세요.</p>
            </Row>
            </>)}
            {tab === 'time' && (<>
            <Row title="하루 놀이 시간">
              <Seg value={s.dailyLimitMin} options={[[0, '제한 없음'], [10, '10분'], [20, '20분'], [30, '30분'], [40, '40분'], [60, '1시간']]} onChange={(v) => set({ dailyLimitMin: v })} />
              <p className="note">
                오늘 논 시간 {Math.floor(pt.sec / 60)}분{pt.extraMin ? ` (오늘 ${pt.extraMin}분 더 줌)` : ''}{pt.unlockedDay === pt.day ? ' · 오늘은 제한 없이 풀어 둠' : ''}.
                시간이 되면 「든든이가 졸려요. 오늘은 여기까지!」 화면이 나오고 게임이 잠겨요. 어른 확인으로만 풀 수 있어요.
              </p>
              {(pt.extraMin > 0 || pt.unlockedDay === pt.day) && (
                <Tap className="toolbtn" onTap={() => playTimeStore.patch({ extraMin: 0, unlockedDay: null })}>오늘 더 준 시간 되돌리기</Tap>
              )}
            </Row>
            {isBabyRoom() && <p className="note">시간이 되면 하던 판을 마친 뒤 든든이가 「내일 또 만나!」 하고 잠들어요.{ilgiOn(s) ? ' 마음일기는 시간이 지나도 할 수 있어요.' : ''}</p>}
            <Row title="🏠 집 버튼 나오는 때">
              <Seg value={s.homeSec} options={[[0, '바로'], [10, '10초 뒤'], [20, '20초 뒤'], [30, '30초 뒤']]} onChange={(v) => set({ homeSec: v })} />
              <p className="note">놀이에 들어가자마자 나가지 않도록, 집 버튼이 조금 뒤에 나타나요.</p>
            </Row>
            <Row title="쉬는 시간 알림">
              <Seg value={s.restReminder ? 1 : 0} options={[[1, '켜기'], [0, '끄기']]} onChange={(v) => set({ restReminder: v === 1 })} />
              <p className="note">쉬지 않고 15분 놀면 「눈을 감고 쉬어 볼까?」 30초 쉬기 화면이 나와요.</p>
            </Row>
            <Row title="🌙 조용한 시간 (밤에 저절로 나오는 말 끄기)">
              <QuietSettings />
            </Row>
            {missionRoom() ? <MissionSettings /> : isBabyRoom() ? null : (
              <Row title="✏️ 쓰기 먼저 (켜기 · 끄기)">
                <Seg value={s.writeFirst ? 1 : 0} options={[[1, '켜기'], [0, '끄기']]} onChange={(v) => set({ writeFirst: v === 1 })} />
                <h3>다른 놀이가 열리기까지 쓸 글자</h3>
                <Seg value={s.writeGoal} options={[[3, '3개'], [5, '5개'], [7, '7개'], [10, '10개']]} onChange={(v) => { set({ writeGoal: v }); if (wr.need > v) writingStore.set({ ...wr, need: v }) }} />
                <h3>다른 놀이를 이만큼 하면 다시 쓰기</h3>
                <Seg value={s.writeEveryMin} options={[[10, '10분'], [15, '15분'], [20, '20분'], [25, '25분'], [30, '30분'], [35, '35분']]} onChange={(v) => set({ writeEveryMin: v })} />
                <p className="note">
                  하루 처음에는 따라 쓰기(한글·알파벳·숫자)를 {s.writeGoal}개 써야 다른 놀이가 열려요. 다른 놀이를 {s.writeEveryMin}분 하면 다시 「쓰기 시간」 화면이 나오고 따라 쓰기로 가요.
                  오늘 쓴 글자 {wr.today}개 · {wr.need > 0 ? `지금 ${wr.need}개 남음` : `열림 (다른 놀이 ${Math.floor(wr.otherSec / 60)}분 함)`}.
                </p>
                {wr.need > 0 && <Tap className="toolbtn" onTap={() => writingStore.set({ ...wr, need: 0, otherSec: 0 })}>지금 바로 열어 주기</Tap>}
              </Row>
            )}
            <p className="note">잘 시간 알림은 「🎮 놀이별 › 🌙 잘 시간」에 있어요.</p>
            </>)}
            {tab === 'sound' && (<>
            <Row title="소리 크기">
              <Seg value={vol} options={[[0, '🔇 끄기'], [0.4, '작게'], [0.7, '보통'], [1, '크게']]} onChange={(v) => set({ volume: v })} />
              <Tap className="toolbtn" onTap={() => {
                unlockAudio(); sfx.ding(); void sayText('든든이 게임방! 소리가 잘 들려요.')
                setSoundNote(hasKoreanVoice()
                  ? '한국어 목소리를 찾았어요. 그래도 안 들리면 기기 소리 크기와 무음 모드를 확인해 주세요.'
                  : '한국어 읽어주기 목소리를 찾지 못했어요. 기기 설정 → 일반 → 텍스트 음성 변환(TTS)에서 한국어를 내려받아 주세요.')
              }}>🔈 소리 점검하기</Tap>
              {soundNote && <p className="note">{soundNote}</p>}
              <h3>🎙️ 고급 목소리</h3>
              <PremadePanel />
              <h3>태블릿 목소리 (고급 목소리가 없는 문장)</h3>
              <div className="toggles">
                {[{ name: '', label: '자동 (가장 자연스러운 목소리)' }, ...koVoices().map((v) => ({ name: v.name, label: v.name.replace(/Microsoft |Google |\(.*?\)/g, '').trim() || v.name }))].map((v) => (
                  <Tap key={v.name || 'auto'} className="toggle" aria-pressed={(s.voiceName || '') === v.name}
                    onTap={() => { set({ voiceName: v.name }); unlockAudio(); setTimeout(() => void sayText('안녕! 나는 든든이야. 오늘도 재미있게 놀자!'), 50) }}>
                    <span className="box">{(s.voiceName || '') === v.name ? '✔' : ''}</span><span>{v.label}</span>
                  </Tap>
                ))}
              </div>
              <div className="name-row">빠르기<Seg value={s.voiceRate || 0.92} options={[[0.8, '천천히'], [0.92, '보통'], [1.02, '조금 빠르게']]} onChange={(v) => { set({ voiceRate: v }); setTimeout(() => void sayText('이 빠르기로 읽어 줄게.'), 50) }} /></div>
              <p className="note">목소리는 태블릿에 깔린 한국어 목소리 중에서 골라요. 「Google 한국어」나 「Samsung」 목소리가 가장 자연스러워요. 목록이 적으면 태블릿 설정 → 일반 → 텍스트 음성 변환(TTS)에서 한국어 음성 데이터를 내려받아 주세요. (엄마·아빠 녹음은 지금 게임에서 쓰지 않아요 — 녹음 화면에 그대로 남아 있어요.)</p>
              <p className="note">아직 1단계(그대로 넣기)인 게임은 게임마다 따로 소리 설정이 있을 수 있어요.</p>
            </Row>
            <Row title="영어 목소리 (영어 마을 · 알파벳 몬스터 · 따라 쓰기 · 숫자 카드)">
              <div className="toggles">
                {[{ name: '', label: '자동 (원어민 여자 목소리 중 가장 자연스러운 것)' }, ...enVoices().slice(0, 12).map((v) => ({ name: v.name, label: `${v.name.replace(/Microsoft |Google |\(.*?\)| - .*$/g, '').trim() || v.name} (${v.lang})` }))].map((v) => (
                  <Tap key={v.name || 'auto'} className="toggle" aria-pressed={(s.enVoiceName || '') === v.name}
                    onTap={() => { set({ enVoiceName: v.name }); unlockAudio(); setTimeout(() => void sayRecorded('__en_test__', "Hello! I'm the alphabet monster. Let's play together!", 'en-US'), 50) }}>
                    <span className="box">{(s.enVoiceName || '') === v.name ? '✔' : ''}</span><span>{v.label}</span>
                  </Tap>
                ))}
              </div>
              <div className="name-row">빠르기<Seg value={s.enVoiceRate || 0.9} options={[[0.78, '천천히'], [0.9, '보통'], [1, '원어민 빠르기']]} onChange={(v) => { set({ enVoiceRate: v }); setTimeout(() => void sayRecorded('__en_test__', 'Can I have a banana, please?', 'en-US'), 50) }} /></div>
              <p className="note">
                자동으로 고르면 기기에 있는 영어 목소리 중 여자 원어민 목소리(Natural·Neural·Enhanced 가 붙은 것 먼저)를 써요. 높낮이는 그대로 두고 또박또박 읽어요.
                목소리가 로봇 같으면 태블릿 설정 → 일반 → 텍스트 음성 변환(TTS) → 기본 엔진을 「Google 음성 인식 및 합성」으로 → 언어 「영어(미국)」 음성 데이터를 내려받고 여자 목소리(고음질)를 골라 주세요.
                삼성 엔진이면 「영어(미국)」 여자 목소리를 내려받으면 돼요. 그래도 아쉬우면 아래 녹음에서 영어 문장을 직접 녹음할 수 있어요.
              </p>
              {!enVoices().length && <p className="note" style={{ color: '#B5562F' }}>⚠️ 이 태블릿에는 영어 목소리가 없어요. 영어 낱말·숫자는 글자만 보이고 소리는 건너뛰어요. 설정 → 일반 → 텍스트 음성 변환 → 영어 음성 데이터 설치 (기종마다 메뉴 이름이 조금 달라요).</p>}
              <div className="toggles"><Tap className="toggle" aria-pressed={s.numCardEn !== false} onTap={() => set({ numCardEn: s.numCardEn === false })}><span className="box">{s.numCardEn !== false ? '✔' : ''}</span><span>숫자 친구 카드에서 영어로도 읽기 (three!)</span></Tap></div>
            </Row>
            <Row title="🎉 축하 목소리">
              <Seg value={s.cheerVoice === false ? 0 : 1} options={[[1, '켜기'], [0, '끄기']]}
                onChange={(v) => { set({ cheerVoice: v === 1 }); if (v === 1) setTimeout(() => celebrate({ big: true }), 60) }} />
              <p className="note">다 했을 때 「와아~!」「야호!」 같은 짧은 환호를 고급 목소리로 들려줘요 (안내 목소리보다 작게).</p>
            </Row>
            <Row title="축하 효과">
              <Seg value={s.fxLevel ?? 'auto'} options={[['auto', '자동'], ['high', '많이'], ['mid', '보통'], ['low', '조금']]}
                onChange={(v) => { set({ fxLevel: v }); setTimeout(() => celebrate({ big: true, sound: false }), 60) }} />
              <p className="note">
                맞히거나 다 했을 때 나오는 색종이·별의 양이에요. 「자동」은 처음엔 많이 보여 주다가, 이 태블릿에서 화면이 버벅이면 저절로 줄여요
                (지금 자동 단계: {({ high: '많이', mid: '보통', low: '조금' } as const)[fxStore.get().auto]}). 고르면 바로 한 번 보여 줘요.
              </p>
            </Row>
            <Row title="엄마·아빠 목소리 녹음">
              <Recorder />
            </Row>
            </>)}
            {tab === 'games' && (<>
              <div className="seg" style={{ marginTop: 4 }}>
                {GAME_TABS.map(([k, label]) => <Tap key={k} aria-pressed={gtab === k} onTap={() => setGtab(k)}>{label}</Tap>)}
              </div>
            {gtab === 'onoff' && <Row title="게임 켜고 끄기 (이 방)">
              <div className="toggles">
                {GAMES.filter((g) => inRoom(g)).map((g) => {
                  const on = !s.gamesOff.includes(g.id)
                  return (
                    <Tap key={g.id} className="toggle" aria-pressed={on}
                      onTap={() => set({ gamesOff: on ? [...s.gamesOff, g.id] : s.gamesOff.filter((x) => x !== g.id) })}>
                      <span className="box">{on ? '✔' : ''}</span><span>{g.name}{GAMES.some((h) => h.id === hostOf(g)) ? ` (${GAMES.find((h) => h.id === hostOf(g))?.name} 안)` : ''}</span>
                    </Tap>
                  )
                })}
              </div>
              <p className="note">끈 게임은 메인 화면에 나오지 않아요. 「… 안」 게임은 그 게임 첫 화면의 입구 버튼이 숨겨져요.</p>
            </Row>}
                {gtab === 'onoff' && isBabyRoom() && <Row title="🐣 아기 놀이 고르기">
                  <div className="toggles">
                    {([['babyEn', '낱말 뒤에 영어 한마디 들려주기', s.babyEn !== false], ['babyAllDinos', '공룡나라에 공룡 모두 나오기 (끄면 익숙한 친구만)', !!s.babyAllDinos], ['babyPuzzle5', '퍼즐 4조각을 잘하면 5조각도 하기', !!s.babyPuzzle5]] as const).map(([key, label, on]) => (
                      <Tap key={key} className="toggle" aria-pressed={on} onTap={() => set({ [key]: !on })}><span className="box">{on ? '✔' : ''}</span><span>{label}</span></Tap>
                    ))}
                  </div>
                </Row>}
                {gtab === 'dino' && (<>
            {/* 28번 의뢰서: 공룡나라 보이기 (이 방만) */}
            <Row title={'공룡나라 보이기' + (dinoOn(ROOM, s) ? '' : ' (지금은 쉬는 중)')}>
              <div className="seg">{([[1, '보이기'], [0, '숨기기']] as const).map(([v, l]) => <Tap key={v} aria-pressed={dinoOn(ROOM, s) === (v === 1)} onTap={() => set({ dinoShow: v === 1 })}>{l}</Tap>)}</div>
              <p className="note">숨겨도 박물관·보물·배움 기록은 그대로 남아 있고, 켜면 {isBabyRoom() ? '메인 첫 자리' : '「상상 놀이」 여섯 번째 칸'}에 다시 나와요. (이 방만 바뀌어요)</p>
            </Row>
            <Row title="공룡나라 › 공룡 도와주기">
              <div className="name-row">주사 도구<Seg value={rs.noShot ? 1 : 0} options={[[0, '보이기'], [1, '끄기 (약병으로)']]} onChange={(v) => rescueStore.patch({ noShot: v === 1 })} /></div>
              <div className="name-row">한 판 친구 수 (동생)<Seg value={rs.dongCount} options={[[2, '2'], [3, '3'], [4, '4']]} onChange={(v) => rescueStore.patch({ dongCount: v })} /></div>
              <div className="name-row">한 판 친구 수 (형)<Seg value={rs.hyeongCount} options={[[3, '3'], [4, '4'], [5, '5'], [6, '6']]} onChange={(v) => rescueStore.patch({ hyeongCount: v })} /></div>
              <div className="name-row">끌어서 주기<Seg value={rs.drag ? 1 : 0} options={[[1, '켜기'], [0, '끄기']]} onChange={(v) => rescueStore.patch({ drag: v === 1 })} /></div>
              <div className="name-row">문지르기<Seg value={rs.rub ? 1 : 0} options={[[1, '켜기'], [0, '끄기 (톡톡 누르기만)']]} onChange={(v) => rescueStore.patch({ rub: v === 1 })} /></div>
              <p className="note">친구 목록은 public/legacy/dino/rescue.json 에 있어요. 아이별 기록은 공룡나라 안 ⚙️ 설정의 기록에 나와요.</p>
            </Row>
              </>)}
              {gtab === 'english' && (<>
            {ROOM === 'hyeong' && <Row title="🤖 내 친구 버디 (집 PC 와 연결)"><BuddySettings /></Row>}
            <Row title="🏡 든든 영어 마을">
              <Suspense fallback={<p className="note">불러오는 중…</p>}><ParentEnglish /></Suspense>
            </Row>
            <Row title="🔤 글자 소리 26개 (듣기·바꿔 녹음)">
              <Suspense fallback={<p className="note">불러오는 중…</p>}><ParentPhonics /></Suspense>
            </Row>
            <Row title="상상 놀이 › 알파벳 몬스터">
              <h3>찾아 주기 단계</h3>
              <Seg value={al.settings.level} options={[[0, `자동 (지금 ${al.findLevel})`], [1, '1 단어'], [2, '2 소리+단어'], [3, '3 소리만']]} onChange={(v) => setAlphaLevel(v)} />
              <p className="note">
                1단계 「Let's find the ant!」 → 2단계 「Find aah, aah, ant.」 → 3단계 「Find something that starts with aah!」. 처음 누른 게 정답인 문제가 3번 이어지면 저절로 올라가요. 2단계부터는 그림이 6장이에요.
                지금까지 먹인 음식 {al.fed}개 · 찾은 그림 {al.found}개 · 같이 놀기 대답 {al.talked ?? 0}번 · 끝낸 판 {al.rounds}번. 몬스터 말(영어)은 아래 「엄마·아빠 목소리 녹음」에서 녹음할 수 있어요 (첫소리 aah·buh 는 진짜 소리로 녹음하면 더 좋아요).
              </p>
            </Row>
              </>)}
              {gtab === 'sangsang' && (<>
            <Row title={ROOM ? '상상 놀이 › 괴물 연구소' : '상상 놀이 › 괴물 그림판'}>
              <Suspense fallback={<p className="note">불러오는 중…</p>}><NewGamesSettings which="monster" /></Suspense>
            </Row>
            <Row title="상상 놀이 › 상상도화지">
              <Suspense fallback={<p className="note">불러오는 중…</p>}><NewGamesSettings which="dohwaji" /></Suspense>
            </Row>
            <Row title="상상 놀이 › 쏙쏙 퍼즐">
              <Suspense fallback={<p className="note">불러오는 중…</p>}><NewGamesSettings which="puzzle" /></Suspense>
            </Row>
              </>)}
              {gtab === 'dance' && (<>
            <Row title="💃 든든 댄스파티 · 🪞 매직미러">
              <Suspense fallback={<p className="note">불러오는 중…</p>}><NewPlaySettings /></Suspense>
            </Row>
              </>)}
              {gtab === 'story' && (<>
            <Row title="📚 동화책">
              <Suspense fallback={<p className="note">불러오는 중…</p>}><StorySettings /></Suspense>
            </Row>
            <Row title="🌙 잘 시간">
              <Suspense fallback={<p className="note">불러오는 중…</p>}><IlgiSettings /></Suspense>
            </Row>
              </>)}
            </>)}
            {tab === 'record' && (<>
            <Row title="📊 어떤 놀이를 많이 했을까?">
              <UsagePanel />
            </Row>
            {isBabyRoom() ? <Row title="📚 배움 기록"><BabyLearn /></Row> : <Row title="📚 배움 기록 (오늘 한 것 · 잘한 것 · 자주 헷갈린 낱말)">
              <LearnSummary />
            </Row>}
            <Row title="✏️ 이름 쓰기 그림 모음 (날마다 처음 쓴 그림)">
              <NamePicsPanel />
            </Row>
            <Row title="🔇 저절로 나온 소리 기록 (최근 50개)">
              <AutoLogPanel />
            </Row>
            <Row title="기록 백업 (태블릿을 바꿀 때)">
              <div className="start-row" style={{ justifyContent: 'flex-start' }}>
                <Tap className="toolbtn" onTap={() => { const n = downloadBackup(); setMsg({ ok: true, text: `기록 ${n}개를 파일로 내보냈어요. (다운로드 폴더)` }) }}>📤 기록 내보내기</Tap>
                <Tap className="toolbtn" onTap={() => fileRef.current?.click()}>📥 기록 가져오기</Tap>
                <input ref={fileRef} className={css.file} type="file" accept="application/json,.json" onChange={(e) => void importFile(e.target.files?.[0])} />
              </div>
              {msg && <p className={msg.ok ? css.msg : css.err}>{msg.text}</p>}
              <p className="note">스티커·설정·게임 기록을 JSON 파일 하나로 저장해요. 새 태블릿에서 「기록 가져오기」로 그 파일을 고르면 이어서 할 수 있어요. (녹음은 들어가지 않아요)</p>
              <Tap className="danger" onTap={() => {
                if (!armed) { setArmed(true); setTimeout(() => setArmed(false), 3000); return }
                setArmed(false); stickerStore.set({ version: 1, list: [] }); setMsg({ ok: true, text: '게임방 스티커를 지웠어요.' })
              }}>{armed ? '한 번 더 누르면 지워져요' : '게임방 스티커 모두 지우기'}</Tap>
            </Row>
            <Row title="태블릿 화면 고정">
              <p className="note">아이가 게임방 밖으로 나가지 못하게 태블릿의 「앱 고정」(안드로이드) 또는 「사용법 유도」(아이패드)를 켜 두면 좋아요.</p>
              <Tap className="toolbtn" onTap={() => go('/parent/pin')}>📌 화면 고정 설정 방법 보기</Tap>
            </Row>
            </>)}

          <UpdatePanel />
        </div>
      </div>
    </div>
  )
}
