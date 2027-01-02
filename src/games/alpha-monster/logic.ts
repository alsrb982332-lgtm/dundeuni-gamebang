/* 알파벳 몬스터 규칙 (화면과 분리된 순수 함수 — Vitest 로 시험)
   기준: 추가 개발 앱/08_알파벳몬스터_개발계획서.md (2026-12-03 새로 만듦)
   - 그림은 이모지, 말은 모두 영어 (부모 설정에서 녹음 가능 — 이름표 am_*)
   - 오답: 다른 글자 + 첫소리도 다른 단어 (C/K/Q, C/S, G/J, 짧은 모음 A/E/I, M/N 은 서로 안 섞음)
   10차 (2026-12-06): 낱말을 크게 늘림 (동물·과일·음식·탈것·옷·몸·생활 물건 …), 몬스터 말을 여러 가지 문장으로,
   「같이 놀기」(생활 대화) 장면 추가 — 동물 친구 밥 주기, 목마를 때, 날씨와 옷, 씻기·자기, 누구랑 놀까, 기분, 색깔 … */

export type Cat = 'animal' | 'fruit' | 'food' | 'drink' | 'vehicle' | 'thing' | 'nature' | 'clothes' | 'body' | 'people' | 'face' | 'color'
/** w: 카드에 쓰는 낱말 · e: 그림 · l: 첫 글자 · n: 'pl' 여럿(Grapes) / 'mass' 셀 수 없음(Milk) · ph: false = 첫소리가 글자 소리와 달라 소리 놀이에서 뺌 · snd: 동물·탈것 소리 */
export type Word = { w: string; e: string; l: string; c: Cat; n?: 'pl' | 'mass'; ph?: false; snd?: string; food?: boolean }

type Def = [string, string, Partial<Omit<Word, 'w' | 'e' | 'l' | 'c'>>?]
const D = (c: Cat, list: Def[]): Word[] => list.map(([w, e, o]) => ({ w, e, l: w[0].toUpperCase(), c, ...(o ?? {}), ...(c === 'fruit' || c === 'food' ? { food: true } : {}) }))
const PL = { n: 'pl' } as const
const MASS = { n: 'mass' } as const
const NOPH = { ph: false } as const

