import { useSyncExternalStore } from 'react'
import { createStore } from './storage'
import type { Kind } from './art/svg'
import { DINO_READY, ILGI_READY } from './flags'
import { ROOM, type RoomId } from './room'

/* 게임방 설정 (dundeuni:settings) — 부모 설정에서 바꿈, 이 기기에만 저장
   아이 이름 기본값은 「형」「동생」 (실명은 부모가 기기에서 직접 입력) */

export type Role = 'hyeong' | 'dong'
export type ColorKey = 'sky' | 'lime' | 'pink' | 'yellow' | 'purple' | 'orange'
export type AvatarPick = { kind: Kind; color: ColorKey }

export type Settings = {
  version: 1
  names: Record<Role, string> // 빈 칸이면 기본 이름
  avatars: Record<Role, AvatarPick>
  volume: number // 0 ~ 1
  dailyLimitMin: number // 하루 놀이 시간(분), 0 = 제한 없음
  /** 놀이에 들어가고 몇 초 뒤에 집 버튼이 나오나 (0 = 바로) */
  homeSec: number
  restReminder: boolean // 연속 15분 놀면 쉬는 시간
  gamesOff: string[] // 메인에서 숨길 게임 id
  pinPromptDone: boolean // 「화면 고정을 설정할까요?」 다시 보지 않기
  voiceName: string // 읽어주기 목소리 이름 (빈 칸 = 자동으로 가장 자연스러운 것)
  voiceRate: number // 읽어주기 빠르기
  enVoiceName: string // 영어 목소리 (알파벳 몬스터, 빈 칸 = 자동으로 원어민 여자 목소리)
  enVoiceRate: number // 영어 빠르기
  numCardEn: boolean // 숫자 친구 카드에서 영어로도 읽기 (따라 쓰기 복사본이 localStorage 에서 직접 읽음)
  /** 16차: 큰 축하 때 「와아~!」 환호 목소리 (src/shared/voiceFx.ts) */
  cheerVoice?: boolean
  fxLevel: 'auto' | 'high' | 'mid' | 'low' // 축하 효과 양 (자동/많이/보통/조금) — src/shared/effects
  writeFirst: boolean // 쓰기 먼저 (src/shared/writing.ts)
  writeGoal: number // 다른 놀이가 열리기까지 쓸 글자 수
  writeEveryMin: number // 다른 놀이를 이만큼(분) 하면 다시 쓰기
  /** 13차: 쓰기 미션 (형 방) — 그날 처음 이름 쓰기 횟수 (writeGoal = writeEveryMin 분마다 미션 개수) */
  missionName?: number
  /** 18차-B: 놀이 중 내 얼굴 친구가 칭찬해 주기 (src/shared/Companion.tsx) */
  buddyOn?: boolean
  /** 18차-B: 성까지 쓴 이름 — 따라 쓰기 「내 이름 쓰기」 (이 기기에만, 복사본이 localStorage 에서 직접 읽음) */
  fullNames?: Record<Role, string>
  /** 19차: 따라 쓰기 「이름」 단계 낱말 (이 기기에만 — 비어 있으면 nameWordDefaults()) */
  nameWords?: NameWord[]
  /** 19차: 댄스파티 · 매직미러 */
  danceSafety?: boolean
  danceLyrics?: boolean
  mirrorMin?: number
  mirrorMission?: boolean
  /** 19차 B: 든든이 그림체 (old = 예전 그림) */
  dunArt?: 'jelly' | 'book' | 'toy' | 'old'
  /** 15차: 캐릭터 움직임 (형 방) — 조금 = 깜빡임·말하기만 (src/shared/actor) */
  motion?: 'many' | 'some' | 'off'
  /** 17차: 아기 말놀이에서 맞힌 낱말을 한 번 더 누르면 영어로 (듣기만) */
  babyEn?: boolean
  /** 17차: 아기 공룡나라에 모든 공룡 (끄면 익숙한 8마리) · 퍼즐 5조각 (동생 방) */
  babyAllDinos?: boolean
  babyPuzzle5?: boolean
  /** 18차 12번: 조용한 시간 — 저절로 나오는 말은 그림만 (누른 소리는 남) */
  /** 18차 11번: 한 번에 쓸 낱말 수 (1·2·3, 기본 1 — 낱말마다 3단계) · 이름의 성 글자 수 (방마다, 없으면 세 글자 이름이면 1) */
  missionWords?: number
  surname?: Partial<Record<Role, number>>
  quietOn?: boolean
  quietFrom?: string
  quietTo?: string
  /** 23번 의뢰서: 마음일기 보이기 (방마다, 안 만졌으면 flags.ts ILGI_READY) */
  ilgiShow?: boolean
  /** 28번 의뢰서: 공룡나라 보이기 (방마다, 안 만졌으면 형 방 숨김·동생 방 보임 — flags.ts) */
  dinoShow?: boolean
  /** 25번: 영어 뒤에 우리말 뜻도 (방마다, 안 만졌으면 형 방 끔·동생 방 켬 — heardWords.ts koToo) · 누르는 간격 ms (안 만졌으면 kidConfig.pace) */
  koToo?: boolean
  paceMs?: number
  /** 내 친구 버디 주소 (이 기기에만, 비면 PC 자기 주소) — shared/buddyLink.ts */
  buddyUrl?: string
}

