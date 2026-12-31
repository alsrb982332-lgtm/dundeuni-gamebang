import { hasBatchim, josa } from '../../shared/useVoice'
import { WORDS as HANGUL_WORDS } from '../hangul-town/data'

/* 마음일기 — 대사·규칙 (18차-C, 2026-12-11, 부모 의뢰서 「마음일기」 v6 를 게임방 안 놀이로)
   - 아기 공룡 마음이가 묻고, 아이가 「요술 거울」(앞 카메라)을 보며 대답하면 저절로 짧은 영상 일기가 됨
   - 대사의 {N아}·{N이}… = 아이 이름. 화면 말풍선에는 이름, 목소리는 이름 없이(부르는 말은 빼고, 나머지는 「너」)
   - 같은 분류 안에서는 무작위로 고르되 최근 3일 안에 쓴 대사는 피함 */

export type Kid = 'hyeong' | 'dong'
export type Line = { id: string; t: string }
const L = (id: string, t: string): Line => ({ id, t })

/* ---------- 이름 채우기 ---------- */
const YOU: Record<string, string> = { '': '너', 은: '너는', 는: '너는', 이: '네가', 가: '네가', 을: '너를', 를: '너를', 과: '너랑', 와: '너랑', 랑: '너랑', 이랑: '너랑', 의: '너의' }
function word(w: string, tail: string) { return !tail ? w : tail === '의' ? w + '의' : josa(w, tail) }
/** 이름 꼴: 받침 있는 이름은 「바다·하늘이」처럼 부르는 꼴(○○이)을 씀 */
const callForm = (name: string) => (hasBatchim(name) ? name + '이' : name)
/** 부르는 말: 「하늘이」처럼 끝에 이가 붙은 이름은 「하늘아」 */
export const vocative = (name: string) => (name.length >= 2 && name.endsWith('이') && hasBatchim(name.slice(0, -1)) ? name.slice(0, -1) + '아' : josa(name, '아'))
export function show(t: string, name: string) {
  return t.replace(/\{N([^}]*)\}/g, (_, tail: string) => (tail === '아' || tail === '야' ? vocative(name) : word(callForm(name), tail)))
}
export function voice(t: string) {
  return t.replace(/\{N(아|야)\}[,!]?\s*/g, '').replace(/\{N([^}]*)\}/g, (_, tail: string) => YOU[tail] ?? '너').replace(/\s+/g, ' ').trim()
}