export const ITEMS: Word[] = [
  ...D('animal', [
    ['Ant', '🐜'], ['Alligator', '🐊', { snd: 'Snap, snap!' }], ['Bear', '🐻', { snd: 'Grr!' }], ['Bee', '🐝', { snd: 'Buzz, buzz!' }], ['Bird', '🐦', { snd: 'Tweet, tweet!' }],
    ['Cat', '🐱', { snd: 'Meow!' }], ['Cow', '🐮', { snd: 'Moo!' }], ['Dog', '🐶', { snd: 'Woof, woof!' }], ['Duck', '🦆', { snd: 'Quack, quack!' }], ['Dinosaur', '🦕'],
    ['Dolphin', '🐬'], ['Elephant', '🐘'], ['Fish', '🐟', { snd: 'Blub, blub!' }], ['Fox', '🦊'], ['Frog', '🐸', { snd: 'Ribbit!' }], ['Goat', '🐐'], ['Horse', '🐴', { snd: 'Neigh!' }],
    ['Hippo', '🦛'], ['Iguana', '🦎'], ['Insect', '🐛'], ['Koala', '🐨'], ['Kangaroo', '🦘'], ['Lion', '🦁', { snd: 'Roar!' }], ['Ladybug', '🐞'],
    ['Monkey', '🐵', { snd: 'Ooh, ooh, ah, ah!' }], ['Mouse', '🐭', { snd: 'Squeak, squeak!' }], ['Octopus', '🐙'], ['Ox', '🐂'], ['Pig', '🐷', { snd: 'Oink, oink!' }],
    ['Panda', '🐼'], ['Penguin', '🐧'], ['Rabbit', '🐰'], ['Snake', '🐍', { snd: 'Hiss!' }], ['Squirrel', '🐿️'], ['Tiger', '🐯'], ['Turtle', '🐢'],
    ['Whale', '🐳'], ['Wolf', '🐺', { snd: 'Awoo!' }], ['Zebra', '🦓'],
    ['Owl', '🦉', { ...NOPH, snd: 'Hoot, hoot!' }], ['Chicken', '🐔', { ...NOPH, snd: 'Cluck, cluck!' }], ['Sheep', '🐑', { ...NOPH, snd: 'Baa!' }], ['Giraffe', '🦒', NOPH], ['Unicorn', '🦄', NOPH],
  ]),
  ...D('fruit', [
    ['Apple', '🍎'], ['Avocado', '🥑'], ['Banana', '🍌'], ['Coconut', '🥥'], ['Grapes', '🍇', PL], ['Kiwi', '🥝'], ['Lemon', '🍋'], ['Melon', '🍈'], ['Mango', '🥭'],
    ['Orange', '🍊'], ['Pear', '🍐'], ['Peach', '🍑'], ['Pineapple', '🍍'], ['Strawberry', '🍓'], ['Tomato', '🍅'], ['Watermelon', '🍉'], ['Cherry', '🍒', NOPH],
  ]),
  ...D('food', [
    ['Bread', '🍞', MASS], ['Broccoli', '🥦', MASS], ['Cake', '🍰', MASS], ['Carrot', '🥕'], ['Cookie', '🍪'], ['Corn', '🌽', MASS], ['Donut', '🍩'], ['Egg', '🥚'],
    ['Fries', '🍟', PL], ['Hamburger', '🍔'], ['Hot dog', '🌭'], ['Honey', '🍯', MASS], ['Lollipop', '🍭'], ['Mushroom', '🍄'], ['Noodles', '🍜', PL], ['Nut', '🥜'],
    ['Pizza', '🍕', MASS], ['Popcorn', '🍿', MASS], ['Rice', '🍚', MASS], ['Sandwich', '🥪'], ['Taco', '🌮'], ['Cheese', '🧀', { ...MASS, ...NOPH }], ['Ice cream', '🍦', { ...MASS, ...NOPH }],
  ]),
  ...D('drink', [['Milk', '🥛', MASS], ['Juice', '🧃', MASS], ['Water', '💧', MASS]]),
  ...D('vehicle', [
    ['Bus', '🚌', { snd: 'Beep, beep!' }], ['Bike', '🚲', { snd: 'Ring, ring!' }], ['Boat', '⛵', { snd: 'Splish, splash!' }], ['Car', '🚗', { snd: 'Vroom, vroom!' }],
    ['Fire truck', '🚒', { snd: 'Wee-oo, wee-oo!' }], ['Jet', '🛩️'], ['Rocket', '🚀', { snd: 'Three, two, one, blast off!' }], ['Train', '🚂', { snd: 'Choo, choo!' }],
    ['Van', '🚐'], ['Taxi', '🚕', { snd: 'Honk, honk!' }], ['Helicopter', '🚁', { snd: 'Whirr, whirr!' }], ['Airplane', '✈️', { ...NOPH, snd: 'Zoom!' }],
  ]),
  ...D('thing', [
    ['Ball', '⚽'], ['Balloon', '🎈'], ['Book', '📚'], ['Bed', '🛏️'], ['Bathtub', '🛁'], ['Crayons', '🖍️', PL], ['Drum', '🥁'], ['Gift', '🎁'], ['Guitar', '🎸'],
    ['Key', '🔑'], ['Kite', '🪁'], ['Robot', '🤖'], ['Soap', '🧼', MASS], ['Spoon', '🥄'], ['Teddy bear', '🧸'], ['Sponge', '🧽'], ['Violin', '🎻'], ['Watch', '⌚'],
    ['Yo-yo', '🪀'], ['Yarn', '🧶', MASS], ['Queen', '👸'],
  ]),
  ...D('nature', [['Moon', '🌙'], ['Sun', '☀️'], ['Star', '⭐'], ['Rainbow', '🌈'], ['Tree', '🌳'], ['Volcano', '🌋'], ['Leaf', '🍃'], ['Flower', '🌸'], ['Bamboo', '🎋', MASS], ['Grass', '🌿', MASS], ['Bone', '🦴']]),
  ...D('clothes', [
    ['Hat', '🎩'], ['Cap', '🧢'], ['Jacket', '🧥'], ['Socks', '🧦', PL], ['Scarf', '🧣'], ['Gloves', '🧤', PL], ['Boots', '🥾', PL], ['Dress', '👗'],
    ['Umbrella', '☂️'], ['Sunglasses', '🕶️', { ...PL, ...NOPH }],
  ]),
  ...D('body', [['Nose', '👃'], ['Mouth', '👄'], ['Hand', '✋'], ['Foot', '🦶'], ['Leg', '🦵'], ['Tooth', '🦷'], ['Eyes', '👀', { ...PL, ...NOPH }], ['Ear', '👂', NOPH]]),
  ...D('people', [['Mom', '👩', NOPH], ['Dad', '👨', NOPH], ['Brother', '👦', NOPH], ['Sister', '👧', NOPH], ['Grandma', '👵', NOPH], ['Grandpa', '👴', NOPH], ['Baby', '👶', NOPH], ['Friend', '🧒', NOPH]]),
  ...D('face', [['Happy', '😊', NOPH], ['Sad', '😢', NOPH], ['Sleepy', '😴', NOPH], ['Angry', '😠', NOPH], ['Excited', '🤩', NOPH], ['Silly', '🤪', NOPH], ['Scared', '😨', NOPH]]),
  ...D('color', [['Red', '🔴', NOPH], ['Orange', '🟠', NOPH], ['Yellow', '🟡', NOPH], ['Green', '🟢', NOPH], ['Blue', '🔵', NOPH], ['Purple', '🟣', NOPH]]),
]

