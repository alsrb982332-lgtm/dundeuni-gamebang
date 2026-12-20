# 🦕 든든이 게임방 — 부모용 설명서

형제를 위한 교육 게임 6개를 **앱 하나**로 묶었어요. 태블릿 홈 화면 아이콘 하나로 열고, 인터넷이 없어도 돼요.
PC에서 고쳐서 올리면(배포) 태블릿에 자동으로 반영돼요.

- 주소: **https://alsrb982332-lgtm.github.io/dundeuni-gamebang/**
- 메인: 든든 공룡나라 · 따라 쓰기 놀이 · 든든 블록 놀이 · 상상 놀이
  - 상상 놀이 안: 함께 놀이 4가지 · 마음 날씨 · 반짝반짝 습관 놀이 · 상상도화지 · 쏙쏙 퍼즐 · 괴물 그림판

### 쏙쏙 퍼즐에 우리 가족 사진 넣기
어른 설정(⚙️ → 덧셈 답) › 「상상 놀이 › 쏙쏙 퍼즐」 › **➕ 사진 넣기** 에서 태블릿 사진을 고르면 퍼즐이 돼요 (최대 20장).
사진은 **그 태블릿 안에만** 저장돼요. 인터넷·게임방 주소·기록 백업 파일에는 올라가지 않으니, 태블릿을 바꾸면 다시 넣어 주세요.
(게임방 주소는 공개라서, PC의 `추가 개발 앱/퍼즐맞추기` 사진을 앱에 넣어 배포하면 누구나 볼 수 있게 돼요 — 그래서 이렇게 해요)

---

## 1. 처음 한 번: GitHub 준비 (이미 했으면 건너뛰기)

1. https://github.com 에서 가입 → 오른쪽 위 **+** → **New repository** → 이름 `dundeuni-gamebang`, **Public** → **Create repository**
2. 저장소 → **Settings** → 왼쪽 **Pages** → **Source** 를 **GitHub Actions** 로
3. PC에서 올릴 권한 주기 (자동 배포 파일을 올리려면 `workflow` 권한이 필요해요). VS Code 터미널에서:
   ```
   gh auth refresh -h github.com -s workflow
   gh auth setup-git
   ```
   브라우저가 열리면 코드를 넣고 **Authorize** 를 눌러요.

## 2. 태블릿에 설치하기 (홈 화면에 추가)

- **안드로이드 (Chrome)**: 주소를 연 뒤 오른쪽 위 **⋮** → **「홈 화면에 추가」** 또는 **「앱 설치」**
- **아이패드 (Safari)**: 주소를 연 뒤 **공유 버튼(□↑)** → **「홈 화면에 추가」**

홈 화면의 든든이 아이콘으로 열면 주소창 없이 전체 화면으로 떠요. 한 번 연 뒤에는 **비행기 모드에서도** 게임 6개가 모두 돼요.

## 3. 화면 고정 (아이가 게임방 밖으로 못 나가게)

게임방 → 오른쪽 위 ⚙️ → 어른 확인(덧셈) → **「화면 고정 설정 방법 보기」** 에 그림으로 나와요.

- **안드로이드 「앱 고정」**: 설정 → 보안 및 개인정보 보호 → 기타 보안 설정 → **앱 고정** 켜기, 「고정 해제 전 잠금 화면 열기」도 켜기 → 게임방을 연 상태에서 **최근 앱 버튼** → 게임방 아이콘 → **「이 앱 고정」**. 풀 때는 **뒤로 + 최근 앱을 동시에 길게**.
- **아이패드 「사용법 유도」**: 설정 → 손쉬운 사용 → **사용법 유도** 켜기, 암호 설정 → 게임방을 연 상태에서 **상단(또는 홈) 버튼 3번** → 시작. 풀 때는 같은 버튼 3번 → 암호 → 종료.

(OS 버전에 따라 메뉴 이름이 조금 다를 수 있어요.)

