# 🎨 그림 요청서 (ART_REQUEST)

아빠가 그림 생성 AI로 만들 그림 목록이에요. 이 파일은 `node scripts/make-art-request.mjs` 가 `public/art/art-manifest.json` 과 같이 만들어요 (목록을 고치려면 스크립트를 고치세요).

## 넣는 방법 (코드 수정 없음)
1. 그림을 **WebP, 배경 투명**으로 저장 (크기는 아래 표 — 화면에 보이는 크기의 2배까지, 한 장 **100KB 이하** 목표)
2. `public/art/` 에 넣기 (예: `public/art/dundeuni.joy.webp`)
3. `public/art/art-manifest.json` 에서 그 id 의 `"img": null` 을 `"img": "dundeuni.joy.webp"` 로 바꾸기
4. 커밋·push → 앱이 SVG 대신 그 그림을 씀 (`wired: true` 인 것만 지금 화면에 연결돼 있어요)

## ⚠️ 지킬 것
- **실제 아이 얼굴·사진을 AI에 넣지 않아요.** 가족 아바타도 실제 사람과 닮지 않게.
- 기존 만화·게임 캐릭터를 따라 하지 않아요 (프롬프트에 캐릭터·작품 이름 쓰지 않기).
- 무서운 모습(이빨·날카로운 발톱·어두운 색) 금지.

## 공통 스타일 문장 (모든 프롬프트 앞에 붙이기)
- **한국어**: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음
- **English**: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo

## 그림 목록

| id | 쓰이는 곳 | 크기(px) | 배경 | 표정·포즈 | 지금 연결 |
|---|---|---|---|---|---|
| `dundeuni.happy` | 든든이가 나오는 모든 화면 (인사·안내·축하·잠) | 440×500 | 투명 | 기본 미소 | ✅ |
| `dundeuni.joy` | 든든이가 나오는 모든 화면 (인사·안내·축하·잠) | 440×500 | 투명 | 기쁨 (입 벌려 웃음) | ✅ |
| `dundeuni.surprise` | 든든이가 나오는 모든 화면 (인사·안내·축하·잠) | 440×500 | 투명 | 놀람 | ✅ |
| `dundeuni.cheer` | 든든이가 나오는 모든 화면 (인사·안내·축하·잠) | 440×500 | 투명 | 응원 (주먹 불끈, 한 팔 위로) | ✅ |
| `dundeuni.think` | 든든이가 나오는 모든 화면 (인사·안내·축하·잠) | 440×500 | 투명 | 생각 중 (눈이 위로, 물음표) | ✅ |
| `dundeuni.sleepy` | 든든이가 나오는 모든 화면 (인사·안내·축하·잠) | 440×500 | 투명 | 졸림 (눈 감음, z) | ✅ |
| `dundeuni.shy` | 든든이가 나오는 모든 화면 (인사·안내·축하·잠) | 440×500 | 투명 | 수줍음 (웃는 눈, 볼 진하게) | ✅ |
| `dundeuni.pose.wave` | 댄스파티 춤 동작 · 축하 (예정) | 440×500 | 투명 | 손 흔들기 | 예정 |
| `dundeuni.pose.hooray` | 댄스파티 춤 동작 · 축하 (예정) | 440×500 | 투명 | 만세 | 예정 |
| `dundeuni.pose.point` | 댄스파티 춤 동작 · 축하 (예정) | 440×500 | 투명 | 가리키기 | 예정 |
| `dundeuni.pose.jump` | 댄스파티 춤 동작 · 축하 (예정) | 440×500 | 투명 | 점프 | 예정 |
| `dundeuni.pose.sit` | 댄스파티 춤 동작 · 축하 (예정) | 440×500 | 투명 | 앉기 | 예정 |
| `baby-dundeuni.happy` | 동생 방 아이콘·인사 (예정) | 440×500 | 투명 | 알껍질 모자를 쓴 아기 든든이 | 예정 |
| `dino.tricera` | 공룡나라 · 공룡 친구 (예정) | 400×400 | 투명 | 미소 · 서기 | 예정 |
| `dino.stego` | 공룡나라 · 공룡 친구 (예정) | 400×400 | 투명 | 미소 · 서기 | 예정 |
| `dino.ptera` | 공룡나라 · 공룡 친구 (예정) | 400×400 | 투명 | 미소 · 서기 | 예정 |
| `dino.bronto` | 공룡나라 · 공룡 친구 (예정) | 400×400 | 투명 | 미소 · 서기 | 예정 |
| `dino.rex` | 공룡나라 · 공룡 친구 (예정) | 400×400 | 투명 | 미소 · 서기 | 예정 |
| `monster.friend` | 괴물 그림판 첫 화면 (예정) | 400×400 | 투명 | 손 흔들기 | 예정 |
| `sea.fish` | 상상도화지 · 낚시 (예정) | 320×320 | 투명 | 미소 | 예정 |
| `sea.octopus` | 상상도화지 · 낚시 (예정) | 320×320 | 투명 | 미소 | 예정 |
| `sea.whale` | 상상도화지 · 낚시 (예정) | 320×320 | 투명 | 미소 | 예정 |
| `family.dad` | 이름 쓰기 · 얼굴 친구가 없을 때 아바타 (예정) | 360×420 | 투명 | 미소 · 서기 | 예정 |
| `family.mom` | 이름 쓰기 · 얼굴 친구가 없을 때 아바타 (예정) | 360×420 | 투명 | 미소 · 서기 | 예정 |
| `family.hyeong` | 이름 쓰기 · 얼굴 친구가 없을 때 아바타 (예정) | 360×420 | 투명 | 미소 · 서기 | 예정 |
| `family.dong` | 이름 쓰기 · 얼굴 친구가 없을 때 아바타 (예정) | 360×420 | 투명 | 미소 · 서기 | 예정 |

