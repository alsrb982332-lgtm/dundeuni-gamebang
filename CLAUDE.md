# 든든이 게임방 — Claude Code 작업 규칙

유아 형제가 태블릿으로 하는 교육 게임 6개를 하나의 앱(PWA)으로 묶어 GitHub Pages에 배포하는 프로젝트입니다.
이 폴더가 곧 저장소 `dundeuni-gamebang`의 루트입니다.

> 이 파일은 공개 저장소에 올라갑니다. **아이 실명·생년월을 이 파일에 쓰지 마세요.**

## 0. 검사·보고 규칙 (부모가 정함, 2027-01-01 — **모든 의뢰서보다 우선**)

의뢰서의 검사·결과보고 항목은 따르지 않고 아래만 합니다. 이 파일 아래쪽의 검사 안내보다도 먼저입니다.

1. 새 check 스크립트를 만들지 않음. 기존 `check:*` 전체 실행도 하지 않음.
2. 배포 직전에 `npm run build` 한 번, 이번에 바꾼 놀이만 한 판 열어 오류가 없는지 확인.
3. 공통 코드를 고쳤을 때만 `npm test` 한 번, 동생 방이 열리는지 한 번 확인.
4. 사진은 바꾼 화면만 세로·가로 1장씩.
5. 실패하면 그 부분만 고치고 그것만 다시 확인. 두 번 고쳐도 안 되면 멈추고 알림.
6. 결과보고는 10줄 이내. 진행상황 파일은 단계가 끝날 때 한 줄만.
7. 기존 기록 삭제 금지, 실명 커밋 금지는 그대로 지킴 (커밋 전 개인정보 검사 포함).
8. 전체 검사는 사용자가 「전체 검사 해」라고 할 때만.

## 1. 문서 위치와 우선순위

| 문서 | 위치 | 역할 |
|---|---|---|
| 통합 의뢰서 (**최상위**) | `docs/00_든든이게임방_통합앱제작의뢰서.md` | 기술 스택·폴더 구조·PWA·배포·어린이 모드·공통 규칙·개발 단계 |
| 마음 날씨 의뢰서 | `docs/01_마음날씨_앱제작의뢰서.md` | 4번 게임의 내용·기능 목표 |
| 형아랑 같이 의뢰서 | `docs/02_형아랑같이_앱제작의뢰서.md` | 5번 게임의 내용·기능 목표 |
| 생활 습관 놀이 의뢰서 | `docs/03_생활습관놀이_앱제작의뢰서.md` | 6번 게임의 내용·기능 목표 |
| 게임 모음 안내 | `docs/README.md` | 원본 게임 위치 요약 |
| 든든 블록 원래 계획서 | `legacy/앱 개발 계획서.md` | 3번 게임 참고용 |

- `docs/`와 `legacy/`는 개인정보 때문에 **저장소에 올리지 않습니다** (`.gitignore`). 이 PC에만 있으니, 없으면 사용자에게 요청하세요.
- 작업 전에 00번을 먼저 읽고, 해당 게임 작업이면 01~03번도 읽습니다.

**우선순위**: ① 사용자의 이번 요청 → ② **00번** → ③ 01~03번
- 기술 스택·폴더 구조·PWA·배포·저장 방식·공통 규칙은 **항상 00번**을 따릅니다. 01~03번은 게임 내용·기능의 기준입니다.
- 알려진 충돌과 결론:
  - 녹음 파일: 01~03번은 `public/audio/*.mp3` → **00번: 부모 설정에서 녹음해 기기 IndexedDB에만 저장, 저장소에 넣지 않음**
  - 아이 이름 기본값: 01~03번 예시는 실명 → **00번: 기본값 「형」「동생」**
  - PWA: 게임마다 따로가 아니라 **게임방 하나**로
- 그 밖의 충돌이나 애매한 점은 추측하지 말고 질문합니다.

## 2. 폴더 구조

```
든든 게임방/            (= dundeuni-gamebang 저장소 루트)
├─ CLAUDE.md
├─ docs/               문서만 (저장소 제외)
├─ legacy/             원본 게임 6개 — 읽기 전용 (저장소 제외)
│  ├─ 든든 공룡나라.html / 든든 따라쓰기.html / 든든 블록.html (+ 든든 블록.bat)
│  └─ maeum-nalssi/ hyeonga-rang-gachi/ banjjak-habits/   (Vite 프로젝트)
├─ scripts/
│  ├─ check-privacy.sh  커밋 전 개인정보 검사 (pre-commit 훅)
│  └─ build-legacy.mjs  원본 → public/legacy/<id>/ 복사본 만들기 (npm run legacy, 이 PC에서만)
├─ public/legacy/<id>/  1단계 복사본 dino·trace·blocks (저장소에 커밋. 2차부터 이 복사본을 직접 고침 — build-legacy 는 덮어쓰지 않음)
├─ public/fonts/        Jua 글꼴 (게임방·복사본 공용, 오프라인)
├─ src/app · parent · shared · kids-mode · games   — 00번 8장 「폴더 구조」대로
│  └─ games/registry.ts  게임 목록 / games/<id>/ 2단계로 옮긴 게임
└─ .github/workflows/deploy.yml   main 에 push → 시험 → 빌드 → Pages
```

- 지금 단계: 마음 날씨·형아랑 같이·생활 습관 놀이는 2단계(src/games/). 공룡나라·따라 쓰기·블록은 1단계 복사본을 직접 고쳐 가며 개선 중.
- 기준 화면은 **세로로 세운 태블릿**. 집으로 가기는 왼쪽 위에 떠 있는 작은 버튼(한 번 누르기). 화면 돌리기 안내는 쓰지 않음.
- 형아랑 같이: 태블릿은 동시 입력이 잘 안 돼서 「동시에」 대신 「한 사람씩 번갈아」 누르기.
- 명령: `npm run dev` / `npm run dev -- --host`(태블릿) / `npm test` / `npm run build` / `npm run legacy`
- 게임방 공통 저장 키는 `dundeuni:` 접두어 + `version`. 1단계 복사본은 각자 키(`dino.*`, `trace.*` …)를 씀 → 기록 백업(`src/parent/backup.ts`)에 포함.
- 스타일: 게임방·옮긴 게임은 CSS Modules. 색·크기 토큰과 유아용 기본 부품은 `src/shared/styles/base.css`(전역).

게임 id (폴더 이름·`registry.ts`에 공통으로 사용):

| # | 게임 | id | 원본 |
|---|---|---|---|
| 1 | 든든 공룡나라 | `dino` | `legacy/든든 공룡나라.html` |
| 2 | 따라 쓰기 놀이 | `trace` | `legacy/든든 따라쓰기.html` |
| 3 | 든든 블록 놀이 | `blocks` | `legacy/든든 블록.html` |
| 4 | 마음 날씨 | `maeum-nalssi` | `legacy/maeum-nalssi/` |
| 5 | 형아랑 같이 | `hyeonga-rang` | `legacy/hyeonga-rang-gachi/` |
| 6 | 반짝반짝 생활 습관 놀이 | `banjjak-habits` | `legacy/banjjak-habits/` |
| 7 | 괴물 그림판 (**상상 놀이 안**) | `monster-maker` | 새로 만듦 — `추가 개발 앱/05_괴물그림판_앱제작의뢰서.md` |
| 8 | 상상도화지 (**상상 놀이 안**) | `sangsang-dohwaji` | 새로 만듦 — `추가 개발 앱/06_상상도화지_앱제작의뢰서.md` |
| 9 | 쏙쏙 퍼즐 (**상상 놀이 안**) | `puzzle` | 새로 만듦 — `추가 개발 앱/07_퍼즐맞추기_앱제작의뢰서.md` (5~10조각) |
| 11 | 든든 영어 마을 (**메인 카드**) | `english-town` | 새로 만듦 — `추가 개발 앱/09_든든이영어마을_통합앱개발서.md` (놀이 5개) |
| 10 | 알파벳 몬스터 (**상상 놀이 안**) | `alpha-monster` | 새로 만듦 — `추가 개발 앱/08_알파벳몬스터_개발계획서.md` (먹이 주기·찾아 주기 1~3단계) |

