import { flipFor } from '../../shared/art/facing'
import { picURL } from '../../shared/art/pics'
import AnimalPals from '../../shared/art/characters/animalpals/animalpals.js'
import { isBabyRoom } from '../../shared/room'
import BUGS_JSON from '../animal-race/bugs.json'
import type { Season } from './logic'

/* 21차 4-6: 형 방 스티커도 그림 파일(Fluent)로 — 스티커 이름표(id)와 자리·크기는 그대로라 예전 그림도 열림.
   여기 없는 것(울타리·길·연못·그네·소방서 …)은 맞는 그림이 없어서 원래 그림 그대로 */
export const STICKER_PIC: Record<string, string> = {
  house: '🏠', apartment: '🏢', school: '🏫', hospital: '🏥', mart: '🏪', castle: '🏰',
  car: '🚗', bus: '🚌', truck: '🚚', firetruck: '🚒', ambulance: '🚑', policecar: '🚓', train: '🚂', boat: '⛵', airplane: '🛩️', bicycle: '🚲', tractor: '🚜',
  baby: '👶', 'kid-a': '👦', 'kid-b': '👧', mom: '👩', dad: '👨', grandma: '👵', grandpa: '👴', firefighter: '🧑‍🚒', doctor: '🧑‍⚕️', police: '👮', chef: '🧑‍🍳', zookeeper: '🧑‍🌾',
  lion: '🦁', elephant: '🐘', giraffe: '🦒', monkey: '🐒', zebra: '🦓', panda: '🐼', penguin: '🐧', polarbear: '🐻‍❄️', whale: '🐳', fish: '🐟', duck: '🦆', bird: '🐦',
  dog: '🐕', cat: '🐈', rabbit: '🐇', cow: '🐄', pig: '🐖', chicken: '🐓', sheep: '🐑',
  tiger: '🐅', bear: '🐻', hippo: '🦛', rhino: '🦏', kangaroo: '🦘', koala: '🐨', camel: '🐫', leopard: '🐆', gorilla: '🦍', deer: '🦌', llama: '🦙', sloth: '🦥', snake: '🐍', horse: '🐎', goat: '🐐', mouse: '🐁', chick: '🐥', crocodile: '🐊', turtle: '🐢', frog: '🐸', seal: '🦭', dolphin: '🐬', shark: '🦈', octopus: '🐙', crab: '🦀', otter: '🦦', owl: '🦉', eagle: '🦅', parrot: '🦜', flamingo: '🦩', peacock: '🦚', swan: '🦢', fox: '🦊', squirrel: '🐿️', hedgehog: '🦔', bee: '🐝', butterfly: '🦋', ladybug: '🐞', snail: '🐌',
  tree: '🌳', flower: '🌷', mushroom: '🍄', rock: '🪨', cloud: '☁️', sun: '🌞', moon: '🌙', rainbow: '🌈', snowman: '⛄',
  slide: '🛝', carousel: '🎠', ferris: '🎡', fountain: '⛲', balloons: '🎈', parasol: '⛱️',
}
/* 34번 3-7: 형 방 곤충 칸은 동물 친구와 같은 점토 그림 (둘레 여백은 crop 으로 자름). 한 번 만든 그림은 다시 씀. 동생 방은 예전 그림 그대로 */
const CROP = BUGS_JSON.stickers.crop as unknown as Record<string, number[]>
const bugs = new Map<string, string>()
function bugPic(id: string) {
  if (!CROP[id] || isBabyRoom()) return null
  let u = bugs.get(id)
  if (!u) { const [, , w, h] = CROP[id]; bugs.set(id, (u = 'data:image/svg+xml,' + encodeURIComponent(AnimalPals.svg(id, { shadow: false }).replace(/ viewBox="[^"]*"/, ` viewBox="${CROP[id].join(' ')}" width="${w * 2}" height="${h * 2}"`)))) }
  return u
}
/** 스티커 → 그림 (오른쪽을 보게 뒤집을지). 그림이 아직 없으면 null → 원래 그림 */
export function stickerPic(id: string, season?: Season): { url: string; flip: boolean; e: string } | null {
  const bug = bugPic(id); if (bug) return { url: bug, flip: false, e: '' }
  const e = id === 'tree' && season === 'winter' ? '🌲' : STICKER_PIC[id]
  const url = e ? data.get(e) ?? picURL(e) : null
  return url ? { url, flip: flipFor(e, 'right'), e } : null
}
/* 그림을 통째로 한 장으로 만들 때(퍼즐·내려받기)는 바깥 파일이 안 보이므로 data: 주소를 미리 준비 */
const data = new Map<string, string>()
export const warmStickers = (ids: string[], season?: Season) => Promise.all([...new Set(ids)].map(async (id) => {
  const e = id === 'tree' && season === 'winter' ? '🌲' : STICKER_PIC[id]
  const u = e && !data.has(e) ? picURL(e) : null
  if (u) data.set(e!, await asData(u))
}).map((p) => p.catch(() => undefined)))
export async function asData(u: string) {
  const b = await (await fetch(u)).blob()
  return new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = no; r.readAsDataURL(b) })
}
