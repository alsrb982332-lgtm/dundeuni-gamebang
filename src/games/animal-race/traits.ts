import { ANIMALS, animal, up, type Animal } from './lines'

/* 2027-01-01 부모 요청: 「Who can run?」 만 묻지 말고 동물의 특징(생김새·먹이·사는 곳·소리)으로 쉬운 질문을 여러 가지로
   yes = 맞는 동물 · maybe = 헷갈릴 수 있어 보기에 안 넣는 동물. 글자가 아니라 듣고 아는 것이라 영어 뒤에 우리말을 바로 들려줌 */
const jong = (w: string) => (w.charCodeAt(w.length - 1) - 0xac00) % 28 > 0
export type Who = { id: string; en: string; ko: string; /** 맞힌 뒤: 「The giraffe has a long neck!」 */ tell: string; yes: string[]; maybe: string[] }
const W = (id: string, en: string, ko: string, tell: string, yes: string, maybe = ''): Who => ({ id, en, ko, tell, yes: yes.split(' '), maybe: maybe.split(' ').filter(Boolean) })
export const WHOS: Who[] = [
  W('neck', 'Who has a long neck?', '누가 목이 길까?', 'has a long neck', 'giraffe flamingo', 'turtle'),
  W('nose', 'Who has a long nose?', '누가 코가 길까?', 'has a long nose', 'elephant', 'seahorse dolphin'),
  W('ears', 'Who has big ears?', '누가 귀가 클까?', 'has big ears', 'elephant rabbit', 'bat koala fox kangaroo'),
  W('stripes', 'Who has stripes?', '누가 줄무늬가 있을까?', 'has stripes', 'zebra tiger', 'bee butterfly lionfish mackerel sparrow'),
  W('wings', 'Who has wings?', '누가 날개가 있을까?', 'has wings', 'eagle owl parrot flamingo bat butterfly bee', 'crow magpie sparrow'),
  W('shell', 'Who has a hard shell?', '누가 딱딱한 등딱지가 있을까?', 'has a hard shell', 'turtle', 'coral'),
  W('pocket', 'Who has a pocket?', '누가 배에 주머니가 있을까?', 'has a pocket', 'kangaroo', 'koala seahorse'),
  W('teeth', 'Who has sharp teeth?', '누가 이빨이 뾰족할까?', 'has sharp teeth', 'shark lion tiger', 'fox dolphin bat hairtail whale panda lionfish mackerel kangaroo koala rabbit'),
  W('legs', 'Who has four legs?', '누가 다리가 네 개일까?', 'has four legs', 'lion tiger giraffe elephant zebra fox', 'koala panda rabbit kangaroo turtle coral octopus'),
  W('tail', 'Who has a fluffy tail?', '누가 꼬리가 복슬복슬할까?', 'has a fluffy tail', 'fox', 'rabbit lion koala panda tiger magpie'),
  W('sea', 'Who lives in the sea?', '누가 바다에 살까?', 'lives in the sea', 'turtle shark whale dolphin octopus seahorse', 'lionfish coral hairtail mackerel'),
  W('tree', 'Who lives in the trees?', '누가 나무 위에 살까?', 'lives in the trees', 'koala', 'eagle owl parrot flamingo bat butterfly bee crow magpie sparrow panda'),
  W('big', 'Who is very, very big?', '누가 몸이 아주아주 클까?', 'is very big', 'elephant whale', 'giraffe shark lion tiger dolphin zebra panda turtle kangaroo'),
  W('small', 'Who is very small?', '누가 몸이 아주 작을까?', 'is very small', 'bee butterfly', 'sparrow seahorse rabbit coral bat crow magpie mackerel lionfish koala parrot owl'),
  W('bw', 'Who is black and white?', '누가 까맣고 하얄까?', 'is black and white', 'panda zebra', 'magpie whale eagle crow shark'),
  W('pink', 'Who is pink?', '누가 분홍색일까?', 'is pink', 'flamingo octopus', 'coral rabbit butterfly lionfish parrot'),
  W('green', 'Who is green?', '누가 초록색일까?', 'is green', 'turtle', 'parrot mackerel'),
  W('hop', 'Who can hop, hop, hop?', '누가 깡충깡충 뛸까?', 'can hop, hop, hop', 'rabbit kangaroo', 'lion tiger fox dolphin'),
  W('day', 'Who sleeps in the day?', '누가 낮에 잘까?', 'sleeps in the day', 'owl bat', 'koala lion tiger fox panda octopus'),
  W('roar', 'Who says roar?', '누가 어흥 하고 울까?', 'says roar', 'lion tiger', 'shark'),
  W('hello', 'Who can say hello?', '누가 사람 말을 따라 할까?', 'can say hello', 'parrot', 'crow magpie'),
  W('honey', 'Who makes honey?', '누가 꿀을 만들까?', 'makes honey', 'bee', 'butterfly'),
  W('sky', 'Who goes up in the sky?', '누가 하늘 높이 올라갈까?', 'goes up in the sky', 'eagle owl parrot bat butterfly bee', 'flamingo crow magpie sparrow'),
  W('splash', 'Who goes splash in the water?', '누가 물에서 첨벙첨벙 놀까?', 'goes splash in the water', 'dolphin whale shark', 'turtle octopus seahorse elephant flamingo lionfish coral hairtail mackerel'),
  W('bamboo', 'Who eats bamboo?', '누가 대나무를 먹을까?', 'eats bamboo', 'panda', 'elephant'),
  W('carrot', 'Who eats carrots?', '누가 당근을 먹을까?', 'eats carrots', 'rabbit', 'elephant giraffe zebra kangaroo koala panda'),
  W('fish', 'Who eats fish?', '누가 물고기를 먹을까?', 'eats fish', 'shark dolphin', 'whale eagle octopus seahorse flamingo turtle hairtail mackerel lionfish bat owl fox crow tiger lion coral magpie sparrow'),
  W('flower', 'Who drinks from flowers?', '누가 꽃에서 꿀을 먹을까?', 'drinks from flowers', 'butterfly bee', 'bat parrot sparrow'),
  W('spots', 'Who has brown spots?', '누가 갈색 얼룩무늬가 있을까?', 'has brown spots', 'giraffe', 'butterfly seahorse lionfish owl sparrow turtle koala fox octopus'),
  W('mane', 'Who has a big mane?', '누가 갈기가 멋질까?', 'has a big mane', 'lion', 'zebra lionfish'),
  W('upside', 'Who sleeps upside down?', '누가 거꾸로 매달려 잘까?', 'sleeps upside down', 'bat', 'koala parrot butterfly'),
  W('curl', 'Who has a curly tail?', '누가 꼬리가 돌돌 말렸을까?', 'has a curly tail', 'seahorse', 'lion tiger elephant zebra octopus'),
  W('buzz', 'Who says buzz, buzz?', '누가 붕붕 소리를 낼까?', 'says buzz, buzz', 'bee', 'butterfly bat'),
  W('hoo', 'Who says hoo, hoo?', '누가 부엉부엉 울까?', 'says hoo, hoo', 'owl', 'crow eagle'),
  W('slow', 'Who walks very slowly?', '누가 엉금엉금 천천히 걸을까?', 'walks very slowly', 'turtle', 'koala panda octopus seahorse elephant coral'),
  W('spray', 'Who sprays water with its nose?', '누가 코로 물을 뿌릴까?', 'sprays water', 'elephant', 'whale dolphin'),
  W('oneleg', 'Who stands on one leg?', '누가 한 발로 서 있을까?', 'stands on one leg', 'flamingo', 'eagle owl parrot crow magpie sparrow'),
  W('king', 'Who is the king of the animals?', '누가 동물의 왕일까?', 'is the king', 'lion', 'tiger eagle whale shark'),
  W('tall', 'Who is very, very tall?', '누가 키가 아주아주 클까?', 'is very tall', 'giraffe', 'elephant flamingo whale'),
  W('beak', 'Who has a beak?', '누가 부리가 있을까?', 'has a beak', 'eagle owl parrot flamingo', 'crow magpie sparrow turtle octopus'),
  W('ink', 'Who makes black ink?', '누가 까만 먹물을 뿜을까?', 'makes black ink', 'octopus', ''),
  W('fins', 'Who has fins?', '누가 지느러미가 있을까?', 'has fins', 'shark dolphin whale', 'seahorse lionfish hairtail mackerel turtle coral'),
  W('nest', 'Who makes a nest?', '누가 둥지를 만들까?', 'makes a nest', 'eagle', 'owl parrot flamingo bee crow magpie sparrow bat rabbit butterfly turtle'),
]
/* 크기 견주기: 네 무리에서 한 마리씩 (누가 보아도 차이가 큼) */
export const SIZES = [['bee', 'butterfly'], ['rabbit', 'owl', 'parrot'], ['lion', 'tiger', 'panda', 'zebra'], ['elephant', 'whale']]
export const SIZE_ASK = { big: { en: 'Who is the biggest?', ko: '누가 제일 클까?', tell: 'is the biggest' }, small: { en: 'Who is the smallest?', ko: '누가 제일 작을까?', tell: 'is the smallest' } }
export const sizeTell = (k: 'big' | 'small', id: string) => `The ${animal(id).en} ${SIZE_ASK[k].tell}!`
/* 글자 → 동물: 「B로 시작하는 친구는 누구일까?」 */
export const askStart = (c: string) => { const C = c.toUpperCase(); return { en: `Who starts with ${C}?`, ko: `${C}${'MN'.includes(C) ? '으로' : '로'} 시작하는 친구는 누구일까?` } }
/* 이야기 셈: 먹을 것마다 더하기·빼기 몇 가지 */
const HAN = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉']
export type Story = { e: string; op: '+' | '-'; a: number; b: number; ko: string }
const ST = (e: string, w: string, l: [('+' | '-'), number, number][]): Story[] => l.map(([op, a, b]) => ({ e, op, a, b, ko: `${w}${jong(w) ? '이' : '가'} ${HAN[a]} 개 있어. ${op === '+' ? `${HAN[b]} 개를 더 가져오면 모두 몇 개일까?` : `${HAN[b]} 개를 먹으면 몇 개 남을까?`}` }))
export const STORIES: Story[] = [
  ...ST('🍎', '사과', [['+', 4, 3], ['+', 6, 2], ['+', 5, 5], ['-', 5, 2], ['-', 7, 3], ['-', 9, 4]]), ...ST('🍌', '바나나', [['+', 3, 3], ['+', 5, 4], ['+', 7, 4], ['-', 6, 2], ['-', 8, 3], ['-', 9, 2]]),
  ...ST('🥕', '당근', [['+', 2, 5], ['+', 6, 4], ['+', 8, 3], ['-', 7, 5], ['-', 8, 4], ['-', 6, 3]]), ...ST('🍓', '딸기', [['+', 4, 4], ['+', 7, 2], ['+', 6, 6], ['-', 9, 3], ['-', 8, 2], ['-', 7, 1]]),
]
export const tellWho = (w: Who, id: string) => `The ${animal(id).en} ${w.tell}!`