/* ---------- ① 처음 만난 날 자기소개 ---------- */
export const INTRO: Line[] = [
  L('in1', '와아~ 여기가 어디지? 안녕! 너는 누구야?'),
  L('in2', '아하, {N이} 왔구나! 반가워!'),
  L('in3', '나는 아기 공룡 마음이야. 마음속 이야기를 듣는 걸 제일 좋아하는 공룡이야.'),
  L('in4', '마음이는 낮에는 알 속에서 쿨쿨 자고, 밤이 되면 {N을} 만나러 나와.'),
  L('in5', '매일 밤 오늘 어땠는지 마음이한테 얘기해 주면, 마음이가 소중하게 간직해 줄게.'),
  L('in6', '이건 마음이의 요술 거울이야. 여기 보면 {N의} 얼굴이 보여! 안녕~ 손 흔들어 볼까?'),
  L('in7', '우리 이제 친구야! 크앙~'),
]
/* 19차 3-2: 첫 만남은 짧게 — 인사 한 마디 → 바로 손 흔들기. 나머지 소개는 다음 날부터 하루 한 문장 (INTRO_LATER) */
export const INTRO_FIRST: Line[] = [L('in1s', '안녕, 나는 마음이야!'), L('in6s', '손 흔들어 볼까?')]
export const INTRO_LATER: Line[] = [INTRO[2], INTRO[3], INTRO[4], INTRO[6]]
/* ---------- ② 평소 인사 ---------- */
export const HELLO: Line[] = [
  L('h1', '{N아}, 안녕! 마음이 왔어~ 쿵쿵쿵!'),
  L('h2', '짜잔! 바위 뒤에 누가 있을까~? 마음이지롱!'),
  L('h3', '{N아}, 마음이 기다렸어? 마음이는 엄청 기다렸어!'),
  L('h4', '하아암~ 마음이 방금 일어났어. 너를 보니까 잠이 확 깼다!'),
  L('h5', '안녕, 나는 아기 공룡 마음이야! 오늘도 만나서 반가워.'),
]
/* ---------- 요일 한마디 (일=0) ---------- */
export const WEEKDAY: Line[][] = [
  [L('w0a', '일요일이야. 내일부터 또 어린이집 가는 날, 마음이가 응원할게!'), L('w0b', '일요일엔 푹 쉬었어? 마음이는 꼬리 베고 낮잠 잤어.'), L('w0c', '일요일이다! 가족이랑 같이 있어서 좋았지?')],
  [L('w1a', '월요일이다! 이번 주도 마음이랑 재밌게 지내자!'), L('w1b', '주말 지나고 어린이집 갔지? 친구들 반가웠어?'), L('w1c', '새로운 한 주가 시작됐어! 마음이 보고 싶었지?')],
  [L('w2a', '화요일엔 마음이가 화~ 하고 크게 하품하는 날이야!'), L('w2b', '화요일이야. 오늘도 씩씩하게 보냈지?'), L('w2c', '화요일! 마음이는 오늘 꼬리 운동을 했어.')],
  [L('w3a', '벌써 수요일! 이번 주 반이나 왔어.'), L('w3b', '수요일이야. 수박처럼 시원한 하루였어?'), L('w3c', '수요일! 마음이랑 반환점 하이파이브!')],
  [L('w4a', '목요일이야. 마음이 목이 길어지는 날~ 쭉쭉!'), L('w4b', '목요일! 내일만 지나면 주말이야.'), L('w4c', '목요일이야. 오늘도 마음이한테 얘기해 줄 거지?')],
  [L('w5a', '금요일! 내일은 어린이집 안 가는 날이다!'), L('w5b', '금요일이야. 이번 주도 정말 애썼어!'), L('w5c', '금요일이다! 주말에 뭐 하고 놀까?')],
  [L('w6a', '토요일! 오늘은 가족이랑 뭐 했어?'), L('w6b', '토요일이야. 늦잠 잤어? 마음이는 잤지롱!'), L('w6c', '토요일이다! 신나는 주말이야.')],
]
export const HOLIDAY_DAY: Line[] = [L('hol1', '오늘은 어린이집 안 가는 날이었지? 뭐 하고 놀았어?')]