- 쏙쏙 퍼즐의 가족 사진(`추가 개발 앱/퍼즐맞추기/`)은 아이 얼굴이 있어 **앱에 넣지 않음** → 부모 설정에서 태블릿 사진을 골라 그 기기 IndexedDB(`dundeuni-puzzle-family`)에만 저장. 기본 퍼즐은 상상도화지 그림으로 만든 그림 퍼즐 10개 + 내 그림.
- 4차(2026-11-30): 「누가 놀까(형·동생·둘이 같이)」 고르기 없앰 — 게임은 기본(형) 모드, 블록·따라 쓰기는 시작 버튼 하나. 디자인 토큰 `--sh-1/2/3`(부드러운 그림자)·점무늬/둥둥 이모지 없음. 축하는 `src/shared/fx.ts` celebrate()(1단계는 `parent.ddCelebrate`), 반짝이는 `src/shared/Sparkle.tsx`. 목소리는 기기 한국어 목소리 중 자연스러운 것을 고르고 부모 설정에서 선택(`parent.ddVoice` 로 1단계도 같이) — Piper TTS 는 한국어 목소리가 없어 못 씀.
- 2단계 게임 안에 들어가는 게임은 `GameProps.openGuest(id)` 로 엶 (형아랑 같이 첫 화면 「쏙쏙 퍼즐」 버튼).
- 5차(2026-12-01): 메인 카드 4개(2×2) = 공룡나라 · 따라 쓰기 · 블록 놀이 · **상상 놀이**(= hyeonga-rang, 예전 형아랑 같이). 상상 놀이 첫 화면에 함께 놀이 4가지 + 마음 날씨·습관 놀이·상상도화지·퍼즐·괴물 그림판(host: hyeonga-rang). 공룡나라는 탭 없이 모든 놀이, 블록 놀이는 시작 없이 놀이 고르기 + 기본(1~6)/심화(1~11). 따라 쓰기만 시작 화면(기본/심화) 유지.
- 7차(2026-12-02): 괴물 그림판 부위 6개 = 머리(도깨비·외눈박이·공룡·사자)·몸통 4·다리 5·팔 4·날개 4·뿔 4 → 5,120가지. 괴물 id 는 `머리-몸통-다리-팔-날개-뿔`, 옛 4칸 id 는 `parseId` 가 새 부품으로 바꿔 읽음(저장소 version 2 에서 옮김). 도감은 만난 괴물만 보여 줌.
- 8차(2026-12-03): **쓰기 먼저** — 하루 처음엔 따라 쓰기 5개를 써야 다른 놀이가 열림, 다른 놀이를 10분 하면 다시 「쓰기 시간」(부모 설정에서 끄기·개수·시간). 규칙은 `src/shared/writing.ts`, 화면은 `src/shared/WriteFirst.tsx`, 시간 세기는 `src/kids-mode/WritingClock.tsx`. 따라 쓰기 복사본은 글자를 다 쓰면 `window.parent.ddWrote()`, 남은 개수는 `ddWriteLeft()`. 상상도화지 계절·나라 분위기 효과는 `WorldArt.tsx` 의 `AmbientFx`.
- 9차(2026-12-03): 알파벳 몬스터(상상 놀이 안) — 말은 영어(`registerLines(..., 'en-US')`). **부모 녹음 확대**: 녹음 화면이 모든 게임의 voice.json 을 미리 보여 줌 + 「놀이 중에 들은 문장」(`src/shared/heard.ts`, 기계 목소리로 나온 문장을 모음). 녹음은 이름표(key) 또는 문장 이름표(`textKey`: `t:ko:문장`)로 찾음. 1단계 복사본 3개는 말하기 전에 `window.parent.ddSpeak(parts, id)` 를 불러 녹음이 있으면 게임방이 대신 틀어 줌.
- 10차(2026-12-06): 알파벳 몬스터 — 낱말 약 170개(분류 `c`, 여럿/셀 수 없음 `n`, 첫소리가 다르면 `ph:false`로 소리 놀이에서 뺌), 문장 여러 가지(`VARIANTS`·`feedKey`·`find1Key`), 「같이 놀기」 생활 대화 장면(`scenes()`: 동물 친구 밥·목마름·날씨와 옷·씻기·하늘·몸·동물 소리 = 고르기 / 누구랑 놀까·인사·탈것·기분·색깔·점심·간식 = 아무거나). 몬스터 말은 말풍선 글자(강조), 보기 그림 밑에 낱말. 영어 목소리는 원어민 여자 목소리 자동 선택(`enScore`) + 부모 설정 「영어 목소리」(`enVoiceName`·`enVoiceRate`). 이모지는 오래된 태블릿에서도 나오는 것만(🪥·🫧 안 씀). 쏙쏙 퍼즐은 모든 판이 물결 꼭지(줄마다 조각 수가 달라도).
- 11차(2026-12-06, 앱개선 A): 축하·반짝 효과는 **공통 이펙트 모듈** `src/shared/effects/`(캔버스 1장·rAF 1개·스프라이트, 파티클 상한 40/24/10, 1.2초, DPR≤2, 자동 품질 `dundeuni:fx`)만 씀 → `celebrate(type, {origin, big})` 또는 `burst()`. 저장 같은 무거운 일은 `whenIdle`. 1단계 복사본 효과음은 `window.parent.ddTone`(AudioContext 하나). 부모 설정 「축하 효과」(`fxLevel`), `?fps=1` 측정 표시, `npm run check:effects`(경고만, CI 에서도 실행).
- 11차(앱개선 C): 쏙쏙 퍼즐 힌트 버튼은 처음엔 숨김 → 끌기 실패 연속 N번(부모 설정 `hintAt`, 기본 2·0=항상)이나 15초 가만히 있으면 등장, 스스로 2조각 맞추면 들어감. 누르면 길 안내 → 대신 넣기(동생 탭→탭은 바로 대신 넣기). 규칙은 `src/games/puzzle/hint.ts`, 레벨에는 대신 넣기(`helps`)만, 길 안내는 `guides`.
- 11차(앱개선 B): 따라 쓰기 숫자(1~10, 기본편)를 다 쓰면 「숫자 친구 카드」(`openNumCard`, 데이터 `public/legacy/trace/numbers.json` — 세트 번갈아). 수 읽기는 `src/shared/numerals.ts`(복사본에도 같은 표). 1단계 복사본 `ddTune` 은 lang 이 en 이면 게임방 영어 목소리(`ddVoice.en()`·`enRate`). 부모 설정 `numCardEn`.
- 11차(앱개선 D): 상상도화지 「🎣 낚시 놀이」 = `src/games/sangsang-dohwaji/fishing/`(lazy). 규칙 `fishing/logic.ts`(쓸어올리기·입질·부탁·양동이 놀이·레벨), 그림 `FishArt.tsx`(장난감 물고기 12종, 입 열림/닫힘 class), 화면 `Pond.tsx`(rAF 하나·transform 만), 데이터 `data/fishing.json`·`fishing-missions.json`, 저장 `dundeuni:dohwaji:fishing(:<아이>)`. 내 수족관 → 「내 물고기」 서랍(스티커 id `sea-<물고기>`). 세어 보기 결과는 `src/shared/NumberCard.tsx`. 「둘이 같이」 화면 나누기는 누가 놀까가 없어져서 만들지 않음.
- 12차(2026-12-07): 메인 = 2×2(공룡나라·따라 쓰기·블록·**영어 마을**) + 맨 아래 넓은 상상 놀이(`registry.ts` 의 `wide`). 부모 설정 맨 위 「어떤 놀이를 많이 했을까?」 = `src/parent/usage.ts`(`dundeuni:usage`, 연 횟수는 `PlayClock` 이 셈, 게임 안 놀이는 `noteUse(게임, 놀이, 이름)`). 영어 마을 = `src/games/english-town/`: 단어 `data/words.json`(그림은 이모지), 규칙 `logic.ts`, 저장 `dundeuni:english:progress`(아이별)·`english:settings`(노는 사람 `who` 는 지도에서 고름 — 아기 모드·둘이 번갈아는 여기서만), 소리 `voice.ts`(녹음 `etw_*`·`etp_*` → `public/audio/en/` 파일 → TTS), 부모 `ParentEnglish.tsx`.
- 13차(2026-12-07): 영어 마을 확장 과정 (`추가 개발 앱/10_든든이영어마을_확장과정_개발서.md`). 규칙 `english-town/course.ts`, 화면 `courses/<과정>/`(library·sight-words·blending-factory·talk-time·song-room·phonics-plus), `daily/`(오늘 갈 길·우체통·마을 꾸미기), `print/`(활동지 4종). 진행 기록 `english:progress` version 3(09번 기록 그대로 + 새 칸). 지도 3열(집 10~11채 + 우체통). 아기 모드는 09번 놀이 + 그림책(들려줘)만. **노래방은 `SONG_ROOM = false`(개발 서버에서만 🔧 표시) — 사용자가 음성 AI 키를 주면 `engine.ts` 의 `setSongVoice` 에 연결, 키는 저장소에 넣지 않음**. 파닉스 2단계는 부모 설정에서만 열림.
- 14차(2026-12-07): 풍덩 낚시에 장난감(`toy: true` — robot·teddy·car·ball·duck·rocket, 고리에 자석, 확률 `TOY_RATE`) + 모든 친구 영어 이름 `en`. 영어 마을 「🎣 영어 낚시」(`courses/fishing/EnFishing.tsx`, `Pond` 의 `en`·`kinds`, 말 `fse_*`). 지도 집 그림 = `HouseIcon.tsx`(SVG), 놀이 위 정보 띠 = `PlayHeader.tsx`. 따라 말하기는 `SayCheck.tsx` + `useMic`(소리 크기로 목소리 확인 → 들렸으면 저절로 다음, 3번이면 넘어감).
- 15차(2026-12-08): **게임 소리 = 구글 고급 목소리**(한국어 `ko-KR-Chirp3-HD-Despina`·영어 `en-US-Chirp3-HD-Sulafat`). PC 에서 `npm run voices` → `scripts/collect-lines.mjs` 가 등록 문장·영어 낱말·낚시 부탁·1단계 복사본 문장을 모아 `public/audio/tts/<해시>.mp3` + `manifest.json`(문장 이름표 `textKey` → 파일). 새 문장만 만듦, 목소리 바꾸면 `--force`. 키는 `.google-tts-key.txt`(저장소 제외, **절대 커밋 금지**). 앱은 `useVoice` 의 `premadeURL` → 없으면 기기 목소리. 엄마·아빠 녹음은 게임에서 끔(`recordings.ts` `PARENT_RECORDINGS_ON = false`, 녹음은 지우지 않음). mp3 는 precache 안 하고 처음 들을 때 캐시(`dd-tts`), 부모 설정 「⬇️ 모두 내려받기」. **문장을 새로 넣거나 바꾸면 `npm run voices` 를 다시 돌려야 고급 목소리로 나옴.** 「쓰기 먼저」는 부모 설정 맨 위, 기본 꺼짐.
- 16차(2026-12-08): **소리** — 동물·공룡·괴물 울음소리 = `src/shared/critters.ts`(만든 소리 `sfx.ts` 의 `cries` + 고급 목소리 흉내말, 공룡나라 복사본은 `window.parent.ddCry(몸 모양)` — 도감 「🦖 울음소리」). **캐릭터 목소리**: 높낮이(pitch)를 준 말은 `toneOf` → low/mid/high 로 나눠 Neural2 목소리 파일(`toneKey` = `t:ko~low:문장`, make-voices 의 `TONE_VOICES`). 괴물 자기소개는 두 마디(`introParts`). 축하 가락 5가지(`jingle`) + 목소리 효과음 「와아~!」(`src/shared/voiceFx.ts`, 부모 설정 「축하 목소리」). 새 놀이 「👂 누구 소리일까?」(`sound-quiz`, 상상 놀이 안: 동물 소리·공룡·괴물 소리·소리 기억·동물 합창단). 영어 마을 노래방 켬(`SONG_ROOM = true`) + **영어 동요 11곡**(`courses/song-room/rhymes.ts` — 저작권 끝난 전래 동요만, 소리마디 수 = 음표 수, 오르골 `playTune` + 한 줄씩 읽기). 「앱 다 열어놔」: 파닉스 2단계·그림책 모든 레벨·괴물 부품·따라 만들기·색칠·상상도화지 기능이 처음부터 열림(레벨은 난이도에만). make-voices FORMAT 2 = 첫 글자 잘리던 문제 고침(모두 다시 만듦).
- 16차 뒤(2026-12-08, 부모 요청): 노래방 다시 닫음(`SONG_ROOM = false`, 동요는 만들어 둠) · 파닉스 2단계 잠금 · **영어 마을 4세 맞춤**(`age4`, 기본 켬 — `AGE4`: 풍선 팡·심부름 2단계·소리 합치기 1단계까지, 요일표 `WEEK4` = 그림책·전화·소리 합치기, 그림책은 레벨 1부터). 전화 놀이 대답 카드·반응 문장도 고급 목소리, 실제 이름은 기계 목소리 대신 잠깐 쉼.
- 17차(2026-12-08): **목소리 겹침 고침** — `useVoice` playURL: 다른 말로 넘어갔거나(seq) 멈춤(AbortError)이면 기기 목소리로 다시 읽지 않음 / 1단계 복사본 `ddSpk` 는 먼저 자기 speechSynthesis 를 끔 / 「와아~!」(voiceFx)는 말하는 중이면 건너뛰고 말이 시작되면 멈춤. **데이터 문장도 고급 목소리**: collect-lines 가 상상도화지(스티커 한마디·찾기·세기·사는 곳·이야기·부탁)·낚시·습관·마음 날씨·퍼즐·숫자 카드 문장을 데이터에서 만들어 냄. 조합이 너무 많은 문장은 나눠 말함(이야기 첫 줄 「여기는 ○○예요.」, 힌트·모두 몇 마리·퍼즐 완성). 새 문장을 코드에서 조립하면 collect-lines 에도 같은 규칙을 넣을 것.
- 18차(2026-12-08, 부모 「그림책 도서관이 허접하다」): **살아 있는 그림책** — `english-town/data/books.json` version 2 로 12권 새로 씀(까꿍·하나둘셋·냠냠·색칠 마법 / 강아지 찾기·동물처럼 따라 해요·옷 입혀 주기·잘 자 / 작은 씨앗·부릉부릉 출발·날씨·생일 잔치). 쪽마다 배경 `scene`·우리말 `ko`·만지기 놀이 `do`(count·feed·give·act·magic·sleep·zoom), 질문 쪽은 `q`+덮개 `flap`. 화면 `courses/library/Library.tsx`(놀이를 안 해도 12초 뒤 ▶). 동물 그림을 누르면 울음소리+영어 흉내말. 책 제목·우리말·빈칸 낱말·같이 읽자 앞부분·「Find the ○○!」도 collect-lines 에 넣어 고급 목소리.
- 18차-A(2026-12-10, `추가 개발 앱/11_형제별게임방분리_2x2x2_개선의뢰서.md`): **형제별 방 = 주소 2개** — `/dundeuni-gamebang/hyeong/`(형 방)·`/dong/`(동생 방), 예전 주소 `/` = 방 고르기(`src/app/RoomPicker.tsx`). Vite 여러 페이지 빌드(`hyeong/index.html`·`dong/index.html` 가 `window.__ROOM__`), 매니페스트 `public/manifest-<방>.webmanifest`(VitePWA manifest:false), 아이콘 `public/icons/<방>-*.png`(`scripts/make-room-icons.mjs`), 서비스 워커 하나(navigateFallback 없음). 방 = `src/shared/room.ts`(`ROOM`·`scopeKey`): 저장 키는 `dundeuni:<방>:<이름>`·복사본은 `<방>.dino.*`(복사본 head 의 Storage 감싸기가 `parent.ddKey` 로 바꿈), **기기 공통은 `DEVICE_NAMES`(settings·fx·heard·fps)만**. 설정은 기기(`settings`) + 방(`roomSettings`: 놀이 시간·쉬는 시간·켜고 끈 게임·쓰기 먼저)으로 나눠 저장, 화면은 `settingsStore` 하나. 처음 열 때 `roomMigrate.ts`(형 방 = 예전 기록 전부, 동생 방 = 아이별 칸만, 원래 키는 남김, `dundeuni:rooms:migrated:<방>`). who 는 방이 정함(영어 마을 「노는 사람」 버튼 숨김). 방 이름 = `roomTitle`(아이 이름 + 게임방, 비면 「형아 게임방」·「아기 게임방」).
- 18차-B(2026-12-11, 부모 요청 — 태블릿은 아이마다 한 대): **방마다 게임이 다름** — `registry.ts` 의 `rooms`(들어가는 방)·`roomHost`(방마다 다른 입구, null = 메인 카드)·`inRoom`·`hostOf`·`mainGames(방)`·`guestsOf(입구)`. 형 방 메인 = 공룡나라·따라 쓰기·블록·영어 마을·상상 놀이·**마음·습관 놀이**(`heart-hub`, 공통 `HubScreen`) / 동생 방 메인 = 공룡나라(아기용 놀이 4개만 `DD_BABY`)·누구 소리일까(쉬운 것만)·상상도화지·괴물 그림판·퍼즐·마음·습관. 알파벳 몬스터는 영어 마을 지도 안 집. **내 얼굴 친구**: 부모 설정 「😊 내 얼굴 친구」에서 사진을 동그랗게 잘라 IndexedDB `dundeuni-faces`(아이별, 백업 파일에도 안 들어감)에 저장 → `FaceBuddy`(사진 머리 + 아바타 색 몸통, 없으면 동물 아바타)가 첫 화면 인사(「○○아, 반가워! 우리 놀이하자!」 — 이름은 글자로만, 목소리 `hello_room` 은 이름 없이)·메인 머리·놀이 중 칭찬(`Companion`: `celebrate` 가 `dd:praise` 이벤트, 큰 축하는 늘·작은 건 20초에 한 번, 부모 설정 `buddyOn`). 1단계 복사본 따라 쓰기·블록의 친구 그림도 `parent.ddFace` 로 얼굴. **내 이름 쓰기**(따라 쓰기 시작 화면 「✏️ 내 이름 쓰기」): 부모 설정 「성까지 쓴 이름」(`fullNames`, 기기에만) → 한 글자씩 → 이름 전체. 획 데이터 없이 연한 글씨를 얼마나 덮었나(72% 저절로·45% 「다 썼어!」) + 글씨 근처에 썼나(55%, 마구 칠하기 방지)로 셈. 이름은 소리로 읽지 않음.
- 18차-C(2026-12-11, 부모 요청): **방 메인 = 넘기기 없이 2열 × 4줄 한 화면**(`Main.tsx` `gridRoom`, 줄 수 = 카드 수÷2) — 두 방 모두 8개(6개 + 동화책·마음일기). **내가 주인공 동화책**(`storybook`): 주제 5개(`data.ts`) → 고르기(동생 3단계·형 6단계, 🎲) → 제목 정하기(`chooseTitle`) → 읽기(이름·영어·숫자 놀이, 3번 맞으면 오르고 2번 틀리면 내림, 부모가 잠금) → 책장(30권). 이야기 속 이름은 글자만, 목소리는 「나는/내가」. **마음일기**(`maeum-ilgi`): 아기 공룡 「마음이」(`Maeumi.tsx`)와 자기 전 대화 — 인사(요일·날씨, 3일 안 쓴 말 피함) → 기분 카드 → 눈 맞추기 놀이 → 질문 → 앞 카메라로 녹화(말이 멈추면 끝, 동생 10초·형 15초) → 반응 → 스티커 → 잘 자. 영상은 IndexedDB `dundeuni-diary`(기기에만, 백업에도 안 들어감). 날씨 = Open-Meteo(키 없음, 12시간 기억). 잘 시간 알림 `kids-mode/BedtimeWatch.tsx`(앱이 켜져 있을 때만 — 웹이라 다른 앱 위에 띄우기·화면 고정은 못 함). 부모 설정 `ParentStoryIlgi.tsx`(잘 시간·도시·영상/소리만·한 달 내려받기 뒤 정리·7일 기분 요약 / 동화책 기록·제목 고치기). OpenArt MCP 는 연결만 해 둠(로그인 필요) — **아이 사진은 절대 보내지 않음**.
- 19차(2026-12-21, `추가 개발 앱/12_…개선의뢰서.md`): **A 렉** — 저장은 한가할 때(`storage.ts` write-behind + `flushStores`), 완료는 `useComplete`(새 게임 필수, `check:effects` 가 검사), `?perf=1`. **C 이름 쓰기** — 따라 쓰기 「📛 이름」 단계(두 방, 동생 방은 이것만): 낱말은 부모 설정 「이름 쓰기 낱말」(`nameWords`, 기기에만), 기본값은 빌드 때 `VITE_NAME_WORDS`(로컬 `.env.local`·CI 시크릿 `NAME_WORDS`, **실명은 코드에 쓰지 않음**), 없으면 엄마·아빠·동생·형아. 획순은 자모 조합(`sylStrokes`). 부모 설정은 묶음 5개(아이·가족 / 시간·규칙 / 소리 / 놀이별 / 기록). **D 댄스파티**(`dance-party`) — 전래 동요·옛 민요 멜로디 + 오리지널만, 음원 없이 Web Audio 악보 연주, 출처는 `dance-party/MUSIC_CREDITS.md`. **E 매직미러**(`magic-mirror`) — MediaPipe 얼굴 인식(태블릿 안, wasm 은 빌드 때 node_modules 에서 `public/mediapipe/` 로 복사·저장소 제외, 모델 `public/models/`, 둘 다 precache 안 하고 처음 열 때 캐시 `dd-mirror`), 얼굴 정보 저장 안 함, 사진은 방별 IndexedDB 30장, 아이 화면엔 지우기·공유 없음(부모 설정에서만), 카메라 안 되면 종이 거울. 두 게임 위치: 형 방 상상 놀이 안 / 동생 방 「누구 소리일까?」 안 아기 버전. **B 그림체** — 시안 `/art-preview.html`(말랑 젤리·동화책 수채·통통 장난감), 기본 말랑 젤리(부모 설정에서 바꾸기·예전 그림), 캐릭터 시트 `src/shared/art/characters/`, 그림 파일 교체 `public/art/art-manifest.json`(`node scripts/make-art-request.mjs` 가 `design/ART_REQUEST.md` 와 같이 만듦), 기준 `design/ART_STYLE.md`. 2단계(같은 날): `characters/friends.ts` 로 동물 친구·어른·마음 표정 9가지·아기 든든이·방 아이콘을 새 그림체로, `svg.ts` 의 `dundunSVG`·`friendSVG` 는 `setArtStyle`(부모 설정 `dunArt`, old = 예전 그림)을 보고 고름, 카드·날씨·소품은 `soft()` 로 테두리를 몸 색 진한 톤으로, 괴물 테두리 `currentColor`(`lineOf`). 3단계(같은 날, 두 방 모두): **공통 그림체 변환 `shared/art/restyle.ts`**(main.tsx·LegacyFrame 이 `watchRestyle`) 가 모든 SVG 의 단색 → 3톤 그라디언트·남색 테두리 → 몸 색 진한 톤으로 바꿈 — 새 그림은 `fill="#hex"` 속성으로 쓸 것(CSS 변수 색은 못 바꿈), 바꾸지 말아야 할 곳은 `data-raw`. 눈·볼은 `shared/art/parts.tsx`. 4단계(2026-12-21, 두 방 모두): **효과·배경** — 축하 파티클 스프라이트(`effects/index.ts` `sprite()`)를 그라디언트·빛 번짐·하이라이트로 새로 그림(종이·꼬불 리본·스팽글·별·하트·비눗방울·뾰로롱 빛·보케·물방울·눈 결정·벚꽃·잎, 한 번만 그려 찍기만 함). `Sparkle` = 숨 쉬는 빛·도는 빛살·렌즈 플레어·도는 빛 가루. 동화책 장면 = `storybook/Scenery.tsx`(장소 17곳 + 집·밤, 이모지 3개 대신 그린 풍경). 첫 화면·습관 놀이 이모지 장식 → `shared/AmbientSky.tsx`(구름·빛 방울·별빛). 마음 날씨 ✦·1단계 복사본 ✨ 글자 → 반짝 그림(`DD_SPARK`). GIF 대신 벡터 + CSS 애니메이션(선명·가볍고 오프라인).
- 20차(2026-12-21, 부모 「기계음이 고급 목소리와 겹친다 · 괴물 연구소 그림이 허접」): **기계 목소리 0** — `useVoice`: 고급 목소리 목록(manifest)을 읽은 뒤엔 기기 목소리(speechSynthesis)를 절대 쓰지 않음. 문장 통째 → 문장 단위 → 쉼표 단위(`piecesOf`)로 파일을 찾고, 없는 조각은 소리 없이 건너뛰며 「놀이 중에 들은 문장」(`noteHeard`)에 남김. 1단계 복사본의 `ddSpeak` 는 늘 Promise 를 돌려줘서 복사본이 자기 기계 목소리를 쓰지 않음. 템플릿의 {형}{동생}{이름} 은 목소리에서는 늘 「형」「동생」(실명은 글자로만). 1단계 복사본 문장은 `scripts/collect-legacy.mjs`(Edge 헤드리스로 복사본 안 데이터를 꺼내 모음) → `scripts/legacy-lines.json` → collect-lines. **복사본 문장을 바꾸면 `node scripts/collect-legacy.mjs` 다음 `npm run voices`.** 괴물 연구소 그림 새로 그림(`MonsterArt.tsx`): 날개는 등 위쪽 뒤(0.8배)·팔은 옆구리 앞 → 겹치지 않음, 부품 24개 모두 입체 그라디언트(`Paint` 가 쓴 색만 defs 로 — `<Defs>` 는 꼭 svg 맨 마지막 자식), 평소 눈 깜빡·머리 갸웃·팔/날개 살랑, 효과마다 그림 입자(발밑 먼지·날개 반짝 가루·손 흔들기 물결·집게 반짝·뿔 빛 번짐).
- 21차(2026-12-22, 부모 요청): **매직미러 숨김** — 형 방(21차)·동생 방(22차, 2026-12-24) 모두 (`registry.ts` `rooms: []`, 코드는 남겨 둠). **형 방 「쓰기 먼저」 다시 켬**(`main.tsx` `writeFirstOn2` 한 번만 켬 — 하루 처음 5개, 다른 놀이 10분마다 다시 5개, 그 뒤엔 부모 설정을 따름 / 동생 방은 꺼진 그대로). **가로 화면**: 세로 기준은 그대로 두고 각 화면 CSS 끝의 `@media (orientation: landscape)` 로 따로 배치 — 메인 4×2(`--lcols`·`--lrows`), 카드 그림 여백은 % 대신 고정(가로 넓은 카드에서 그림이 점처럼 작아지던 문제), 괴물 만들기·알파벳 몬스터 = 왼쪽 그림 + 오른쪽 고르기, 상상도화지 꾸미기 = 도구 왼쪽 세로줄·색 오른쪽·스티커 줄 오른쪽 세로(왼쪽으로 끌면 붙이기), 퍼즐 = 조각 칸이 그림판 오른쪽(`logic.ts` `SIDE_W`, 돌리면 안 맞춘 조각만 다시 놓음), 영어 마을 지도 5열, 공룡나라 놀이 고르기 5열(복사본 head 끝 style), 합창단 6열, 달력 납작. JS 가 알아야 할 때는 `src/shared/useLandscape.ts`. 새 화면도 가로(1280×800·1024×768)에서 넘치지 않는지 확인할 것.
- 13차(2026-12-25~26, `추가 개발 앱/13_…의뢰서_261525_2.md`, **형 방만**): 학습 엔진 `src/shared/learn/`(skills.json·engine·Quiz·pops 학습 질문) + 쓰기 미션(`mission.ts`) · 한글 마을(`hangul-town`, 따라 쓰기는 그 안 「쓰기 집」) · 수·생각 놀이터(`num-think`, 블록 놀이는 그 안) · 스펠링 가게 + 글자 소리 26개(`scripts/make-phonics.mjs`, `public/audio/en/phonics/`) · 오늘의 학습(`today-learn`, 메인 위 띠) · 부모 배움 기록(`LearnSummary`·`tips.json`) · H: 공룡나라 복사본 `ART_ONLY` = 형 방은 그림 파일 있는 공룡 21마리만(공룡을 코드로 새로 그리지 않음), 공룡 돕기 형 방 8마리(그림 없는 친구는 `modes: []`+`noArt`), 상상 놀이 카드 = 그림(`GAME_ART` `tg-*`)·함께 놀이 4개는 한 칸, 따라 쓰기 로봇 → 든든이(`ddDundun`, 형 방), **내 공룡 키우기** `src/shared/myDino.ts`·`app/MyDino.tsx`(`/mydino`, 오늘의 학습 +3·공룡 놀이 한 판 +1 하루 4판, 줄어들지 않음, 복사본은 `parent.ddGrow`). 되돌리기 기준 태그 `before-13`.
- 14차(2026-12-26, `추가 개발 앱/14_…의뢰서.md`, **형 방만**): **A 렉** — 켜고 20초 뒤 소리 전부 받기 없앰(부모 설정 「모두 내려받기」만, 놀이에 들어가면 멈춤), 목소리 목록 = `audio/tts/names.txt`(sha1 이름, `src/shared/sha1.ts`), 다음 문제 소리만 `prefetchSay`, 효과음·축하 미리 만들기(`sfx.prerenderAll`·`cheerOnce`), 무한 움직임 화면당 3개(`animGovernor.ts`, 꼭 움직일 것은 `data-keep-anim`), 누르면 먼저 이동(`goThenSay`). **B 소리** — 형 방 목소리는 Web Audio 통로 하나(`useVoice` `curNode`·`quietUntil`: 앞 말을 0.05초에 줄여 끈 뒤 시작), 안내 중 누름 = 끊고 바로, 같은 말 또 누름 = 버튼만 통통(`bounceLast`). **C·D 목소리** — 캐릭터 목소리 = Chirp3-HD Charon·Puck·Leda(높낮이 안 바꿈), 형 방 speechSynthesis = 소리 없는 대역(`noTTS.ts`, 복사본은 `parent.ddNoTTS`), 생성 30만 자 넘으면 멈춤(`.voice-usage.json`), 비교 듣기 `public/audio/compare/`. **E 그림** — 형 방 든든이·친구·공룡 29마리·알 = 점토 그림 `public/art/clay/`(`shared/art/clay.ts`), 그 밖 물건 = Fluent Emoji 3D(MIT, `node scripts/copy-fluent.mjs` 가 쓰는 것만 `public/art/fluent/`로 — **새 이모지를 쓰면 다시 돌릴 것**), 이모지 글자는 `pics.ts` 가 그림으로 바꿈, 그림 하나는 `art/Pic.tsx`. **F 화면** — 듣기 버튼 = `ListenButton`(오른쪽 위 140px 노랑, 5초 가만히 → 흔들, 12초 → 한 번 다시 물음), 집 버튼 100px, 놀이 장면 배경 `SceneBg`, Quiz 형 방 틀(별 진행·장면·큰 카드). 검사: `npm run check:perf`(CPU 6배·누름→그림 0.1초·움직임 3개·가만히 60초 받기 0, `-- --long`) · `check:audio` · `check:art` · 사진 `node scripts/shots.mjs <방> <폴더> [세로|가로] [주소…]`(Git Bash 는 `MSYS_NO_PATHCONV=1`).
- 15차(2026-12-26, `추가 개발 앱/15_…의뢰서.md`, **형 방만**): **움직이는 캐릭터 35종**(든든이·곰·토끼·병아리·괴물·마음이·공룡 29) = `src/shared/actor/` — 동작 칸 그림 `public/art/clay/motion/`(설치 목록에서 뺌, 캐시 `dd-motion`, **코드로 고치거나 새로 그리지 않음**, 크기표는 `node scripts/make-motion-map.mjs`), `engine.ts`(시계 하나·화면당 5명·큰 동작 2명·끝나면 0번 칸), 동작표 `moves.ts`, 말 `cast.ts`(문장을 바꾸면 `npm run voices`), 소리·누르기 규칙 `react.ts`. 화면에서는 `<Actor who play rest>`·`Dundeuni`(형 방이면 저절로 배우)·`Live.tsx`(`LiveFriend`·`TitleFriend`·`WaitDun`). **누르면 반응은 한 화면에서 캐릭터마다 두 번까지**(첫 번째≠두 번째, 화면을 옮기면 `BackGuard`→`screenChanged` 가 새로 셈, 답 카드·버튼 안이면 답이 먼저). 안내 목소리가 나오는 중에는 움직임만. 1단계 복사본은 `window.parent.ddActor(자리, 'dino:50', {tap})`·`ddActorScreen(이름)`(놀이 한 판 = 한 화면)·깜짝 손님 `ddGuest`(`guest.ts`, 메인·공룡나라 지도에서 1분에 한 번). 부모 설정 「캐릭터 움직임」(많이·조금·끄기). 검사 `npm run check:motion`(동작·화면마다·10번 눌러 2번), `check:perf`·`check:audio` 끝에 `check-actors.mjs` 가 이어짐.
- 16차(2026-12-26, `추가 개발 앱/16_…의뢰서.md`, **형 방만**): **괴물 연구소 새로 만듦** = `src/games/monster-lab/`(게임 id 는 그대로 `monster-maker`, `registry.ts` 가 방에 따라 고름 / 동생 방은 예전 `monster-maker` 그대로). 부품 그림 = 점토 356장 `public/art/clay/monster-parts/`(설치 목록에서 뺌, 캐시 `dd-monster`, **코드로 그리거나 고치지 않음**), 부품·이름표 `data/monster-parts.json`. 괴물 = 레시피(`recipe.ts`, id `v2:…`), 그리기 `draw.ts`(캔버스 하나에 겹쳐 찍기, 다 받기 전엔 반쪽을 보여 주지 않음)·`MonsterView.tsx`. 화면: `Maker`(몸을 눌러 바꾸기·물감 섞기)·`Show`(합체)·`OrderGame`(손님 주문 1~4단계, 규칙 `orders.ts`)·`AfterPlay`(만든 뒤 놀이 7가지, 규칙 `after.ts`)·`Album`(최근 60마리 + 하트·옛 도감). 옛 도감은 `store.ts` `moveOldDex` 가 한 번 옮기고 원래 기록은 남김. 말은 조각을 이어 붙임(`sayPieces`, 조각을 바꾸면 `lines.ts` → `npm run voices`). 형 방에서 예전 괴물 그림은 이미 저장된 상상도화지 그림 안에만 남음. 검사 `npm run check:monster`(점검 화면이 든 빌드를 `--mode check` 로 따로 만듦, 약 1분, `-- <폴더>` 면 사진도).
- 17차(2026-12-26, `추가 개발 앱/17_…의뢰서.md`): **새 버전이 바로 나오게** — 입구 화면(`hyeong/`·`dong/`)은 서비스 워커가 인터넷에서 먼저 받고(3초 안에 안 오면 저장본), 열 때·화면으로 돌아올 때마다 확인, 시작·메인 화면에서만 저절로 새로고침 1번, 놀이 중에는 안 함. 부모 설정 맨 아래 「지금 버전 · 배포 시각 · 🔄 지금 업데이트」(기록은 지우지 않음). 검사 `npm run check:update`(`-- <옛 빌드 폴더>`). **동생 방을 형 방 수준으로** — 방 조건은 `src/shared/roomFeatures.ts` 의 `has('clay'|'actors'|'strictAudio'|'noTTS'|'bigUi'|'calm'|'myDino'|'writeMission')` 한 곳에서만(코드에 `ROOM === 'hyeong'` 를 새로 쓰지 말 것). 아기 규칙: 답 카드 2장(최대 3)·한 판 3번·말은 2초 안(`src/shared/baby/lines.json` 이 같은 이름표의 형 방 문장을 대신함)·누르는 것 140px·누르기만·두 번 틀리면 같이 누름·6초/12초 도움(`useIdle`). 공통 화면 `BabyMenu`·`BabyStage`, 놀이 = `games/baby-play`(말놀이 4·수·모양 5·상상 놀이)·`baby-dino`·`baby-lines`(id 는 `trace`)·`play-path`(오늘의 놀이 길)와 각 게임의 `Baby*.tsx`. 배움 단계 0(아기)은 부모가 눌러야 1단계로(`BabyLearn.tsx`). 하루 30분은 처음 한 번만 넣음(`playLimit17`), 시간이 되면 하던 판을 마치고 잠듦(마음일기는 됨 — `timeFree`). 형 방 전용 창구는 `src/hyeongBoot.ts`. 검사: `check:perf`·`audio`·`art`·`motion`·`monster` 는 두 방 모두(`-- dong` 이면 한 방만), 새 `npm run check:baby`(놀이 33개를 마구 눌러 끝까지). 되돌리기 기준 태그 `before-17`.
- 24차(2026-12-26, 부모 요청, 두 방): 이름 쓰기는 **낱말 하나를 다 써야 미션 1번**(따라 쓰기 복사본 `nmTalkThen`, 칭찬 말이 끝난 뒤 다음 판) · 이름 쓰기 그림 모음 `src/shared/namePics.ts`(IndexedDB `dundeuni-namepics`, 날마다 낱말마다 첫 그림, 백업 제외) → 부모 설정 기록 · 메인 띠 「오늘 하면 재밌는 놀이」(`today-learn/Band.tsx`, 아이 화면엔 「학습」이란 말 안 씀) · 한글 표현말 문제는 한 문장(`T.mimAsk`·`sAsk`) · 공룡나라 복사본: 위 메뉴를 게임방 `--home-size` 만큼 밀기, 질문 줄 큰 노란 듣기 동그라미, 놀이 중 설명 카드 → 이름표(`gameCard`). **퍼즐 그림 = `puzzle/clayScene.ts`(캔버스에 칠한 배경 + 점토·Fluent 그림, 코드로 캐릭터를 그리지 않음) + `clayPictures.ts`**(형 방 10장·동생 방 12장, id 는 예전과 같게 — 사자는 얼굴 그림뿐이라 빼고 `pic-dino`). 점검 `#/dev/puzzle-art`.
- 18차(2026-12-26~27, `추가 개발 앱/18_…의뢰서.md`, 두 방): **밤 소리** — 문지기 `src/shared/presence.ts`(보이고 + 5분 안 누름, 화면이 꺼졌다 켜지면 누르기 전까지 조용, 여러 곳이면 마지막 누른 곳만) → `audioBus` `away` 로 모든 소리 끔, 저절로 나는 말은 `withAuto(이유, …)` 로 감싸야 함(조용한 시간 22~07시엔 그림만, 부모 설정 🌙·🔇 기록 50개), 놀이 시계·화면 꺼짐 방지도 자리에 있을 때만. 검사 `npm run check:quiet`. **창 하나만** `oneDialog.ts`(「나중에」 = 그날 안 물음, `key` 에 Math.random 쓰지 말 것). **쓰기** 끝 별에 닿아야 한 획(끝 동그라미 = 획 길이 15%까지), 일찍 떼면 그 획만 「끝까지 쭉!」 — `npm run check:strokes`. **쓰기 미션 단계**(`mission.ts` `stagesKo`·`stagesNum`·`nameStages`, 그림 `learn/write-pics.json` — 그림 없는 낱말은 미션에서 뺌, 성 길이 부모 설정 `surname`, 「한 번에 쓸 낱말 수」 `missionWords`). **보기 4개 2×2 + 틀리면 회색**(`Quiz.tsx` `retryKey`·`q.hint`, 세 번째 = 답만 통통, 복사본은 `ddMiss`). 몇 번째 줄 = 점토 공룡만(`ORD_DINOS`), `npm run check:items`. 열 칸 버스 `num-think/BusArt.tsx`, 다리 놓기 `bridge.ts`(단계 3/4~5/6~8/10칸, 모두 풀리는지 시험), 오늘의 생각 이야기 `openStory.json`(질문·보기마다), 동생 놀이 형 버전 `Plus.tsx`·`plusData.ts`(수·생각 놀이터 「더 놀기」·한글 마을 「심부름 가게」, 그림 → 한글 → 영어+철자), 오늘 한 놀이 별 `shared/playedToday.ts`(큰 축하 또는 3분, 메인 `Card` `today`). 입구 HTML 은 삼성 인터넷·크롬 100 미만이면 「크롬으로 열어 주세요」. 되돌리기 기준 태그 `before-18`.
- 19차(2026-12-27, `추가 개발 앱/19_…의뢰서.md`, 두 방): **오류** — 다음 문제 소리 미리 받기가 소리를 내지 않게(`useVoice` prefetch 는 끝나지 않는 Promise, `npm run check:ask`) · 조용한 시간엔 저절로 나는 말이 누르기 전에도 막힘 · 가림 고침(`shared/freeSpot.ts` 칭찬 친구 자리, 지도·놀이터 버튼은 집 옆, 복사본 위 메뉴 `--dd-home`, `npm run check:cover`) · 기술 id 정리(`learn/issued.ts` — 낼 놀이가 있는 기술만 단계 계산, 공룡나라 먹이 나누기 = think.sort2, 블록 놀이 기록). **글자 배치** — 따라 쓰기 복사본 `sylParts`(첫소리·모음·받침 칸, 쌍자음 틈) · `npm run check:glyphs`(조각끼리 닿지 않음, `-- <폴더>` 면 글꼴 비교 사진). **놀이 고침** — 퍼즐·소리 합치기·쪼개기·발굴은 누르기만으로도, 말 짧게(첫 안내는 하루 한 번 `shared/onceToday.ts`), 몇 번째 줄 = 땅 위 한 줄 + 미끄럼틀, 과자를 정말 먹음, 이야기 셈 합쳐짐, 단서 탐정 = 괴물 연구소 점토 부품 + 단서 카드, 글자 공장 ㄱ+ㅏ→가, 받침 자리는 글자 안, 문장 기차 빈칸 안 그림, 보기 4개(글자 조각 고르기는 3개). **학습** — 찍기 가려내기(`recordAnswer` `quick`, 부모 설정에 수), 학습 놀이 15분이면 하품(`learn/learnClock.ts`), 주말엔 그 주에 틀린 기술 놀이, 같은 놀이 3판째면 다른 놀이 반짝(`learn/repeat.ts`), 새 놀이 `num-think/More19.tsx`(숫자 징검다리·하나씩 나눠 주기), 알파벳 기차 끝 「S 어디 있지?」(en.letter.name), 소리 세 박자, 생활 영어 6개(`english-town/phrases.ts`), 한글·수 활동지(`parent/KoNumSheet.tsx`), 동생 방 친구마다 하나·따라 해 볼까?·손뼉 세기. **그림** — 알파벳 몬스터·마음 날씨 아빠 = 점토, 앵무새 = Fluent, 그림책 장면 = `SceneBg` + 몸 있는 동물. 되돌리기 기준 태그 `before-19`. 이어서(같은 날): 형 방 학습 판 = 처음 만나는 기술이면 하루 한 번 든든이 시범(`lq_demo`) + 마지막 문제는 다른 장면(`lq_use`) · 받침 바꾸기(`JongSwap`)·낱말 속 글자 찾기(연못 `find`)·세 낱말 이야기 · 상상도화지 부탁 `near`(「나무 옆에」, think.space) · 동생 오늘의 낱말 2개(`baby-play/todayTwo.ts`) · 꾸미는 말 세 번째 `T.verb`(「사과 먹어!」).
- 21차(2026-12-27, `추가 개발 앱/21_…의뢰서.md`, 두 방): 놀이 고르기 화면은 놀이가 많으면 쪽으로 넘김, 가는 것은 가는 쪽을 봄(`facing.ts`), 괴물은 도화지 「내 괴물」에 저절로·「도화지에 데려가기」. **상상도화지 배움** — 「든든이 부탁」 `sangsang-dohwaji/asks.ts`·`data/asks.json`(위치·수·짝·꾸미는 말·모으기·규칙·까닭·이름표…, 한 그림 3개까지, 기록은 `learn` 으로), 「이야기 만들기」 `tell.ts`, 스티커 그림 = Fluent(`stickerPic.ts`), 동생 방은 말이 길어짐(`baby.ts` `addLine`, 2초 안). 상상도화지엔 학습 질문 창을 띄우지 않음. 새 검사 `check:canvas`·`check:pics`(그림과 이름), `check:cover` 확장. 검사는 `check:perf`·`audio`·`motion`·`strokes` 를 다른 검사와 같이 돌리면 늦게 떠서 틀릴 수 있음 → 혼자 다시 돌려 볼 것. 동생 방 오늘의 낱말 2개는 상상도화지에도 맨 앞(`todayFirst`). 고친 화면만 볼 때는 `check:cover -- <놀이> --sizes 800x1280,1280x800`. 되돌리기 기준 태그 `before-21`.
- 20차(2026-12-28, `추가 개발 앱/20_…의뢰서.md`, 두 방, 21차 뒤에 함): 새 놀이 **「알 팡팡」**(형 방 영어 마을 집 `eggpop`) · **「알 톡톡」**(동생 방 아기 말놀이 둘째 쪽, 우리말·줄 2개·내려오지 않음) = `english-town/courses/egg-pop/` — 규칙 `engine.ts`(React·소리·캔버스를 모름, 빠르기는 `TUNE`)·문제 `rounds.ts`(1 그림 → 2 같은 종류·색 → 3 첫소리 글자 → 4 스펠링)·그림 `draw.ts`(캔버스 하나, 알은 한 번만 합쳐 그림)·소리 `sound.ts`·화면 `EggPlay.tsx`(두 방 공통). **한 번 누르면 별 3발이 저절로 나가 세 번째에 깨짐**(부모 요청). 낱말마다 움직임은 `data/egg-moves.json`(표에 없는 낱말은 안 냄), 모아 보기 `#/dev/egg-moves`. 검사 `npm run check:egg`(`-- <폴더>` 면 사진도). 「죽었다·공격」 말·폭발·총소리 금지. 되돌리기 기준 태그 `before-20`.
- 22차(2026-12-31, `추가 개발 앱/22_…의뢰서.md`, 두 방): **실패했을 때도 되게** — 쓰기 시작점은 그 획이 끝날 때까지 남고, 다시 처음부터 그을 수 있음. 화면을 그리는 반복(`loop`)은 **첫 줄에서 다음 그림을 예약**(오류 한 번에 멈추지 않게). **쓰기 글자 = 글꼴(Jua) 그대로** — 본보기·칠·다 쓴 글자는 모두 글꼴로 그리고(`glyphFill`), 획은 그 안을 지나가는 길로 순서·판정에만 씀: 글자 2,350자 `public/legacy/trace/syl-strokes.js`(부모가 준 파일, 고치지 않음), 자모와 다듬은 글자 `jamo-strokes.js`(`scripts/make-jamo-strokes.mjs`). 표에 없는 글자만 예전 `sylParts`. 그리기 전에 `ddFont(글자)` 로 글꼴부터(글자마다 파일이 나뉨). 받침 다리는 글꼴에서 받침 길만 가림(`make-glyph-data.mjs` → 한글 마을 `data/glyphs.json`). 숫자·영어는 아직 예전 획. 화면 속 한글 낱글자는 `shared/KGlyph.tsx`(재어서 가운데), 아이가 읽는 글자 24px·답 글자 30px 이상, 한 문제의 답 글자는 같은 크기. 빈 기록 화면은 `shared/EmptyBoard.tsx`. **상상도화지** 아이가 붙인 것만 세어 두 방 50개(`kidConfig` `maxItems`, 처음부터 있는 것은 `Placed.a`), 화면 전체 80개(`MAX_STICKERS`), 많아지면 새 스티커가 작아짐(`crowdScale`), 자리는 `leastOverlap`. **말** 놀이 이름은 끝까지(`goThenSay` → 새 화면의 첫 말이 기다림, 1.5초까지), 저절로 나온 말은 앞말을 끊지 않음, 같은 말 연타는 두 번까지(`onRepeat`). 새 검사 `check:fail`(획 도중에 떼기)·`check:type`(글자 크기·치우침)·`check:glyphs`(글꼴과 98% 이상 같은지, 획이 글꼴 안인지)·`check:tap`(누르면 0.2초 안), `check:audio` 끝에 `check-cut.mjs`(앞말 끊김·파일 없는 문장), `check:cover` 는 한 판의 모든 문제. 문장 수가 줄면 `npm run voices` 가 멈추므로 `node scripts/make-voices.mjs --dry` 로 먼저 볼 것. 되돌리기 기준 태그 `before-22`.
- 23번 의뢰서(2026-12-31, `추가 개발 앱/23_…의뢰서.md`, 두 방): **아이가 마이크를 쓰는 놀이가 없음** — 형 방 앵무새 방(`course.ts` `PARROT_ROOM=false`)·마음일기(`shared/flags.ts` `ILGI_READY=false`)는 지우지 않고 숨김. 마음일기는 부모 설정에서 방마다 다시 켤 수 있고(`ilgiShow`·`ilgiOn()`), 켜면 제자리로 돌아오고 그 자리에 나와 있던 놀이(`registry.ts` `STAND_IN` = 형 내 친구 버디·동생 댄스파티)가 원래 놀이 안으로 들어감 → 메인은 늘 8장. 새 카드·입구를 고칠 때 `mainGames`·`guestsOf` 는 `ilgi` 켬/끔 둘 다 시험할 것. 전화 놀이는 「따라 말해 볼까?」 → 2초 귀 기울임 → 저절로 반응(녹음 없음). 잘 시간 = 어두워짐 → 「잘 자」 → 메인(`kids-mode/bedtime.ts`, 하루 한 번). 새 검사 `check:mic`(모든 놀이에서 마이크 0번)·`check:bed`. 되돌리기 기준 태그 `before-doc23`.
- 영어 대화 친구 「버디」는 이 저장소가 아니라 이 폴더 안의 `dundeuni-talk/`(따로 쓰는 저장소, 이 PC 에서만 — `.gitignore` 로 제외, 아이 이름·녹음·클로드 열쇠가 있어 절대 올리지 않음). 이 폴더의 그림·목소리 열쇠를 읽고 `.voice-usage.json` 에 쓴 글자 수만 더함 → 그 파일의 모양(`"년-월": 글자 수`)을 바꾸지 말 것.
- 24번 앱 연결(2026-12-31, 부모 요청, **형 방만**): 메인 맨 끝 카드 = **「내 친구 버디」**(`games/buddy-talk/`, `STAND_IN.hyeong`), 괴물 연구소는 다시 상상 놀이 안. 집 PC 에서 도는 버디를 iframe 으로 띄움 — 주소는 이 기기에만(`settings.buddyUrl`, `shared/buddyLink.ts` 가 localhost·`*.ts.net` 만 받음, **코드에 주소를 쓰지 말 것**), 비면 `http://localhost:8790/`. 버디가 보내는 것은 `buddy:hello`·`buddy:touch` 뿐이고, 7초 안에 없으면 「버디가 자고 있어」. 버디와 노는 동안은 쓰기 미션·쉬는 시간이 끼어들지 않음(버디 만남은 10분에 저절로 끝남). 23번 「마이크 놀이 없음」의 **하나뿐인 예외**(마이크·카메라는 버디 쪽 화면이 부름). 공개 앱에는 다른 로봇 상표 이름을 쓰지 않음 — 카드 이름은 「내 친구 버디」. 카드 그림 `clay/friends/buddy*.webp` 는 버디 그림에서 뽑은 것. 검사 브라우저는 8790 을 막아 둠(부모가 켜 둔 진짜 버디의 비밀번호를 검사가 누르지 않게), 안에서 노는 시험은 `dundeuni-talk/test/room.mjs`.
- 25번 의뢰서(2026-12-31, `추가 개발 앱/25_…의뢰서.md`, 두 방): **누르면 영어** — 상상도화지·괴물 연구소의 모든 카드는 낱말 기록과 상관없이 늘 영어(동생 방은 뒤에 우리말, `koToo`), 카드에 영어 글자 24px + 누르면 큰 글자(`shared/BigWord.tsx`) + 붙인 것 이름표 20개(형 방 ABC 버튼). **누르는 간격** = `shared/pace.ts`(말이 끝나야 다음 카드, 카드에는 `data-paced`, 부모 설정 1·1.5·2초) — 카드를 누르는 검사는 `documentElement.dataset.pace` 가 꺼질 때까지 기다릴 것. 동물은 네 칸(`stickers.json` `zones`)·새 동물 39마리(`isNew`), 도화지 60개(`maxItems`)·같은 것 5개(`SAME_MAX`·`sameLimit`), 자리는 `autoPlace`/`babySpot`(시험 `place.test.ts` 가림 5% 이하). 괴물 말은 `monster-lab/talk.ts`(소개·주문 영어, 듣기 두 번째·8초에 우리말). **문장 기차**(형 방 영어 마을·한글 마을)는 차례인 줄만 켜짐. 새 검사 `check:english`(글자 = 말 = 큰 글자, 네 화면 크기)·`check:pace`·`check:train`, `check:canvas -- --only 60`. 목소리는 `make-voices.mjs` `JOB.max`(의뢰서가 정한 한도)를 넘기지 말고 문장을 줄일 것. 브라우저 검사는 한꺼번에 여러 개 돌리지 말 것(창 7개 넘으면 엉뚱한 실패). 되돌리기 기준 태그 `before-doc25`.
- 26번 의뢰서(2027-01-01, `추가 개발 앱/26_…의뢰서.md`, 두 방): **간식 로봇단 공놀이** = `src/games/snack-bots/` — 형 방 수·생각 놀이터 첫 쪽 「로봇 공놀이」, 동생 방 아기 수·모양 놀이 첫 칸(메인 카드는 안 늘림). 로봇 10대는 부품 `src/shared/art/characters/snackbots/`(`<SnackBot>`·`<BotPic>`·`<Ball>`, 부모가 준 그림 — **새로 그리거나 복사하지 말고 이 부품만**, 탈것↔로봇 변신, 단색 바꾸기에서 빼려고 `data-raw`). 흐름 `index.tsx`(고르기 → 인사 → 놀이 → 그날 처음 만난 로봇이면 구조대 → 튕기기 → 안녕), 문제 `rounds.ts`(React 없음: 주고받기·골대·바구니·볼링·구조 임무 10개 × 단계 0(동생)~4, 답 판정 `isOk`), 진행기 `Run.tsx`(놀이 4개 공통)·`Catch.tsx`, 말 `lines.ts` `botLines()`(새 말은 여기에 넣고 `npm run voices`), 만난 로봇 저장 `snackbots`. 점검 화면 `#/dev/snackbots`·`#/dev/snackbots-run-<놀이>-<로봇>-<단계>`. 검사 `npm run check:bots`(변신·타이머)·`check:ball`(모든 놀이·단계를 끝까지, 약 6분, 뒤에 글자를 주면 그것만: `-- rescue-cookie`). 되돌리기 기준 태그 `before-doc26`. **끌기**(2027-01-01, 부모 요청): `drag.ts`(`useGrab`)·`rounds.ts` `dragOf`(골대·나눠 주기 = aim, 담기·태우기·섞기 = to, 볼링·사다리 = up, 쓸기 = away) — 누르기만 하면 안 넘어가고 👆 시범, 도움 3번 뒤(동생 방은 5번 누르면)에는 눌러도 됨. **형 방 보기는 늘 4개**(3개 금지 — 새 놀이도).
- 27번 의뢰서(2027-01-01, `추가 개발 앱/27_…의뢰서.md`, 두 방): **동물 달리기** = `src/games/animal-race/` — 형 방 수·생각 놀이터 첫 쪽, 동생 방 「누구 소리일까?」 안(메인 카드는 안 늘림). 첫 화면 4장 = 땅·바다·하늘·이어달리기(세 나라에서 한 마리씩, 바통). 동물 30마리는 부품 `src/shared/art/characters/animalpals/`(`<AnimalPal>`·`<PalPic>`·경주는 `AnimalPals.sheet`, 부모가 준 그림 — **새로 그리거나 복사하지 말 것**). 규칙 `engine.ts`(React·캔버스·소리를 모름, 문을 지날수록 길이 `gap`·부스터 `fast`·`boostSec` 가 커짐)·그림 `scene.js`(캔버스 하나)·문제 `quiz.ts`(보기 4개, 더하기는 +1→+2→+3→섞기)·화면 `RaceView.tsx`(시계 하나)·말 `lines.ts` `raceLines()`. 순위는 맞힌 개수와 상관없고 세 판에 한 번 친구가 일등(`data.json` `friendWinsEvery`, 0 = 늘 아이). 점검 `#/dev/pals`·`#/dev/race-<동물>`. 검사 `check:pals`·`check:race`(뒤에 동물 id 를 주면 그것만). 되돌리기 기준 태그 `before-doc27`.
- 동물 달리기 개선·창이 뜬 동안 조용히 (2027-01-01, 부모 요청, 두 방): **말** — 동물 달리기의 말은 모두 `animal-race/say.ts`(`talk` 한 줄로·`hush` 끝날 때까지 기다림)로, 화면 넘기기는 `hush` 뒤에. `sfx.ding·clap·fanfare` 는 누른 직후 하던 말을 끊으니 말이 끝난 뒤에 낼 것. **문제** — 낱말의 **첫 글자만**(가운데 글자 금지), 대문자+소문자 같이, 빈칸 수(4,?,6) 금지, 더하기 합 5~12·한 자리 빼기·이야기 셈, 특징 질문 `traits.ts`(`WHOS` 43·먹이·크기·글자→동물), 「Who can run?」 금지, 최근 40문제는 다시 안 냄(`raceasked`). **창** — 쉬는 시간·쓰기 미션·배움 질문·잘 시간 창은 놀이 위에 덮고 `audioBus.setHeld(이유, 켬, drop)`: 뒤 놀이의 말은 맡아 두었다가 닫히면 끊긴 말부터 다시, 창의 말은 `overHold(f, 이유)` 로 감싸야 나옴. 혼자 움직이는 놀이(rAF)는 `isHeld()` 면 멈출 것, 노래처럼 끊으면 안 되는 화면은 `data-norest`. 쓰기 미션은 놀이를 닫지 않고 위에 띄움 → 끝나면 하던 그 자리. 새 검사 `check:return`·`check:rest`. **집 버튼**은 놀이에 들어가고 20초 뒤에 나옴(`settings.homeSec`, 방마다, 안쪽 놀이에서 집 버튼으로 나왔으면 바로; 검사는 `SETUP` 이 0 으로). **로봇 공놀이 끝** = 공을 열 번 눌러 로봇을 변신(`Catch.tsx` `Power`, One~Ten 을 끝까지 들은 뒤 다음 수, 먼저 누른 것은 하나만 기억). 말은 「날 변신시켜 줘」 — 다른 회사 변신 로봇 상표 이름은 쓰지 않음.
- 28번 의뢰서(2027-01-01, `추가 개발 앱/28_…의뢰서.md`, **형 방만**): 메인 첫 자리 = **로봇·동물 놀이터** `src/games/playground/`(카드 6장 = 동물 달리기·로봇 공놀이(수·생각 놀이터에서 옮겨 옴)·변신! 글자 로봇 `Letter`·꼭꼭 숨어라 `Hide`·달려라 멈춰라 `StopGo`·동물 행진대 `March`). 규칙은 `*Rules.ts`(React 없음), 네 놀이 공통(문제·도움·끝)은 `kit.tsx`, 말 `lines.ts` `pgLines()`, 숨은 동물 그림 `Hidden.tsx`(있는 그림을 겹쳐 씀). **공룡나라는 형 방에서 숨김** — 부모 설정 「공룡나라 보이기」(`dinoShow`·`dinoOn()`, 기록은 그대로)로 켜면 상상 놀이 안에 나옴, 동생 방은 그대로. 공룡나라에서만 내던 기술(`issued.ts` `DINO_ONLY` = think.order)은 숨긴 동안 단계 셈에서 뺌. 옛 놀이 글자 공장·받침 다리(한글 마을 `MOVED`)·규칙 목걸이는 지도에서만 숨기고 코드·기록은 남김, 오늘의 학습도 새 놀이로. CSS 모듈 안에서도 `[data-…]` 만 쓰면 다른 놀이까지 바뀌니 앞에 `.room` 을 붙일 것. 점검 `#/dev/pg-hidden`·`pg-scenes`·`pg-<march|hide|letter|stop>-<단계>`, 검사 `npm run check:playground`(160판을 8배 빠르게, 약 5분, `-- march-1 --n 2` 처럼 일부만). 공룡나라 화면을 여는 검사는 주소가 `/play/dino` 면 저절로 켜짐(`browse.mjs`). 되돌리기 기준 태그 `before-doc28`.
- 29번 의뢰서(2027-01-01, `추가 개발 앱/29_…의뢰서.md`, **형 방만**): 메인 「마음·습관 놀이」 자리 = **공룡 마을** `src/games/dino-village/`(카드 6장 = 공룡 병원·누구 발자국?·공룡 뼈 탐험대·아기 공룡아 집에 가자·공룡 마음 날씨·반짝반짝 아기 공룡 + 오른쪽 위 박물관). 형 방에서 옛 마음 날씨·습관 놀이·`heart-hub` 는 `rooms: ['dong']` 로만 숨김(코드·기록 그대로, 금색 스티커는 옛 스티커판에 이음). 말은 `pair.ts` 의 `sayPair` 하나로만 — 영어·우리말을 늘 짝으로(글자도 같이), 문장은 `lines.ts` `P`(바꾸면 `npm run voices`). 규칙 `rules.ts`(React 없음), 공통 틀 `kit.tsx`. 공룡 그림은 점토 동작 그림만. 점검 `#/dev/dv-hub`·`#/dev/dv-<놀이>-<단계>`. 되돌리기 기준 태그 `before-doc29`.
- 31번 의뢰서(2027-01-02, `추가 개발 앱/31_…의뢰서.md`, **형 방만**, 동생 방은 27·26번 그대로): 놀이터의 **동물 이어달리기**(`animal-race/Relay.tsx`)·**로봇 슛 대결**(`snack-bots/Shoot.tsx`). 공통 규칙 `src/shared/fair.ts` = 말이 끝나야 눌림(`useListen`)·틀리면 자리 섞기·두 번 틀리면 같이 풀기·문제마다 2/1/0점(14점 만점)·이기는 점수 `winAt` 9(두 판 이어서 지면 8, 각 놀이 `data.json`). 일등은 점수로 정하고, 지면 「한 번 더」가 같은 친구로 바로. 마지막은 수 징검다리 `animal-race/Steps.tsx`(이어달리기는 앞으로, 로봇은 거꾸로). 로봇 슛 대결: 고르기부터 거꾸로 세기까지 **변신·탈것을 보여 주지 않음** → 이겨야 `Finale.tsx` 에서 변신 필살 슛(공의 길 `SHOTS`), 14점은 황금색. 공 문제 8가지는 `shootRules.ts`, 로봇 차고는 `botStore` 의 `won`·`gold`. 이어달리기 경주 화면은 `Race`·`makeScene` 을 같이 쓰니 있는 동작은 바꾸지 말고 더하기만. 되돌리기 기준 태그 `before-doc31`.
- 32번 의뢰서(2027-01-02, `추가 개발 앱/32_…의뢰서.md`, **형 방만**): 놀이터·공룡 마을의 놀이 8개를 **찍어서는 못 이기게** 새로 만듦(id·기록은 그대로, 이름만 바뀜) — 로봇이 돌아본다(`stop`)·로봇 충전소(`letter`)·흔들흔들 다리 행진(`march`)·살금살금 숨바꼭질(`hide`) / 알을 찾아라 공룡 탐정(`foot`)·엄마한테 가는 지도(`home`)·파라 와플(`bones`)·뒤죽박죽 공룡 병원(`hospital`). 공통 규칙: 말이 끝나야 눌림 → 틀리면 자리 섞기 → 두 번 틀리면 답을 보여 주고 다음, 칸은 처음에 맞힐 때만, 두 판 이어 지면 다음 판만 쉽게(`fair.ts` `easyNow`), 1초 안에 누른 답은 배움 기록에 안 넣음. 놀이터는 `useQuiz` 의 `fair`, 공룡 마을은 `useHear`(마음 날씨·습관 놀이는 예전 `useAsk` 그대로). 지면 폭죽·별 없이 `Lost`(「아깝다! 한 번 더 해 볼까?」, 다시 하면 못 맞힌 것부터). `scripts/check-playground.mjs` 는 옛 놀이 기준이라 아직 안 맞음. 되돌리기 기준 태그 `before-doc32`.
- 쉬는 시간·미션 간격(2027-01-02, 부모 요청 「너무 자주 나와 힘들어함」): 쉬는 시간 10 → 15분(두 방, `playtime.ts` `REST_AFTER_SEC`), 형 방 쓰기 미션은 정해 둔 간격 + 5분(`main.tsx` `writeEvery5more` 한 번만, 기본 15분). 이어서 **형 방은 쉬는 시간을 끔**(미션과 쉬기가 둘 다 나오면 너무 잦음 — `restOff1` 한 번만, 부모 설정에서 다시 켤 수 있음), 미션이 없는 동생 방은 15분마다 그대로 쉼.
- 33번 의뢰서 첫 배포(2027-01-02, `추가 개발 앱/33_…의뢰서.md` + 부모 요청, 두 방): **문제 수준** — 아이는 그림 보고 영어 낱말 하나 말하는 수준이고 한글 글자도 아직 못 읽음 → 묻는 말은 우리말, 보기는 그림, 영어는 낱말 하나. 쉬운 단계인지는 `learn/engine.ts` 의 `easyEn()`·`easyKo()`(1단계)로만 묻고, 한글·수·생각·영어를 한 번 1단계로 맞춤(`main.tsx` `enOne33`·`koOne33`). 쉬운 낱말은 `hangul-town/data.ts` `EASY_WORDS`·`learn/firstWords.ts`. 영어 마을 어려운 놀이 5개는 쉬게 함(`progress.ts` `REST`, 부모 설정에서 켬). **말이 끝나야 눌림** = `shared/listenGate.ts`(보기에 `data-hear`, 새 문제마다 `freshAsk()`). 로봇 슛 대결 = 4문제(숫자 2·영어 2), 이어달리기 셈 = 과일 이야기(`lines.ts` `taleLines`), 끝은 1~10 차례로 누르기. 동생 방 쓰기 대신 「이게 뭐야?」(`baby-lines/PicTalk.tsx`, 옛 선 긋기는 코드만). 놀이가 멈추면 `app/GameCatch.tsx` 가 받아 메인으로 보내고 부모 설정에 남김. 되돌리기 기준 태그 `before-doc33`. **둘째 배포(형 방 퀴즈)**: `Quiz.tsx` `QuizRun` = 처음 틀림은 이름 말하고 자리 섞기, 두 번째(보기 2~3개는 첫 번째)는 정답 보여 주고 다음, 노란 별은 처음에 맞힌 것만, `needStars`(60%·75%)보다 모자라면 폭죽 없이 「아깝다!」(`CloseOne`, 다시 하면 못 맞힌 것부터) — 동생 방·오늘의 놀이 안은 예전처럼 끝까지. 답 숫자 74px 이상(`numBox`), 영어 심부름은 누르면 손가락 시범·맞는 것 세 번 누르면 건네줌. **셋째 배포**: 형 방 「메달 동물원」(`animal-race/Zoo.tsx`·`medals.ts` — 이어달리기 일등이면 그 판 세 마리, 4마리마다 어려운 이름 동물 하나씩 열림), 동생 방 동물은 쉬운 것만·카드는 우리말만, 동생 방 「까꿍 숨바꼭질」(`playground/Peek.tsx`, 동물 소리 놀이 안, 말 `PEEK`·`peekAsk`), 동화책 주인공 기본 짧은 머리(`Hero.tsx` `Hair`).
- (4차까지) 메인 화면 카드는 6개 그대로. 7·8번은 `registry.ts` 의 `host` 로 다른 게임 안에 넣음 → 그 게임 첫 화면의 입구 버튼(`subDoor`, postMessage `dundeuni:open`)으로 열고, 집 버튼은 그 게임으로 돌아감.
- `추가 개발 앱/` 폴더도 저장소 제외(의뢰서에 아이 실명). 의뢰서의 아이 이름은 코드에서 「형」「동생」(`hyeong`·`dong`)으로 씀.
- 개발용 점검 페이지(`npm run dev` 에서만): `#/dev/monsters` · `#/dev/worlds` · `#/dev/stickers` · `#/dev/scene` · `#/dev/deco` · `#/dev/maker` · `#/dev/lab`(괴물 100마리)·`#/dev/lab-<몸>`·`#/dev/lab-act-<놀이>`