## 4. 어른 설정 (게임방 메인 오른쪽 위 ⚙️ → 덧셈 답)

**📊 어떤 놀이를 많이 했을까?**(맨 위 — 게임마다 연 횟수·최근 7일·논 시간·마지막으로 한 날, 영어 마을 놀이 5개처럼 게임 안 놀이도) · 아이 이름(이 태블릿에만 저장) · 아바타 · 하루 놀이 시간 · 쉬는 시간 알림 · 소리 크기 · 게임 켜고 끄기 ·
엄마·아빠 목소리 녹음(이 태블릿에만 저장) · 기록 내보내기/가져오기 · 화면 고정 안내 · 버전

> 아이 실명·사진·목소리는 **코드나 저장소에 넣지 않아요.** 이름과 녹음은 태블릿 안에만 있어요.

## 5. 고치고 배포하기

1. VS Code 에서 수정 (또는 Claude Code 에게 부탁)
2. Claude Code 에게 **"배포해 줘"** 라고 하거나, 터미널에서 `git push`
3. 2~3분 뒤 자동 배포 (GitHub 저장소 → **Actions** 탭에서 진행 상황 확인)
4. 태블릿에서 게임방을 **완전히 닫았다가 다시 열면** 새 버전 (게임 중에는 새로고침되지 않고, 게임방 메인에 있을 때 조용히 바뀌어요)

### 컴퓨터·태블릿에서 미리 해 보기

```
npm install             (처음 한 번)
npm run dev             (컴퓨터 브라우저에서 http://localhost:5173)
npm run dev -- --host   (같은 와이파이의 태블릿에서: 터미널에 나온 Network 주소를 태블릿 브라우저에 입력)
npm test                (자동 시험)
npm run build           (배포용 파일 만들기)
```

## 6. 새 게임 추가하기

`src/games/registry.ts` 의 `GAMES` 목록에 **한 줄** 추가하면 메인 화면에 나와요.

```ts
{ id: 'my-game', name: '새 게임', color: '#88CCEE', kind: 'legacy', src: 'legacy/my-game/index.html' },
```

- HTML 파일 하나짜리 게임은 `public/legacy/my-game/index.html` 에 넣어요.
- 카드 그림은 `src/shared/art/svg.ts` 의 `GAME_ART` 에 같은 id 로 추가해요 (없으면 든든이 그림).
- 메인 카드 없이 **다른 게임 안에** 넣으려면 `host: '그 게임 id'` 를 붙여요 (예: 괴물 그림판 = `host: 'blocks'`). 그 게임 첫 화면의 입구 버튼으로 들어가고, 집 버튼을 누르면 그 게임으로 돌아가요.

## 7. 상황·습관 데이터 추가

**마음 날씨 상황** — `src/games/maeum-nalssi/data/situations.json` 에 하나 추가하면 코드 수정 없이 게임에 나와요.

```json
{
  "id": 16,
  "modes": ["dong", "hyeong"],
  "story": "{동생가} 비눗방울을 잡았어!",
  "emotion": "happy",
  "friend": "동생",
  "bg": "park",
  "props": [{ "e": "🫧", "x": 64, "y": 40, "anim": "float" }],
  "actions": [
    { "icon": "👏", "label": "박수 쳐 주기", "good": true, "reply": "{동생가} 활짝 웃었어!" },
    { "icon": "🙈", "label": "모른 척하기", "good": false }
  ]
}
```

- `modes`: `"dong"`(동생 모드) / `"hyeong"`(형 모드). 동생 모드는 `happy`·`sad` 만 나와요.
- `emotion`: happy 기뻐요 · sad 슬퍼요 · angry 화나요 · scared 무서워요 · surprised 놀라요 · upset 속상해요
- `friend`: `형` · `동생`(설정한 아바타로 그려짐) 또는 bear · bunny · chick · cat · puppy
- 이름 자리표시자: `{형}` `{동생}` — 조사는 `{형이}` `{동생가}` 처럼 쓰면 이름에 맞춰 바뀌어요.

