import type { CSSProperties, ReactElement } from 'react'

/* 마을 꾸미기 아이템 그림 (오리지널 SVG, 선 굵게 · 파스텔) — town-items.json 의 id */
const S = { stroke: '#3B3651', strokeWidth: 4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
const ART: Record<string, ReactElement> = {
  tree: <><rect x="44" y="60" width="12" height="32" rx="4" fill="#C9925E" {...S} /><circle cx="50" cy="40" r="30" fill="#8CC56F" {...S} /><circle cx="40" cy="34" r="5" fill="#F28B82" /><circle cx="60" cy="46" r="5" fill="#F28B82" /></>,
  flowers: <>{[22, 50, 78].map((x, i) => <g key={x}><path d={`M${x} 92 V60`} {...S} fill="none" /><circle cx={x} cy={54} r="13" fill={['#F7A8C4', '#FFE27A', '#B5E3F7'][i]} {...S} /><circle cx={x} cy={54} r="4" fill="#F2B84B" /></g>)}<path d="M8 92 H92" {...S} /></>,
  swing: <><path d="M14 92 L26 12 H74 L86 92" fill="none" {...S} /><path d="M40 14 V64 M60 14 V64" {...S} /><rect x="34" y="62" width="32" height="8" rx="3" fill="#F07C6C" {...S} /></>,
  fountain: <><ellipse cx="50" cy="80" rx="40" ry="12" fill="#B5E3F7" {...S} /><rect x="44" y="40" width="12" height="40" fill="#E4E7F0" {...S} /><path d="M50 40 C40 20 26 26 22 40 M50 40 C60 20 74 26 78 40 M50 40 V16" fill="none" stroke="#7CC9D8" strokeWidth="5" strokeLinecap="round" /></>,
  bench: <><rect x="10" y="44" width="80" height="12" rx="4" fill="#F2B84B" {...S} /><rect x="10" y="60" width="80" height="10" rx="4" fill="#F2B84B" {...S} /><path d="M20 70 V90 M80 70 V90" {...S} /></>,
  slide: <><path d="M20 92 V30 H36 L86 88" fill="none" {...S} /><path d="M36 30 L86 88" stroke="#F28B82" strokeWidth="9" strokeLinecap="round" /><path d="M20 46 H36 M20 62 H36 M20 78 H36" {...S} /></>,
  pond: <><ellipse cx="50" cy="66" rx="42" ry="22" fill="#9FD8F0" {...S} /><ellipse cx="34" cy="62" rx="9" ry="4" fill="#8CC56F" {...S} /><path d="M66 58 q6 -10 12 0" fill="none" {...S} /></>,
  lamp: <><path d="M50 92 V30" {...S} /><rect x="38" y="12" width="24" height="20" rx="6" fill="#FFE27A" {...S} /><rect x="40" y="88" width="20" height="6" rx="2" fill="#9AA0B4" {...S} /></>,
  kite: <><path d="M50 8 L76 36 L50 70 L24 36 Z" fill="#F7A8C4" {...S} /><path d="M50 8 V70 M24 36 H76" {...S} /><path d="M50 70 q-8 8 0 14 q8 6 0 12" fill="none" {...S} /></>,
  balloons: <>{[[32, '#F28B82'], [50, '#FFE27A'], [68, '#9FD8F0']].map(([x, c]) => <g key={x as number}><path d={`M${x} 52 Q50 74 50 92`} fill="none" {...S} /><ellipse cx={x as number} cy={34} rx="14" ry="17" fill={c as string} {...S} /></g>)}</>,
}
export function TownItemArt({ id, className, style }: { id: string; className?: string; style?: CSSProperties }) {
  return <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden="true">{ART[id] ?? ART.tree}</svg>
}
