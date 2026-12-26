import RAW from './lines.json'
import { isBabyRoom } from '../room'

/* 17차 B-3: 아기 방 말은 짧게 (1.5초 안팎, 낱말 2~4개) — 같은 이름표(key)의 형 방 문장 대신 이 문장을 씀
   문장을 바꾸거나 더하면 npm run voices (scripts/collect-lines.mjs 가 allLines 를 모아 감) */
const L = RAW as Record<string, string>
export const babyLine = (key: string): string | undefined => (isBabyRoom() ? L[key] : undefined)
export const allLines = () => Object.values(L)
