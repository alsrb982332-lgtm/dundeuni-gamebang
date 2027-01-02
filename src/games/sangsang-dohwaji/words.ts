import FISHING from './data/fishing.json'

/* 스티커 영어 이름 (모두 직접 고른 쉬운 낱말) — 25번 1-2: 영어·그림·목소리가 모두 있는 스티커만 서랍에 나옴 */
export const EN: Record<string, string> = {
  house: 'house', apartment: 'apartment', daycare: 'daycare', school: 'school', hospital: 'hospital', firestation: 'fire station', policestation: 'police station',
  bakery: 'bakery', mart: 'store', castle: 'castle', lighthouse: 'lighthouse', igloo: 'igloo', barn: 'barn',
  car: 'car', bus: 'bus', truck: 'truck', firetruck: 'fire truck', ambulance: 'ambulance', policecar: 'police car', excavator: 'digger', train: 'train',
  boat: 'boat', airplane: 'airplane', 'balloon-air': 'hot air balloon', bicycle: 'bicycle', tractor: 'tractor',
  baby: 'baby', 'kid-a': 'boy', 'kid-b': 'girl', mom: 'mom', dad: 'dad', grandma: 'grandma', grandpa: 'grandpa', firefighter: 'firefighter', doctor: 'doctor',
  police: 'police officer', chef: 'chef', zookeeper: 'zookeeper', 'fam-hyeong': 'big brother', 'fam-dong': 'little brother', 'fam-mom': 'mom', 'fam-dad': 'dad',
  lion: 'lion', elephant: 'elephant', giraffe: 'giraffe', monkey: 'monkey', zebra: 'zebra', panda: 'panda', penguin: 'penguin', polarbear: 'polar bear',
  whale: 'whale', fish: 'fish', duck: 'duck', bird: 'bird', dog: 'dog', cat: 'cat', rabbit: 'rabbit', cow: 'cow', pig: 'pig', chicken: 'chicken', sheep: 'sheep',
  tiger: 'tiger', bear: 'bear', hippo: 'hippo', rhino: 'rhino', kangaroo: 'kangaroo', koala: 'koala', camel: 'camel', leopard: 'leopard', gorilla: 'gorilla', deer: 'deer', llama: 'llama', sloth: 'sloth', snake: 'snake', horse: 'horse', goat: 'goat', mouse: 'mouse', chick: 'chick', crocodile: 'crocodile', turtle: 'turtle', frog: 'frog', seal: 'seal', dolphin: 'dolphin', shark: 'shark', octopus: 'octopus', crab: 'crab', otter: 'otter', owl: 'owl', eagle: 'eagle', parrot: 'parrot', flamingo: 'flamingo', peacock: 'peacock', swan: 'swan', fox: 'fox', squirrel: 'squirrel', hedgehog: 'hedgehog', bee: 'bee', butterfly: 'butterfly', ladybug: 'ladybug', snail: 'snail',
  mantis: 'mantis', ant: 'ant', caterpillar: 'caterpillar', grasshopper: 'grasshopper', cricket: 'cricket', beetle: 'beetle', stagbeetle: 'stag beetle', divingbeetle: 'diving beetle', waterstrider: 'water strider', fly: 'fly', mosquito: 'mosquito', dragonfly: 'dragonfly', firefly: 'firefly',
  tree: 'tree', flower: 'flower', mushroom: 'mushroom', rock: 'rock', pond: 'pond', cloud: 'cloud', sun: 'sun', moon: 'moon', rainbow: 'rainbow', snowman: 'snowman',
  garden: 'garden', slide: 'slide', swing: 'swing', seesaw: 'seesaw', sandbox: 'sandbox', carousel: 'merry-go-round', ferris: 'Ferris wheel', fountain: 'fountain',
  bench: 'bench', fence: 'fence', zoogate: 'zoo', road: 'road', 'road-curve': 'road', bridge: 'bridge', balloons: 'balloon', parasol: 'umbrella', monster: 'monster',
}
/* 내 물고기(sea-*)는 낚시 자료의 영어 이름 그대로 (예전에는 모두 fish 로 읽었음) */
for (const f of FISHING.fish as { id: string; en?: string }[]) if (f.en) EN['sea-' + f.id] = f.en
export const enOf = (id: string) => EN[id] ?? ''

/** 여러 개일 때: 규칙대로가 아닌 낱말 */
const IRREGULAR: Record<string, string> = { mouse: 'mice', deer: 'deer', sheep: 'sheep', squid: 'squid', shrimp: 'shrimp', snowman: 'snowmen', mosquito: 'mosquitoes' }
export function plural(w: string) {
  if (IRREGULAR[w]) return IRREGULAR[w]
  if (/fish$/.test(w)) return w
  if (/(s|x|ch|sh)$/.test(w)) return w + 'es'
  if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'ies'
  return w + 's'
}
export const article = (w: string) => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
export const NUM_EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
/** 「Lion!」 */
export const wordLine = (id: string) => { const w = enOf(id); return w ? cap(w) + '!' : '' }
/** 같은 것 2~5개째: 「Two lions!」 */
export const countLine = (id: string, n: number) => (n < 2 || n > 5 || !enOf(id) ? '' : `${cap(NUM_EN[n])} ${plural(enOf(id))}!`)
/* ---------- 25번 2장: 색 · 도장 · 나라 · 날씨 ---------- */
export const COLOR_EN: Record<string, string> = { '#F26B6B': 'red', '#F7A541': 'orange', '#F2D43C': 'yellow', '#5FC46B': 'green', '#4F94E8': 'blue', '#9A6AE0': 'purple', rainbow: 'rainbow' }
export const COLOR_KO: Record<string, string> = { red: '빨강', orange: '주황', yellow: '노랑', green: '초록', blue: '파랑', purple: '보라', rainbow: '무지개' }
export const STAMP_EN = ['star', 'heart', 'flower', 'paw', 'drop'] as const
export const SEASON_EN: Record<string, string> = { spring: 'spring', summer: 'summer', autumn: 'fall', winter: 'winter' }
export const LAND_EN: Record<string, string> = { field: 'field', mountain: 'mountain', sea: 'sea', volcano: 'volcano', ice: 'ice', forest: 'forest' }
export const SKY_EN: Record<string, string> = { day: 'day', sunset: 'sunset', night: 'night' }
export const WEATHER_EN: Record<string, string> = { clear: 'sunny', rain: 'rain', snow: 'snow', wind: 'wind', rainbow: 'rainbow' }
export const WEATHER_KO: Record<string, string> = { clear: '맑음', rain: '비', snow: '눈', wind: '바람', rainbow: '무지개' }
export const line = (w: string) => cap(w) + '!'
/** 스티커 말고 상상도화지가 말하는 영어 모두 (scripts/collect-lines.mjs) */
export const drawLines = () => [
  ...Object.values(COLOR_EN), ...STAMP_EN, ...Object.values(COLOR_EN).flatMap((c) => STAMP_EN.map((s) => c + ' ' + s)),
  ...Object.values(SEASON_EN), ...Object.values(LAND_EN), ...Object.values(SKY_EN), ...Object.values(WEATHER_EN), 'zoo', 'farm', 'sky', 'bugs',
].filter((w, i, l) => l.indexOf(w) === i).map(line)
/** 「움직여라!」 중에 누른 동물: 「I'm a lion!」 */
export const iamLine = (id: string) => `I'm ${article(enOf(id))}!`
