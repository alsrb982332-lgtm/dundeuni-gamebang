import type { ClayFriend } from '../../shared/art/clay'
/* 17차 D-6 아기 퍼즐 그림 12장: 동물 한 마리를 크게 (점토·Fluent 그림만 — 새로 그리지 않음) */
export type BabyPic = { id: string; name: string; sky: string; land: string; deco?: string; dino?: number; friend?: ClayFriend; dun?: true; e?: string }
export const BABY_PICS: BabyPic[] = [
  { id: 'bp-dun', name: '든든이', dun: true, sky: '#bfe6ff', land: '#f5d58a', deco: '☀️' },
  { id: 'bp-bear', name: '곰', friend: 'bear', sky: '#cdeffd', land: '#a5dc86', deco: '🌳' },
  { id: 'bp-rabbit', name: '토끼', friend: 'rabbit', sky: '#9ed6fb', land: '#8ed07a', deco: '🌷' },
  { id: 'bp-chick', name: '병아리', friend: 'chick', sky: '#c9ecff', land: '#97d67f', deco: '🌼' },
  { id: 'bp-trex', name: '티라노', dino: 50, sky: '#cfe6ff', land: '#8fcf8b', deco: '🌋' },
  { id: 'bp-brachio', name: '브라키오', dino: 26, sky: '#fff0c4', land: '#a9d98e', deco: '🌴' },
  { id: 'bp-tricera', name: '트리케라', dino: 71, sky: '#c4ecff', land: '#b7dd8c', deco: '☁️' },
  { id: 'bp-dog', name: '강아지', e: '🐶', sky: '#ffe3ec', land: '#a5dc86', deco: '⚽' },
  { id: 'bp-cat', name: '고양이', e: '🐱', sky: '#d8d2ff', land: '#ffd9a8', deco: '🧶' },
  { id: 'bp-lion', name: '사자', e: '🦁', sky: '#c4ecff', land: '#f2cf86', deco: '☀️' },
  { id: 'bp-elephant', name: '코끼리', e: '🐘', sky: '#ffe9c2', land: '#a9d98e', deco: '🌳' },
  { id: 'bp-fish', name: '물고기', e: '🐠', sky: '#a8dcff', land: '#6fbef0', deco: '🐚' },
]
export const picSay = (p: BabyPic) => p.name + '!'
export const babyPuzzleLines = () => BABY_PICS.map(picSay)