/* 먹이: [동물, 그림, 영어, 우리말, 무리] — 다른 보기는 다른 무리에서 하나 + 사람 간식 둘 */
type Food = { e: string; en: string; kind: 'plant' | 'meat' | 'snack' }
export const FOODS: Record<string, Food> = {
  carrots: { e: '🥕', en: 'carrots', kind: 'plant' }, bamboo: { e: '🎋', en: 'bamboo', kind: 'plant' }, leaves: { e: '🌿', en: 'leaves', kind: 'plant' }, bananas: { e: '🍌', en: 'bananas', kind: 'plant' }, grass: { e: '🌱', en: 'grass', kind: 'plant' },
  honey: { e: '🍯', en: 'honey', kind: 'plant' }, nuts: { e: '🥜', en: 'nuts', kind: 'plant' }, meat: { e: '🍖', en: 'meat', kind: 'meat' }, fish: { e: '🐟', en: 'fish', kind: 'meat' }, shrimp: { e: '🦐', en: 'shrimp', kind: 'meat' }, crabs: { e: '🦀', en: 'crabs', kind: 'meat' },
  pizza: { e: '🍕', en: 'pizza', kind: 'snack' }, cake: { e: '🍰', en: 'cake', kind: 'snack' }, candy: { e: '🍬', en: 'candy', kind: 'snack' }, cookies: { e: '🍪', en: 'cookies', kind: 'snack' }, icecream: { e: '🍦', en: 'ice cream', kind: 'snack' },
}
export const EATS: Record<string, string> = { rabbit: 'carrots', panda: 'bamboo', giraffe: 'leaves', koala: 'leaves', elephant: 'bananas', zebra: 'grass', kangaroo: 'grass', lion: 'meat', tiger: 'meat', shark: 'fish', dolphin: 'fish', eagle: 'fish', whale: 'shrimp', seahorse: 'shrimp', flamingo: 'shrimp', octopus: 'crabs', bee: 'honey', parrot: 'nuts' }
const an = (a: Animal) => `${/^[aeiou]/.test(a.en) ? 'an' : 'a'} ${a.en}`
export const askFood = (id: string) => ({ en: `What does ${an(animal(id))} eat?`, ko: `${animal(id).ko}${jong(animal(id).ko) ? '은' : '는'} 무엇을 먹을까?`, yes: `The ${animal(id).en} eats ${FOODS[EATS[id]].en}!` })
export const foodSay = (f: string) => up(FOODS[f].en) + '!'

