/* 🎶 영어 동요 (Nursery Rhymes) — 16차 (2026-12-08)
   - 오래된 전래 동요만 (작자 미상 · 19세기 이전 — 저작권이 끝난 곡). 요즘 만든 동요·캐릭터 노래는 넣지 않음
     London Bridge 2절(블록 쌓기)은 새로 씀
   - 구글 목소리는 노래를 못 해서: ① 듣고 배우기 = 목소리가 한 줄 읽어 줌 → 오르골이 그 줄 가락 (글자에 불)
                                    ② 같이 부르기 = 오르골 가락만 처음부터 끝까지 (노래방처럼 글자에 불이 켜짐 → 같이 부르기)
   - 가사: 띄어쓰기 = 낱말, 「-」 = 한 낱말 안의 소리마디. 소리마디 하나 = 음표 하나 (rhymes.test.ts 가 개수를 확인)
   - 음표: 「C4」 = 한 박, 「C4:2」 = 두 박, 「C4:.5」 = 반 박 */
export type Vocab = { en: string; ko: string; pic: string }
export type RhymeLine = {
  text: string
  notes: string
  /** 읽을 때 다르게 (E-I-E-I-O → E, I, E, I, O!) */
  speak?: string
  /** 이 줄이 끝나면 들려줄 동물 울음소리 (src/shared/critters) */
  cry?: string
}
export type Rhyme = {
  id: string; title: string; ko: string; pic: string; bpm: number
  /** 배울 거리 (부모·아이에게 보여 줄 한 줄) */
  learn: string
  /** 같이 할 몸짓 */
  act?: string
  vocab: Vocab[]
  lines: RhymeLine[]
}

const TWINKLE_A = 'C4 C4 G4 G4 A4 A4 G4:2'
const TWINKLE_B = 'F4 F4 E4 E4 D4 D4 C4:2'
const TWINKLE_C = 'G4 G4 F4 F4 E4 E4 D4:2'
const EIEIO: RhymeLine = { text: 'E-I-E-I-O!', notes: 'B4 B4 A4 A4 G4:3', speak: 'E, I, E, I, O!' }

/* Old MacDonald: 동물마다 한 절 (울음소리 = 흉내말 2마디) */
const FARM: [string, string, string][] = [['cow', 'a cow', 'moo'], ['duck', 'a duck', 'quack'], ['pig', 'a pig', 'oink'], ['sheep', 'some sheep', 'baa'], ['dog', 'a dog', 'woof'], ['horse', 'a horse', 'neigh']]
const farmVerse = ([id, who, s]: [string, string, string]): RhymeLine[] => [
  { text: 'Old Mac-Don-ald had a farm,', notes: 'G4 G4 G4 D4 E4 E4 D4:2' },
  EIEIO,
  { text: `And on his farm he had ${who},`, notes: 'D4 G4 G4 G4 D4 E4 E4 D4:2' },
  EIEIO,
  { text: `With a ${s} ${s} here, and a ${s} ${s} there,`, notes: 'D4:.5 D4:.5 G4 G4 G4 D4:.5 D4:.5 G4 G4 G4:2', cry: id },
  { text: `Here a ${s}, there a ${s}, ev-ery-where a ${s} ${s}!`, notes: 'G4:.5 G4:.5 G4 G4:.5 G4:.5 G4 G4:.5 G4:.5 G4:.5 G4:.5 G4 G4', cry: id },
]

/* This Old Man: 1~5 세기 */
const OLD_MAN: [string, string][] = [['one', 'thumb'], ['two', 'shoe'], ['three', 'knee'], ['four', 'door'], ['five', 'hive']]
const manVerse = ([n, w]: [string, string]): RhymeLine[] => [
  { text: `This old man, he played ${n},`, notes: 'G4 E4 G4:2 G4 E4 G4:2' },
  { text: `He played knick-knack on my ${w};`, notes: 'A4 G4 F4 E4 D4 E4 F4:2' },
  { text: 'With a knick-knack pad-dy-whack, give a dog a bone,', notes: 'E4:.5 F4:.5 G4 C4 C4 C4:.5 C4:.5 C4:.5 D4:.5 E4:.5 F4:.5 G4:2' },
  { text: 'This old man came roll-ing home.', notes: 'G4 D4 D4 F4 E4 D4 C4:2' },
]

