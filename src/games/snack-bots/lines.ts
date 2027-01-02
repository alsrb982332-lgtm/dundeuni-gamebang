import D from './data.json'
import { BWORDS } from '../baby-play/data'
import { countWord } from '../../shared/numerals'
import type { BallColor } from '../../shared/art/characters/snackbots/snackbots.js'

/* 26번: 간식 로봇단 말 — 화면도 이 함수로 말하고 scripts/collect-lines.mjs 가 botLines() 로 고급 목소리를 만듦 (React 없이) */
export const N = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty',
  'Twenty-one', 'Twenty-two', 'Twenty-three', 'Twenty-four', 'Twenty-five', 'Twenty-six', 'Twenty-seven', 'Twenty-eight', 'Twenty-nine', 'Thirty']
export const up = (s: string) => s[0].toUpperCase() + s.slice(1)
const KN = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열']
/** 색: [이름, 꾸미는 말] */
export const CK: Record<string, [string, string]> = { red: ['빨강', '빨간'], orange: ['주황', '주황'], yellow: ['노랑', '노란'], green: ['초록', '초록'], blue: ['파랑', '파란'], purple: ['보라', '보라'], pink: ['분홍', '분홍'] }
export const koBall = (c: string) => `${CK[c][1]} 공!`
export const koBalls = (c: string, n: number) => `${CK[c][1]} 공 ${countWord(n, '개')}!`
/** 아기 방: 영어 뒤에 붙는 우리말 (2초 안) */
export const KO_N = KN.map((x) => x + '!')
const words = (Object.values(D.goal) as unknown[]).flat() as (string | { word?: string })[]
export const SIZED: BallColor[] = ['red', 'blue', 'yellow', 'green']
export const PRAISE = { gone: '공이 사라졌네!', found: '공을 모두 찾았어!', who: '누구랑 놀까?', bye: '오늘 공놀이 끝! 재밌었다!', babyBye: '공놀이 끝!', garage: '만난 로봇들이야!' }
/** 우리말을 붙일 수 있게 짧게 (아기 방) */
export const BABY = { dig: '땅을 파자! 땅을 파자!', up: '위로 위로!', order: '차례로 태우자!', down: '거꾸로 세자!', give: '공 주자!', sweep1: '하나 쓸자!', sweep2: '두 개 쓸자!', big: '큰 공!', little: '작은 공!', find: '찾았다!', tap: '공을 톡!', put: '공을 담자!' }
/** 마지막 변신: 공을 열 번 */
export const POWER_SAY = { ask: '공을 눌러서 날 변신시켜 줘!', baby: '공을 눌러 줘!', go: 'Transform!' }
/** 31번 (형 방): 로봇 슛 대결 */
export const SHOOT = { down: '거꾸로 세면 변신!', gold: '황금 변신!', miss: '아깝다!' }
/** 끌기 놀이에서 누르기만 했을 때 한 번 */
export const DRAG = { to: '쭉 끌어다 줘!', aim: '공을 쭉 끌어다 줘!', up: '위로 쭉 밀어 봐!', away: '쓱쓱 밀어 봐!' }
const PALS = ['새', '별', '사과', '사자', '고양이', '강아지', '바나나', '물고기', '곰', '자동차', '토끼', '판다']

export function botLines(): [string, 'en-US' | 'ko-KR', undefined, 'baby'?][] {
  const out: [string, 'en-US' | 'ko-KR', undefined, 'baby'?][] = []
  const EN = (t: string) => out.push([t, 'en-US', undefined])
  const KO = (t: string) => out.push([t, 'ko-KR', undefined])
  const BB = (t: string) => out.push([t, 'ko-KR', undefined, 'baby'])
  Object.values(SHOOT).forEach(KO); KO(POWER_SAY.ask); BB(POWER_SAY.baby); EN(POWER_SAY.go)
  D.voice.en.forEach(EN); D.voice.ko.forEach(KO)
  for (let n = 11; n <= 30; n++) EN(N[n] + '!')
  for (const x of ['Dig!', 'Up!', 'White!', 'All aboard!', 'Count down! Four!', 'Count down! Eight!', 'Count down! Nine!', 'Count down! Ten!', 'Eight steps!', 'Nine steps!', 'Ten steps!', 'Sweep four!', 'Sweep five!', 'One more!', 'Mix!']) EN(x)
  for (const s of ['big', 'little']) for (const c of SIZED) EN(`Find the ${s} ${c} ball!`)
  for (const w of words) EN(up(typeof w === 'string' ? w : w.word ?? 'ball') + '!')
  for (const w of ['rabbit', 'panda', 'pig', 'frog', 'duck', 'monkey', 'happy', 'sad']) EN(up(w) + '!')
  /* 우리말: 도움말(세 번째 도움)과 아기 방 */
  for (const c of Object.keys(CK)) { KO(CK[c][0] + '!'); KO(koBall(c)); for (let n = 1; n <= 5; n++) KO(koBalls(c, n)) }
  for (const t of ['합쳐 보자!', '공을 쏙 넣어 봐!', '들은 수만큼 올려 보자!', '큰 공을 찾자!', '작은 공을 찾자!', '커튼 뒤에 몇 개 서 있을까?', PRAISE.garage, ...Object.values(DRAG)]) KO(t)
  Object.values(BABY).forEach(BB); BB(PRAISE.babyBye); BB(PRAISE.who); BB(PRAISE.gone)
  KO_N.slice(1).forEach(BB); for (let n = 1; n <= 3; n++) BB(`공 ${countWord(n, '개')}!`)
  for (const c of ['red', 'yellow', 'blue']) { BB(CK[c][0] + '!'); BB(koBall(c)) }
  for (const w of [...PALS, ...BWORDS.map((x) => x.w), '공']) KO(w + '!')
  return out
}