/** 19차: 이름 쓰기 낱말 — 누구 이름인지(아바타·칭찬 말) */
export type NameWho = 'hyeong' | 'dong' | 'dad' | 'mom' | 'etc'
export type NameWord = { w: string; who: NameWho }
export const NAME_WHO: [NameWho, string][] = [['hyeong', '형'], ['dong', '동생'], ['dad', '아빠'], ['mom', '엄마'], ['etc', '기타']]
/* 기본 낱말: 저장소에는 일반 낱말만. 실제 이름 목록은 빌드할 때 VITE_NAME_WORDS(「낱말:누구,낱말:누구」 — PC 는 .env.local,
   배포는 GitHub 저장소 Secret NAME_WORDS)로 넣음 → 코드·커밋에는 이름이 없음 */
const GENERIC_WORDS: NameWord[] = [{ w: '엄마', who: 'mom' }, { w: '아빠', who: 'dad' }, { w: '동생', who: 'dong' }, { w: '형아', who: 'hyeong' }]
export function parseNameWords(raw: string | undefined): NameWord[] {
  const out: NameWord[] = []
  for (const part of String(raw ?? '').split(',')) {
    const [w0, who0] = part.split(':')
    const w = (w0 ?? '').replace(/[^가-힣]/g, '').slice(0, 6)
    const k = (who0 ?? '').trim()
    const who = NAME_WHO.some(([x]) => x === k) ? (k as NameWho) : 'etc'
    if (w) out.push({ w, who })
  }
  return out
}
export const nameWordDefaults = (): NameWord[] => {
  const env = parseNameWords(import.meta.env.VITE_NAME_WORDS as string | undefined)
  return env.length ? env : GENERIC_WORDS
}
/** 지금 쓰는 이름 낱말 (부모가 고친 것 → 없으면 기본) */
export const nameWordsOf = (s: Settings): NameWord[] => {
  const mine = (s.nameWords ?? []).filter((x) => x.w.trim())
  return mine.length ? mine : nameWordDefaults()
}

export const DEFAULT_NAMES: Record<Role, string> = { hyeong: '형', dong: '동생' }

export const DEFAULT_SETTINGS: Settings = {
  version: 1,
  names: { hyeong: '', dong: '' },
  avatars: { hyeong: { kind: 'bear', color: 'sky' }, dong: { kind: 'bunny', color: 'lime' } },
  volume: 0.9,
  dailyLimitMin: 0,
  restReminder: true,
  homeSec: 20, /* 2027-01-01 부모 요청: 들어가자마자 나가 버리지 않게 */
  gamesOff: [],
  pinPromptDone: false,
  voiceName: '',
  voiceRate: 0.92,
  enVoiceName: '',
  enVoiceRate: 0.9,
  numCardEn: true,
  fxLevel: 'auto',
  cheerVoice: true,
  writeFirst: false, /* 2026-12-08: 우선 꺼 둠 (부모 설정 맨 위에서 켜기) */
  writeGoal: 5,
  writeEveryMin: 15,
  missionName: 3,
  buddyOn: true,
  fullNames: { hyeong: '', dong: '' },
  danceSafety: true,
  danceLyrics: false,
  mirrorMin: 10,
  mirrorMission: true,
  dunArt: 'jelly',
  motion: 'many',
  babyEn: true,
  babyAllDinos: false,
  babyPuzzle5: false,
  missionWords: 1,
  quietOn: true,
  quietFrom: '22:00',
  quietTo: '07:00',
}