export const id = (w: Word) => (w.c === 'color' ? 'c' : '') + w.w.toLowerCase().replace(/[^a-z]/g, '')
const BY = new Map(ITEMS.map((w) => [id(w), w]))
export const item = (k: string) => {
  const w = BY.get(k)
  if (!w) throw new Error('없는 낱말: ' + k)
  return w
}

/** 소리 놀이(밥 주기·찾아 주기)에 쓰는 낱말: 첫소리가 글자 소리와 같은 것만 */
const PHONICS: Cat[] = ['animal', 'fruit', 'food', 'drink', 'vehicle', 'thing', 'nature', 'clothes', 'body']
export const WORDS = ITEMS.filter((w) => PHONICS.includes(w.c) && w.ph !== false)
/** 몬스터가 먹는 것: 과일 + 음식 */
export const FOODS = WORDS.filter((w) => w.food)

/** 첫소리 (기계 목소리가 읽기 좋게 적은 것 — 부모가 진짜 소리로 녹음하면 더 좋음) */
export const SOUND: Record<string, string> = {
  A: 'aah', B: 'buh', C: 'kuh', D: 'duh', E: 'eh', F: 'fff', G: 'guh', H: 'huh', I: 'ih', J: 'juh', K: 'kuh', L: 'lll', M: 'mmm',
  N: 'nnn', O: 'aw', P: 'puh', Q: 'kwuh', R: 'rrr', S: 'sss', T: 'tuh', U: 'uh', V: 'vvv', W: 'wuh', X: 'ks', Y: 'yuh', Z: 'zzz',
}

/** 서로 헷갈리는 소리 묶음 — 오답으로 같이 내지 않음 */
const CONFUSE = [['C', 'K', 'Q'], ['C', 'S'], ['G', 'J'], ['A', 'E', 'I'], ['M', 'N']]
export const confusable = (a: string, b: string) => a === b || CONFUSE.some((g) => g.includes(a) && g.includes(b))

/* ---------- 영어 문장 다듬기 ---------- */
const NAMES = ['Mom', 'Dad', 'Grandma', 'Grandpa']
/** 문장 안에서 쓰는 낱말 (소문자, 사람 부르는 말은 그대로) */
export const noun = (w: Word) => (NAMES.includes(w.w) ? w.w : w.w.toLowerCase())
export const an = (w: Word) => (w.n ? 'some' : /^[aeio]/i.test(w.w) || /^u(?!ni)/i.test(w.w) ? 'an' : 'a')
const up = (s: string) => s[0].toUpperCase() + s.slice(1)
/** that's an apple · that's milk · those are grapes */
export const thatIs = (w: Word) => (w.n === 'pl' ? `those are ${noun(w)}` : w.n === 'mass' ? `that's ${noun(w)}` : `that's ${an(w)} ${noun(w)}`)
const isAre = (w: Word) => (w.n === 'pl' ? 'are' : 'is')
const sound = (w: Word) => SOUND[w.l]
const phon = (w: Word) => `${w.w}! ${sound(w)}, ${sound(w)}, ${noun(w)}!`