/* ---------- 날씨 ---------- */
export type Wx = 'clear' | 'cloudy' | 'rain' | 'storm' | 'snow' | 'cold' | 'hot' | 'wind' | 'dust' | 'rainbow'
export const WX_TODAY: Record<Wx, Line[]> = {
  clear: [L('xc1', '오늘 햇님이 쨍쨍했지? 밖에서 신나게 놀았어?'), L('xc2', '오늘 하늘이 파랬어! 하늘 봤어?'), L('xc3', '햇님이 반짝반짝, 기분 좋은 날이었어.')],
  cloudy: [L('xg1', '오늘은 구름이 뭉게뭉게 많았어. 구름이 무슨 모양이었어?'), L('xg2', '구름이 해님을 꼭꼭 숨겼어. 숨바꼭질 했나 봐!'), L('xg3', '오늘은 하늘이 회색이었어.')],
  rain: [L('xr1', '오늘 비가 주룩주룩 왔지? 장화 신었어?'), L('xr2', '톡톡톡, 빗소리 들었어? 마음이는 빗소리가 좋아.'), L('xr3', '비 오는 날엔 물웅덩이가 생겨. 첨벙 했어?')],
  storm: [L('xs1', '우르르 쾅쾅! 천둥소리 들었어? 마음이는 조금 무서웠어.'), L('xs2', '번쩍 우르르! 그래도 집 안은 안전해.'), L('xs3', '천둥이 쳤지? 마음이 꼭 안아 줄게.')],
  snow: [L('xn1', '우와, 눈이 펑펑! 눈사람 만들었어?'), L('xn2', '하얀 눈이 소복소복 쌓였어!'), L('xn3', '눈 오는 날이야! 마음이 발자국 콩콩!')],
  cold: [L('xd1', '오늘 엄청 추웠지? 마음이 꼬리가 꽁꽁 얼 뻔했어!'), L('xd2', '호호~ 입김이 나오는 날이었어.'), L('xd3', '추운 날엔 따뜻한 이불이 최고야.')],
  hot: [L('xh1', '오늘 엄청 더웠지? 마음이는 시원한 물 마시고 싶어~'), L('xh2', '햇님이 너무 뜨거웠어. 땀 났어?'), L('xh3', '더운 날엔 아이스크림 생각이 나!')],
  wind: [L('xw1', '바람이 쌩쌩 불었어! 모자 날아갈 뻔했지?'), L('xw2', '휘잉~ 바람 소리 들었어?'), L('xw3', '바람이 나무를 흔들흔들 했어.')],
  dust: [L('xm1', '오늘은 공기가 뿌얬어. 마스크 썼어? 멋지다!'), L('xm2', '먼지가 많은 날이었어. 손 깨끗이 씻었지?'), L('xm3', '오늘은 하늘이 뿌옇게 보였어.')],
  rainbow: [L('xb1', '비가 그쳤어! 혹시 무지개 봤어?'), L('xb2', '비 온 뒤에는 무지개가 뜰 수도 있어!'), L('xb3', '비가 그치고 해님이 나왔어!')],
}
export const WX_TOMORROW: Partial<Record<Wx, Line[]>> = {
  rain: [L('tr1', '내일 비 온대! 우산 챙기자~'), L('tr2', '내일은 비가 온대. 장화 신고 가자!')],
  snow: [L('tn1', '내일 눈 온대! 마음이랑 눈사람 만들자!'), L('tn2', '내일은 눈이 온대. 따뜻하게 입자!')],
  cold: [L('td1', '내일은 더 춥대. 따뜻하게 입자~'), L('td2', '내일 아침은 추워. 목도리 하자!')],
  dust: [L('tm1', '내일은 공기가 나쁘대. 마스크 챙기자!'), L('tm2', '내일은 먼지가 많대. 마스크 쓰자!')],
  clear: [L('tc1', '내일은 햇님이 반짝 뜬대!')],
}
export const SPECIAL_WX: Partial<Record<Wx, Line>> = { snow: L('sp_snow', '올해 첫눈이다! 마음이 첫눈 처음 봐!') }

/* ---------- ③ 촬영 전 주의 환기 놀이 (요술 거울로 눈길 모으기, 녹화 안 함) ---------- */
export type Attn = { id: string; t: string[]; body: boolean; act: 'clap' | 'wave' | 'hide' | 'mirror' | 'wow' | 'tail' | 'star' | 'whisper' | 'roar' }
export const ATTN: Attn[] = [
  { id: 'roar', act: 'roar', body: true, t: ['하나, 둘, 셋 하면 마음이랑 같이 크앙~ 해 볼까? 하나, 둘, 셋! 크앙~!', '마음이처럼 크앙~ 해 볼까? 하나, 둘, 셋! 크앙~!'] },
  { id: 'mirror', act: 'mirror', body: false, t: ['어? 요술 거울이 반짝반짝! 누가 보이나? {N이} 보인다!', '요술 거울 속에 누가 있지? 우와, {N이} 있네!'] },
  { id: 'wave', act: 'wave', body: true, t: ['거울 속 {N아}, 마음이한테 손 흔들어 줄래? 안녕~', '손을 흔들흔들~ 마음이도 흔들흔들!'] },
  { id: 'clap', act: 'clap', body: true, t: ['짝짝짝! 박수 세 번 쳐 볼까? 하나, 둘, 셋!', '마음이랑 박수 치자! 짝, 짝, 짝!'] },
  { id: 'hide', act: 'hide', body: true, t: ['마음이 어디 갔게~? 여기 있지롱! 깜짝 놀랐지?', '까꿍! 마음이 찾았다!'] },
  { id: 'whisper', act: 'whisper', body: false, t: ['쉿, 마음이가 비밀 하나 알려 줄까? 귀를 거울 쪽으로 가까이~', '쉿~ 작은 목소리로 말해 볼까?'] },
  { id: 'face', act: 'wow', body: false, t: ['마음이처럼 웃어 볼까? 히히~ 이번엔 놀란 얼굴! 와!', '웃는 얼굴 해 볼까? 히히! 이번엔 놀란 얼굴! 와!'] },
  { id: 'tail', act: 'tail', body: false, t: ['마음이 꼬리가 살랑살랑, 몇 번 흔들까? 하나, 둘, 셋!', '꼬리 흔들기! 살랑, 살랑, 살랑!'] },
  { id: 'star', act: 'star', body: false, t: ['거울에 별이 떨어진다! 얼굴에 별이 쏙~', '반짝! 요술 거울에 별이 내려왔어!'] },
]
/* ---------- ④ 질문 앞 연결 ---------- */
export const BRIDGE: Line[] = [
  L('b1', '자, 이제 마음이가 궁금한 거 물어볼게!'),
  L('b2', '마음이가 귀를 쫑긋~ 아니 아니, 공룡은 귀가 작지! 그래도 잘 들을게!'),
  L('b3', '이야기를 마음속에 쏙 담아 줄게. 준비됐어?'),
]
/* ---------- ⑤ 기다림 도움말 ---------- */
export const HELP: Line[] = [L('hp1', '음~ 생각나는 거 아무거나 괜찮아!'), L('hp2', '놀이터? 어린이집? 집에서?'), L('hp3', '천천히 생각해도 돼. 마음이 기다릴게~')]