## 3. 원본 보호 (중요)

- `legacy/` 안의 파일은 **읽기 전용**입니다. 내용 수정·삭제·이름 바꾸기를 하지 않습니다.
- 원본 폴더 안에서 `npm install`·`npm run build`도 하지 않습니다 (`dist/`, `tsbuildinfo`가 바뀜). 타입 검사는 `tsc --noEmit --incremental false`처럼 파일을 쓰지 않는 방식만 씁니다.
- 고칠 때는 **복사본**으로 작업합니다.
  - 1단계(그대로 넣기): `public/legacy/<id>/`
  - 2단계(업그레이드): `src/games/<id>/`
- 복사본 HTML·주요 파일 맨 위에 출처 주석을 남깁니다: 원본 경로, 복사한 날짜, 바꾼 내용 요약.
- 원본에 있는 아이 이름은 스크립트에 쓰지 않고 `.private-names.json`(저장소 제외)에서 읽습니다.
- 2단계로 옮긴 게임은 `registry.ts` 에서 `kind: 'module'` 로 바꾸고, `public/legacy/<id>/` 복사본과 build-legacy 목록에서 뺍니다.

## 4. 유아용 UX 원칙 (모든 게임 공통)

1. 글자를 몰라도 되게 **음성 안내 + 그림**으로 진행. 글자는 보조.
2. **탭 위주**. 버튼 최소 96px, 협동 게임·습관 카드는 120px. 버튼 사이 간격 넉넉하게.
3. **틀려도 벌 없음**: 빨간 X·버저·점수 깎기 금지. 부드럽게 다시 기회와 힌트.
4. **경쟁 없음**: 개인 점수·승패·순위 비교 금지 (특히 형제 협동 게임).
5. **자극 최소화**: 파스텔 색, 번쩍임·빠른 깜빡임·큰 소리 금지, 배경음악 기본 꺼짐.
6. **광고·결제·외부 링크·로그인 없음.**
7. 한 판이 끝나면 다음 판이 **자동으로 시작되지 않음**.
8. 길게 누르기는 「집으로 가기」(1초)에만 씀. 부모 설정은 어른 확인(예: 덧셈 숫자 고르기)을 거쳐야 열림.
9. 색만으로 구분하지 않기 (아이콘·모양 함께).
10. 캐릭터는 오리지널 SVG(마스코트 든든이). 기존 캐릭터·브랜드 사용 금지, 저작권 있는 동요 금지.
11. 오프라인(비행기 모드)에서도 동작.