**생활 습관(반짝반짝 습관 놀이)** — 아직 1단계(그대로 넣기)라서 원본 `legacy/banjjak-habits/src/data/habits.json` 을 고친 뒤 `npm run legacy` 로 복사본을 다시 만들어요. (2단계로 옮기면 `src/games/banjjak-habits/data/` 에서 바로 고치게 돼요)

**공룡 도와주기 친구** — `public/legacy/dino/rescue.json` 의 `friends` 에 하나 추가하면 코드 수정 없이 나와요.

```json
{ "id": "parasaurolophus", "dino": "파라사우롤로푸스", "world": "forest", "need": "hungry", "tools": ["leaf"], "action": "feed", "modes": ["dong", "hyeong"],
  "intro": "어? 파라사우롤로푸스가 뒤집혀서 못 일어나나 봐.", "needSay": "배가 고파서 기운이 없대. 뭘 주면 좋을까?",
  "hint": "음~ 파라사우롤로푸스는 나뭇잎을 좋아해.", "thanks": "고마워, {이름}! 이제 힘이 나!" }
```

- `dino`: 공룡 도감에 있는 이름 · `world`: grassland(초원)·forest(숲)·sea(바다)·volcano(화산 마을)·sky(하늘)
- `tools`: grass·leaf·meat·fish·water·medicine·shot·bandage·blanket·ointment·hug·scissors (여러 개면 그중 아무거나 정답)
- `action`: feed(먹이기)·heal(치료)·rub(문지르기)·cover(덮어 주기)·hug(안아 주기)·free(풀어 주기) · `modes`: dong(동생)·hyeong(형)

**괴물 그림판 부품** — `src/games/monster-maker/data/parts.json` 에 부품을 하나 추가하면 조합이 저절로 늘어요 (머리 하나 = 12마리 더).
이름·대사가 없는 조합은 「다리 별명 + 몸통 별명 + 머리 별명(이)」 자동 이름(예: 통통 젤리구름이)을 쓰고, 어른 설정에 목록이 나와요. 이름은 `monsters.json` 에 넣으면 돼요.
그림은 `src/games/monster-maker/MonsterArt.tsx` 에 같은 id 로 그려야 해요 (없으면 빈 칸).

```json
{ "id": "E", "name": "구름 머리", "nick": "구름", "color": "#EAF2FF", "top": -120, "sound": "몽글몽글~", "sfx": "bubble", "fx": "blink", "pitch": 1.3 }
```

**상상도화지 스티커** — `src/games/sangsang-dohwaji/data/stickers.json` 에 하나 추가하면 코드 수정 없이 서랍에 나와요 (그림이 아직 없으면 별 동그라미).

```json
{ "id": "kangaroo", "drawer": "animal", "name": "캥거루", "place": "ground", "h": 160, "counter": "마리", "motion": "hop", "likes": ["hot"], "tap": "깡충!", "hint": "캥거루는 주머니가 있어~" }
```

- `place`: ground(땅)·road(길)·water(물 — 없으면 연못을 같이 만듦)·sky(하늘)·rail(기찻길을 같이 깖) · `h`: 키 (도화지 높이 1000 기준)
- `motion`: drive·fly·float·swim·walk·wander·hop·bob·sway·wave·drift·none · `likes`: cold·hot·water·forest·farm·home (동물이 사는 곳)

**상상도화지 만들기 놀이** — `projects.json` 에 나라(world)·미리 놓을 것(preset)·든든이 부탁(asks)을 적으면 놀이가 하나 늘어요.

### 물고기 추가 (풍덩 낚시 놀이)

상상도화지 첫 화면 「🎣 낚시 놀이」 — 장난감 물고기를 자석 낚싯줄로 낚아 양동이 놀이를 하고 바다로 놓아줘요. 물고기는 `src/games/sangsang-dohwaji/data/fishing.json` 에 있어요.

