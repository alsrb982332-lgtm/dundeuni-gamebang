import { asData } from '../games/sangsang-dohwaji/stickerPic'
import { useRef, useState } from 'react'
import { Tap } from '../shared/Tap'
import { settingsStore, useSettings, nameOf } from '../shared/settings'
import { PARTS, SLOTS, SLOT_NAME, allCombos, NAMES, levelOf as monsterLevel, MY_MONSTERS_MAX } from '../games/monster-maker/logic'
import { monsterStore, setMonsterSettings, sharedMonsters, type KidKey } from '../games/monster-maker/progress'
import { ALBUM_MAX, labStore, owned } from '../games/monster-lab/store'
import { SLOTS as SLOT_LIST } from '../games/monster-lab/recipe'
import { isBabyRoom, ROOM } from '../shared/room'
import { levelOf as drawLevel, STICKER_DATA, WORLDS } from '../games/sangsang-dohwaji/logic'
import { deletePicture, dohwajiStore, galleryOf, GALLERY_MAX, setDohwajiSettings, type Picture } from '../games/sangsang-dohwaji/progress'
import { SceneView } from '../games/sangsang-dohwaji/Canvas'
import { useEffect, useSyncExternalStore } from 'react'
import { PICTURES } from '../games/puzzle/pictures'
import { addFamily, familyPhotos, FAMILY_MAX, loadFamily, removeFamily, subscribeFamily } from '../games/puzzle/photos'
import { puzzleStore, setPuzzleSettings } from '../games/puzzle/progress'
import { fishingSettings, fishingStore, kidFishing, setFishingSettings } from '../games/sangsang-dohwaji/fishing/progress'
import type { MissionsOn } from '../games/sangsang-dohwaji/fishing/logic'

/* 부모 설정 안 「괴물 그림판」(블록 놀이 안) · 「상상도화지」(따라 쓰기 안) 항목 — 2026-11-30 추가
   부모 설정을 열 때만 불러옴 (React.lazy) */

function Seg<T extends string | number>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return <div className="seg">{options.map(([v, label]) => <Tap key={String(v)} aria-pressed={v === value} onTap={() => onChange(v)}>{label}</Tap>)}</div>
}
const KIDS: KidKey[] = ['hyeong', 'dong', 'both']