## 5. 개인정보 원칙 (중요)

공개 저장소 + 공개 웹 주소이므로:

- **아이 실명·사진·목소리 녹음·생년월을 코드·데이터·커밋·커밋 메시지 어디에도 넣지 않습니다.**
- 아이 이름 기본값은 **「형」「동생」**. 실제 이름은 부모가 태블릿 부모 설정에서 입력 → 그 기기 localStorage에만 저장.
- 부모 녹음은 태블릿에서 직접 녹음 → 그 기기 IndexedDB에만 저장. 서버로 보내지 않음.
- 코드 식별자도 중립적으로: 형 = `hyeong`, 동생 = `dong`. 원본에 있는 아이 이름 로마자 id·모드 이름은 복사본에서 바꿉니다.
- 원본 `든든 따라쓰기.html`, `든든 블록.html`에는 **아이 사진이 base64로 들어 있습니다** → 복사본에서 반드시 빼고 캐릭터 아바타로 바꿉니다.
- 검색엔진 차단: `robots.txt`(전체 차단) + `<meta name="robots" content="noindex">`.
- **커밋 전 검사**: `sh scripts/check-privacy.sh` (pre-commit 훅으로 자동 실행). 검사 단어 목록은 `.private-words.txt`(저장소 제외, 이 PC에만 있음).
  - 이 검사를 `--no-verify` 등으로 건너뛰지 않습니다. 검사에 걸리면 고친 뒤 다시 커밋합니다.
  - `.private-words.txt`가 없으면 커밋하지 말고 사용자에게 알립니다.
  - 영어 단어는 앞 글자가 알파벳이 아닐 때만 걸리게 검사합니다 (빌드된 코드 속 다른 낱말 오탐 방지).

