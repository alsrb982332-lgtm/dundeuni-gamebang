import { createStore } from '../../shared/storage'
import { ANIMALS, animal, BABY_BUGS } from './lines'
import type { Track } from '../../shared/art/characters/animalpals/animalpals.js'

/* 33번 2-5·2-6 (형 방): 이어달리기에서 일등을 하면 그 판에 달린 동물 세 마리가 금메달을 걸고 「메달 동물원」에 들어옴.
   이름이 어려운 동물(easy: false)은 처음엔 숨기고, 메달을 4마리 모을 때마다 하나씩 나옴 */
export const medalStore = createStore<{ version: 1; got: string[] }>('racemedals', { version: 1, got: [] })
export const PER_NEW = 4
export const LATER = ['crow', 'mackerel', 'sparrow', 'hairtail', 'magpie', 'lionfish', 'coral']
export const opened = (got = medalStore.get().got) => LATER.slice(0, Math.floor(got.length / PER_NEW))
export const pickable = (track: Track, baby: boolean, got = medalStore.get().got) => [...ANIMALS.filter((a) => a.track === track && (a.easy || (!baby && opened(got).includes(a.id)))), /* 34번: 동생 방은 개미·애벌레·무당벌레도 */ ...(baby ? BABY_BUGS.map(animal).filter((a) => a.track === track) : [])]
export function addMedals(ids: string[]) { medalStore.set((s) => ({ ...s, got: [...new Set([...s.got, ...ids])] })) }
