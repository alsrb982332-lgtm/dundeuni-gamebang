import type { ReactElement } from 'react'

/* 색칠용 선 그림 (흑백 인쇄 기준: 굵은 선 · 채움 없음) — 오리지널 SVG */
const P = { fill: 'none', stroke: '#000', strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
export const LINE_ART: Record<string, ReactElement> = {
  cat: <g {...P}><circle cx="100" cy="92" r="46" /><path d="M64 62 L60 22 L92 48 M136 62 L140 22 L108 48" /><circle cx="84" cy="88" r="5" /><circle cx="116" cy="88" r="5" /><path d="M94 104 L100 110 L106 104 M100 110 v8 M60 100 H30 M60 110 H34 M140 100 H170 M140 110 H166" /><path d="M70 136 Q100 190 130 136" /><path d="M130 160 q40 0 34 -34" /></g>,
  dog: <g {...P}><ellipse cx="100" cy="92" rx="44" ry="42" /><path d="M58 70 Q34 70 38 120 Q52 124 60 100 M142 70 Q166 70 162 120 Q148 124 140 100" /><circle cx="84" cy="86" r="5" /><circle cx="116" cy="86" r="5" /><ellipse cx="100" cy="106" rx="10" ry="7" /><path d="M100 113 v8 M88 124 Q100 132 112 124" /><path d="M72 134 L68 180 H90 L96 140 M128 134 L132 180 H110 L104 140" /></g>,
  fish: <g {...P}><ellipse cx="90" cy="100" rx="62" ry="40" /><path d="M150 100 L184 70 L178 100 L184 130 Z" /><circle cx="56" cy="92" r="6" /><path d="M74 116 Q84 122 92 116 M100 66 q14 34 0 68 M120 70 q12 30 0 60" /></g>,
  apple: <g {...P}><path d="M100 58 C70 40 36 60 40 104 C44 150 76 176 100 160 C124 176 156 150 160 104 C164 60 130 40 100 58 Z" /><path d="M100 58 Q98 40 108 26" /><path d="M104 40 Q130 24 144 40 Q124 54 104 40 Z" /><path d="M64 86 q-8 18 0 34" /></g>,
  ball: <g {...P}><circle cx="100" cy="100" r="64" /><path d="M40 84 Q100 120 160 84 M44 124 Q100 152 156 124 M100 36 Q76 100 100 164" /></g>,
  duck: <g {...P}><circle cx="78" cy="70" r="30" /><path d="M48 70 L22 78 L48 84" /><circle cx="72" cy="62" r="5" /><path d="M86 96 Q60 120 70 150 Q100 176 150 160 Q178 146 172 112 Q150 122 120 108 Q104 100 100 94" /><path d="M110 124 q20 14 40 6" /></g>,
  bear: <g {...P}><circle cx="100" cy="100" r="54" /><circle cx="56" cy="56" r="18" /><circle cx="144" cy="56" r="18" /><circle cx="82" cy="92" r="5" /><circle cx="118" cy="92" r="5" /><ellipse cx="100" cy="120" rx="20" ry="15" /><path d="M94 114 h12 M100 118 v8" /></g>,
  car: <g {...P}><path d="M24 130 V104 Q24 96 34 94 L60 90 L80 62 H130 L152 90 L170 96 Q178 100 178 110 V130 Z" /><path d="M86 68 L72 90 H112 V68 Z M120 68 V90 H146 L130 68 Z" /><circle cx="62" cy="134" r="18" /><circle cx="142" cy="134" r="18" /></g>,
  sun: <g {...P}><circle cx="100" cy="100" r="40" />{Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5; return <path key={i} d={`M${100 + Math.cos(a) * 52} ${100 + Math.sin(a) * 52} L${100 + Math.cos(a) * 76} ${100 + Math.sin(a) * 76}`} /> })}<circle cx="86" cy="94" r="4" /><circle cx="114" cy="94" r="4" /><path d="M84 112 Q100 124 116 112" /></g>,
  tree: <g {...P}><path d="M88 184 V130 H112 V184 Z" /><path d="M100 20 C60 20 40 60 54 90 C30 110 54 146 86 132 H114 C146 146 170 110 146 90 C160 60 140 20 100 20 Z" /></g>,
}
export const hasLineArt = (id: string) => id in LINE_ART
