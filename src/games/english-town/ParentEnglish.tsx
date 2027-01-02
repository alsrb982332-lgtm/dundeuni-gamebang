import { lazy, Suspense, useState } from 'react'
import { Tap } from '../../shared/Tap'
import { nameOf, useSettings } from '../../shared/settings'
import { enVoices } from '../../shared/useVoice'
import { unlockAudio } from '../../shared/sfx'
import { CATEGORY_NAME, WORD_LIST, type Category } from './logic'
import { englishSettings, englishStore, freshKid, hardWords, PLAY_NAME, type KidId, type PlayId } from './progress'
import { hasWord, SIGHT_LIST, TRAIN_ORDER, word } from './logic'
import { BOOK_LIST, homePhrases, SONG_ROOM, TOPICS, VOWELS, type CourseId, type DayPlan } from './course'
import { sayEn } from './voice'
import { allowed, currentPattern, enTrainStore, nextPattern, OPEN } from './courses/sen-train/sentence'
import { learnState } from '../../shared/learn/engine'
import { FIRST, firstStore, gotWords, setStep, STEP_AT } from '../../shared/learn/firstWords'
const PrintSheets = lazy(() => import('./print/PrintSheets'))
const DAYS = ['일', '월', '화', '수', '목', '금', '토']
const LEARN: [CourseId | '', string][] = [['', '자유 놀이'], ['library', '그림책'], ['blend', '소리 합치기'], ['talk', '전화 놀이'], ['sight', '자주 보는 단어'], ['sentrain', '문장 기차'], ['plus', '파닉스 2단계'], ['song', '노래방']]
/** 이번 주 월요일 ~ 일요일 날짜 이름 (YYYY-MM-DD) */
function weekDays(now = new Date()) {
  const mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') })
}

/* 부모 설정 「든든 영어 마을」 (부모 설정을 열 때만 불러옴)
   한국어 뜻 켜기/끄기 · 놀이 단계 · 아이별 기록(만난 단어·별 3개·어려운 단어 Top 5·놀이별 횟수) · 단어 켜고 끄기 · 영어 소리 테스트 */

function Seg<T extends string | number>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return <div className="seg">{options.map(([v, label]) => <Tap key={String(v)} aria-pressed={v === value} onTap={() => onChange(v)}>{label}</Tap>)}</div>
}
const TEST_WORDS = ['Lion', 'Apple', 'Banana', 'Elephant', 'Rabbit', 'Water', 'Three', 'Yellow', 'Where is the bear?', 'Give the apple to the monkey.']

/** 영어 목소리 하나로 단어 10개 읽기 (기기마다 영어 목소리가 달라서 직접 들어 보고 고르게) */
function speakWith(name: string, rate: number) {
  try {
    const ss = speechSynthesis
    ss.cancel()
    const v = enVoices().find((x) => x.name === name) || null
    TEST_WORDS.forEach((t) => {
      const u = new SpeechSynthesisUtterance(t)
      u.lang = v?.lang || 'en-US'
      if (v) u.voice = v
      u.rate = rate
      ss.speak(u)
    })
  } catch { /* 읽어주기가 없는 기기 */ }
}

/** 25번 5장: 영어 문장 기차 — 지금 칸 · 만든 문장 · 다음에 배울 문장 */
const FORM = ['', '1형식 (누가 + 뭐 해)', '2형식 (누가 + 어때)', '3형식 (누가 + 뭐 해 + 무엇을)', '4형식', '5형식']
function TrainRow() {
  const st = enTrainStore.use()
  learnState.use()
  const now = currentPattern(), next = nextPattern(now)
  const top = allowed().at(-1)
  return (
    <>
      <div className="name-row">🚆 문장 기차 칸<Seg value={st.fix} options={[[0, '자동'], ...OPEN.map((p) => [p.step, String(p.step)] as [number, string])]} onChange={(v) => enTrainStore.patch({ fix: v })} /></div>
      <p className="note">
        지금 <b>{now.step}칸</b> 「{now.ex}」 · {FORM[now.form]}{next && <> · 다음에 배울 문장 「{next.ex}」</>}<br />
        「자동」은 듣고 만들기 10번 가운데 8번을 첫 번에 맞히면 다음 칸으로 가요. 지금 영어 단계에서는 {top?.step}칸까지 가요 (영어 단계는 배움 기록에서 바꿔요). 4·5형식은 아직 잠가 두었어요.
        {st.made.length > 0 && <><br />만든 문장: {st.made.join(' ')}</>}
      </p>
    </>
  )
}

