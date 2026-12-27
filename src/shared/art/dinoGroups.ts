import G from './dino-groups.json'

/* 21차 2-2: 닮은 공룡 떼어 놓기 (표 = dino-groups.json). 1단계 복사본(공룡나라)은 window.parent.ddDinoGroup(번호) 로 같은 표를 씀 */
const OF = new Map(G.groups.flatMap((g) => g.no.map((n) => [n, g.id] as const)))
/** 닮은 무리 이름 (무리가 없으면 그 공룡만의 이름) */
export const dinoGroup = (no: number) => OF.get(no) ?? 'd' + no
export const alike = (a: number, b: number) => dinoGroup(a) === dinoGroup(b)
/** 차례대로 보며 서로 닮지 않은 것만 n 마리 (with = 이미 화면에 있는 공룡) */
export function apart(list: number[], n = list.length, already: number[] = []): number[] {
  const seen = new Set(already.map(dinoGroup)), out: number[] = []
  for (const no of list) {
    if (out.length >= n) break
    const g = dinoGroup(no)
    if (!seen.has(g)) { seen.add(g); out.push(no) }
  }
  return out
}
declare global { interface Window { ddDinoGroup?: (no: number) => string } }
if (typeof window !== 'undefined') window.ddDinoGroup = dinoGroup
