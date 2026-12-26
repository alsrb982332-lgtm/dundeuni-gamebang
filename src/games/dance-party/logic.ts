/* 19차 D: 든든 댄스파티 — 곡 데이터 읽기 · 박자 타임라인 · 얼음 땡 시점 · 오디오 시계 (화면과 소리를 같은 시계로)
   곡은 data/songs/*.json (코드 수정 없이 파일만 더하면 곡이 늘어남)
   - n: 「C5 E5 G5:2 R:1」 음 높이:박자(기본 1박), R = 쉼
   - t: 가사 줄 (부모 설정에서 켤 때만 글자로)
   - m: 그 줄의 춤 동작 (하나면 줄 전체, [[박, 동작], …] 이면 줄 안에서 바뀜)
   - freeze: 얼음 땡을 할 수 있는 구간 [[시작박, 끝박]] (한 번 부를 때 기준)
   - repeat: 몇 번 부를지, accel: 부를 때마다 빠르기 배수 (몸 노래: 점점 빨라지기) */

export type MoveId =
  | 'wave' | 'clap' | 'spin' | 'jump' | 'handsup' | 'wiggle' | 'star' | 'butterfly' | 'sit' | 'bow'
  | 'head' | 'shoulders' | 'knees' | 'toes' | 'bridge' | 'march' | 'row' | 'pat' | 'circle'
  | 'puppy' | 'cow' | 'duck'
export type SongLine = { n: string; t: string; m: MoveId | [number, MoveId][] }
export type Song = {
  id: string; title: string; pic: string; origin: string; bpm: number; inst: Inst
  repeat?: number; accel?: number[]; baby?: boolean; together?: boolean
  freeze?: [number, number][]; lines: SongLine[]
}
export type Inst = 'xylo' | 'bell' | 'piano'
export type Note = { beat: number; dur: number; midi: number | null }
export type Timeline = {
  notes: Note[]
  lines: { beat: number; len: number; text: string }[]
  moves: { beat: number; move: MoveId }[]
  passBeats: number
  total: number
  /** 부를 때(pass)마다 시작 박 */
  passes: number[]
}

export const MOVES: Record<MoveId, { pic: string; name: string }> = {
  wave: { pic: '👋', name: '손 흔들기' },
  clap: { pic: '👏', name: '박수 짝짝' },
  spin: { pic: '🌀', name: '빙글 돌기' },
  jump: { pic: '🐰', name: '콩콩 점프' },
  handsup: { pic: '🙌', name: '만세' },
  wiggle: { pic: '🕺', name: '씰룩씰룩' },
  star: { pic: '⭐', name: '별 모양' },
  butterfly: { pic: '🦋', name: '나비 날개' },
  sit: { pic: '⬇️', name: '쪼그려 앉기' },
  bow: { pic: '🙇', name: '인사' },
  head: { pic: '🙆', name: '머리' },
  shoulders: { pic: '💪', name: '어깨' },
  knees: { pic: '🦵', name: '무릎' },
  toes: { pic: '👣', name: '발' },
  bridge: { pic: '🌉', name: '다리 만들기' },
  march: { pic: '👣', name: '콩콩 걷기' },
  row: { pic: '🚣', name: '노 젓기' },
  pat: { pic: '🤲', name: '토닥토닥' },
  circle: { pic: '🔄', name: '빙글빙글 천천히' },
  puppy: { pic: '🐶', name: '멍멍 강아지' },
  cow: { pic: '🐮', name: '음매 송아지' },
  duck: { pic: '🦆', name: '꽥꽥 오리' },
}
/** 아기 댄스파티: 손 흔들기 · 박수 · 빙글 세 가지만 (점프 없음) */
/** 17차 D-4: 아기 방 동작 3가지 = 박수 · 폴짝 · 빙글 */
export const BABY_MOVES: MoveId[] = ['clap', 'jump', 'spin']
export const babyMove = (m: MoveId): MoveId =>
  m === 'spin' || m === 'circle' ? 'spin' : m === 'jump' || m === 'march' || m === 'puppy' || m === 'duck' || m === 'cow' || m === 'star' || m === 'handsup' ? 'jump' : 'clap'

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
export function midiOf(p: string): number | null {
  const m = /^([A-G])(#|b)?(\d)$/.exec(p.trim())
  if (!m) return null
  let n = NAMES.indexOf(m[1]) + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0)
  if (n < 0) n += 12
  return 12 * (Number(m[3]) + 1) + n
}
export const freqOf = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)

export function parseNotes(n: string): { midi: number | null; dur: number }[] {
  return n.trim().split(/\s+/).filter(Boolean).map((tok) => {
    const [p, d] = tok.split(':')
    const dur = d ? Number(d) : 1
    return { midi: p === 'R' ? null : midiOf(p), dur: Number.isFinite(dur) && dur > 0 ? dur : 1 }
  })
}