## 프롬프트 초안 (공통 스타일 문장 + 아래)

### `dundeuni.happy`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 초록 아기 공룡 「든든이」, 머리 위에 주황빛 둥근 등뼈 3개, 크림색 배, 짧고 통통한 꼬리, 기본 미소, 서 있는 모습, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, a green baby dinosaur named Dundeuni with three rounded peach spikes on top of the head, cream belly, short chubby tail, gentle smile, standing, full body

### `dundeuni.joy`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 초록 아기 공룡 「든든이」, 머리 위에 주황빛 둥근 등뼈 3개, 크림색 배, 짧고 통통한 꼬리, 기쁨 (입 벌려 웃음), 서 있는 모습, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, a green baby dinosaur named Dundeuni with three rounded peach spikes on top of the head, cream belly, short chubby tail, joyful open-mouth smile, standing, full body

### `dundeuni.surprise`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 초록 아기 공룡 「든든이」, 머리 위에 주황빛 둥근 등뼈 3개, 크림색 배, 짧고 통통한 꼬리, 놀람, 서 있는 모습, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, a green baby dinosaur named Dundeuni with three rounded peach spikes on top of the head, cream belly, short chubby tail, surprised, round mouth, raised brows, standing, full body

### `dundeuni.cheer`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 초록 아기 공룡 「든든이」, 머리 위에 주황빛 둥근 등뼈 3개, 크림색 배, 짧고 통통한 꼬리, 응원 (주먹 불끈, 한 팔 위로), 서 있는 모습, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, a green baby dinosaur named Dundeuni with three rounded peach spikes on top of the head, cream belly, short chubby tail, cheering with one fist raised, standing, full body

### `dundeuni.think`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 초록 아기 공룡 「든든이」, 머리 위에 주황빛 둥근 등뼈 3개, 크림색 배, 짧고 통통한 꼬리, 생각 중 (눈이 위로, 물음표), 서 있는 모습, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, a green baby dinosaur named Dundeuni with three rounded peach spikes on top of the head, cream belly, short chubby tail, thinking, eyes looking up, small question bubble, standing, full body

### `dundeuni.sleepy`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 초록 아기 공룡 「든든이」, 머리 위에 주황빛 둥근 등뼈 3개, 크림색 배, 짧고 통통한 꼬리, 졸림 (눈 감음, z), 서 있는 모습, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, a green baby dinosaur named Dundeuni with three rounded peach spikes on top of the head, cream belly, short chubby tail, sleepy with closed eyes and a small z, standing, full body

### `dundeuni.shy`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 초록 아기 공룡 「든든이」, 머리 위에 주황빛 둥근 등뼈 3개, 크림색 배, 짧고 통통한 꼬리, 수줍음 (웃는 눈, 볼 진하게), 서 있는 모습, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, a green baby dinosaur named Dundeuni with three rounded peach spikes on top of the head, cream belly, short chubby tail, shy with smiling closed eyes and deeper blush, standing, full body

### `dundeuni.pose.wave`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 초록 아기 공룡 「든든이」, 머리 위에 주황빛 둥근 등뼈 3개, 크림색 배, 짧고 통통한 꼬리, 손 흔들기, 기쁜 표정, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, a green baby dinosaur named Dundeuni with three rounded peach spikes on top of the head, cream belly, short chubby tail, waving one hand, happy face, full body

### `dundeuni.pose.hooray`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 초록 아기 공룡 「든든이」, 머리 위에 주황빛 둥근 등뼈 3개, 크림색 배, 짧고 통통한 꼬리, 만세, 기쁜 표정, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, a green baby dinosaur named Dundeuni with three rounded peach spikes on top of the head, cream belly, short chubby tail, both arms up, hooray, happy face, full body

### `dundeuni.pose.point`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 초록 아기 공룡 「든든이」, 머리 위에 주황빛 둥근 등뼈 3개, 크림색 배, 짧고 통통한 꼬리, 가리키기, 기쁜 표정, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, a green baby dinosaur named Dundeuni with three rounded peach spikes on top of the head, cream belly, short chubby tail, pointing to the side, happy face, full body