/* ---------- 「같이 놀기」 장면 ---------- */
/** pick: 맞는 그림 하나 고르기 · open: 아무거나 골라도 됨 (몬스터가 그 고른 것으로 대답) */
export type Scene = {
  id: string
  kind: 'pick' | 'open'
  ask: string // 문장 이름표
  target?: string // pick: 정답 낱말 id
  pool: string[] // 보기 후보 (pick 은 정답 빼고 오답 후보)
  guest?: string // 몬스터 옆에 나오는 그림
  reply: string | Record<string, string> // 맞혔을 때(pick) · 골랐을 때(open) 이름표
  mood?: Record<string, 'clap' | 'chew' | 'tilt' | 'full'>
}

/* 동물 친구 밥 주기: [동물, 먹이, 대답] */
const PAIRS: [string, string, string][] = [
  ['rabbit', 'carrot', 'Yes! Rabbits love carrots! Crunch, crunch!'],
  ['monkey', 'banana', 'Yes! Monkeys love bananas! Yum, yum!'],
  ['bear', 'honey', 'Yes! Bears love honey! Sweet, sweet honey!'],
  ['dog', 'bone', 'Yes! Dogs love bones! Woof, woof!'],
  ['cat', 'fish', 'Yes! Cats love fish! Meow!'],
  ['mouse', 'cheese', 'Yes! Mice love cheese! Squeak, squeak!'],
  ['panda', 'bamboo', 'Yes! Pandas love bamboo! Munch, munch!'],
  ['cow', 'grass', 'Yes! Cows love grass! Moo!'],
  ['bee', 'flower', 'Yes! Bees love flowers! Buzz, buzz!'],
  ['chicken', 'corn', 'Yes! Chickens love corn! Cluck, cluck!'],
  ['koala', 'leaf', 'Yes! Koalas love leaves! Munch, munch!'],
  ['squirrel', 'nut', 'Yes! Squirrels love nuts! Crunch, crunch!'],
]
/* 날씨와 옷: [옷, 그림, 묻기, 대답] */
const WEAR: [string, string, string, string][] = [
  ['scarf', '❄️', "Brr! It's cold outside! Where is my scarf?", "Thank you! Now I'm warm and cozy!"],
  ['gloves', '⛄', 'My hands are cold! Where are my gloves?', 'Thank you! Now my hands are warm!'],
  ['jacket', '🍂', "It's windy today! Where is my jacket?", "Thank you! Zip it up! Let's go!"],
  ['umbrella', '🌧️', "Oh no, it's raining! Where is my umbrella?", "Thank you! Now I'm nice and dry!"],
  ['sunglasses', '🌞', "It's so sunny! Where are my sunglasses?", "Cool! Thank you!"],
  ['boots', '💦', "Let's jump in the puddles! Where are my boots?", 'Splash, splash! Thank you!'],
  ['socks', '🦶', 'My feet are cold! Where are my socks?', 'Thank you! Warm, warm feet!'],
]
/* 하루 생활: [물건, 그림, 묻기, 대답] — 그림은 오래된 태블릿에서도 나오는 이모지만 (칫솔 🪥 · 비눗방울 🫧 은 빈 네모로 나와서 뺌) */
const DAY: [string, string, string, string][] = [
  ['soap', '🙌', "Let's wash our hands! Where is the soap?", 'Scrub, scrub, scrub! Now our hands are clean!'],
  ['sponge', '🛀', "I'm all dirty! Where is the sponge?", 'Scrub, scrub! Now I am squeaky clean!'],
  ['bed', '🌙', "Yawn! I'm sleepy. Where is my bed?", 'Good night! Sweet dreams!'],
  ['bathtub', '🐤', "It's bath time! Where is the bathtub?", 'Splash, splash! Bath time is fun!'],
  ['book', '📖', "Let's read a story! Where is the book?", 'Yay! I love stories!'],
  ['teddybear', '🤗', 'I want to hug my teddy bear. Where is it?', 'Thank you! Big hug!'],
  ['crayons', '🎨', 'I want to draw a picture! Where are my crayons?', "Let's draw a rainbow together!"],
  ['spoon', '🍲', 'Lunch time! Where is my spoon?', "Thank you! Let's eat!"],
  ['ball', '🏞️', "Let's play outside! Where is the ball?", "Kick, kick! Let's play!"],
]
const SKY: [string, string, string][] = [
  ['sun', 'Good morning! Where is the sun?', 'Good morning, sun! Hello!'],
  ['moon', "It's night time. Where is the moon?", 'Good night, moon!'],
  ['star', 'Look up! Where is the little star?', 'Yes! The star is shining!'],
  ['rainbow', 'Look up! Where is the rainbow?', 'Wow! So many colors!'],
  ['tree', 'Where is the big tree?', 'Yes! What a big tree!'],
]
const BODY: Record<string, string> = {
  nose: 'Sniff, sniff! I can smell cookies!', eyes: 'Blink, blink! I can see you!', ear: 'I can hear you!', mouth: 'Open wide! Ahh!',
  hand: 'High five!', foot: 'Stomp, stomp!', leg: 'Kick, kick!', tooth: 'Brush your teeth every day!',
}
const FEEL: Record<string, [string, 'clap' | 'tilt' | 'full']> = {
  happy: ["You feel happy! I'm happy too!", 'clap'], sad: ["Oh, you feel sad. Let's have a big hug!", 'tilt'],
  sleepy: ["You feel sleepy. Let's take a little nap!", 'tilt'], angry: ["You feel angry. Let's take a deep breath. In, and out.", 'tilt'],
  excited: ["You feel excited! Yay! Let's jump!", 'full'], silly: ['You feel silly! Ha, ha, ha!', 'full'], scared: ["You feel scared? Don't worry. I'm here with you.", 'tilt'],
}
const WHO: Record<string, string> = {
  mom: "Let's play with Mom! Yay!", dad: "Let's play with Dad! Yay!", brother: "Let's play with your brother! Yay!", sister: "Let's play with your sister! Yay!",
  grandma: "Let's play with Grandma! Yay!", grandpa: "Let's play with Grandpa! Yay!", baby: "Let's play with the baby! Peekaboo!", friend: "Let's play with your friend! Yay!",
}
const ofCat = (c: Cat) => ITEMS.filter((w) => w.c === c).map(id)
const withSnd = (c: Cat) => ITEMS.filter((w) => w.c === c && w.snd).map(id)
/* 「누가 이렇게 말할까?」 — 소리가 서로 다른 동물만 */
const FRIENDS = ['dog', 'cat', 'duck', 'cow', 'pig', 'horse', 'monkey', 'frog', 'bee', 'bird', 'owl', 'sheep', 'lion', 'mouse', 'bear', 'panda', 'koala', 'penguin', 'rabbit', 'turtle', 'elephant']
const HI = ['panda', 'koala', 'penguin', 'giraffe', 'elephant', 'zebra', 'turtle', 'dolphin', 'unicorn', 'kangaroo', 'owl', 'fox']
const LUNCH = ['pizza', 'sandwich', 'noodles', 'rice', 'hamburger', 'taco', 'hotdog', 'egg', 'broccoli', 'corn']
const SNACK = ['apple', 'banana', 'strawberry', 'grapes', 'watermelon', 'peach', 'cookie', 'popcorn', 'icecream', 'cheese']
const QUIZ = ['cat', 'cow', 'dog', 'duck', 'frog', 'horse', 'monkey', 'mouse', 'pig', 'snake', 'bee', 'bird', 'owl', 'chicken', 'sheep', 'lion', 'wolf']