/** 곡 → 박자 타임라인 (반복 포함) */
export function timeline(song: Song): Timeline {
  const one: Note[] = [], lines: Timeline['lines'] = [], moves: Timeline['moves'] = []
  let b = 0
  for (const ln of song.lines) {
    const start = b
    for (const x of parseNotes(ln.n)) { one.push({ beat: b, dur: x.dur, midi: x.midi }); b += x.dur }
    lines.push({ beat: start, len: b - start, text: ln.t })
    if (typeof ln.m === 'string') moves.push({ beat: start, move: ln.m })
    else for (const [off, mv] of ln.m) moves.push({ beat: start + off, move: mv })
  }
  const passBeats = b
  const rep = Math.max(1, song.repeat ?? 1)
  const out: Timeline = { notes: [], lines: [], moves: [], passBeats, total: passBeats * rep, passes: [] }
  for (let r = 0; r < rep; r++) {
    const o = r * passBeats
    out.passes.push(o)
    for (const x of one) out.notes.push({ ...x, beat: x.beat + o })
    for (const x of lines) out.lines.push({ ...x, beat: x.beat + o })
    for (const x of moves) out.moves.push({ ...x, beat: x.beat + o })
  }
  return out
}

/** 이 박자에 하는 동작 (줄 시작 전엔 첫 동작) */
export function moveAt(tl: Timeline, beat: number): MoveId {
  let m = tl.moves[0]?.move ?? 'wave'
  for (const x of tl.moves) { if (x.beat <= beat + 1e-6) m = x.move; else break }
  return m
}
export function lineAt(tl: Timeline, beat: number) {
  let i = -1
  tl.lines.forEach((l, j) => { if (l.beat <= beat + 1e-6) i = j })
  return i
}
/** 이 박자가 몇 번째 부르기인지 → 빠르기 배수 */
export function accelAt(song: Song, tl: Timeline, beat: number) {
  const pass = Math.min(tl.passes.length - 1, Math.max(0, Math.floor(beat / tl.passBeats)))
  return song.accel?.[pass] ?? 1
}

/** 얼음 땡: 멈출 박을 무작위로 (freeze 구간 안의 줄 시작, 서로 8박 넘게 떨어지게, 최대 count 번) */
export function pickFreezes(song: Song, tl: Timeline, rnd: () => number = Math.random, count = 3): number[] {
  const wins = song.freeze ?? []
  const cand: number[] = []
  for (const o of tl.passes) for (const l of tl.lines) {
    const rel = l.beat - o
    if (rel < 0 || rel >= tl.passBeats) continue
    if (wins.some(([a, z]) => rel >= a && rel <= z)) cand.push(l.beat)
  }
  const uniq = [...new Set(cand)].sort((a, b) => a - b)
  const pick: number[] = []
  const pool = [...uniq]
  while (pick.length < count && pool.length) {
    const i = Math.floor(rnd() * pool.length)
    const v = pool.splice(i, 1)[0]
    if (pick.every((p) => Math.abs(p - v) > 8)) pick.push(v)
  }
  return pick.sort((a, b) => a - b)
}
export const inFreezeWindow = (song: Song, tl: Timeline, beat: number) => {
  const rel = ((beat % tl.passBeats) + tl.passBeats) % tl.passBeats
  return (song.freeze ?? []).some(([a, z]) => rel >= a && rel <= z)
}

/* ---------- 오디오 시계: 박 ↔ 시각 ----------
   빠르기를 바꾸거나 얼음으로 멈출 때마다 「기준점」을 하나씩 더함 → 화면은 지금 시각의 기준점으로 박을 계산 (소리와 어긋나지 않음) */
export type Anchor = { t: number; b: number; spb: number } // spb 0 = 멈춤(얼음)
export class Clock {
  anchors: Anchor[] = []
  constructor(t0: number, spb: number) { this.anchors.push({ t: t0, b: 0, spb }) }
  get last() { return this.anchors[this.anchors.length - 1] }
  timeOf(beat: number) { const a = this.last; return a.spb ? a.t + (beat - a.b) * a.spb : a.t }
  /** beat 박에서 빠르기 바꾸기 */
  retime(beat: number, spb: number) { const t = this.timeOf(beat); this.anchors.push({ t, b: beat, spb }) }
  /** beat 박에서 secs 초 동안 멈췄다가 다시 */
  hold(beat: number, secs: number, spb: number) {
    const t = this.timeOf(beat)
    this.anchors.push({ t, b: beat, spb: 0 }, { t: t + secs, b: beat, spb })
  }
  /** 이 시각의 박 · 멈춤 여부 */
  beatAt(t: number): { beat: number; frozen: boolean } {
    let a = this.anchors[0]
    for (const x of this.anchors) { if (x.t <= t + 1e-9) a = x; else break }
    if (!a.spb) return { beat: a.b, frozen: true }
    return { beat: Math.max(0, a.b + (t - a.t) / a.spb), frozen: false }
  }
}

/** 간단한 화음: 멜로디 음 → 베이스 뿌리음 (C·F·G) */
export function bassRoot(midi: number | null): number {
  if (midi == null) return 48
  const pc = midi % 12
  if ([5, 9].includes(pc)) return 41 // F2
  if ([2, 11].includes(pc)) return 43 // G2 (D·B)
  return 48 // C3
}

export const SONG_MAX = 3 /* 한 번에 최대 3곡 */
export const STICKER_MAX = 3 /* 하루 최대 3개 */
