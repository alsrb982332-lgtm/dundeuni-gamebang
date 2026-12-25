/* 14차 E-2: 든든이 점토 그림 (public/art/clay — 이 앱용으로 새로 만든 그림, 배경 투명 WebP, 모두 오른쪽을 봄)
   형 방(ROOM === 'hyeong')만 씀. 동생 방은 예전 그림 그대로 */
import { ROOM } from '../room'
import { picURL } from './pics'

const BASE = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/'
export const CLAY = BASE + 'art/clay/'
export const useClay = () => ROOM === 'hyeong'

export type ClayPose = 'stand' | 'wave' | 'hooray' | 'point' | 'listen' | 'think' | 'surprise' | 'cheer' | 'sleep' | 'jump' | 'sit' | 'clap'
export const dunURL = (p: ClayPose) => CLAY + 'dundun/' + p + '.webp'
/** 그림 크기 (가로·세로) — 발끝 기준으로 놓을 때 */
export const DUN_SIZE: Record<ClayPose, [number, number]> = {
  stand: [421, 641], wave: [454, 641], hooray: [506, 641], point: [478, 641], listen: [440, 641], think: [421, 641],
  surprise: [506, 641], cheer: [426, 641], sleep: [381, 645], jump: [488, 642], sit: [450, 680], clap: [394, 641],
}

export type ClayFriend = 'bear' | 'rabbit' | 'chick' | 'monster' | 'maeumi'
export type ClayMood = 'joy' | 'sad' | 'surprise' | 'talk' | 'cheer' | 'sleep' | 'stand'
export const friendURL = (k: ClayFriend, m: ClayMood = 'stand') => CLAY + 'friends/' + k + '-' + m + '.webp'

/** 점토 공룡이 있는 도감 번호 (29마리) */
export const CLAY_DINOS = [2, 3, 9, 14, 20, 23, 26, 31, 42, 44, 46, 50, 56, 57, 60, 67, 71, 77, 80, 81, 82, 85, 92, 94, 98, 101, 102, 103, 104]
export const hasClayDino = (no: number) => CLAY_DINOS.includes(no)
export const dinoURL = (no: number, face: '' | 'happy' | 'sleep' = '') => CLAY + 'dino/' + String(no).padStart(3, '0') + (face ? '-' + face : '') + '.webp'
export const EGGS = ['red', 'yellow', 'green', 'blue', 'purple', 'pink'] as const
export const eggURL = (c: (typeof EGGS)[number]) => CLAY + 'egg/' + c + '.webp'

/** SVG 문자열 그림 자리(viewBox)에 그림 파일을 가운데·바닥 맞춰 넣기 */
export function svgImage(url: string, vb: [number, number, number, number], pad = 0.04, align = 'xMidYMax') {
  const [x, y, w, h] = vb
  return `<image href="${url}" x="${x + w * pad}" y="${y + h * pad}" width="${w * (1 - 2 * pad)}" height="${h * (1 - 2 * pad)}" preserveAspectRatio="${align} meet"/>`
}
/** 이모지 하나를 Fluent 그림으로 SVG 자리에 (그림이 없으면 글자) */
export function svgPic(emoji: string, vb: [number, number, number, number], pad = 0.08) {
  const u = picURL(emoji)
  if (u) return svgImage(u, vb, pad, 'xMidYMid')
  const [x, y, w, h] = vb
  return `<text x="${x + w / 2}" y="${y + h * 0.72}" font-size="${Math.min(w, h) * 0.7}" text-anchor="middle">${emoji}</text>`
}