/* ---------- 기분 카드 ---------- */
export type MoodId = 'happy' | 'sad' | 'angry' | 'scared' | 'tired' | 'excited'
export type Mood = { id: MoodId; e: string; ko: string; say: string; why: string[] }
export const MOODS: Mood[] = [
  { id: 'happy', e: '😊', ko: '기뻐요', say: '기뻤구나!', why: ['왜 기뻤는지 마음이한테 얘기해 줄래?', '뭐가 제일 기뻤어?'] },
  { id: 'excited', e: '🤩', ko: '신나요', say: '신났구나!', why: ['왜 신났는지 마음이한테 얘기해 줄래?', '뭐가 그렇게 신났어?'] },
  { id: 'sad', e: '😢', ko: '슬퍼요', say: '속상했구나…', why: ['뭐가 속상했어? 마음이한테 살짝 말해 줄래?', '슬픈 일이 있었어?'] },
  { id: 'angry', e: '😠', ko: '화나요', say: '화가 났구나.', why: ['뭐 때문에 화가 났어?', '화난 마음, 마음이한테 얘기해 줄래?'] },
  { id: 'scared', e: '😨', ko: '무서워요', say: '무서웠구나.', why: ['뭐가 무서웠어?', '무서운 게 있었어? 마음이가 옆에 있을게.'] },
  { id: 'tired', e: '😴', ko: '피곤해요', say: '피곤했구나. 오늘 많이 애썼어.', why: ['오늘 뭘 해서 피곤했어?', '많이 뛰어놀았어?'] },
]
export const MOODS_FOR: Record<Kid, MoodId[]> = { dong: ['happy', 'sad', 'angry', 'excited'], hyeong: ['happy', 'excited', 'sad', 'angry', 'scared', 'tired'] }
export const SAD = new Set<MoodId>(['sad', 'angry', 'scared'])