물고기 사이에 **장난감**도 가끔(넷에 하나쯤) 걸려요: 🤖 로봇 · 곰 인형 · 장난감 자동차 · 공 · 고무 오리 · 장난감 로켓. 장난감은 `"toy": true` 이고 입 대신 위쪽 고리에 자석이 붙어요 (그림은 `fishing/FishArt.tsx`). 모든 물고기·장난감에 영어 이름 `en` 이 있어서 영어 마을 「🎣 영어 낚시」에서 그대로 써요.

```json
{ "id": "dolphin", "name": "돌고래", "size": "l", "speed": 1, "colors": ["blue", "purple"], "fact": "돌고래는 휘파람 소리로 친구를 불러!", "hint": "점프를 잘하는 친구!" }
```

- `size`: s·m·l (줄 세우기 놀이에 씀) · `speed`: 1 = 보통 · `colors`: red·orange·yellow·green·blue·purple 중에서 · `bigCatch: true` = 왕물고기(릴 세 번 감기)
- `fact`: 처음 잡았을 때 들려주는 한마디 (사실과 다르거나 무서운 내용은 빼 주세요) · `hint`: 「돌고래를 잡아 볼까? 점프를 잘하는 친구!」
- 그림은 `src/games/sangsang-dohwaji/fishing/FishArt.tsx` 에 같은 id 로 그려요. 그림이 없으면 동글 물고기 모양으로 나와요. 입 위치(`MOUTH`)·크기(`HALF`)도 같이 적어 주세요.
- 든든이 부탁 문장은 `fishing-missions.json` (레벨마다 나오는 부탁 종류). 내 수족관에서 만난 친구는 상상도화지 「🐠 내 물고기」 서랍에 스티커로 나와요.
- 넣은 뒤 `npm test` 로 빠진 칸이 있는지 검사해요. 부모 설정 → 상상도화지에서 낚시 놀이·부탁 종류·바다 청소·진동·영어를 켜고 끌 수 있어요.

### 숫자 카드 세트 추가

따라 쓰기에서 숫자(1~10)를 다 쓰면 「숫자 친구 카드」가 나와요: 읽기 세 가지(삼·셋·three) → 그 수만큼 물건이 하나씩 나오며 같이 세기 → 「자동차 세 대!」.
물건은 `public/legacy/trace/numbers.json` 에서 읽고, 같은 숫자를 또 쓰면 다음 세트가 나와요. **세트를 하나 더 넣으면 코드 수정 없이** 번갈아 나와요.

```json
{ "item": "bus", "name": "버스", "counter": "대", "emoji": "🚌", "fact": "버스는 사람이 많이 타요!" }
```

- `counter`: 세는 말(개·마리·대·송이·짝…). 문장은 「이름 + 한·두·세·네… + 세는 말」로 자동으로 만들어요.
- `emoji` 대신 `draw` 로 간단한 그림: wheel(바퀴)·leg(다리)·tentacle(문어 다리)·finger(손가락)·color(색 동그라미, `colors` 에 색을 숫자만큼)·pin(볼링핀). `with`: 옆에 크게 보여 줄 주인공(세지 않음).
- 이모지는 오래된 태블릿에서도 나오는 것만 써 주세요. 넣은 뒤 `npm test` 를 돌리면 빠진 칸이 있는지 검사해요.
- 영어 읽기(three)는 부모 설정 「영어 목소리」에서 끌 수 있어요. 영어 목소리가 없는 태블릿은 글자만 보이고 소리는 건너뛰어요.

### 영어 마을 단어 추가

든든 영어 마을의 놀이 5개는 `src/games/english-town/data/words.json` 단어 목록 하나를 같이 써요. 한 줄 넣으면 풍선 팡·앵무새·심부름 등에 나와요.

```json
{"id":"panda","en":"panda","ko":"판다","category":"animal","level":2,"firstSound":"p","letters":5,"pic":"🐼"}
```

