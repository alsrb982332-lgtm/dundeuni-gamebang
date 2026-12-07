import { useState } from 'react'
import { Tap } from '../../shared/Tap'
import { nameOf, useSettings } from '../../shared/settings'
import { enVoices } from '../../shared/useVoice'
import { unlockAudio } from '../../shared/sfx'
import { CATEGORY_NAME, WORD_LIST, type Category } from './logic'
import { englishSettings, englishStore, freshKid, hardWords, PLAY_NAME, type KidId, type PlayId } from './progress'
import { hasWord, TRAIN_ORDER, word } from './logic'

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

export default function ParentEnglish() {
  const app = useSettings()
  const es = englishSettings.use()
  const pr = englishStore.use()
  const [open, setOpen] = useState<'' | 'words' | 'test'>('')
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
            <br />놀이별: {(Object.keys(PLAY_NAME) as PlayId[]).map((p) => `${PLAY_NAME[p]} ${kd.plays[p] ?? 0}`).join(' · ')}
            {three.length > 0 && <><br />⭐⭐⭐ {three.map((id) => word(id).en).join(', ')}</>}
            {hard.length > 0 && <><br />어려워하는 단어: {hard.map((id) => `${word(id).en}(${word(id).ko}) ${st[id].miss}번`).join(', ')}</>}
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