export function scenes(): Scene[] {
  const out: Scene[] = []
  const foods = PAIRS.map((p) => p[1])
  for (const [a, f] of PAIRS) out.push({ id: 'ta_' + a, kind: 'pick', ask: 'am_ta_' + a, target: f, pool: foods.filter((x) => x !== f), guest: item(a).e, reply: 'am_tay_' + a, mood: { [f]: 'chew' } })
  const drinks = ofCat('drink')
  for (const d of drinks) out.push({ id: 'td_' + d, kind: 'pick', ask: 'am_td_' + d, target: d, pool: [...drinks.filter((x) => x !== d), 'apple', 'cookie', 'bread', 'pizza', 'egg'], reply: 'am_tdy', mood: { [d]: 'chew' } })
  const clothes = ofCat('clothes')
  for (const [c, g] of WEAR) out.push({ id: 'tw_' + c, kind: 'pick', ask: 'am_tw_' + c, target: c, pool: clothes.filter((x) => x !== c), guest: g, reply: 'am_twy_' + c })
  const things = DAY.map((d) => d[0])
  for (const [t, g] of DAY) out.push({ id: 'tv_' + t, kind: 'pick', ask: 'am_tv_' + t, target: t, pool: things.filter((x) => x !== t), guest: g, reply: 'am_tvy_' + t })
  const sky = ofCat('nature').filter((x) => ['sun', 'moon', 'star', 'rainbow', 'tree', 'flower', 'leaf', 'volcano'].includes(x))
  for (const [s] of SKY) out.push({ id: 'ts_' + s, kind: 'pick', ask: 'am_ts_' + s, target: s, pool: sky.filter((x) => x !== s), reply: 'am_tsy_' + s })
  for (const b of Object.keys(BODY)) out.push({ id: 'tb_' + b, kind: 'pick', ask: 'am_tb_' + b, target: b, pool: Object.keys(BODY).filter((x) => x !== b), reply: 'am_tby_' + b })
  for (const q of QUIZ) out.push({ id: 'tq_' + q, kind: 'pick', ask: 'am_tq_' + q, target: q, pool: QUIZ.filter((x) => x !== q), reply: 'am_tqy_' + q })
  out.push({ id: 'to_play', kind: 'open', ask: 'am_to_play', pool: FRIENDS, reply: Object.fromEntries(FRIENDS.map((f) => [f, 'am_tp_' + f])) })
  out.push({ id: 'to_hi', kind: 'open', ask: 'am_to_hi', pool: HI, reply: Object.fromEntries(HI.map((f) => [f, 'am_thi_' + f])) })
  out.push({ id: 'to_who', kind: 'open', ask: 'am_to_who', pool: Object.keys(WHO), reply: Object.fromEntries(Object.keys(WHO).map((f) => [f, 'am_tpp_' + f])) })
  const rides = withSnd('vehicle')
  out.push({ id: 'to_ride', kind: 'open', ask: 'am_to_ride', pool: rides, reply: Object.fromEntries(rides.map((f) => [f, 'am_tr_' + f])) })
  const faces = ofCat('face')
  out.push({ id: 'to_feel', kind: 'open', ask: 'am_to_feel', pool: faces, reply: Object.fromEntries(faces.map((f) => [f, 'am_tf_' + f])), mood: Object.fromEntries(faces.map((f) => [f, FEEL[f][1]])) })
  const colors = ofCat('color')
  out.push({ id: 'to_color', kind: 'open', ask: 'am_to_color', pool: colors, reply: Object.fromEntries(colors.map((f) => [f, 'am_tc_' + f])) })
  out.push({ id: 'to_lunch', kind: 'open', ask: 'am_to_lunch', pool: LUNCH, reply: Object.fromEntries(LUNCH.map((f) => [f, 'am_tl_' + f])), mood: Object.fromEntries(LUNCH.map((f) => [f, 'chew'])) })
  out.push({ id: 'to_snack', kind: 'open', ask: 'am_to_snack', pool: SNACK, reply: Object.fromEntries(SNACK.map((f) => [f, 'am_tk_' + f])), mood: Object.fromEntries(SNACK.map((f) => [f, 'chew'])) })
  return out
}
/** 장면 묶음 (같은 묶음이 바로 이어 나오지 않게) */
export const sceneGroup = (s: Scene) => s.id.split('_')[0] === 'to' ? s.id : s.id.split('_')[0]