/* ---------- 질문 은행 ---------- */
export type QCat = 'play' | 'dislike' | 'like' | 'family' | 'tomorrow' | 'weather'
export type Q = { id: string; cat: QCat; t: string; age?: 3 | 4 }
export const QUESTIONS: Q[] = [
  { id: 'p1', cat: 'play', t: '오늘 무슨 놀이 했어?' }, { id: 'p2', cat: 'play', t: '누구랑 놀았어?' }, { id: 'p3', cat: 'play', t: '제일 재밌었던 건 뭐야?' },
  { id: 'p4', cat: 'play', t: '오늘 놀이터 갔어?', age: 3 }, { id: 'p5', cat: 'play', t: '어린이집에서 뭐 하고 놀았어?' },
  { id: 'd1', cat: 'dislike', t: '오늘 싫었던 거 있었어?' }, { id: 'd2', cat: 'dislike', t: '하기 싫었던 건 뭐야?', age: 4 }, { id: 'd3', cat: 'dislike', t: '무서웠던 거 있었어?' },
  { id: 'l1', cat: 'like', t: '오늘 맛있게 먹은 거 뭐야?' }, { id: 'l2', cat: 'like', t: '요즘 제일 좋아하는 게 뭐야?' }, { id: 'l3', cat: 'like', t: '오늘 밥 맛있었어?', age: 3 },
  { id: 'f1', cat: 'family', t: '오늘 아빠랑 뭐 했어?' }, { id: 'f2', cat: 'family', t: '오늘 엄마랑 뭐 했어?' }, { id: 'f3', cat: 'family', t: '형제랑 뭐 하고 놀았어?' },
  { id: 't1', cat: 'tomorrow', t: '내일은 뭐 하고 싶어?' }, { id: 't2', cat: 'tomorrow', t: '내일 누구랑 놀고 싶어?', age: 4 },
  { id: 'r1', cat: 'weather', t: '비 오는 날 뭐 하고 놀았어?' }, { id: 'r2', cat: 'weather', t: '눈 오는 날 뭐 했어?' },
]
/* ---------- ⑥ 반응 ---------- */
export const REACT: Line[] = [L('r1', '그랬구나~'), L('r2', '우와, 정말?'), L('r3', '마음이도 해 보고 싶다!'), L('r4', '얘기해 줘서 고마워!'), L('r5', '재밌었겠다!')]
export const REACT_MOOD: Partial<Record<MoodId, Line[]>> = {
  happy: [L('rh1', '크앙~ 마음이까지 신난다!')], excited: [L('re1', '크앙~ 마음이까지 신난다!')],
  sad: [L('rs1', '속상했구나. 마음이가 꼬리로 꼭 안아 줄게.')], angry: [L('ra1', '그랬구나. 화날 수도 있어. 말해 줘서 고마워.')],
  scared: [L('rf1', '무서웠구나. 이제 괜찮아, 마음이가 옆에 있을게.')], tired: [L('rt1', '오늘 정말 애썼어. 푹 자자.')],
}
export const COMFORT = L('cf1', '그랬구나, 말해 줘서 고마워. 마음이가 꼬리로 꼭 안아 줄게!')
export const QUIET = L('qt1', '괜찮아, 말 안 해도 돼. 마음이가 다 알아~')
/* ---------- ⑦ 마무리 ---------- */
export const THANKS: Line[] = [L('e1', '오늘 이야기 마음속에 쏙 담았어. 고마워!'), L('e2', '오늘도 얘기해 줘서 정말 고마워!')]
export const NIGHT: Line[] = [L('n1', '하아암~ 마음이도 졸리다. {N아}, 잘 자. 내일 또 만나!'), L('n2', '좋은 꿈 꿔, {N아}. 꿈에서 마음이랑 놀자~'), L('n3', '잘 자, {N아}. 마음이도 코~ 잘게.')]
export const STICKER = L('st1', '오늘의 스티커! 달력에 콕 붙여 줄게.')
export const STREAK7 = L('st7', '크앙~ 일곱 밤 연속이야! 축하해! 공룡 알 케이크!')
export const BEDTIME: Line[] = [L('bt10', '곧 잘 시간이야~ 마음이가 기다릴게.'), L('bt3', '이제 조금만 더 놀고 마음이랑 이야기하자~'), L('bt0', '이제 잘 시간이야. 마음이한테 오늘 이야기 해 줄래?')]
/** 23번 의뢰서: 마음일기가 쉬는 동안 — 10분 전·3분 전 / 잘 시간 */
export const BEDTIME_OFF: Line[] = [L('bto', '곧 잘 시간이야~ 조금만 더 놀자.'), L('bto0', '이제 잘 시간이야. 잘 자, 내일 또 놀자!')]

/* ---------- 고르기 (최근 3일 안에 쓴 건 피함) ---------- */
export type Used = Record<string, string>
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000)
export function pickFresh<T extends { id: string }>(list: T[], used: Used, today: string, r: () => number = Math.random, avoidDays = 3): T {
  const fresh = list.filter((x) => !used[x.id] || daysBetween(used[x.id], today) >= avoidDays)
  const pool = fresh.length ? fresh : list
  return pool[Math.floor(r() * pool.length)]
}