export const RHYMES: Rhyme[] = [
  {
    id: 'nr-twinkle', title: 'Twinkle, Twinkle, Little Star', ko: '반짝반짝 작은 별', pic: '⭐', bpm: 96,
    learn: '하늘에 있는 것 · 별(star) · 하늘(sky) · 높다(high)', act: '✋ 손을 반짝반짝 흔들어요',
    vocab: [{ en: 'star', ko: '별', pic: '⭐' }, { en: 'sky', ko: '하늘', pic: '🌌' }, { en: 'diamond', ko: '다이아몬드', pic: '💎' }],
    lines: [
      { text: 'Twin-kle, twin-kle, lit-tle star,', notes: TWINKLE_A },
      { text: 'How I won-der what you are!', notes: TWINKLE_B },
      { text: 'Up a-bove the world so high,', notes: TWINKLE_C },
      { text: 'Like a dia-mond in the sky.', notes: TWINKLE_C },
      { text: 'Twin-kle, twin-kle, lit-tle star,', notes: TWINKLE_A },
      { text: 'How I won-der what you are!', notes: TWINKLE_B },
    ],
  },
  {
    id: 'nr-abc', title: 'The ABC Song', ko: '알파벳 노래', pic: '🔤', bpm: 96,
    learn: '알파벳 26글자를 순서대로', act: '☝️ 글자를 손가락으로 짚어요',
    vocab: [{ en: 'apple', ko: '사과 (A)', pic: '🍎' }, { en: 'bear', ko: '곰 (B)', pic: '🐻' }, { en: 'cat', ko: '고양이 (C)', pic: '🐱' }],
    lines: [
      { text: 'A B C D E F G,', notes: TWINKLE_A },
      { text: 'H I J K L-M-N-O P,', notes: 'F4 F4 E4 E4 D4:.5 D4:.5 D4:.5 D4:.5 C4:2', speak: 'H, I, J, K, L, M, N, O, P.' },
      { text: 'Q R S, T U V,', notes: 'G4 G4 F4:2 E4 E4 D4:2' },
      { text: 'Dou-ble-u, X, Y and Z.', notes: TWINKLE_C, speak: 'W, X, Y and Z.' },
      { text: "Now I know my A B C's,", notes: TWINKLE_A },
      { text: "Next time won't you sing with me?", notes: TWINKLE_B },
    ],
  },
  {
    id: 'nr-farm', title: 'Old MacDonald Had a Farm', ko: '농장 할아버지', pic: '🐄', bpm: 112,
    learn: '농장 동물과 영어 울음소리 · moo · quack · oink · baa · woof · neigh', act: '🐮 동물 소리를 같이 흉내 내요',
    vocab: FARM.map(([id]) => ({ en: id, ko: { cow: '소', duck: '오리', pig: '돼지', sheep: '양', dog: '강아지', horse: '말' }[id]!, pic: { cow: '🐄', duck: '🦆', pig: '🐷', sheep: '🐑', dog: '🐶', horse: '🐴' }[id]! })),
    lines: [...farmVerse(FARM[0]), ...farmVerse(FARM[1]), ...farmVerse(FARM[2]), { text: 'Old Mac-Don-ald had a farm,', notes: 'G4 G4 G4 D4 E4 E4 D4:2' }, EIEIO],
  },
  {
    id: 'nr-farm2', title: 'Old MacDonald (2)', ko: '농장 할아버지 2', pic: '🐑', bpm: 112,
    learn: '농장 동물 더 · sheep · dog · horse', act: '🐶 동물 소리를 같이 흉내 내요',
    vocab: FARM.slice(3).map(([id]) => ({ en: id, ko: { sheep: '양', dog: '강아지', horse: '말' }[id]!, pic: { sheep: '🐑', dog: '🐶', horse: '🐴' }[id]! })),
    lines: [...farmVerse(FARM[3]), ...farmVerse(FARM[4]), ...farmVerse(FARM[5]), { text: 'Old Mac-Don-ald had a farm,', notes: 'G4 G4 G4 D4 E4 E4 D4:2' }, EIEIO],
  },
  {
    id: 'nr-boat', title: 'Row, Row, Row Your Boat', ko: '노를 저어요', pic: '⛵', bpm: 100,
    learn: '배(boat) · 시냇물(stream) · 즐겁게(merrily)', act: '🚣 두 팔로 노를 저어요',
    vocab: [{ en: 'boat', ko: '배', pic: '⛵' }, { en: 'stream', ko: '시냇물', pic: '🏞️' }, { en: 'dream', ko: '꿈', pic: '💭' }],
    lines: [
      { text: 'Row, row, row your boat,', notes: 'C4:1.5 C4:1.5 C4 D4:.5 E4:1.5' },
      { text: 'Gent-ly down the stream.', notes: 'E4 D4:.5 E4 F4:.5 G4:3' },
      { text: 'Mer-ri-ly, mer-ri-ly, mer-ri-ly, mer-ri-ly,', notes: 'C5:.5 C5:.5 C5:.5 G4:.5 G4:.5 G4:.5 E4:.5 E4:.5 E4:.5 C4:.5 C4:.5 C4:.5' },
      { text: 'Life is but a dream.', notes: 'G4 F4:.5 E4 D4:.5 C4:3' },
    ],
  },
  {
    id: 'nr-lamb', title: 'Mary Had a Little Lamb', ko: '메리의 어린 양', pic: '🐑', bpm: 112,
    learn: '어린 양(lamb) · 하얀(white) · 눈(snow)', act: '🐑 양처럼 총총 걸어요',
    vocab: [{ en: 'lamb', ko: '어린 양', pic: '🐑' }, { en: 'white', ko: '하얀색', pic: '⚪' }, { en: 'snow', ko: '눈', pic: '❄️' }],
    lines: [
      { text: 'Ma-ry had a lit-tle lamb,', notes: 'E4 D4 C4 D4 E4 E4 E4:2' },
      { text: 'Lit-tle lamb, lit-tle lamb,', notes: 'D4 D4 D4:2 E4 G4 G4:2' },
      { text: 'Ma-ry had a lit-tle lamb,', notes: 'E4 D4 C4 D4 E4 E4 E4' },
      { text: 'Its fleece was white as snow.', notes: 'E4 D4 D4 E4 D4 C4:3' },
    ],
  },
  {
    id: 'nr-baa', title: 'Baa, Baa, Black Sheep', ko: '매매 까만 양', pic: '🐑', bpm: 96,
    learn: '세기 · 셋(three) · 가방(bag) · 까만(black)', act: '✌️ 손가락 셋을 펴요',
    vocab: [{ en: 'sheep', ko: '양', pic: '🐑' }, { en: 'three', ko: '셋', pic: '3️⃣' }, { en: 'bag', ko: '가방', pic: '👜' }],
    lines: [
      { text: 'Baa, baa, black sheep, have you an-y wool?', notes: 'C4 C4 G4 G4 A4:.5 A4:.5 A4:.5 A4:.5 G4:2' },
      { text: 'Yes sir, yes sir, three bags full!', notes: TWINKLE_B },
      { text: 'One for the mas-ter, one for the dame,', notes: 'G4 G4:.5 G4:.5 F4 F4 E4 E4:.5 E4:.5 D4:2' },
      { text: 'One for the lit-tle boy who lives down the lane.', notes: 'G4 G4:.5 G4:.5 F4 F4:.5 F4:.5 E4 E4:.5 E4:.5 D4:.5 D4:1.5' },
    ],
  },
  {
    id: 'nr-bridge', title: 'London Bridge', ko: '런던 다리', pic: '🌉', bpm: 112,
    learn: '반대말 · 위로(up) · 아래로(down) · 쌓기(build)', act: '🙌 두 팔로 다리를 만들어요',
    vocab: [{ en: 'bridge', ko: '다리', pic: '🌉' }, { en: 'down', ko: '아래로', pic: '⬇️' }, { en: 'up', ko: '위로', pic: '⬆️' }],
    lines: [
      { text: 'Lon-don Bridge is fall-ing down,', notes: 'G4:1.5 A4:.5 G4 F4 E4 F4 G4:2' },
      { text: 'Fall-ing down, fall-ing down.', notes: 'D4 E4 F4:2 E4 F4 G4:2' },
      { text: 'Lon-don Bridge is fall-ing down,', notes: 'G4:1.5 A4:.5 G4 F4 E4 F4 G4:2' },
      { text: 'My fair la-dy!', notes: 'D4:2 G4:2 E4 C4:3' },
      { text: 'Build it up with blocks and bricks,', notes: 'G4:1.5 A4:.5 G4 F4 E4 F4 G4:2' },
      { text: 'Blocks and bricks, blocks and bricks.', notes: 'D4 E4 F4:2 E4 F4 G4:2' },
      { text: 'Build it up with blocks and bricks,', notes: 'G4:1.5 A4:.5 G4 F4 E4 F4 G4:2' },
      { text: 'My fair la-dy!', notes: 'D4:2 G4:2 E4 C4:3' },
    ],
  },
  {
    id: 'nr-sleeping', title: 'Are You Sleeping?', ko: '아직 자니?', pic: '🔔', bpm: 100,
    learn: '아침 · 자다(sleep) · 종(bell) · 아침(morning)', act: '😴 자는 척하다가 🔔 종소리에 짠 일어나요',
    vocab: [{ en: 'sleep', ko: '자다', pic: '😴' }, { en: 'bell', ko: '종', pic: '🔔' }, { en: 'morning', ko: '아침', pic: '🌅' }],
    lines: [
      { text: 'Are you sleep-ing, are you sleep-ing,', notes: 'C4 D4 E4 C4 C4 D4 E4 C4' },
      { text: 'Broth-er John, Broth-er John?', notes: 'E4 F4 G4:2 E4 F4 G4:2' },
      { text: 'Morn-ing bells are ring-ing, morn-ing bells are ring-ing,', notes: 'G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 G4:.5 A4:.5 G4:.5 F4:.5 E4 C4' },
      { text: 'Ding, dang, dong! Ding, dang, dong!', notes: 'C4 G3 C4:2 C4 G3 C4:2' },
    ],
  },
  {
    id: 'nr-oldman', title: 'This Old Man', ko: '할아버지 하나 둘 셋', pic: '👴', bpm: 112,
    learn: '하나부터 다섯까지 세기 · one · two · three · four · five', act: '🖐️ 손가락을 하나씩 펴요',
    vocab: OLD_MAN.map(([n], i) => ({ en: n, ko: ['하나', '둘', '셋', '넷', '다섯'][i], pic: ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'][i] })),
    lines: OLD_MAN.flatMap(manVerse),
  },
  {
    id: 'nr-rain', title: 'Rain, Rain, Go Away', ko: '비야 비야 저리 가', pic: '☔', bpm: 100,
    learn: '날씨 · 비(rain) · 놀다(play) · 날(day)', act: '☔ 손가락으로 톡톡 비를 내려요',
    vocab: [{ en: 'rain', ko: '비', pic: '☔' }, { en: 'sun', ko: '해', pic: '☀️' }, { en: 'play', ko: '놀다', pic: '⚽' }],
    lines: [
      { text: 'Rain, rain, go a-way,', notes: 'G4 E4 G4 G4 E4' },
      { text: 'Come a-gain an-oth-er day.', notes: 'G4 G4 E4 E4 A4 G4 E4' },
      { text: 'All the chil-dren want to play,', notes: 'G4 G4 E4 E4 A4 G4 E4' },
      { text: 'Rain, rain, go a-way!', notes: 'G4 E4 G4 G4 E4:2' },
    ],
  },
]
export const rhymeById = (id: string) => RHYMES.find((r) => r.id === id)

/* ---------- 가사·음표 풀기 ---------- */
const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
/** 「C4」 → 진동수 (A4 = 440) */
export function freq(n: string) {
  const m = /^([A-G])(#|b)?(\d)$/.exec(n)
  if (!m) return 0
  const s = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12
  return Math.round(440 * Math.pow(2, (s - 69) / 12) * 100) / 100
}
export type Note = { f: number; beats: number }
export const parseNotes = (s: string): Note[] =>
  s.trim().split(/\s+/).map((t) => { const [n, b] = t.split(':'); return { f: freq(n), beats: b ? Number(b) : 1 } })
/** 가사 → 낱말마다 소리마디 (["Twin","kle,"] …) */
export const syllables = (text: string): string[][] => text.trim().split(/\s+/).map((w) => w.split('-'))
export const syllableCount = (text: string) => syllables(text).reduce((a, w) => a + w.length, 0)
/** 읽을 문장 (소리마디 표시 「-」 뺌) */
export const spokenOf = (l: RhymeLine) => l.speak ?? l.text.replace(/(\w)-(\w)/g, '$1$2').replace(/(\w)-(\w)/g, '$1$2')
/** 가락 길이(ms) */
export const lineMs = (l: RhymeLine, bpm: number) => parseNotes(l.notes).reduce((a, n) => a + n.beats, 0) * (60000 / bpm)

/** 고급 목소리로 미리 만들 문장 (scripts/collect-lines.mjs) */
export function rhymeLines(): { text: string; lang: string }[] {
  const out: { text: string; lang: string }[] = []
  for (const r of RHYMES) {
    out.push({ text: r.title, lang: 'en-US' }, { text: r.ko, lang: 'ko-KR' })
    for (const l of r.lines) out.push({ text: spokenOf(l), lang: 'en-US' })
    for (const v of r.vocab) out.push({ text: v.en[0].toUpperCase() + v.en.slice(1) + '!', lang: 'en-US' }, { text: v.ko + '!', lang: 'ko-KR' })
    if (r.act) out.push({ text: r.act, lang: 'ko-KR' })
  }
  return out
}
