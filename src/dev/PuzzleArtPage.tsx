import { useEffect, useState } from 'react'
import { PICTURES, PictureArt } from '../games/puzzle/pictures'
import { BABY_SCENES, CLAY_PICTURES } from '../games/puzzle/clayPictures'
import { BABY_PICS } from '../games/puzzle/baby-data'
import { friendURL } from '../shared/art/clay'
import { picURL } from '../shared/art/pics'
import { paintScene } from '../games/puzzle/clayScene'

/* 개발용: /dev/puzzle-art — 퍼즐 그림 예전(왼쪽) · 새(오른쪽) 나란히 + 5조각·10조각 칸 선을 겹쳐 봄 */
const Grid = ({ rows }: { rows: number[] }) => (
  <svg viewBox="0 0 160 100" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
    {rows.flatMap((n, r) => Array.from({ length: n }, (_, k) => <rect key={r + '-' + k} x={(k * 160) / n} y={(r * 100) / rows.length} width={160 / n} height={100 / rows.length} fill="none" stroke="#fff" strokeWidth=".6" strokeDasharray="2 1.5" />))}
  </svg>
)
export default function PuzzleArtPage() {
  const [urls, setUrls] = useState<Record<string, string>>({})
  useEffect(() => {
    void (async () => {
      const o: Record<string, string> = {}
      for (const [id, sc] of Object.entries(CLAY_PICTURES)) o[id] = (await paintScene(sc, 1600, 1000)) ?? ''
      for (const [id, sc] of Object.entries(BABY_SCENES)) o[id] = (await paintScene(sc, 1200, 900)) ?? ''
      setUrls(o)
    })()
  }, [])
  const box = { position: 'relative', width: 560, aspectRatio: '1.6', borderRadius: 14, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,.2)' } as const
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'auto', background: '#f4efe6', padding: 16, font: '20px Jua, sans-serif' }} data-ready={Object.keys(urls).length ? '' : undefined}>
      {Object.keys(CLAY_PICTURES).map((id) => {
        const old = PICTURES.find((p) => p.id === id && p.items.length)
        return (
          <div key={id} style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 18 }}>
            <div><div>예전 · {old?.name}</div><div style={box}>{old && <PictureArt p={old} />}</div></div>
            <div style={{ fontSize: 40 }}>→</div>
            <div><div>새 그림 · {id}</div><div style={box}>{urls[id] && <img src={urls[id]} alt="" style={{ width: '100%', height: '100%', display: 'block' }} />}</div></div>
            <div><div>10조각이면</div><div style={{ ...box, width: 280 }}>{urls[id] && <img src={urls[id]} alt="" style={{ width: '100%', height: '100%', display: 'block' }} />}<Grid rows={[5, 5]} /></div></div>
          </div>
        )
      })}
      {Object.keys(BABY_SCENES).map((id) => {
        const p = BABY_PICS.find((x) => x.id === id)!
        const b4 = { ...box, width: 420, aspectRatio: '4 / 3' }
        return (
          <div key={id} style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <div><div>동생 방 예전 · {p.name}</div><div style={{ ...b4, background: `linear-gradient(${p.sky} 0 62%, ${p.land} 62%)` }}>{p.deco && <img src={picURL(p.deco) ?? ''} alt="" style={{ position: 'absolute', right: '3%', top: '5%', width: '17%' }} />}<img src={p.friend ? friendURL(p.friend) : ''} alt="" style={{ position: 'absolute', left: '50%', bottom: '5%', height: '86%', transform: 'translateX(-50%)' }} /></div></div>
            <div style={{ fontSize: 40 }}>→</div>
            <div><div>동생 방 새 그림</div><div style={b4}>{urls[id] && <img src={urls[id]} alt="" style={{ width: '100%', height: '100%', display: 'block' }} />}</div></div>
          </div>
        )
      })}
    </div>
  )
}