/** 오늘 물을 질문들 (기분 이유 + 은행에서 1~2개). 슬픈 날은 「싫었던 것」 빼기, 「싫었던 것」 뒤에는 즐거운 질문으로 끝 */
/** 13차 E: 한글 마을에서 배운 흉내 말을 넣은 질문 (형만) */
export const exprQ = (mim: string) => `오늘 ${mim} 하는 거 봤어?`
export function planQuestions(kid: Kid, mood: MoodId, used: Used, today: string, wx: Wx | null, r: () => number = Math.random, expr?: string) {
  const age = kid === 'dong' ? 3 : 4
  const m = MOODS.find((x) => x.id === mood)!
  const qs: { id: string; t: string; cat: QCat | 'mood' }[] = [{ id: 'mood-' + mood, t: m.why[Math.floor(r() * m.why.length)], cat: 'mood' }]
  const n = age === 3 ? 1 : r() < 0.5 ? 1 : 2
  const cats: QCat[] = ['play', 'like', 'family', 'tomorrow', 'play']
  if (!SAD.has(mood) && age === 4 && r() < 0.4) cats.unshift('dislike')
  if (wx === 'rain' || wx === 'snow') cats.unshift('weather')
  const ok = (q: Q) => (!q.age || q.age === age) && (q.cat !== 'weather' || (wx === 'rain' ? q.id === 'r1' : q.id === 'r2'))
  const chosen: Q[] = []
  for (const c of cats) {
    if (chosen.length >= n) break
    if (chosen.some((x) => x.cat === c)) continue
    const list = QUESTIONS.filter((q) => q.cat === c && ok(q))
    if (list.length) chosen.push(pickFresh(list, used, today, r))
  }
  /* 「싫었던 것」이 마지막이면 즐거운 질문 하나 더 */
  if (chosen.length && chosen[chosen.length - 1].cat === 'dislike') chosen.push(pickFresh(QUESTIONS.filter((q) => q.cat === 'like' && ok(q)), used, today, r))
  const out = [...qs, ...chosen.map((q) => ({ id: q.id, t: q.t, cat: q.cat as QCat | 'mood' }))]
  /* 13차 E: 배운 표현 하나 (형, 마지막 질문을 바꿈 — 질문 수는 그대로) */
  if (expr && age === 4 && out.length >= 2 && out[out.length - 1].cat !== 'dislike') out[out.length - 1] = { id: 'x-' + expr, t: exprQ(expr), cat: 'play' }
  return out
}

/** 인사 조합: 특별한 날 → 특별 인사만 / 아니면 기본 인사 + 요일·날씨 (특별한 날씨는 날씨 먼저, 동생은 한마디만) */
export function planGreeting(o: { kid: Kid; first: boolean; date: Date; wx: Wx | null; firstSnow?: boolean; holiday?: boolean; used: Used; today: string; r?: () => number }): Line[] {
  const r = o.r ?? Math.random
  if (o.first) return INTRO_FIRST
  const hello = pickFresh(HELLO, o.used, o.today, r)
  if (o.wx === 'snow' && o.firstSnow) return [hello, SPECIAL_WX.snow!]
  const story = INTRO_LATER.find((l) => !o.used[l.id])
  if (story) return [hello, story]
  const day = o.holiday && o.date.getDay() >= 1 && o.date.getDay() <= 5 ? HOLIDAY_DAY : WEEKDAY[o.date.getDay()]
  const wd = pickFresh(day, o.used, o.today, r)
  const special = o.wx && !['clear', 'cloudy'].includes(o.wx)
  const wxLine = o.wx ? pickFresh(WX_TODAY[o.wx], o.used, o.today, r) : null
  if (o.kid === 'dong') return [hello, special && wxLine ? wxLine : wd]
  if (special && wxLine) return [hello, wxLine, ...(r() < 0.5 ? [wd] : [])]
  return [hello, wd, ...(wxLine && r() < 0.5 ? [wxLine] : [])]
}