/* 16차: 형 방 괴물 연구소 */
function LabSettings() {
  const st = labStore.use()
  const n = SLOT_LIST.filter((x) => x !== 'color').reduce((a, x) => a + owned(st)[x].length, 0)
  return (
    <>
      <div className="name-row">부품 모두 열기<Seg value={st.all ? 1 : 0} options={[[0, '선물로 하나씩'], [1, '모두 열기']]} onChange={(v) => labStore.patch({ all: v === 1 })} /></div>
      <p className="note">처음에는 부위마다 부품 4개가 나오고, 「손님 주문」을 하나 해낼 때마다 새 부품이 하나 나와요. 「모두 열기」를 켜면 부품 74개와 색 8개를 바로 다 쓸 수 있어요 (끄면 받은 부품만 다시 나와요). 색은 물감을 섞어 한 번 만들면 다음부터 바로 고를 수 있어요.</p>
      <p className="note">지금 쓸 수 있는 부품 {n}개 · 앨범에 괴물 {st.album.length}마리 (옮겨 온 옛 괴물 {st.album.filter((m) => m.old).length}마리) · 해낸 손님 주문 {st.orders}개 · 끝낸 판 {st.rounds}번</p>
      <p className="note">앨범은 최근 {ALBUM_MAX}마리까지예요. 넘으면 오래된 것부터 정리하고, 하트를 누른 괴물과 옛 도감에서 옮겨 온 괴물은 남겨요. 주문이 어려워지는 정도는 「배움 기록」의 한글·수 단계를 따라가요.</p>
    </>
  )
}
export function MonsterSettings() { return ROOM === 'hyeong' ? <LabSettings /> : <OldMonsterSettings /> }
function OldMonsterSettings() {
  const st = monsterStore.use()
  const sent = sharedMonsters.use().list
  const s = useSettings()
  const kidName = (k: KidKey) => (k === 'both' ? '둘이 같이' : nameOf(s, k))
  const set = st.settings
  const [armed, setArmed] = useState(false)
  const hy = st.kids.hyeong
  return (
    <>
      <div className="name-row">🎲 뒤죽박죽 버튼<Seg value={set.dice ? 1 : 0} options={[[1, '켜기'], [0, '끄기']]} onChange={(v) => setMonsterSettings({ dice: v === 1 })} /></div>
      <div className="name-row">끌어다 붙이기 (형)<Seg value={set.drag ? 1 : 0} options={[[1, '켜기'], [0, '끄기 (누르기만)']]} onChange={(v) => setMonsterSettings({ drag: v === 1 })} /></div>
      <div className="name-row">장난 대사 (방귀 등)<Seg value={set.prank ? 1 : 0} options={[[1, '그대로'], [0, '다른 대사로']]} onChange={(v) => setMonsterSettings({ prank: v === 1 })} /></div>
      <div className="name-row">형 레벨<Seg value={set.level} options={[[0, `자동 (지금 ${monsterLevel(hy.made, hy.copyOk)})`], [1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']]} onChange={(v) => setMonsterSettings({ level: v })} /></div>
      <p className="note">레벨 1: 빈 부위 자동 · 2: 물감 통·따라 만들기(2곳) · 3: 6곳(머리·몸통·다리·팔·날개·뿔) 다 골라야 합체 · 4~: 이름을 먼저 맞혀 보기. 괴물 5마리를 만들면 2, 따라 만들기 3번마다 한 단계씩 올라가요.</p>
      <h3>부품 켜고 끄기</h3>
      <div className="toggles">
        {SLOTS.flatMap((sl) => PARTS[sl].map((p) => {
          const key = sl + ':' + p.id
          const on = !set.off.includes(key)
          return (
            <Tap key={key} className="toggle" aria-pressed={on} onTap={() => setMonsterSettings({ off: on ? [...set.off, key] : set.off.filter((x) => x !== key) })}>
              <span className="box">{on ? '✔' : ''}</span><span>{SLOT_NAME[sl]} · {p.name}</span>
            </Tap>
          )
        }))}
      </div>
      <h3>우리 아이 기록</h3>
      {KIDS.map((k) => {
        const r = st.kids[k]
        if (!r?.made) return null
        return <p key={k} className="note">{kidName(k)}: 만든 괴물 {r.made}마리 · 도감 {Object.keys(r.dex).length}마리 · 따라 만들기 성공 {r.copyOk}번 · 밥 주기 {r.fed}번</p>
      })}
      {!KIDS.some((k) => st.kids[k]?.made) && <p className="note">아직 기록이 없어요.</p>}
      <p className="note">만들 수 있는 괴물 {allCombos().length.toLocaleString()}가지 · 특별한 이름 {Object.keys(NAMES).length}마리 (나머지는 「다리+몸통+머리」 자동 이름). 부품은 src/games/monster-maker/data/parts.json, 이름은 monsters.json 에 있어요.</p>
      <p className="note">상상도화지로 보낸 괴물 {sent.length}/{MY_MONSTERS_MAX}마리{sent.length >= MY_MONSTERS_MAX ? ' — 꽉 찼어요. 새로 보내면 가장 오래된 괴물부터 서랍에서 빠져요.' : ''}</p>
      {sent.length > 0 && (
        <Tap className="danger" onTap={() => {
          if (!armed) { setArmed(true); setTimeout(() => setArmed(false), 3000); return }
          setArmed(false); sharedMonsters.set({ version: 2, list: [] })
        }}>{armed ? '한 번 더 누르면 비워져요' : '「내 괴물」 서랍 비우기'}</Tap>
      )}
    </>
  )
}

/** 25번 1장: 누르면 나오는 영어 (상상도화지·괴물 연구소·문장 기차가 같이 씀, 방마다) */
export function TapEnglish() {
  const s = useSettings()
  return (
    <>
      <h3>누르면 나오는 영어 (이 방)</h3>
      <div className="name-row">우리말 뜻도 같이<Seg value={(s.koToo ?? isBabyRoom()) ? 1 : 0} options={[[1, '켜기'], [0, '끄기']]} onChange={(v) => settingsStore.patch({ koToo: v === 1 })} /></div>
      <div className="name-row">누르는 간격<Seg value={s.paceMs ?? 1500} options={[[1000, '빠르게 1초'], [1500, '보통 1.5초'], [2000, '천천히 2초']]} onChange={(v) => settingsStore.patch({ paceMs: v })} /></div>
      <p className="note">누르면 언제나 영어로 말하고, 낱말이 끝나야 다음 것이 눌려요. 답답해하면 「빠르게」로 바꿔 주세요.</p>
    </>
  )
}

export function DohwajiSettings() {
  const st = dohwajiStore.use()
  const s = useSettings()
  const set = st.settings
  const kidName = (k: KidKey) => (k === 'both' ? '둘이 같이' : nameOf(s, k))
  return (
    <>
      <div className="name-row">찾기·세기 놀이 (형)<Seg value={set.quiz ? 1 : 0} options={[[1, '켜기'], [0, '끄기']]} onChange={(v) => setDohwajiSettings({ quiz: v === 1 })} /></div>
      <div className="name-row">동물 사는 곳 반응 (형)<Seg value={set.habitat ? 1 : 0} options={[[1, '켜기'], [0, '끄기']]} onChange={(v) => setDohwajiSettings({ habitat: v === 1 })} /></div>
      <div className="name-row">형 레벨<Seg value={set.level} options={[[0, `자동 (지금 ${drawLevel(st.kids.hyeong?.projects.length ?? 0)})`], [1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']]} onChange={(v) => setDohwajiSettings({ level: v })} /></div>
      <p className="note">레벨 1: 계절+땅 · 2: 날씨 · 3~: 하늘(낮·노을·밤), 크기·뒤집기, 세기 놀이, 만들기 놀이 6개 전부 · 5: 10까지 세기. 만들기 놀이를 완성할수록 천천히 올라가요.</p>
      <TapEnglish />
      <h3>서랍 켜고 끄기</h3>
      <div className="toggles">
        {STICKER_DATA.drawers.map((d) => {
          const on = !set.drawersOff.includes(d.id)
          return <Tap key={d.id} className="toggle" aria-pressed={on} onTap={() => setDohwajiSettings({ drawersOff: on ? [...set.drawersOff, d.id] : set.drawersOff.filter((x) => x !== d.id) })}><span className="box">{on ? '✔' : ''}</span><span>{d.icon} {d.name}</span></Tap>
        })}
      </div>
      <h3>우리 아이 기록 · 갤러리</h3>
      {KIDS.map((k) => <KidGallery key={k} k={k} name={kidName(k)} rec={st.kids[k]} />)}
      <p className="note">스티커는 src/games/sangsang-dohwaji/data/stickers.json, 만들기 놀이는 projects.json 에 있어요. 그림은 이 기기에만 저장돼요.</p>
      <FishingSettingsBox kidName={kidName} />
    </>
  )
}

/* 앱개선 D: 🎣 풍덩 낚시 놀이 */
function FishingSettingsBox({ kidName }: { kidName: (k: KidKey) => string }) {
  fishingStore.use()
  const f = fishingSettings()
  const MK: [keyof MissionsOn, string][] = [['color', '색'], ['shape', '모양'], ['number', '숫자'], ['letter', '글자']]
  return (
    <>
      <h3>🎣 풍덩 낚시 놀이</h3>
      <div className="name-row">낚시 놀이<Seg value={f.on ? 1 : 0} options={[[1, '켜기'], [0, '끄기']]} onChange={(v) => setFishingSettings({ on: v === 1 })} /></div>
      <div className="toggles">
        {MK.map(([k, label]) => <Tap key={k} className="toggle" aria-pressed={f.missions[k]} onTap={() => setFishingSettings({ missions: { ...f.missions, [k]: !f.missions[k] } })}><span className="box">{f.missions[k] ? '✔' : ''}</span><span>든든이 부탁: {label}</span></Tap>)}
        <Tap className="toggle" aria-pressed={f.clean} onTap={() => setFishingSettings({ clean: !f.clean })}><span className="box">{f.clean ? '✔' : ''}</span><span>바다 청소 (쓰레기 치우기)</span></Tap>
        <Tap className="toggle" aria-pressed={f.vibrate} onTap={() => setFishingSettings({ vibrate: !f.vibrate })}><span className="box">{f.vibrate ? '✔' : ''}</span><span>물었을 때 짧은 진동</span></Tap>
        <Tap className="toggle" aria-pressed={f.english} onTap={() => setFishingSettings({ english: !f.english })}><span className="box">{f.english ? '✔' : ''}</span><span>영어로도 한 번 (빨강, red!)</span></Tap>
      </div>
      <div className="name-row">형 낚시 레벨<Seg value={f.level} options={[[0, `자동 (지금 ${kidFishing('hyeong').get().level})`], [1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']]} onChange={(v) => setFishingSettings({ level: v })} /></div>
      <p className="note">레벨 1~2: 물고기 6마리·낚아챌 시간 3초·색 부탁 · 3~4: 7마리·2초·색·모양·숫자·종류 부탁, 분리수거 통 3개, 노을·밤 낚시터 · 5: 8마리·1.5초·글자·두 가지 조건. 부탁을 첫 번에 들어줄수록 천천히 올라가요. 낚아채기는 화면을 위로 휙 쓸어올리거나 오른쪽 아래 「휙!」 버튼.</p>
      {KIDS.map((k) => {
        const r = kidFishing(k).get()
        if (!r.plays && !r.seen.length) return null
        return <p key={k} className="note">{kidName(k)}: 풍덩 낚시 {r.plays}판 · 부탁 첫 번에 들어준 비율 {r.missions ? Math.round((r.firstTry / r.missions) * 100) : 0}% · 만난 친구 {r.seen.length}/12 · 치운 쓰레기 {r.trash}개{r.badges.length ? ' · 배지 ' + r.badges.join(', ') : ''}</p>
      })}
      <p className="note">물고기는 src/games/sangsang-dohwaji/data/fishing.json, 부탁 문장은 fishing-missions.json 에 있어요. 내 수족관 친구는 상상도화지 「내 물고기」 서랍에 나와요.</p>
    </>
  )
}

function KidGallery({ k, name, rec }: { k: KidKey; name: string; rec?: { projects: string[]; specials: string[]; drawn: number } }) {
  const list = galleryOf(k).use().list
  const [armed, setArmed] = useState<string | null>(null)
  const refs = useRef<Record<string, SVGSVGElement | null>>({})
  if (!list.length && !rec?.drawn) return null
  return (
    <div className="row">
      <p className="note">
        {name}: 그린 그림 {rec?.drawn ?? 0}장 · 갤러리 {list.length}/{GALLERY_MAX}장{list.length >= GALLERY_MAX ? ' (꽉 참 — 지워야 새 그림이 저장돼요)' : ''} ·
        완성한 만들기 놀이 {rec?.projects.length ?? 0}개 · 특별한 나라 {rec?.specials.length ?? 0}/{WORLDS.specials.length}개
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
        {[...list].reverse().map((p) => (
          <div key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <SceneView ref={(el) => { refs.current[p.id] = el }} scene={p.scene} ctx={{}} />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <Tap className="toolbtn" onTap={() => void savePng(refs.current[p.id], p)}>🖼️ 이미지로 저장</Tap>
              <Tap className="danger" onTap={() => {
                if (armed !== p.id) { setArmed(p.id); setTimeout(() => setArmed(null), 3000); return }
                setArmed(null); deletePicture(k, p.id)
              }}>{armed === p.id ? '한 번 더' : '🗑️'}</Tap>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** 그림을 PNG 로 내려받기 (부모 설정에서만 — 가족에게 보내기용) */
async function savePng(svg: SVGSVGElement | null | undefined, p: Picture) {
  if (!svg) return
  const clone = svg.cloneNode(true) as SVGSVGElement
  /* 21차: 그림 파일 스티커·괴물은 바깥 주소라 한 장으로 만들 때 안 보임 → 그림 안에 넣음 */
  await Promise.all([...clone.querySelectorAll('image')].map(async (im) => { const h = im.getAttribute('href') ?? ''; if (h && !h.startsWith('data:')) im.setAttribute('href', await asData(h)) }))
  clone.setAttribute('width', '1600'); clone.setAttribute('height', '1000')
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }))
  try {
    const img = new Image()
    await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('그림을 읽지 못했어요')); img.src = url })
    const c = document.createElement('canvas')
    c.width = 1600; c.height = 1000
    c.getContext('2d')!.drawImage(img, 0, 0, 1600, 1000)
    const a = document.createElement('a')
    a.href = c.toDataURL('image/png')
    a.download = `상상도화지-${p.day}-${p.id}.png`
    document.body.appendChild(a); a.click(); a.remove()
  } finally { URL.revokeObjectURL(url) }
}

/* 쏙쏙 퍼즐: 우리 가족 사진(이 기기에만), 그림 퍼즐 켜고 끄기, 기록 */
export function PuzzleSettings() {
  const st = puzzleStore.use()
  const s = useSettings()
  const photos = useSyncExternalStore(subscribeFamily, familyPhotos, familyPhotos)
  const file = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const [armed, setArmed] = useState<string | null>(null)
  useEffect(() => { void loadFamily() }, [])
  const kidName = (k: KidKey) => (k === 'both' ? '둘이 같이' : nameOf(s, k))
  return (
    <>
      <h3>📷 우리 가족 사진 퍼즐 ({photos.length}/{FAMILY_MAX}장)</h3>
      <p className="note">태블릿에 있는 사진을 고르면 퍼즐이 돼요. <b>사진은 이 태블릿 안에만 저장</b>되고 인터넷·게임방 주소·기록 백업 파일에는 올라가지 않아요. (태블릿을 바꾸면 다시 넣어 주세요)</p>
      <div className="start-row" style={{ justifyContent: 'flex-start' }}>
        <Tap className="toolbtn" disabled={photos.length >= FAMILY_MAX} onTap={() => file.current?.click()}>➕ 사진 넣기</Tap>
        <input ref={file} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={async (e) => {
          const f = e.target.files
          if (!f?.length) return
          setMsg('사진을 넣는 중…')
          try { const k = await addFamily(f); setMsg(`사진 ${k}장을 넣었어요.`) } catch (err) { setMsg('사진을 넣지 못했어요: ' + (err as Error).message) }
          e.target.value = ''
        }} />
      </div>
      {msg && <p className="note">{msg}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 10 }}>
        {photos.map((p) => (
          <div key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <img src={p.url} alt="" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 12 }} />
            <Tap className="danger" onTap={() => {
              if (armed !== p.id) { setArmed(p.id); setTimeout(() => setArmed(null), 3000); return }
              setArmed(null); void removeFamily(p.id)
            }}>{armed === p.id ? '한 번 더 누르면 지워져요' : '🗑️ 빼기'}</Tap>
          </div>
        ))}
      </div>
      <p className="note">세로 사진은 가운데를 정사각형으로 잘라서 써요. 얼굴이 가운데 있는 사진이 맞추기 좋아요.</p>
      <div className="name-row">형 레벨<Seg value={st.settings.level} options={[[0, `자동 (지금 ${st.kids.hyeong?.level ?? 1})`], [1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']]} onChange={(v) => setPuzzleSettings({ level: v })} /></div>
      <p className="note">동생: 5조각 네모·진한 그림자·탭→탭. 형 레벨 1: 5조각 · 2: 6조각 · 3: 6조각 볼록오목 · 4: 8조각 · 5: 9조각·그림자 없이(👀 보기). 앨범에서 아이가 조각 수를 직접 고를 수도 있어요(5·6·8·9·10). 힌트로 「대신 넣기」 없이 3번 완성하면 한 단계 위, 대신 넣기를 3번 넘게 쓴 판이 두 번 이어지면 한 단계 아래로 가요(「길 안내」는 세지 않아요).</p>
      <div className="name-row">힌트 나오는 시점<Seg value={st.settings.hintAt ?? 2} options={[[1, '실패 1번'], [2, '2번'], [3, '3번'], [0, '항상 보이기']]} onChange={(v) => setPuzzleSettings({ hintAt: v as 0 | 1 | 2 | 3 })} /></div>
      <p className="note">힌트 버튼(💡 든든이)은 처음엔 숨어 있다가, 조각을 그림판 엉뚱한 곳에 놓는 일이 이어지거나 15초 동안 가만히 있으면 나와요. 스스로 2조각을 더 맞추면 다시 들어가요. 처음 누르면 손가락이 길을 알려 주고(길 안내), 또 누르면 조각을 대신 넣어 줘요(동생은 바로 대신 넣기).</p>
      <h3>그림 퍼즐 켜고 끄기</h3>
      <div className="toggles">
        {PICTURES.map((p) => {
          const on = !st.settings.off.includes(p.id)
          return <Tap key={p.id} className="toggle" aria-pressed={on} onTap={() => setPuzzleSettings({ off: on ? [...st.settings.off, p.id] : st.settings.off.filter((x) => x !== p.id) })}><span className="box">{on ? '✔' : ''}</span><span>{p.name}</span></Tap>
        })}
      </div>
      <h3>우리 아이 기록</h3>
      {KIDS.map((k) => {
        const r = st.kids[k]
        if (!r?.plays) return null
        const top = Object.entries(r.counts).sort((a, b) => b[1] - a[1])[0]
        return <p key={k} className="note">{kidName(k)}: 맞춘 퍼즐 {r.plays}번 (서로 다른 그림 {Object.keys(r.done).length}개) · 주로 {top?.[0]}조각 · 힌트 길 안내 {r.guides ?? 0}번 · 대신 넣기 {r.helps}번</p>
      })}
      {!KIDS.some((k) => st.kids[k]?.plays) && <p className="note">아직 기록이 없어요.</p>}
    </>
  )
}

export default function NewGamesSettings({ which }: { which: 'monster' | 'dohwaji' | 'puzzle' }) {
  return which === 'monster' ? <MonsterSettings /> : which === 'puzzle' ? <PuzzleSettings /> : <DohwajiSettings />
}