/* ---------- 문장 (영어) — 이름표마다 하나, 부모가 이름표로 녹음 ---------- */
/** 여러 가지로 말하는 문장 묶음: 이름표 = 앞부분 + 번호 */
export const VARIANTS = {
  hungry: ["I'm hungry!", 'Rumble, rumble! My tummy is empty!', "I'm so hungry! Can you feed me?"],
  thanks: ['Thank you!', 'Mmm, delicious!', 'Wow, so yummy!', 'Thank you so much!', 'Num, num, num!', 'That was good!'],
  good: ['Good job!', 'Great!', 'You did it!', 'Wonderful!', 'Excellent!', 'Super!', 'Well done!'],
  tryAgain: ['Try another one!', 'Hmm, not that one. Try again!', 'Almost! Try again!'],
  poke: ['Hi there!', 'Hee, hee! That tickles!', "Let's play together!", 'How are you today?', 'Nice to see you!'],
  done: ["I'm full! Thank you!", 'You found them all! Great job!', 'That was so much fun! Thank you for playing with me!'],
} as const
export const vkey = (g: keyof typeof VARIANTS, i: number) => `am_${g}${i ? '_' + i : ''}`
export const vcount = (g: keyof typeof VARIANTS) => VARIANTS[g].length

/** 밥 주기 묻기: 글자로 3가지, 낱말로 2가지 */
export const FEED_LETTER = 3
export const FEED_WORD = 2
export const feedKey = (w: Word, kind: 'l' | 'w', v: number) => (kind === 'l' ? (v ? `am_feed${v}_${w.l}` : `am_feed_${w.l}`) : `am_want${v}_${id(w)}`)
/** 찾아 주기 1단계 묻기 2가지, 3단계 2가지 */
export const FIND1 = 2
export const FIND3 = 2
export const find1Key = (w: Word, v: number) => (v ? `am_f1b_${id(w)}` : `am_f1_${id(w)}`)
export const find3Key = (l: string, v: number) => (v ? `am_f3b_${l}` : `am_f3_${l}`)