/* ---------- 날씨 (Open-Meteo, 키 없음) ---------- */
export const PLACES: { id: string; ko: string; lat: number; lon: number }[] = [
  { id: 'seoul', ko: '서울', lat: 37.57, lon: 126.98 }, { id: 'incheon', ko: '인천', lat: 37.46, lon: 126.71 }, { id: 'suwon', ko: '수원', lat: 37.26, lon: 127.03 },
  { id: 'goyang', ko: '고양', lat: 37.66, lon: 126.83 }, { id: 'seongnam', ko: '성남', lat: 37.42, lon: 127.13 }, { id: 'chuncheon', ko: '춘천', lat: 37.88, lon: 127.73 },
  { id: 'gangneung', ko: '강릉', lat: 37.75, lon: 128.88 }, { id: 'cheongju', ko: '청주', lat: 36.64, lon: 127.49 }, { id: 'daejeon', ko: '대전', lat: 36.35, lon: 127.38 },
  { id: 'jeonju', ko: '전주', lat: 35.82, lon: 127.15 }, { id: 'gwangju', ko: '광주', lat: 35.16, lon: 126.85 }, { id: 'daegu', ko: '대구', lat: 35.87, lon: 128.6 },
  { id: 'ulsan', ko: '울산', lat: 35.54, lon: 129.31 }, { id: 'busan', ko: '부산', lat: 35.18, lon: 129.08 }, { id: 'changwon', ko: '창원', lat: 35.23, lon: 128.68 },
  { id: 'jeju', ko: '제주', lat: 33.5, lon: 126.53 },
]
export type WxData = { at: number; today: Wx; tomorrow: Wx | null; place: string }
/** WMO 날씨 코드 + 기온 + 바람 + 미세먼지 → 분류 (특별한 날씨가 먼저) */
export function classify(o: { code: number; tmax: number; tmin: number; wind: number; pm10?: number; rainAm?: boolean; clearPm?: boolean }): Wx {
  const c = o.code
  if (c >= 95) return 'storm'
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow'
  if (o.rainAm && o.clearPm) return 'rainbow'
  if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return 'rain'
  if (o.tmin <= 0) return 'cold'
  if (o.tmax >= 30) return 'hot'
  if ((o.pm10 ?? 0) >= 81) return 'dust'
  if (o.wind >= 30) return 'wind'
  if (c >= 2) return 'cloudy'
  return 'clear'
}
export async function fetchWeather(placeId: string): Promise<WxData | null> {
  const p = PLACES.find((x) => x.id === placeId)
  if (!p) return null
  try {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,wind_speed_10m_max&hourly=precipitation&timezone=Asia%2FSeoul&forecast_days=2`
    const a = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${p.lat}&longitude=${p.lon}&hourly=pm10&timezone=Asia%2FSeoul&forecast_days=2`
    const [w, q] = await Promise.all([fetch(u).then((r) => r.json()), fetch(a).then((r) => r.json()).catch(() => null)])
    const d = w.daily
    const pm = (day: number) => { const v: number[] = q?.hourly?.pm10?.slice(day * 24 + 8, day * 24 + 20).filter((x: number | null) => x != null) ?? []; return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0 }
    const pr: number[] = w.hourly?.precipitation ?? []
    const rainAm = pr.slice(6, 12).some((x) => x > 0.1), clearPm = pr.slice(13, 18).every((x) => x <= 0.05)
    const day = (i: number, extra = {}) => classify({ code: d.weather_code[i], tmax: d.temperature_2m_max[i], tmin: d.temperature_2m_min[i], wind: d.wind_speed_10m_max[i], pm10: pm(i), ...extra })
    return { at: Date.now(), today: day(0, { rainAm, clearPm }), tomorrow: d.weather_code.length > 1 ? day(1) : null, place: placeId }
  } catch { return null }
}
/** 날씨 정보가 12시간 넘게 없으면 쓰지 않음 */
export const freshWx = (w: WxData | null | undefined, now = Date.now()) => (w && now - w.at < 12 * 3600 * 1000 ? w : null)

/* ---------- 목소리 파일로 미리 만들 문장 ---------- */
export function voiceTexts(): string[] {
  const out = new Set<string>()
  const all: Line[] = [...INTRO, ...INTRO_FIRST, ...HELLO, ...WEEKDAY.flat(), ...HOLIDAY_DAY, ...Object.values(WX_TODAY).flat(), ...Object.values(WX_TOMORROW).flat() as Line[], ...Object.values(SPECIAL_WX) as Line[],
    ...BRIDGE, ...HELP, ...REACT, ...Object.values(REACT_MOOD).flat() as Line[], COMFORT, QUIET, ...THANKS, ...NIGHT, STICKER, STREAK7, ...BEDTIME, ...BEDTIME_OFF]
  for (const l of all) out.add(voice(l.t))
  for (const a of ATTN) for (const t of a.t) out.add(voice(t))
  for (const m of MOODS) { out.add(m.say); out.add(m.ko + '!'); for (const w of m.why) out.add(w) }
  for (const q of QUESTIONS) out.add(q.t)
  for (const w of HANGUL_WORDS) if (w.mim) out.add(exprQ(w.mim))
  return [...out].filter(Boolean)
}