- `level`: 1 = 이미 아는 쉬운 단어, 2 = 새 단어 (쉬운 단어 대부분이 별 2개가 되면 한 판에 하나씩 섞여 나와요).
- `pic`: 오래된 태블릿에서도 나오는 이모지. 색깔은 `color:#F0605D`, 숫자는 `num:3`. 3글자 낱말에 `"cvc": true` 를 붙이면 별 잇기(첫 글자 채우기)에 나와요. 첫소리가 글자 소리와 다르면(sheep·chair) `"ph": false`.
- 알파벳 기차 글자 순서·낱말은 `data/phonics.json`, 심부름 문장 재료는 `data/sentences.json`.
- 소리: ① 부모 설정 「엄마·아빠 목소리 녹음」의 「든든 영어 마을 (낱말)」「(첫소리)」 녹음 → ② `public/audio/en/words/<id>.mp3`·`phonics/<글자>.mp3` 파일(넣고 `public/audio/en/manifest.json` 에 적기) → ③ 기기 영어 목소리. **첫소리(/b/)는 기계 목소리가 「비」로 읽어서, 녹음이 없으면 「B… bear」처럼 대표 낱말로 대신해요.**
- 부모 설정 「🏡 든든 영어 마을」: 한국어 뜻 켜기/끄기 · 단계 · 아이별 기록(만난 단어·별 3개·어려운 단어 Top 5·놀이별 횟수) · 단어 켜고 끄기 · 영어 소리 테스트.
- 노는 사람(형 · 동생=아기 모드 · 둘이 번갈아)은 영어 마을 지도 오른쪽 위 버튼으로 바꿔요. 앵무새 녹음은 그 판 동안만 메모리에 있고 저장되지 않아요.

### 영어 마을 확장 과정 (그림책 · 자주 보는 단어 · 소리 합치기 · 전화 놀이 · 노래방)

- **🎣 영어 낚시** (2026-12-07): 상상도화지 낚시터를 영어로 — 부탁 「Catch a red one!」「Find number 3!」「Find the letter B!」「Catch the robot!」 → 영어로 세어 보기(One, two…) → 「Bye-bye, red crab!」. 아기 모드는 물고기를 콕 누르는 쉬운 낚시. 만난 친구는 상상도화지 「내 수족관」과 같이 씀. 화면 `english-town/courses/fishing/EnFishing.tsx`, 영어 말 `fishing/voice-en.json`(fse_*).
- 지도·오늘 갈 길의 집 그림은 이모지 대신 게임방 그림체 SVG (`english-town/HouseIcon.tsx`). 놀이 화면 위에는 정보 띠(집 그림·이름·영어 이름·노는 방법, `PlayHeader.tsx`).
- **따라 말하기 확인** (앵무새·전화 놀이, `SayCheck.tsx`): 👂 듣기 → 🎤 꾹 누르고 말하기(목소리 막대) → ✅ 목소리가 잘 들렸는지 소리 크기로 확인(발음 채점 없음). 들렸으면 내 목소리를 다시 들려주고 저절로 다음, 안 들렸으면 「조금 더 크게!」(3번째엔 괜찮아 하고 넘어감). 가만히 있으면 따라 하라고 다시 알려 줌.

지도에 건물이 늘었어요: 📚 그림책 도서관 · 👀 자주 보는 단어 · 🏭 소리 합치기 공장 · 📞 든든이 전화 놀이 · 🔤 파닉스 2단계(🔒 부모 설정에서 열기) + 우체통. 지도 위 「오늘 갈 길」(요일마다 배우기 1개 + 복습 1개)을 다 가면 우체통에 편지가 오고, 편지 5통마다 마을 꾸미기 아이템(나무·그네·분수 …)을 지도에 끌어다 놓아요. 연속 일수는 보이지 않고, 놓친 날은 쌓이지 않아요.