/** 33번 2-1: 처음 낱말 20개 — 15개를 맞혀 보면 두 낱말로 올릴지 물어봄 (저절로 올리지 않음) */
const STEP_NAME = ['1 낱말 「Lion!」', '2 두 낱말 「Big lion!」', '3 짧은 문장 「I see a lion!」']
function FirstRow() {
  const s = firstStore.use(), n = gotWords()
  return (
    <>
      <div className="name-row">🦁 처음 낱말<Seg value={s.step} options={STEP_NAME.map((t, i) => [i + 1, t] as [number, string])} onChange={(v) => setStep(v as 1 | 2 | 3)} /></div>
      <p className="note">
        첫 번에 맞혀 본 낱말 <b>{n}</b> / {FIRST.length}개{s.step === 1 && n >= STEP_AT && ' — 두 낱말로 올려 볼까요? 위에서 「2 두 낱말」을 눌러 주세요.'}
        {n > 0 && <><br />{FIRST.filter((w) => s.hit[w.en]).map((w) => `${w.en} ${s.hit[w.en]}번`).join(', ')}</>}
      </p>
    </>
  )
}

export default function ParentEnglish() {
  const app = useSettings()
  const es = englishSettings.use()
  const pr = englishStore.use()
  const [open, setOpen] = useState<'' | 'words' | 'test' | 'print'>('')
  const [armed, setArmed] = useState('')
  const set = englishSettings.patch
  const cats = [...new Set(WORD_LIST.map((w) => w.category))] as Category[]

  return (
    <>
      <div className="name-row">한국어 뜻 (Lion! 사자!)<Seg value={es.koMeaning ? 1 : 0} options={[[1, '들려주기'], [0, '끄기 (영어만)']]} onChange={(v) => set({ koMeaning: v === 1 })} /></div>
      <div className="name-row">풍선 팡 단계<Seg value={es.balloonFix} options={[[0, '자동'], [1, '1 낱말'], [2, '2 문장'], [3, '3 색깔·숫자']]} onChange={(v) => set({ balloonFix: v })} /></div>
      <div className="name-row">심부름 단계<Seg value={es.errandFix} options={[[0, '자동'], [1, '1 낱말'], [2, '2 Give'], [3, '3 in·on·under'], [4, '4 색깔']]} onChange={(v) => set({ errandFix: v })} /></div>
      <p className="note">
        「자동」은 한 판에서 처음에 거의 다 맞히면 한 단계 올리고, 많이 어려워하면 한 단계 내려요. 노는 사람(형 · 동생 = 아기 모드 · 둘이 번갈아)은 영어 마을 지도 오른쪽 위 버튼으로 바꿔요.
        둘이 번갈아는 풍선 팡·심부름만 되고, 다른 놀이는 형 난이도로 해요.
      </p>

      <h3>확장 과정</h3>
      <div className="name-row">👶 4세 맞춤 (쉽게)<Seg value={es.age4 === false ? 0 : 1} options={[[1, '켜기'], [0, '끄기']]} onChange={(v) => set({ age4: v === 1 })} /></div>
      <p className="note">켜면 풍선 팡·심부름·소리 합치기가 1단계(낱말 하나)만 나와요 (잘해도 더 어려워지지 않음).</p>
      <div className="name-row">😴 쉬는 놀이 5개<Seg value={es.showRest ? 1 : 0} options={[[0, '숨기기'], [1, '보이기']]} onChange={(v) => set({ showRest: v === 1 })} /></div>
      <p className="note">아직 어려운 놀이(자주 보는 단어·소리 합치기·스펠링 가게·전화 놀이·알파벳 기차, 알파벳 몬스터의 같이 놀기)를 형 방 지도에서 쉬게 했어요. 기록은 그대로 있어요.</p>
      <FirstRow />
      <div className="name-row">파닉스 2단계 (sh·ch·th·ck)<Seg value={es.plusOpen ? 1 : 0} options={[[0, '🔒 잠금'], [1, '열기']]} onChange={(v) => set({ plusOpen: v === 1 })} /></div>
      <div className="name-row">소리 합치기 단계<Seg value={es.blendFix} options={[[0, '자동'], [1, '1 합치기'], [2, '2 가족'], [3, '3 바꾸기'], [4, '4 고르기']]} onChange={(v) => set({ blendFix: v })} /></div>
      <TrainRow />
      <div className="name-row">그림책 레벨<Seg value={es.books} options={[['auto', '차례로 열기'], ['all', '모두 열기']]} onChange={(v) => set({ books: v })} /></div>
      <p className="note">파닉스 2단계는 만 5세 이후용이라 처음엔 잠겨 있어요. 그림책 레벨 2·3은 앞 레벨 책을 2권 읽으면 열려요. 🎤 노래방은 {SONG_ROOM ? '켜져 있어요.' : '지금은 닫아 두었어요 (아직 어려워서).'}</p>
      {(['hyeong', 'dong'] as KidId[]).map((k) => (
        <div className="name-row" key={'en' + k}>
          {nameOf(app, k)} 영어 이름
          <input className="text-in" value={es.enName[k] ?? ''} placeholder="영어 철자 (비우면 한국어로)" maxLength={20} lang="en"
            onChange={(e) => set({ enName: { ...es.enName, [k]: e.target.value.replace(/[^A-Za-z' -]/g, '') } })} />
          <Tap className="toolbtn" onTap={() => { unlockAudio(); void sayEn(`My name is ${es.enName[k]?.trim() || 'Dundeuni'}.`) }}>🔊 들어 보기</Tap>
        </div>
      ))}
      <p className="note">전화 놀이(「My name is ○○.」)·우체통 편지에서 영어 목소리가 읽을 이름이에요. 들어 보고 발음이 어색하면 철자를 바꿔 보세요 (이 태블릿에만 저장).</p>
      <div className="name-row" style={{ flexWrap: 'wrap' }}>오늘의 학습 요일표
        {[1, 2, 3, 4, 5, 6, 0].map((d) => (
          <label key={d} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginRight: 8 }}>{DAYS[d]}
            <select value={es.week[String(d)] ?? ''} onChange={(e) => set({ week: { ...es.week, [String(d)]: e.target.value as CourseId | '' } as DayPlan })} style={{ fontSize: 18, minHeight: 44 }}>
              {LEARN.filter(([c]) => (c !== 'song' || SONG_ROOM) && (c !== 'plus' || es.plusOpen)).map(([c, n]) => <option key={c} value={c}>{n}</option>)}
            </select>
          </label>
        ))}
      </div>
      <p className="note">요일마다 배우기 1개 + 복습 1개(별 적은 낱말이 많은 놀이)가 지도 위 「오늘 갈 길」로 나와요. 안 해도 다른 놀이는 자유롭고, 놓친 날은 쌓이지 않아요. 연속 일수는 아이 화면에 보이지 않아요.</p>
      <div className="name-row">우체통 선물 메모
        <input className="text-in" value={es.giftMemo} placeholder="예: 편지 10통이면 공원 나들이" maxLength={60} onChange={(e) => set({ giftMemo: e.target.value })} />
      </div>
      <p className="note">앱은 결제·실제 선물과 연결하지 않아요. 메모는 이 화면에서만 보여요. 편지 5통마다 앱 안의 마을 꾸미기 아이템(나무·그네·분수 …)을 받아요.</p>
      <Tap className="toolbtn" onTap={() => setOpen(open === 'print' ? '' : 'print')}>🖨️ 활동지 인쇄 (A4 흑백 4종)</Tap>
      {open === 'print' && <Suspense fallback={null}><PrintSheets onClose={() => setOpen('')} /></Suspense>}

      {(['hyeong', 'dong'] as KidId[]).map((k) => {
        const kd = { ...freshKid(), ...pr.kids[k] }
        const st = kd.words
        const metN = Object.values(st).filter((s) => s.seen > 0).length
        const three = Object.entries(st).filter(([, s]) => s.s >= 3).map(([id]) => id).filter(hasWord)
        const hard = hardWords(st).filter(hasWord)
        return (
          <div key={k} className="note" style={{ background: 'var(--chip)', borderRadius: 16, padding: '10px 14px', margin: '8px 0' }}>
            <b>{nameOf(app, k)}</b> — 만난 단어 {metN}개 · 별 3개 {three.length}개 · 끝낸 판 {kd.rounds}번
            {k === 'hyeong' && <> · 풍선 {kd.balloonLevel}단계 · 심부름 {kd.errandLevel}단계 · 기차 다음 글자 {TRAIN_ORDER[kd.trainAt % TRAIN_ORDER.length].toUpperCase()}</>}
            <br />놀이별: {(Object.keys(PLAY_NAME) as PlayId[]).filter((p) => (p !== 'song' || SONG_ROOM) && (p !== 'plus' || es.plusOpen)).map((p) => `${PLAY_NAME[p]} ${kd.plays[p] ?? 0}`).join(' · ')}
            {three.length > 0 && <><br />⭐⭐⭐ {three.map((id) => word(id).en).join(', ')}</>}
            {hard.length > 0 && <><br />어려워하는 단어: {hard.map((id) => `${word(id).en}(${word(id).ko || '자주 보는 단어'}) ${st[id].miss}번`).join(', ')}</>}
            <br />📚 읽은 그림책: {BOOK_LIST.filter((b) => kd.books[b.id]).map((b) => `${b.title} ${kd.books[b.id]}번`).join(', ') || '아직 없음'}
            <br />👀 자주 보는 단어: 익힌 단어(별 2개 이상) {SIGHT_LIST.filter((w) => (st[w.id]?.s ?? 0) >= 2).length} / {SIGHT_LIST.length}
            <br />🏭 소리 합치기: {es.blendFix || kd.blendStage}단계 · 모음 {VOWELS.slice(0, kd.blendVowels).join(' ')}{es.plusOpen ? ` · 파닉스 2단계 ${kd.plusAt}판` : ''}
            <br />📞 전화 놀이: {TOPICS.map((t) => `${t.title} ${kd.talks[t.id] ?? 0}`).join(' · ')}
            {k === 'hyeong' && <><br />🗓️ 이번 주 오늘의 학습: {weekDays().map((d, i) => `${DAYS[(i + 1) % 7]}${kd.dailyDays.includes(d) ? '✔' : '·'}`).join(' ')} · 우체통 편지 {kd.letters}통{es.giftMemo ? ` (메모: ${es.giftMemo})` : ''}
              <br />💬 이번 주 집에서 해 볼 말: {homePhrases(kd.week.talks, kd.week.books, () => 0.3).map((p) => `「${p}」`).join(' ')}</>}
            <br />
            <Tap className="toolbtn" onTap={() => {
              if (armed !== k) { setArmed(k); setTimeout(() => setArmed(''), 3000); return }
              setArmed(''); englishStore.set((p) => ({ ...p, kids: { ...p.kids, [k]: freshKid() } }))
            }}>{armed === k ? '한 번 더 누르면 지워져요' : `${nameOf(app, k)} 영어 기록 지우기`}</Tap>
          </div>
        )
      })}

      <Tap className="toolbtn" onTap={() => setOpen(open === 'words' ? '' : 'words')}>📝 영어 단어 관리 (켜고 끄기)</Tap>{' '}
      <Tap className="toolbtn" onTap={() => setOpen(open === 'test' ? '' : 'test')}>🔈 영어 소리 테스트</Tap>
      {open === 'words' && (
        <>
          {cats.map((c) => (
            <div key={c}>
              <h3>{CATEGORY_NAME[c]}</h3>
              <div className="toggles">
                {WORD_LIST.filter((w) => w.category === c).map((w) => {
                  const on = !es.off.includes(w.id)
                  return (
                    <Tap key={w.id} className="toggle" aria-pressed={on} onTap={() => set({ off: on ? [...es.off, w.id] : es.off.filter((x) => x !== w.id) })}>
                      <span className="box">{on ? '✔' : ''}</span><span>{w.pic.includes(':') ? '' : w.pic + ' '}{w.en} ({w.ko}){w.level > 1 ? ' · 새 단어' : ''}</span>
                    </Tap>
                  )
                })}
              </div>
            </div>
          ))}
          <p className="note">끈 단어는 풍선 팡·앵무새·심부름에 나오지 않아요. 「새 단어」는 쉬운 단어 대부분이 별 2개가 되면 한 판에 하나씩 섞여 나와요. 단어를 새로 넣는 방법은 README 「영어 마을 단어 추가」에 있어요.</p>
        </>
      )}
      {open === 'test' && (
        <>
          <p className="note">이 태블릿의 영어 목소리마다 단어·문장 10개를 읽어 봐요 ({TEST_WORDS.slice(0, 4).join(', ')} …). 마음에 드는 목소리를 아래 「영어 목소리」에서 고르면 영어 마을·알파벳 몬스터가 같이 써요.</p>
          <div className="toggles">
            {enVoices().slice(0, 16).map((v) => (
              <Tap key={v.name} className="toggle" aria-pressed={app.enVoiceName === v.name} onTap={() => { unlockAudio(); speakWith(v.name, app.enVoiceRate || 0.9) }}>
                <span className="box">▶</span><span>{v.name} ({v.lang})</span>
              </Tap>
            ))}
          </div>
          {!enVoices().length && <p className="note" style={{ color: '#B5562F' }}>⚠️ 이 태블릿에는 영어 목소리가 없어요. 설정 → 일반 → 텍스트 음성 변환 → 영어(미국) 음성 데이터를 내려받아 주세요.</p>}
          <Tap className="toolbtn" onTap={() => { try { speechSynthesis.cancel() } catch { /* 무시 */ } }}>⏹ 멈추기</Tap>
        </>
      )}
      <p className="note">
        첫소리(/b/ /s/ 같은 글자 소리)는 기계 목소리가 글자 이름(「비」)으로 읽어 버려서, 녹음이 없으면 「B… bear」처럼 대표 낱말로 대신해요.
        아래 「엄마·아빠 목소리 녹음」의 「든든 영어 마을 (첫소리)」에서 글자마다 짧게 「브」(입술만 붙였다 떼는 소리) 「스-」처럼 녹음하면 알파벳 기차가 그 소리를 써요.
        녹음 파일이 있으면 public/audio/en/phonics/ 에 a.mp3 ~ z.mp3 로 넣고 manifest.json 에 적어도 돼요.
      </p>
    </>
  )
}
