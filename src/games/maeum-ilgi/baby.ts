import type { MoodId } from './logic'
/* 17차 D-7 아기 마음일기 말 (React 없이): 질문은 하나, 말은 두세 낱말 */
export const BABY_MOODS: MoodId[] = ['happy', 'sad']
export const BT = { hi: '안녕, 나 마음이야!', mood: '오늘 어땠어?', happy: '우와, 좋았구나!', sad: '토닥토닥, 괜찮아!', see: '같이 볼까?', redo: '한 번 더!', react: '우와, 고마워!', quiet: '괜찮아, 또 만나!', sticker: '별 하나 줄게!', night: '잘 자, 안녕!' }
export const BABY_QS = [
  { id: 'bq1', cat: 'baby', t: '오늘 뭐 했어?' }, { id: 'bq2', cat: 'baby', t: '뭐 먹었어?' }, { id: 'bq3', cat: 'baby', t: '누구랑 놀았어?' }, { id: 'bq4', cat: 'baby', t: '뭐가 좋았어?' },
]
export const babyIlgiLines = () => [...Object.values(BT), ...BABY_QS.map((q) => q.t)].map((text) => ({ text, lang: 'ko-KR' }))
