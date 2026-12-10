import { useRef, useState } from 'react'
import { Tap } from '../shared/Tap'
import { FaceBuddy } from '../shared/FaceBuddy'
import { cropFace, readImage, removeFace, saveFace, useFace } from '../shared/face'
import { nameOf, settingsStore, useSettings } from '../shared/settings'
import { roomKid } from '../shared/room'
import css from './parent.module.css'

/* 18차-B: 부모 설정 「😊 내 얼굴 친구」 — 아이 얼굴 사진을 골라 동그랗게 잘라 저장
   사진은 이 태블릿(IndexedDB)에만, 인터넷·기록 백업 파일에 들어가지 않음 */
const F = 240

export function FaceSettings() {
  const s = useSettings()
  const kid = roomKid()
  const url = useFace(kid)
  const fileRef = useRef<HTMLInputElement>(null)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [z, setZ] = useState(1.4)
  const [d, setD] = useState({ x: 0, y: 0 })
  const [msg, setMsg] = useState('')
  const drag = useRef<{ x: number; y: number; dx: number; dy: number } | null>(null)

  const pick = async (f: File | undefined) => {
    if (fileRef.current) fileRef.current.value = ''
    if (!f) return
    try { setImg(await readImage(f)); setZ(1.4); setD({ x: 0, y: 0 }); setMsg('') } catch (e) { setMsg((e as Error).message) }
  }
  const save = async () => {
    if (!img) return
    try { await saveFace(kid, cropFace(img, z, d.x, d.y)); URL.revokeObjectURL(img.src); setImg(null); setMsg('저장했어요. 놀이 중에 칭찬해 줄 거예요!') } catch (e) { setMsg((e as Error).message) }
  }

  const minSide = img ? Math.min(img.naturalWidth, img.naturalHeight) : 1
  const k = (F * z) / minSide

  return (
    <>
      {!img && (
        <div className={css.roleBox}>
          <FaceBuddy kid={kid} className={css.roleAvatar} />
          <div className={css.roleCol}>
            <b>{nameOf(s, kid)}</b>
            <div className={css.pickRow}>
              <Tap className="toolbtn" onTap={() => fileRef.current?.click()}>📷 {url ? '사진 바꾸기' : '얼굴 사진 고르기'}</Tap>
              {url && <Tap className="toolbtn" onTap={() => { if (confirm('얼굴 사진을 지울까요? 동물 친구로 돌아가요.')) void removeFace(kid) }}>지우기</Tap>}
            </div>
          </div>
        </div>
      )}
      {img && (
        <div className={css.faceCrop}>
          <div className={css.faceFrame} style={{ width: F, height: F }}
            onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, dx: d.x, dy: d.y } }}
            onPointerMove={(e) => { const g = drag.current; if (g) setD({ x: g.dx + (e.clientX - g.x) / F, y: g.dy + (e.clientY - g.y) / F }) }}
            onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}>
            <img src={img.src} alt="" draggable={false} style={{
              width: img.naturalWidth * k, height: img.naturalHeight * k,
              left: F / 2 - (img.naturalWidth * k) / 2 + d.x * F, top: F / 2 - (img.naturalHeight * k) / 2 + d.y * F,
            }} />
          </div>
          <p className="note">사진을 끌어서 얼굴을 동그라미 안에 맞춰 주세요.</p>
          <div className="seg">
            <Tap onTap={() => setZ((v) => Math.max(1, +(v - 0.2).toFixed(2)))}>➖ 작게</Tap>
            <Tap onTap={() => setZ((v) => Math.min(5, +(v + 0.2).toFixed(2)))}>➕ 크게</Tap>
          </div>
          <div className={css.pickRow}>
            <Tap className="toolbtn" onTap={() => void save()}>✅ 저장</Tap>
            <Tap className="toolbtn" onTap={() => { URL.revokeObjectURL(img.src); setImg(null) }}>취소</Tap>
          </div>
        </div>
      )}
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => void pick(e.target.files?.[0])} />
      {msg && <p className="note">{msg}</p>}
      <h3>놀이 중 칭찬 친구</h3>
      <div className="seg">
        {([[1, '켜기'], [0, '끄기']] as const).map(([v, l]) => (
          <Tap key={v} aria-pressed={(s.buddyOn !== false) === (v === 1)} onTap={() => settingsStore.patch({ buddyOn: v === 1 })}>{l}</Tap>
        ))}
      </div>
      <p className="note">얼굴 사진은 <b>이 태블릿에만</b> 저장되고 인터넷·기록 백업 파일에 들어가지 않아요. 사진이 없으면 위 「아바타」 동물 친구가 대신 나와요. 놀이를 잘하면 화면 오른쪽 아래에서 쏙 나와 칭찬해 주고, 첫 화면에서 「반가워!」 인사해요.</p>
    </>
  )
}