### `dundeuni.pose.jump`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 초록 아기 공룡 「든든이」, 머리 위에 주황빛 둥근 등뼈 3개, 크림색 배, 짧고 통통한 꼬리, 점프, 기쁜 표정, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, a green baby dinosaur named Dundeuni with three rounded peach spikes on top of the head, cream belly, short chubby tail, jumping happily, happy face, full body

### `dundeuni.pose.sit`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 초록 아기 공룡 「든든이」, 머리 위에 주황빛 둥근 등뼈 3개, 크림색 배, 짧고 통통한 꼬리, 앉기, 기쁜 표정, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, a green baby dinosaur named Dundeuni with three rounded peach spikes on top of the head, cream belly, short chubby tail, sitting on the ground, happy face, full body

### `baby-dundeuni.happy`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 초록 아기 공룡 「든든이」, 머리 위에 주황빛 둥근 등뼈 3개, 크림색 배, 짧고 통통한 꼬리보다 더 어린 아기, 머리에 깨진 알껍질 모자, 미소
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, a green baby dinosaur named Dundeuni with three rounded peach spikes on top of the head, cream belly, short chubby tail, even younger baby, wearing a cracked eggshell hat, smiling

### `dino.tricera`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 아기 트리케라톱스, 파스텔 색, 미소, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, baby triceratops, pastel colors, smiling, full body

### `dino.stego`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 아기 스테고사우루스, 파스텔 색, 미소, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, baby stegosaurus, pastel colors, smiling, full body

### `dino.ptera`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 아기 프테라노돈, 파스텔 색, 미소, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, baby pteranodon, pastel colors, smiling, full body

### `dino.bronto`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 아기 브라키오사우루스, 파스텔 색, 미소, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, baby long-neck brachiosaurus, pastel colors, smiling, full body

### `dino.rex`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 아기 티라노 (무섭지 않게, 이빨 없이), 파스텔 색, 미소, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, baby t-rex, not scary, no teeth, pastel colors, smiling, full body

### `monster.friend`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 털이 복슬복슬한 둥근 꼬마 괴물, 뿔 두 개, 외눈 아님, 전혀 무섭지 않게, 손 흔들기
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, a round fluffy little monster with two small horns, two eyes, not scary at all, waving

### `sea.fish`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 꼬마 물고기, 파스텔 색, 미소
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, little fish, pastel colors, smiling

### `sea.octopus`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 꼬마 문어, 파스텔 색, 미소
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, little octopus, pastel colors, smiling

### `sea.whale`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 아기 고래, 파스텔 색, 미소
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, baby whale, pastel colors, smiling

### `family.dad`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 아빠 캐릭터 (실제 사람과 닮지 않게, 사진 사용 금지), 미소, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, dad character (must not resemble any real person, do not use photos), smiling, full body

### `family.mom`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 엄마 캐릭터 (실제 사람과 닮지 않게, 사진 사용 금지), 미소, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, mom character (must not resemble any real person, do not use photos), smiling, full body

### `family.hyeong`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 형 (6~7살 남자아이) 캐릭터 (실제 사람과 닮지 않게, 사진 사용 금지), 미소, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, big brother, about 6 years old boy character (must not resemble any real person, do not use photos), smiling, full body

### `family.dong`
- KO: 오리지널 캐릭터, 귀여운 2~2.5등신 아기 캐릭터, 크고 둥근 눈에 반짝이 하이라이트 두 개(큰 것·작은 것), 눈은 얼굴 가운데보다 조금 아래, 가장자리가 부드럽게 흐려진 분홍 볼터치, 몸 전체가 하나의 부드러운 곡선 외곽선(몸 색의 진한 톤, 바깥은 굵고 안쪽은 가늘게), 파스텔 기본색 + 그림자 1톤 + 빛 1톤, 위쪽에 말랑한 젤리 광택, 배경 투명, 어린이 그림책 스타일, 글자·로고 없음, 동생 (3~4살 남자아이) 캐릭터 (실제 사람과 닮지 않게, 사진 사용 금지), 미소, 전신
- EN: original character, cute chibi baby character 2 to 2.5 heads tall, big round eyes with two sparkle highlights (one large, one small), eyes placed slightly below the middle of the face, soft blurred pink blush, one smooth continuous outline in a darker shade of the body color (thicker outside, thinner inside), pastel base color with one shadow tone and one highlight tone, soft glossy jelly shine on top, transparent background, children's picture book style, no text, no logo, little brother, about 3 years old boy character (must not resemble any real person, do not use photos), smiling, full body

## 점토 동작 그림 (있으면 좋은 것)

### `public/art/clay/motion/dundun-back.webp` — 알 팡팡 든든이 뒷모습
지금 든든이와 같은 초록 점토 아기 공룡, 등을 보이고 선 모습 4칸(서기 · 왼쪽으로 기울기 · 오른쪽으로 기울기 · 두 팔 들기), 배경 투명, 빛은 왼쪽 위, 테두리 선 없음