| 내용 | 파일 |
|---|---|
| 그림책 12권 (레벨별 4권, 한 쪽 한 문장) | `src/games/english-town/data/books.json` |
| 자주 보는 단어 20개 · 빈칸 문장 | `data/sight-words.json` |
| 소리 합치기 낱말 · 끝소리 가족 · 파닉스 2단계(sh ch th ck) | `data/blending.json` |
| 전화 놀이 주제 8개 (4턴씩) | `data/talks.json` |
| 오늘의 학습 요일표 기본값 | `data/daily-plan.json` (부모 설정에서 요일마다 바꿀 수 있음) |
| 우체통 아이템 | `data/town-items.json` + 그림 `daily/TownItem.tsx` |
| 노래방 챈트 32곡 (알파벳 26 + 주제 6) | `data/songs.json` |

- 모든 글·노래는 새로 쓴 오리지널이에요. 그림책 문장은 6단어 이내, 낱말은 `words.json` + 자주 보는 단어 + `books.json` 의 `extra` 안에서만 (`npm test` 가 검사).
- **녹음하면 더 좋아지는 것** (부모 설정 「엄마·아빠 목소리 녹음」): 「든든 영어 마을 (첫소리)」 26개 + sh·ch·th·ck — 소리 합치기는 녹음이 없으면 글자 이름(「C. A. T.」)으로 읽어요 · 「(그림책 문장)」 · 「(전화 놀이 친구 말)」. 파일로 넣을 때는 `public/audio/en/phonics/<글자>.mp3` 와 manifest.json.
- 전화 놀이·편지의 아이 이름은 부모 설정 「영어 이름」에 영어 철자로 적으면 영어 목소리가 읽어요(이 태블릿에만 저장). 비우면 이름만 한국어 목소리로 읽어요.
- 🖨️ 활동지: 부모 설정 → 🏡 든든 영어 마을 → 「활동지 인쇄」 — 알파벳 따라 쓰기 · 단어 따라 쓰기 · 색칠하고 말하기 · 단어 카드 8장 (A4 흑백, 이번 주에 만난 낱말로 자동, 직접 고르기도 됨).
- **🎤 노래방은 만들어 두고 꺼 둔 상태**예요 (`src/games/english-town/course.ts` 의 `SONG_ROOM = false`). 개발 서버(`npm run dev`)에서만 지도에 「든든이 노래방 🔧」으로 보여요. 켤 때: ① `SONG_ROOM = true` ② 음원 파일이 있으면 `public/audio/en/songs/<노래 id>.mp3` + manifest.json `songs` ③ 음성 AI 를 붙일 때는 `courses/song-room/engine.ts` 의 `setSongVoice()` 자리에 연결 — **API 열쇠는 공개 저장소에 절대 넣지 않고** 부모 설정에서 입력해 그 기기에만 저장해요.

## 8. 문제가 생겼을 때

| 증상 | 해결 |
|---|---|
| 태블릿에서 새 버전이 안 보여요 | 게임방을 **완전히 닫고**(최근 앱에서 위로 밀기) 다시 열기. 그래도 안 되면 한 번 더 |
| 소리가 안 나요 | ⚙️ → 「소리 점검하기」. 기기 무음 모드·음량 확인. 한국어 TTS 가 없으면 기기 설정에서 내려받기 |
| 태블릿을 바꿔요 | 옛 태블릿 ⚙️ → **기록 내보내기**(JSON 파일) → 새 태블릿으로 옮겨서 ⚙️ → **기록 가져오기** (녹음은 다시) |
| 「든든이가 졸려요」에서 안 넘어가요 | 오늘 놀이 시간이 끝난 거예요. 오른쪽 아래 「🔓 어른」 → 덧셈 → 10분 더 / 오늘은 제한 없이 |
| 축하할 때 화면이 멈칫해요 | ⚙️ → 「축하 효과」를 **보통**이나 **조금**으로. 주소 끝에 `?fps=1` 을 붙여 열면 오른쪽 아래에 fps(초당 화면 수)가 나와요 — 30 아래면 느린 거예요 (`?fps=0` 으로 끔) |
| 배포가 안 돼요 | GitHub 저장소 **Actions** 탭에서 빨간 ✗ 를 눌러 오류 확인 → Claude Code 에게 보여 주기 |

