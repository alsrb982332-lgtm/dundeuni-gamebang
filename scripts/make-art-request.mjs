/* 19차 B: 그림 목록 하나로 public/art/art-manifest.json(앱이 읽음) 과 design/ART_REQUEST.md(아빠용 요청서)를 같이 만듦
   이미 넣은 그림(img)은 지우지 않고 남김.  node scripts/make-art-request.mjs */
import fs from 'node:fs'

const STYLE_KO = '오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음'
const STYLE_EN = 'original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children\'s picture book style, no text, no logo'
const DUN_KO = '초록 아기 공룡 「든든이」, 머리 위에 주황빛 둥근 등뼈 3개, 크림색 배, 짧고 통통한 꼬리'
const DUN_EN = 'a green baby dinosaur named Dundeuni with three rounded peach spikes on top of the head, cream belly, short chubby tail'

const FACES = [['happy', '기본 미소', 'gentle smile'], ['joy', '기쁨 (입 벌려 웃음)', 'joyful open-mouth smile'], ['surprise', '놀람', 'surprised, round mouth, raised brows'], ['cheer', '응원 (주먹 불끈, 한 팔 위로)', 'cheering with one fist raised'], ['think', '생각 중 (눈이 위로, 물음표)', 'thinking, eyes looking up, small question bubble'], ['sleepy', '졸림 (눈 감음, z)', 'sleepy with closed eyes and a small z'], ['shy', '수줍음 (웃는 눈, 볼 진하게)', 'shy with smiling closed eyes and deeper blush']]
const POSES = [['wave', '손 흔들기', 'waving one hand'], ['hooray', '만세', 'both arms up, hooray'], ['point', '가리키기', 'pointing to the side'], ['jump', '점프', 'jumping happily'], ['sit', '앉기', 'sitting on the ground']]

const items = []
for (const [f, ko, en] of FACES) items.push({ id: `dundeuni.${f}`, where: '든든이가 나오는 모든 화면 (인사·안내·축하·잠)', size: '440×500', wired: true, pose: ko, ko: `${DUN_KO}, ${ko}, 서 있는 모습, 전신`, en: `${DUN_EN}, ${en}, standing, full body` })
for (const [p, ko, en] of POSES) items.push({ id: `dundeuni.pose.${p}`, where: '댄스파티 춤 동작 · 축하 (예정)', size: '440×500', wired: false, pose: ko, ko: `${DUN_KO}, ${ko}, 기쁜 표정, 전신`, en: `${DUN_EN}, ${en}, happy face, full body` })
items.push({ id: 'baby-dundeuni.happy', where: '동생 방 아이콘·인사 (예정)', size: '440×500', wired: false, pose: '알껍질 모자를 쓴 아기 든든이', ko: `${DUN_KO}보다 더 어린 아기, 머리에 깨진 알껍질 모자, 미소`, en: `${DUN_EN}, even younger baby, wearing a cracked eggshell hat, smiling` })
for (const [k, ko, en] of [['tricera', '아기 트리케라톱스', 'baby triceratops'], ['stego', '아기 스테고사우루스', 'baby stegosaurus'], ['ptera', '아기 프테라노돈', 'baby pteranodon'], ['bronto', '아기 브라키오사우루스', 'baby long-neck brachiosaurus'], ['rex', '아기 티라노 (무섭지 않게, 이빨 없이)', 'baby t-rex, not scary, no teeth']])
  items.push({ id: `dino.${k}`, where: '공룡나라 · 공룡 친구 (예정)', size: '400×400', wired: false, pose: '미소 · 서기', ko: `${ko}, 파스텔 색, 미소, 전신`, en: `${en}, pastel colors, smiling, full body` })
items.push({ id: 'monster.friend', where: '괴물 그림판 첫 화면 (예정)', size: '400×400', wired: false, pose: '손 흔들기', ko: '털이 복슬복슬한 둥근 꼬마 괴물, 뿔 두 개, 외눈 아님, 전혀 무섭지 않게, 손 흔들기', en: 'a round fluffy little monster with two small horns, two eyes, not scary at all, waving' })
for (const [k, ko, en] of [['fish', '꼬마 물고기', 'little fish'], ['octopus', '꼬마 문어', 'little octopus'], ['whale', '아기 고래', 'baby whale']])
  items.push({ id: `sea.${k}`, where: '상상도화지 · 낚시 (예정)', size: '320×320', wired: false, pose: '미소', ko: `${ko}, 파스텔 색, 미소`, en: `${en}, pastel colors, smiling` })