/** 자기소개 둘째 마디 (고를 때·바통·이어달리기 시상대) — 「I can run!」 대신 동물마다 다르게 */
export const ME: Record<string, string> = {
  lion: 'I have a big roar!', tiger: 'I have stripes!', giraffe: 'I have a long neck!', koala: 'I live in the trees!', elephant: 'I have a long nose!', zebra: 'I am black and white!', panda: 'I eat bamboo!', rabbit: 'I hop, hop, hop!', kangaroo: 'I can jump so high!', fox: 'I have a fluffy tail!',
  turtle: 'I have a hard shell!', shark: 'I have sharp teeth!', whale: 'I am very, very big!', dolphin: 'I love to splash!', octopus: 'I make black ink!', seahorse: 'I have a curly tail!', lionfish: 'I have red stripes!', coral: 'I live in the sea!', hairtail: 'I am long and shiny!', mackerel: 'I zoom in the sea!',
  eagle: 'I fly up high!', owl: 'I wake up at night!', parrot: 'I can say hello!', flamingo: 'I am pink!', bat: 'I sleep upside down!', butterfly: 'I have pretty wings!', bee: 'I make honey!', crow: 'I am black and shiny!', magpie: 'I have a long tail!', sparrow: 'I am small and quick!',
}
export const ABC_KO = '첫 글자가 무엇일까?'
export const findLetter = (c: string) => `Find the letter ${c.toUpperCase()}!`