### 이펙트 규칙 (개발용 — 렉이 다시 생기지 않게)

- 축하·반짝 효과는 **공통 `celebrate()`** (`src/shared/fx.ts` → `src/shared/effects/`)만 씀. 1단계 복사본은 `window.parent.ddCelebrate()`
  - `celebrate({ big, sound })` 색종이 · `celebrate('stars' | 'hearts' | 'bubbles' | 'sparkle' | 'splash' | 'snow' | 'petals' | 'leaves', { origin, big })`
- 파티클은 동시에 **40 / 24 / 10개**까지 (많이·보통·조금), 한 번에 **1.2초** 이내, 캔버스 1장·루프 1개
- 움직임은 **transform·opacity** 만 (top/left/width/height/box-shadow/filter 애니메이션 금지), 캔버스 해상도는 2배까지
- 효과음은 공통 `sfx` (AudioContext 하나, 1단계 복사본은 `window.parent.ddTone`)
- 완료 순간 무거운 일(기록 저장)은 `whenIdle()` 로 미루기
- **새 게임의 완료 처리는 공통 훅 `useComplete()`** (`src/shared/useComplete.ts`): 이펙트 → 300ms 뒤 목소리 → 한가할 때 저장. 완료 화면 그림·목소리는 `prepare()` 로 미리
- 저장(`createStore`)은 한가할 때 한꺼번에 씀 (`flushStores()` 로 바로 쓰기). `?perf=1` 이면 긴 작업(50ms 넘는 것)을 콘솔에 표시
- `npm run check:effects` 가 규칙에 어긋난 코드를 경고 (배포 때도 경고만 표시). 일부러 그렇게 한 줄은 `effects-ok` 주석

---

### 폴더 (개발용)

```
src/app/        시작 · 메인 · 스티커판 · 졸려요 (「누가 놀까」 고르기는 4차에서 없앰)
src/parent/     부모 설정 · 어른 확인 · 화면 고정 안내 · 놀이 시간 · 기록 백업 · 녹음
src/shared/     든든이 · 아바타 · 큰 버튼 · 목소리 · 스티커 · 게임 공통 틀(GameShell)
src/kids-mode/  뒤로 가기 막기 · 실수 조작 막기 · 화면 꺼짐 방지 · 업데이트 처리
src/games/      registry.ts(게임 목록) · maeum-nalssi(2단계로 옮긴 마음 날씨)
public/legacy/  1단계 게임 복사본 (scripts/build-legacy.mjs 로 만듦)
```

## 고급 목소리 (구글 클라우드 음성, 2026-12-08)

게임 안내 말은 구글 고급 목소리로 미리 만든 음성 파일(`public/audio/tts/`)로 나와요. 한국어 Despina · 영어 Sulafat.

- 문장을 새로 넣거나 바꾼 뒤에는 이 PC에서 `npm run voices` 를 한 번 돌려 주세요 (새 문장만 만들어요).
- 키는 저장소 맨 위 `.google-tts-key.txt` 에만 둬요. 저장소에는 올라가지 않아요.
- 파일이 없는 문장(그때그때 바뀌는 말)은 태블릿 목소리로 나와요.
- 태블릿은 처음 들을 때 파일을 받아 저장해요. 부모 설정 → 소리 크기 → 「⬇️ 모두 내려받기」를 와이파이에서 한 번 누르면 비행기 모드에서도 다 나와요.
- 엄마·아빠 녹음은 지금 게임에서 쓰지 않아요 (`src/shared/recordings.ts` 의 `PARENT_RECORDINGS_ON`).