## 6. 작업 방식

- 00번 9장 「개발 단계」 **순서대로** 진행합니다.
- 한 단계가 끝날 때마다 보고합니다:
  1. 한 일 / 바뀐 파일
  2. 실행·확인 방법 (`npm run dev`, 태블릿은 `npm run dev -- --host`로 같은 와이파이에서 접속)
  3. 해당 완료 기준 체크 결과 — 실제로 확인한 것과 **실기기 확인 필요**한 것을 구분해서 씀
  4. 남은 문제, 다음 단계
- 불분명한 점은 추측하지 말고 먼저 질문합니다.
- GitHub 가입·저장소 만들기·Pages 켜기처럼 **부모가 직접 해야 하는 일**에서는 멈추고, 클릭할 메뉴 이름까지 순서대로 안내한 뒤 완료했다고 하면 이어서 진행합니다.
- 테스트(Vitest)·빌드가 실패하면 실패했다고 그대로 보고합니다.

## 7. 커밋 규칙

- 커밋 메시지는 **한국어**, 단계별로 나눠서 남깁니다. 예: `[1단계] 게임방 뼈대: 시작·누가 놀까·메인 화면`
- 커밋 전에 개인정보 검사(5장)를 통과해야 합니다.
- `main`에 push하면 자동 배포되므로, **push는 사용자 확인 후**에 합니다.
