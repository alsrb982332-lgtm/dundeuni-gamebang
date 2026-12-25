import { cx } from '../cx'
import { useEffect, useState } from 'react'
import { DundunStage, HabitSticker } from '../components/Habit'
import { HABIT_EN, type Habit } from '../data/habits'
import { kidConfig } from '../../../shared/kidConfig'
import { say, speakParts } from '../../../shared/useVoice'
import { useAlive } from '../../../shared/useAlive'
import { sfx } from '../../../shared/sfx'
import { confetti } from '../../../shared/fx'
import { Sparkle } from '../../../shared/Sparkle'
import { sleep } from '../../../shared/storage'

/* ---------- 반짝반짝 완성 화면 ---------- */
export function Complete({ habit, onSticker, onNext }: { habit: Habit; onSticker: () => void; onNext: () => void }) {
  const alive = useAlive()
  const [got, setGot] = useState(false)
  const [en, setEn] = useState<[string, string] | null>(null)
  useEffect(() => {
    (async () => {
      sfx.sparkle()
      await say(`done_${habit.id}`, { text: habit.done })
      if (!alive()) return
      /* 생활 영어 한마디: 「Wash your hands. 손 씻자!」 */
      const en = kidConfig().habits.english ? HABIT_EN[habit.id] : undefined
      if (en) { setEn(en); await speakParts([[en[0], 'en-US'], [en[1], 'ko-KR']], 'banjjak-habits'); if (!alive()) return }
      setGot(true)
      onSticker()
      sfx.fanfare()
      confetti(['✨', '⭐', habit.sparkle || '💛'])
      await say('play_sticker')
      await sleep(700)
      if (alive()) onNext()
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <main className={cx('screen complete')}>
      <h2 className={cx('shine-title')}>반짝반짝!</h2>
      <DundunStage playing={0} sparkle scene={habit.scene}>
        <span className={cx('sparkle-thing')}><Sparkle /></span>
      </DundunStage>
      {en && <p className={cx('lifeEn')}><b lang="en">{en[0]}</b> {en[1]}</p>}
      {got && <HabitSticker icon={habit.icon} className={cx('pop-sticker')} />}
    </main>
  )
}