export function traitLines(): [string, 'en-US' | 'ko-KR', undefined][] {
  const out: [string, 'en-US' | 'ko-KR', undefined][] = [], E = (t: string) => out.push([t, 'en-US', undefined]), K = (t: string) => out.push([t, 'ko-KR', undefined])
  for (const w of WHOS) { E(w.en); K(w.ko); for (const id of w.yes) E(tellWho(w, id)) }
  for (const k of ['big', 'small'] as const) { E(SIZE_ASK[k].en); K(SIZE_ASK[k].ko); for (const id of SIZES[k === 'big' ? 3 : 0]) E(sizeTell(k, id)) }
  for (const c of new Set(ANIMALS.filter((a) => a.easy).map((a) => a.en[0]))) { const q = askStart(c); E(q.en); K(q.ko) }
  for (const s of STORIES) K(s.ko)
  for (const id of Object.keys(EATS)) { const q = askFood(id); E(q.en); K(q.ko); E(q.yes) }
  for (const f of Object.keys(FOODS)) E(foodSay(f))
  for (const t of Object.values(ME)) E(t)
  K(ABC_KO)
  for (const c of new Set(ANIMALS.map((a) => a.en[0]))) { E(findLetter(c)) }
  for (const c of 'abcdefghijklmnopqrstuvwxyz') E(c.toUpperCase() + '!')
  return out
}