export function lines(): Record<string, string> {
  const out: Record<string, string> = {}
  for (const g of Object.keys(VARIANTS) as (keyof typeof VARIANTS)[]) VARIANTS[g].forEach((t, i) => { out[vkey(g, i)] = t })
  for (const l of [...new Set(FOODS.map((f) => f.l))]) {
    out[feedKey(FOODS.find((f) => f.l === l)!, 'l', 0)] = `Feed me something that starts with ${l}!`
    out[`am_feed1_${l}`] = `I'm hungry! Can I have something that starts with ${l}?`
    out[`am_feed2_${l}`] = `Yum, yum! I want to eat something with ${l}!`
  }
  for (const l of [...new Set(WORDS.map((f) => f.l))]) {
    out[find3Key(l, 0)] = `Find something that starts with ${SOUND[l]}!`
    out[find3Key(l, 1)] = `Which one starts with ${SOUND[l]}, ${SOUND[l]}?`
  }
  for (const w of WORDS) {
    const k = id(w)
    out['am_one_' + k] = up(noun(w)) + '!' /* 33번: 쉬운 단계는 낱말 하나만 */
    if (w.food) {
      out[`am_want0_${k}`] = `I want ${an(w)} ${noun(w)}, please!`
      out[`am_want1_${k}`] = `Can I have ${an(w)} ${noun(w)}?`
      out['am_yum_' + k] = phon(w)
      out['am_yuck_' + k] = `Oops! ${up(thatIs(w))}.`
    }
    out['am_f1_' + k] = `Let's find the ${noun(w)}!`
    out['am_f1b_' + k] = `Where ${isAre(w)} the ${noun(w)}?`
    out['am_f2_' + k] = `Find ${sound(w)}, ${sound(w)}, ${noun(w)}.`
    out['am_yes_' + k] = `Yes! ${phon(w)}`
  }
  /* 틀렸을 때 (찾아 주기·같이 놀기 공통) */
  for (const w of ITEMS.filter((x) => !['people', 'face', 'color'].includes(x.c))) out['am_no_' + id(w)] = `Hmm, ${thatIs(w)}. Try again!`

  /* 같이 놀기 */
  for (const [a, , y] of PAIRS) { out['am_ta_' + a] = `The ${a} is hungry. What does the ${a} eat?`; out['am_tay_' + a] = y }
  for (const d of ofCat('drink')) out['am_td_' + d] = `I'm thirsty! Can I have some ${d}, please?`
  out.am_tdy = 'Gulp, gulp! Ahh! Thank you!'
  for (const [c, , q, y] of WEAR) { out['am_tw_' + c] = q; out['am_twy_' + c] = y }
  for (const [t, , q, y] of DAY) { out['am_tv_' + t] = q; out['am_tvy_' + t] = y }
  for (const [s, q, y] of SKY) { out['am_ts_' + s] = q; out['am_tsy_' + s] = y }
  for (const [b, y] of Object.entries(BODY)) { const w = item(b); out['am_tb_' + b] = `Where ${isAre(w)} the ${noun(w)}?`; out['am_tby_' + b] = `Yes! ${up(noun(w))}! ${y}` }
  for (const q of QUIZ) { const w = item(q); const s = w.snd!.replace(/!$/, ''); out['am_tq_' + q] = `Who says "${s}"?`; out['am_tqy_' + q] = `Yes! The ${noun(w)} says "${s}!"` }
  out.am_to_play = 'Which friend do you want to play with?'
  for (const w of FRIENDS.map(item)) out['am_tp_' + id(w)] = `Let's play with the ${noun(w)}! ${w.snd ?? 'Yay!'}`
  out.am_to_hi = 'Let\'s say hello! Who do you want to say hello to?'
  for (const w of HI.map(item)) out['am_thi_' + id(w)] = `Hello, ${w.w}! Nice to meet you!`
  out.am_to_who = 'Who do you want to play with today?'
  for (const [k, t] of Object.entries(WHO)) out['am_tpp_' + k] = t
  out.am_to_ride = "Let's go to the park! What shall we ride?"
  for (const w of ITEMS.filter((x) => x.c === 'vehicle' && x.snd)) out['am_tr_' + id(w)] = `The ${noun(w)}! ${w.snd} Let's go!`
  out.am_to_feel = 'How do you feel today?'
  for (const [k, [t]] of Object.entries(FEEL)) out['am_tf_' + k] = t
  out.am_to_color = "What's your favorite color?"
  for (const w of ITEMS.filter((x) => x.c === 'color')) out['am_tc_' + id(w)] = `${w.w}! I like ${noun(w)} too!`
  out.am_to_lunch = 'What do you want to eat for lunch?'
  out.am_to_snack = "It's snack time! What do you want?"
  for (const w of LUNCH.map(item)) out['am_tl_' + id(w)] = `${up(noun(w))}? Good idea! Let's eat ${an(w)} ${noun(w)} together!`
  for (const w of SNACK.map(item)) out['am_tk_' + id(w)] = `${up(noun(w))}! Yummy! Let's share!`
  return out
}