/* 18차: 형제별 방 — 설정을 둘로 나눠 저장 (화면 코드는 지금처럼 settingsStore 하나만 봄)
   - 기기 공통 dundeuni:settings : 아이 이름·아바타·목소리·소리 크기·축하 효과·화면 고정 안내 …
   - 방별 dundeuni:<방>:roomSettings : 하루 놀이 시간·쉬는 시간·켜고 끈 게임·쓰기 먼저 (처음엔 예전 설정값으로 시작) */
export const ROOM_FIELDS = ['dailyLimitMin', 'homeSec', 'restReminder', 'gamesOff', 'writeFirst', 'writeGoal', 'writeEveryMin', 'missionName', 'missionWords', 'ilgiShow', 'dinoShow', 'koToo', 'paceMs'] as const
type RoomField = (typeof ROOM_FIELDS)[number]
type RoomPart = { version: 1 } & Pick<Settings, RoomField>
const pickRoom = (v: Settings): Pick<Settings, RoomField> => Object.fromEntries(ROOM_FIELDS.map((f) => [f, v[f]])) as Pick<Settings, RoomField>
const deviceStore = createStore<Settings>('settings', DEFAULT_SETTINGS)
const roomStore = createStore<RoomPart>('roomSettings', { version: 1, ...pickRoom(deviceStore.get()) })

let merged: Settings = { ...deviceStore.get(), ...pickRoom({ ...deviceStore.get(), ...roomStore.get() }) }
const subs = new Set<() => void>()
const remerge = () => { merged = { ...deviceStore.get(), ...pickRoom({ ...deviceStore.get(), ...roomStore.get() }) }; subs.forEach((f) => f()) }
deviceStore.subscribe(remerge)
roomStore.subscribe(remerge)

export const settingsStore = {
  key: deviceStore.key,
  roomKey: roomStore.key,
  get: () => merged,
  set(next: Settings | ((v: Settings) => Settings)) {
    const v = typeof next === 'function' ? next(merged) : next
    roomStore.set({ version: 1, ...pickRoom(v) })
    deviceStore.set({ ...v, ilgiShow: undefined, dinoShow: undefined, koToo: undefined, paceMs: undefined }) /* 23번: 방에서만 정하는 값 — 기기 칸에 두면 다른 방으로 새어 나감 */
  },
  patch(p: Partial<Settings>) { settingsStore.set((v) => ({ ...v, ...p })) },
  reload() { deviceStore.reload(); roomStore.reload() },
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f) } },
  use: (): Settings => useSyncExternalStore(settingsStore.subscribe, settingsStore.get, settingsStore.get),
}
export const useSettings = settingsStore.use
/** 23번 의뢰서: 이 방에서 마음일기가 보이나 */
export const ilgiOn = (s: Pick<Settings, 'ilgiShow'> = settingsStore.get()) => s.ilgiShow ?? ILGI_READY

/** 28번 의뢰서: 이 방에서 공룡나라가 보이나 */
export const dinoOn = (room: RoomId | null = ROOM, s: Pick<Settings, 'dinoShow'> = settingsStore.get()) => s.dinoShow ?? (room ? DINO_READY[room] : true)

export const nameOf = (s: Settings, r: Role) => s.names[r]?.trim() || DEFAULT_NAMES[r]

/** 부르는 말: 받침 있으면 「아」, 없으면 「야」 (예: 형 → 형아, 바다 → 바다야) */
export const callName = (n: string) => {
  const c = n.charCodeAt(n.length - 1)
  if (c < 0xac00 || c > 0xd7a3) return n
  /* 「하늘이」처럼 받침 있는 이름 + 이 → 「하늘아」 */
  if (n.length >= 2 && n.endsWith('이')) { const p = n.charCodeAt(n.length - 2) - 0xac00; if (p >= 0 && p <= 11171 && p % 28) return n.slice(0, -1) + '아' }
  return n + ((c - 0xac00) % 28 ? '아' : '야')
}

/** 18차: 방 이름 — 「(아이 이름) 게임방」, 이름이 비어 있으면 「형아 게임방」·「아기 게임방」 (실명은 기기에만) */
export const roomTitle = (s: Settings, room: Role | null) => {
  if (!room) return '든든이 게임방'
  const n = s.names[room]?.trim()
  return n ? `${n} 게임방` : room === 'dong' ? '아기 게임방' : '형아 게임방'
}

/* 19차: 1단계 복사본(따라 쓰기)이 이름 낱말을 물어보는 창구 */
declare global { interface Window { ddNameWords?: () => NameWord[] } }
if (typeof window !== 'undefined') window.ddNameWords = () => nameWordsOf(settingsStore.get())
