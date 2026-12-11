import { createStore } from '../../shared/storage'
import { roomKid } from '../../shared/room'
import { startLevels, type ActKind, type Age, type Choice, type Levels, type Streaks } from './logic'

/* 내가 주인공 동화책 — 기록 (방마다 따로: dundeuni:<방>:storybook)
   책은 고른 것(조합)만 저장 — 그림·목소리는 앱에 든 것을 다시 조합해서 보여 줌 (1권에 1KB 쯤) */
export type BookAct = { act: ActKind; tries: number; right: boolean }
export type Book = {
  id: string; at: number; title: string; tpl: string; struct: number; words: string[]
  choice: Choice; count?: number
  reads: number; finished: number; lastRead: number
  fav?: boolean; hidden?: boolean
  acts: BookAct[]
}
export type StoryRec = { version: 1; books: Book[]; levels: Levels; streaks: Streaks; lock?: Partial<Levels> }

export const ageOfRoom = (): Age => (roomKid() === 'dong' ? 3 : 4)
export const storyStore = createStore<StoryRec>('storybook', { version: 1, books: [], levels: startLevels(ageOfRoom()), streaks: { name: 0, english: 0, number: 0 } })

/** 책장에 꽂히는 수 (넘으면 오래된 책은 추억 상자로 — 지우지 않음) */
export const SHELF_MAX = 30
export function shelfSplit(books: Book[]) {
  const live = books.filter((b) => !b.hidden).sort((a, b) => b.at - a.at)
  return { shelf: live.slice(0, SHELF_MAX), box: live.slice(SHELF_MAX) }
}
export const newId = () => 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
export function saveBook(b: Book) { storyStore.set((v) => ({ ...v, books: [b, ...v.books.filter((x) => x.id !== b.id)] })) }
export function patchBook(id: string, p: Partial<Book>) { storyStore.set((v) => ({ ...v, books: v.books.map((b) => (b.id === id ? { ...b, ...p } : b)) })) }
export function removeBook(id: string) { storyStore.set((v) => ({ ...v, books: v.books.filter((b) => b.id !== id) })) }