/* ---------- 문제 만들기 ---------- */
const shuffle = <T,>(a: T[], rnd: () => number) => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}
export const pickOne = <T,>(a: readonly T[], rnd: () => number = Math.random) => a[Math.floor(rnd() * a.length)]

export type Round = { target: Word; options: Word[] }

/** 문제 하나: 정답 1 + 오답 n-1 (다른 글자 + 헷갈리지 않는 소리, 오답끼리도 다른 글자), 자리는 섞음
    recent: 최근에 낸 글자 (되도록 피함) */
export function makeRound(pool: Word[], recent: string[] = [], rnd: () => number = Math.random, n = 4): Round {
  const letters = [...new Set(pool.map((w) => w.l))]
  const fresh = letters.filter((l) => !recent.includes(l))
  const letter = shuffle(fresh.length ? fresh : letters, rnd)[0]
  const target = shuffle(pool.filter((w) => w.l === letter), rnd)[0]
  const wrong: Word[] = []
  for (const w of shuffle(pool, rnd)) {
    if (wrong.length >= n - 1) break
    if (confusable(w.l, letter) || wrong.some((x) => x.l === w.l || confusable(x.l, w.l))) continue
    wrong.push(w)
  }
  return { target, options: shuffle([target, ...wrong], rnd) }
}

/** 같이 놀기 한 장면의 보기 4개 (pick: 정답 + 오답 3 / open: 아무거나 4) */
export function sceneOptions(s: Scene, rnd: () => number = Math.random, n = 4): Word[] {
  if (s.kind === 'open') return shuffle(s.pool, rnd).slice(0, n).map(item)
  return shuffle([s.target!, ...shuffle(s.pool, rnd).slice(0, n - 1)], rnd).map(item)
}
/** 같이 놀기 장면 고르기: 최근 묶음은 피함 */
export function nextScene(all: Scene[], recent: string[], rnd: () => number = Math.random): Scene {
  const fresh = all.filter((s) => !recent.includes(sceneGroup(s)))
  return pickOne(fresh.length ? fresh : all, rnd)
}
export const replyKey = (s: Scene, w: Word) => (typeof s.reply === 'string' ? s.reply : s.reply[id(w)])

/** 찾아 주기 단계: 첫 번에 맞힌 게 3번 이어지면 한 단계 위 (최대 3), 부모가 고정하면 그 단계 */
export const FIND_MAX = 3
export function nextLevel(level: number, streak: number, override = 0) {
  if (override >= 1 && override <= FIND_MAX) return { level: override, streak }
  if (streak >= 3 && level < FIND_MAX) return { level: level + 1, streak: 0 }
  return { level, streak }
}

/** 한 판 = 5개 (배 게이지) */
export const ROUND_LEN = 5