for (const [k, ko, en] of [['dad', '아빠', 'dad'], ['mom', '엄마', 'mom'], ['hyeong', '형 (6~7살 남자아이)', 'big brother, about 6 years old boy'], ['dong', '동생 (3~4살 남자아이)', 'little brother, about 3 years old boy']])
  items.push({ id: `family.${k}`, where: '이름 쓰기 · 얼굴 친구가 없을 때 아바타 (예정)', size: '360×420', wired: false, pose: '미소 · 서기', ko: `${ko} 캐릭터 (실제 사람과 닮지 않게, 사진 사용 금지), 미소, 전신`, en: `${en} character (must not resemble any real person, do not use photos), smiling, full body` })

const path = 'public/art/art-manifest.json'
const old = fs.existsSync(path) ? JSON.parse(fs.readFileSync(path, 'utf8')).items ?? {} : {}
const out = { version: 1, note: '그림 파일을 public/art/ 에 넣고 그 id 의 img 에 파일 이름을 적으면 앱이 SVG 대신 그 그림을 씀 (WebP·배경 투명·100KB 이하). wired=false 는 아직 화면에 연결 전.', items: {} }
for (const it of items) out.items[it.id] = { img: old[it.id]?.img ?? null, size: it.size, wired: it.wired, where: it.where }
fs.writeFileSync(path, JSON.stringify(out, null, 2) + '\n')

let md = `# 🎨 그림 요청서 (ART_REQUEST)

아빠가 그림 생성 AI로 만들 그림 목록이에요. 이 파일은 \`node scripts/make-art-request.mjs\` 가 \`public/art/art-manifest.json\` 과 같이 만들어요 (목록을 고치려면 스크립트를 고치세요).

## 넣는 방법 (코드 수정 없음)
1. 그림을 **WebP, 배경 투명**으로 저장 (크기는 아래 표 — 화면에 보이는 크기의 2배까지, 한 장 **100KB 이하** 목표)
2. \`public/art/\` 에 넣기 (예: \`public/art/dundeuni.joy.webp\`)
3. \`public/art/art-manifest.json\` 에서 그 id 의 \`"img": null\` 을 \`"img": "dundeuni.joy.webp"\` 로 바꾸기
4. 커밋·push → 앱이 SVG 대신 그 그림을 씀 (\`wired: true\` 인 것만 지금 화면에 연결돼 있어요)

## ⚠️ 지킬 것
- **실제 아이 얼굴·사진을 AI에 넣지 않아요.** 가족 아바타도 실제 사람과 닮지 않게.
- 기존 만화·게임 캐릭터를 따라 하지 않아요 (프롬프트에 캐릭터·작품 이름 쓰지 않기).
- 무서운 모습(이빨·날카로운 발톱·어두운 색) 금지.

## 공통 스타일 문장 (모든 프롬프트 앞에 붙이기)
- **한국어**: ${STYLE_KO}
- **English**: ${STYLE_EN}

## 그림 목록

| id | 쓰이는 곳 | 크기(px) | 배경 | 표정·포즈 | 지금 연결 |
|---|---|---|---|---|---|
`
for (const it of items) md += `| \`${it.id}\` | ${it.where} | ${it.size} | 투명 | ${it.pose} | ${it.wired ? '✅' : '예정'} |\n`
md += '\n## 프롬프트 초안 (공통 스타일 문장 + 아래)\n\n'
for (const it of items) md += `### \`${it.id}\`\n- KO: ${STYLE_KO}, ${it.ko}\n- EN: ${STYLE_EN}, ${it.en}\n\n`
/* 20차: 알 팡팡에서 별을 쏘는 든든이 뒷모습 (없어도 놀이는 됨 — 들어오면 이 이름으로) */
md += `## 점토 동작 그림 (있으면 좋은 것)

### \`public/art/clay/motion/dundun-back.webp\` — 알 팡팡 든든이 뒷모습
지금 든든이와 같은 초록 점토 아기 공룡, 등을 보이고 선 모습 4칸(서기 · 왼쪽으로 기울기 · 오른쪽으로 기울기 · 두 팔 들기), 배경 투명, 빛은 왼쪽 위, 테두리 선 없음
`
fs.writeFileSync('design/ART_REQUEST.md', md)
console.log(`그림 ${items.length}개 → ${path}, design/ART_REQUEST.md`)
