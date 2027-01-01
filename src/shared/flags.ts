/* 23번 의뢰서 (2026-12-31): 켜고 끄는 것의 처음 값 한 곳
   ILGI_READY — 마음일기: 아이 대답을 알아듣고 받아 줄 수 있을 때까지 숨김 (없앤 것이 아님 — 영상·달력은 그대로).
   부모 설정 「놀이별 › 마음일기 보이기」를 한 번도 안 만졌을 때의 값. 만졌으면 그 방에서 고른 값(settings.ilgiShow)이 먼저 */
export const ILGI_READY = false
/* 28번 의뢰서 (2027-01-01): 공룡나라 — 형 방은 숨김(아이가 더는 하지 않음, 코드·기록은 그대로), 동생 방 아기 공룡나라는 보임. 부모 설정 「놀이별 › 공룡나라 보이기」(settings.dinoShow)가 먼저 */
export const DINO_READY = { hyeong: false, dong: true }
