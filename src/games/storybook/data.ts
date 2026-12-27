/* 내가 주인공 동화책 — 테마 재료 (18차-C, 2026-12-11, 부모 의뢰서 「내가 주인공 동화책」)
   문장 자리표시자 (한국어 조사는 자동):
     {N은} {N이} {N을} {N과} {N의} {N아} {N} = 주인공(아이). 화면에는 아이 이름, 목소리는 「나는·내가·나를·나와·나의」(이름은 소리로 읽지 않음)
     {F…} = 고른 친구 · {P…} = 고른 곳 · {O} = 고른 옷차림
   이야기는 무섭지 않게: 친구를 돕고, 함께 해결하고, 집에 돌아와 잘 자요. */

import type { Who } from '../../shared/actor/moves'

export type HatKind = 'helmet' | 'cap' | 'hood' | 'bubble' | 'brim' | 'crown'
export type Hat = { kind: HatKind; color: string; dark: string; mark?: string; ears?: 'bear' | 'spikes' | 'cat' }
export type Opt = { id: string; ko: string; short?: string; e: string; tags?: string[] }
export type Outfit = Opt & { hat: Hat; body: string }
export type Place = Opt & { bg: [string, string]; deco: string[] }
export type Friend = Opt & { hello: string; cry?: string; en?: string }
export type Deed = Opt & { go: string[]; done: string[]; prop: string; propEn?: { en: string; ko: string } }
export type Adv = Opt & { line: string[]; ok: string[]; touch: string }
export type Word = { en: string; ko: string; e: string }
export type Theme = {
  id: string; ko: string; e: string; color: string
  start: string
  outfits: Outfit[]; places: Place[]; friends: Friend[]; deeds: Deed[]; advs: Adv[]
  words: Word[]
  count: { e: string; ko: string; unit: string }
  onoma: string[]; moves: string[]; asks: string[]
  /** 제목용 문제 (구조 8: 「{이름아}, ○○ 해 줘!」) */
  problems: string[]
}

/** 이야기 친구 = 움직이는 점토 친구 (고르는 화면·표지의 e 도 같은 그림 — 21차 2-1) */
export const FRIEND_WHO: Record<string, Who> = { trex: 'dino:50', tri: 'dino:71', ptera: 'dino:98', maeumi: 'maeumi', moonrabbit: 'rabbit' }

export const THEMES: Theme[] = [
  {
    id: 'dino', ko: '공룡 친구들', e: '🦖', color: '#7CC47F',
    start: '오늘은 공룡 나라에 가는 날이에요!',
    outfits: [
      { id: 'explorer', ko: '공룡 탐험가', e: '🗺️', hat: { kind: 'brim', color: '#D9B77A', dark: '#A9844A', mark: '🦖' }, body: '#C9A86A' },
      { id: 'dinosuit', ko: '공룡 옷', short: '꼬마 공룡', e: '🦕', hat: { kind: 'hood', color: '#8FD18C', dark: '#5FA85D', ears: 'spikes' }, body: '#8FD18C' },
      { id: 'digger', ko: '화석 박사', e: '🦴', hat: { kind: 'cap', color: '#F2C14E', dark: '#C99A26', mark: '🦴' }, body: '#9CC0E6' },
    ],
    places: [
      { id: 'volcano', ko: '화산 숲', e: '🌋', bg: ['#FFE3C7', '#BFE3A4'], deco: ['🌋', '🌴', '🌿'] },
      { id: 'nest', ko: '공룡 알 둥지', short: '알 둥지', e: '🥚', bg: ['#FFF3CC', '#D8EBB0'], deco: ['🥚', '🌾', '🌿'] },
      { id: 'lake', ko: '큰 호수', e: '💧', bg: ['#DDF1FF', '#A9D8F0'], deco: ['🌊', '🌴', '🐚'] },
    ],
    friends: [
      { id: 'trex', ko: '아기 티라노', e: '🦖', hello: '크앙! 나랑 놀자!', cry: 'trex', en: 'dinosaur' },
      { id: 'tri', ko: '트리케라톱스', short: '뿔 공룡', e: 'dino:71', hello: '쿵쿵쿵! 반가워!', cry: 'herbi', en: 'dinosaur' },
      { id: 'ptera', ko: '프테라노돈', short: '하늘 공룡', e: 'dino:98', hello: '푸드덕! 하늘에서 왔어!', cry: 'ptero', en: 'pterosaur' },
      { id: 'maeumi', ko: '아기 공룡 마음이', short: '마음이', e: 'who:maeumi', hello: '크앙~ 나는 마음이야! 같이 놀자!', cry: 'trex', en: 'dinosaur' },
    ],
    deeds: [
      { id: 'egg', ko: '알 찾아 주기', short: '공룡 알 대작전', e: '🥚', prop: '🥚', propEn: { en: 'egg', ko: '알' },
        go: ['{F이} 엉엉 울어요. 알을 잃어버렸대요.', '{N이} 풀숲을 살금살금 찾아봐요.'],
        done: ['찾았다! 데굴데굴 공룡 알!', '{F이} 방긋 웃어요. 「{N아}, 고마워!」'] },
      { id: 'race', ko: '달리기 시합', short: '공룡 달리기', e: '🏃', prop: '🏁',
        go: ['「우리 누가 빨리 달리나 해 볼까?」', '하나, 둘, 셋! 쿵쿵쿵 달려요!'],
        done: ['{N과} {F이} 같이 도착했어요!', '둘 다 최고야! 하하 호호!'] },
      { id: 'fruit', ko: '열매 따기', short: '열매 따기', e: '🍎', prop: '🍎', propEn: { en: 'apple', ko: '사과' },
        go: ['높은 나무에 빨간 열매가 달렸어요.', '{N이} {F의} 등에 올라 손을 쭉 뻗어요.'],
        done: ['똑! 열매를 땄어요!', '나눠 먹으니까 더 맛있어요. 냠냠!'] },
    ],
    advs: [
      { id: 'bubble', ko: '화산이 부글부글', short: '화산 모험', e: '🌋', touch: '💨',
        line: ['어? 화산이 부글부글 연기를 뿜어요.', '연기를 손으로 후후 날려 볼까?'], ok: ['연기가 사라졌어요. 이제 괜찮아!'] },
      { id: 'river', ko: '큰 강 건너기', short: '강 건너기', e: '🌊', touch: '⭕',
        line: ['앗, 큰 강이 나타났어요.', '징검다리 돌을 톡톡 놓아 볼까?'], ok: ['폴짝폴짝! 강을 건넜어요!'] },
    ],
    words: [{ en: 'dinosaur', ko: '공룡', e: '🦖' }, { en: 'egg', ko: '알', e: '🥚' }, { en: 'tree', ko: '나무', e: '🌳' }, { en: 'apple', ko: '사과', e: '🍎' }],
    count: { e: '🥚', ko: '공룡 알', unit: '개' },
    onoma: ['크앙', '쿵쿵쿵', '데굴데굴'], moves: ['탐험 시작', '공룡 나라 출발'], asks: ['같이 놀자', '같이 달리자', '기다려'],
    problems: ['알을 찾아 줘', '열매를 따 줘'],
  },
  {
    id: 'animal', ko: '동물 친구들', e: '🐾', color: '#E9B96E',
    start: '오늘은 동물 친구들을 만나는 날이에요!',
    outfits: [
      { id: 'keeper', ko: '사육사', e: '🧢', hat: { kind: 'cap', color: '#8CC56F', dark: '#5E9B44', mark: '🐾' }, body: '#A8D58C' },
      { id: 'vet', ko: '동물 의사', e: '🏥', hat: { kind: 'cap', color: '#FFFFFF', dark: '#C9D6E2', mark: '💗' }, body: '#E9F2FA' },
      { id: 'bearsuit', ko: '곰돌이 옷', short: '꼬마 곰', e: '🐻', hat: { kind: 'hood', color: '#C99A6B', dark: '#9A6E45', ears: 'bear' }, body: '#C99A6B' },
    ],
    places: [
      { id: 'jungle', ko: '정글', e: '🌴', bg: ['#E3F6D5', '#9FD38B'], deco: ['🌴', '🌿', '🦋'] },
      { id: 'zoo', ko: '동물원', e: '🎪', bg: ['#FFF2D9', '#CDE8B3'], deco: ['🌳', '🎈', '🌼'] },
      { id: 'farm', ko: '농장', e: '🌾', bg: ['#FFF6D6', '#D9E9A5'], deco: ['🌾', '🌻', '🏡'] },
      { id: 'icy', ko: '남극', e: '❄️', bg: ['#F0FAFF', '#CDE9F7'], deco: ['❄️', '⛄', '⛄'] },
    ],
    friends: [
      { id: 'lion', ko: '아기 사자', e: '🦁', hello: '어흥! 나는 아기 사자야!', cry: 'lion', en: 'lion' },
      { id: 'elephant', ko: '코끼리', e: '🐘', hello: '뿌우~ 안녕!', cry: 'elephant', en: 'elephant' },
      { id: 'penguin', ko: '펭귄', e: '🐧', hello: '뒤뚱뒤뚱, 반가워!', en: 'penguin' },
      { id: 'puppy', ko: '강아지', e: '🐶', hello: '멍멍! 같이 놀자!', cry: 'dog', en: 'dog' },
    ],
    deeds: [
      { id: 'hide', ko: '숨바꼭질', short: '숨바꼭질', e: '🙈', prop: '🌳', propEn: { en: 'tree', ko: '나무' },
        go: ['「숨바꼭질 하자! 꼭꼭 숨어라!」', '{N이} 하나, 둘, 셋 세고 찾으러 가요.'],
        done: ['찾았다! 나무 뒤에 {F이} 있었어요!', '이번엔 {N이} 숨을 차례! 히히!'] },
      { id: 'bath', ko: '목욕시키기', short: '목욕 놀이', e: '🛁', prop: '💧',
        go: ['{F이} 진흙 놀이를 해서 꼬질꼬질해요.', '{N이} 비누 거품을 보글보글 만들어요.'],
        done: ['쓱싹쓱싹, 반짝반짝 깨끗해졌어요!', '「{N아}, 고마워! 기분 좋아!」'] },
      { id: 'party', ko: '생일 파티', short: '생일 파티', e: '🎂', prop: '🎂', propEn: { en: 'cake', ko: '케이크' },
        go: ['오늘은 {F의} 생일이에요!', '{N이} 케이크에 초를 꽂아요.'],
        done: ['생일 축하합니다~ 후~ 촛불을 껐어요!', '모두 함께 짝짝짝! 정말 즐거워요.'] },
    ],
    advs: [
      { id: 'rain', ko: '비 오는 정글 지나기', short: '빗속 모험', e: '🌧️', touch: '☂️',
        line: ['주룩주룩 비가 와요.', '커다란 잎사귀 우산을 펼쳐 볼까?'], ok: ['잎사귀 우산 아래 쏙! 하나도 안 젖었어요.'] },
      { id: 'slide', ko: '얼음 미끄럼틀', short: '얼음 미끄럼틀', e: '🛷', touch: '❄️',
        line: ['반짝반짝 얼음 미끄럼틀이 있어요.', '하나, 둘, 셋 하면 슝~ 타 볼까?'], ok: ['슝~! 정말 재밌어요!'] },
    ],
    words: [{ en: 'lion', ko: '사자', e: '🦁' }, { en: 'elephant', ko: '코끼리', e: '🐘' }, { en: 'rabbit', ko: '토끼', e: '🐰' }, { en: 'dog', ko: '강아지', e: '🐶' }],
    count: { e: '🍌', ko: '바나나', unit: '개' },
    onoma: ['어흥', '뿌우', '멍멍'], moves: ['소풍 출발', '동물 나라 출발'], asks: ['같이 놀자', '어디 숨었니', '기다려'],
    problems: ['친구를 찾아 줘', '목욕시켜 줘'],
  },
  {
    id: 'rescue', ko: '출동! 구조대', e: '🚒', color: '#EE8A7A',
    start: '오늘은 출동하는 날이에요!',
    outfits: [
      { id: 'fire', ko: '소방관', e: '🚒', hat: { kind: 'helmet', color: '#E5574B', dark: '#B53A31', mark: '⭐' }, body: '#F2C14E' },
      { id: 'police', ko: '경찰관', e: '👮', hat: { kind: 'cap', color: '#3E6FB8', dark: '#2A4E86', mark: '⭐' }, body: '#5C8BD0' },
      { id: 'medic', ko: '구급대원', e: '🚑', hat: { kind: 'cap', color: '#FFFFFF', dark: '#C9D6E2', mark: '💚' }, body: '#8FD1B8' },
    ],
    places: [
      { id: 'town', ko: '우리 동네', short: '동네', e: '🏘️', bg: ['#E8F3FF', '#C7E2B5'], deco: ['🏠', '🌳', '🏪'] },
      { id: 'tower', ko: '높은 빌딩', short: '빌딩', e: '🏢', bg: ['#E3EEFF', '#BFD5EF'], deco: ['🏢', '☁️', '🏬'] },
      { id: 'park', ko: '공원', e: '🌳', bg: ['#EEF9E3', '#AEDC93'], deco: ['🌳', '🌷', '🎠'] },
      { id: 'beach', ko: '바닷가', e: '🏖️', bg: ['#E3F6FF', '#F7E3B5'], deco: ['🌊', '⛱️', '🐚'] },
    ],
    friends: [
      { id: 'firetruck', ko: '소방차', e: '🚒', hello: '삐뽀삐뽀! 내가 도와줄게!', en: 'fire truck' },
      { id: 'policecar', ko: '경찰차', e: '🚓', hello: '애앵애앵! 걱정 마!', en: 'police car' },
      { id: 'ambulance', ko: '구급차', e: '🚑', hello: '삐뽀삐뽀! 금방 갈게!', en: 'ambulance' },
      { id: 'rescuedog', ko: '구조견', e: '🐕', hello: '멍멍! 냄새로 찾아 줄게!', cry: 'dog', en: 'dog' },
    ],
    deeds: [
      { id: 'fireout', ko: '불 끄기', short: '불 끄기 대작전', e: '🔥', prop: '🔥',
        go: ['어? 저기 모닥불이 너무 커졌어요.', '{N이} 호스를 들고 물을 칙칙 뿌려요.'],
        done: ['치익~ 불이 모두 꺼졌어요!', '「{N아}, 고마워! 이제 안전해!」'] },
      { id: 'lost', ko: '길 잃은 친구 찾기', short: '길 찾기 대작전', e: '🔍', prop: '🐱', propEn: { en: 'cat', ko: '고양이' },
        go: ['아기 고양이가 길을 잃었대요.', '{N이} 돋보기로 발자국을 따라가요.'],
        done: ['찾았다! 나무 위에 고양이가 있었어요.', '사다리를 타고 올라가 꼭 안아 줬어요.'] },
      { id: 'help', ko: '다친 친구 돕기', short: '반창고 대작전', e: '🐰', prop: '🐰',
        go: ['토끼가 넘어져서 무릎이 아야 해요.', '{N이} 살살 반창고를 붙여 줘요.'],
        done: ['호~ 이제 하나도 안 아파요!', '토끼가 깡충깡충 다시 뛰어요.'] },
    ],
    advs: [
      { id: 'siren', ko: '사이렌 울리며 출동', short: '출동', e: '🚨', touch: '🚨',
        line: ['출동 버튼을 꾹 누르자!', '삐뽀삐뽀, 길을 비켜 주세요~'], ok: ['부릉부릉, 빨리 도착했어요!'] },
      { id: 'ladder', ko: '사다리 타고 높이높이', short: '사다리 모험', e: '⬆️', touch: '⬆️',
        line: ['높은 곳에 올라가야 해요.', '사다리를 한 칸씩 톡톡 올라 볼까?'], ok: ['영차영차, 꼭대기까지 왔어요!'] },
    ],
    words: [{ en: 'fire truck', ko: '소방차', e: '🚒' }, { en: 'police car', ko: '경찰차', e: '🚓' }, { en: 'ambulance', ko: '구급차', e: '🚑' }, { en: 'cat', ko: '고양이', e: '🐱' }],
    count: { e: '🚒', ko: '소방차', unit: '대' },
    onoma: ['삐뽀삐뽀', '애앵애앵', '부릉부릉'], moves: ['출동', '구조 대작전'], asks: ['도와줘', '빨리 와 줘', '같이 가자'],
    problems: ['불을 꺼 줘', '친구를 찾아 줘'],
  },
  {
    id: 'space', ko: '우주 탐험', e: '🚀', color: '#9B8FE0',
    start: '오늘은 우주로 떠나는 날이에요!',
    outfits: [
      { id: 'astro', ko: '우주 비행사', e: '🧑‍🚀', hat: { kind: 'bubble', color: '#E9F1FA', dark: '#9FB4CC', mark: '⭐' }, body: '#E9F1FA' },
      { id: 'pilot', ko: '로켓 조종사', e: '🚀', hat: { kind: 'cap', color: '#F29A5B', dark: '#C9702F', mark: '🚀' }, body: '#F6B98A' },
      { id: 'star', ko: '별 탐험가', e: '⭐', hat: { kind: 'crown', color: '#FFD75E', dark: '#E0AE24', mark: '⭐' }, body: '#B9AEF0' },
    ],
    places: [
      { id: 'moon', ko: '달', e: '🌙', bg: ['#2E3A6B', '#6C78B0'], deco: ['🌙', '⭐', '✨'] },
      { id: 'stars', ko: '별나라', e: '⭐', bg: ['#33306B', '#7A6FB6'], deco: ['⭐', '🌟', '✨'] },
      { id: 'rainbow', ko: '무지개 별', short: '무지개 별', e: '🌈', bg: ['#3D3A7A', '#C59BD6'], deco: ['🌈', '🪐', '✨'] },
    ],
    friends: [
      { id: 'rocket', ko: '꼬마 로켓', e: '🚀', hello: '슝~ 나를 타고 가!', en: 'rocket' },
      { id: 'alien', ko: '외계인 친구', short: '외계인', e: '👽', hello: '삐리삐리, 안녕! 반가워!', en: 'alien' },
      { id: 'moonrabbit', ko: '달토끼', e: 'who:rabbit', hello: '깡충! 달에서 떡 만들어!', en: 'rabbit' },
    ],
    deeds: [
      { id: 'collect', ko: '별 모으기', short: '반짝반짝 별 모으기', e: '⭐', prop: '⭐', propEn: { en: 'star', ko: '별' },
        go: ['반짝반짝 작은 별들이 흩어졌어요.', '{N이} 별을 하나씩 바구니에 담아요.'],
        done: ['별을 다 모았어요! 우주가 환해졌어요.', '「{N아}, 고마워! 반짝반짝!」'] },
      { id: 'fix', ko: '로켓 고치기', short: '로켓 고치기', e: '🔧', prop: '🔧',
        go: ['어? 로켓이 피식~ 멈췄어요.', '{N이} 뚝딱뚝딱 나사를 조여요.'],
        done: ['부르릉! 로켓이 다시 움직여요!', '모두 함께 만세!'] },
    ],
    advs: [
      { id: 'meteor', ko: '별똥별 피하기', short: '별똥별 모험', e: '☄️', touch: '☄️',
        line: ['반짝반짝 별똥별이 지나가요.', '별똥별에 톡 소원을 빌어 볼까?'], ok: ['소원을 빌었어요. 반짝!'] },
      { id: 'float', ko: '둥둥 떠다니기', short: '둥둥 우주', e: '🎈', touch: '💧',
        line: ['우주에서는 몸이 둥둥 떠요.', '손을 휘휘 저어서 앞으로 가 볼까?'], ok: ['둥실둥실, 정말 신기해요!'] },
    ],
    words: [{ en: 'star', ko: '별', e: '⭐' }, { en: 'moon', ko: '달', e: '🌙' }, { en: 'rocket', ko: '로켓', e: '🚀' }, { en: 'sun', ko: '해', e: '☀️' }],
    count: { e: '⭐', ko: '별', unit: '개' },
    onoma: ['슝', '반짝반짝', '삐리삐리'], moves: ['발사', '우주 출발'], asks: ['같이 가자', '같이 놀자', '기다려'],
    problems: ['별을 모아 줘', '로켓을 고쳐 줘'],
  },
  {
    id: 'sea', ko: '바닷속 여행', e: '🌊', color: '#6FBCE0',
    start: '오늘은 바닷속으로 여행 가는 날이에요!',
    outfits: [
      { id: 'diver', ko: '잠수부', e: '🐠', hat: { kind: 'bubble', color: '#DDF3FF', dark: '#7FB9DA', mark: '🐠' }, body: '#5FB3E0' },
      { id: 'captain', ko: '선장', e: '⚓', hat: { kind: 'brim', color: '#FFFFFF', dark: '#2A4E86', mark: '⚓' }, body: '#3E6FB8' },
      { id: 'shell', ko: '조개 왕관 친구', short: '바다 친구', e: '🐚', hat: { kind: 'crown', color: '#F8C7D8', dark: '#D990AE', mark: '🐚' }, body: '#9FDCE0' },
    ],
    places: [
      { id: 'reef', ko: '산호초', e: '🐚', bg: ['#BFE9FF', '#5FB3E0'], deco: ['🐚', '🌿', '💧'] },
      { id: 'deep', ko: '깊은 바다', e: '🌊', bg: ['#7FC1E8', '#2E6FA6'], deco: ['💧', '🐟', '🌿'] },
      { id: 'island', ko: '보물섬', e: '🏝️', bg: ['#DDF5FF', '#F7E3B5'], deco: ['🏝️', '🌴', '🐚'] },
    ],
    friends: [
      { id: 'whale', ko: '고래', e: '🐳', hello: '푸우~ 나는 고래야! 반가워!', en: 'whale' },
      { id: 'fish', ko: '물고기', e: '🐠', hello: '뻐끔뻐끔, 같이 헤엄치자!', en: 'fish' },
      { id: 'sub', ko: '꼬마 잠수함', short: '잠수함', e: '🚤', hello: '보글보글! 나를 타!', en: 'boat' },
      { id: 'octopus', ko: '문어', e: '🐙', hello: '흐물흐물~ 안녕!', en: 'octopus' },
    ],
    deeds: [
      { id: 'treasure', ko: '보물 찾기', short: '보물 찾기', e: '💎', prop: '💎',
        go: ['바닷속 어딘가에 보물 상자가 있대요.', '{N이} 모래를 살살 파 봐요.'],
        done: ['찾았다! 반짝반짝 조개 보물!', '모두 나눠 가졌어요. 신나요!'] },
      { id: 'clean', ko: '바다 청소', short: '바다 청소', e: '🧹', prop: '🗑️',
        go: ['바닷속에 쓰레기가 떠다녀요.', '{N이} 그물로 하나씩 건져요.'],
        done: ['바다가 깨끗해졌어요!', '「{N아}, 고마워! 숨쉬기 좋아!」'] },
    ],
    advs: [
      { id: 'bubbles', ko: '보글보글 거품 길', short: '거품 길', e: '💧', touch: '💧',
        line: ['보글보글 거품이 길을 막았어요.', '거품을 톡톡 터뜨려 볼까?'], ok: ['퐁퐁퐁! 길이 열렸어요!'] },
      { id: 'wave', ko: '큰 파도 넘기', short: '파도 모험', e: '🌊', touch: '🌊',
        line: ['출렁출렁 큰 파도가 와요.', '파도를 옆으로 쓱쓱 밀어 볼까?'], ok: ['파도를 넘었어요. 철썩!'] },
    ],
    words: [{ en: 'fish', ko: '물고기', e: '🐟' }, { en: 'whale', ko: '고래', e: '🐳' }, { en: 'boat', ko: '배', e: '⛵' }, { en: 'octopus', ko: '문어', e: '🐙' }],
    count: { e: '🐚', ko: '조개', unit: '개' },
    onoma: ['첨벙첨벙', '보글보글', '철썩'], moves: ['바다 여행 출발', '잠수 시작'], asks: ['같이 헤엄치자', '같이 놀자', '기다려'],
    problems: ['보물을 찾아 줘', '바다를 청소해 줘'],
  },
]

export const theme = (id: string) => THEMES.find((t) => t.id === id) ?? THEMES[0]

/* 제목 낱말 풀 (테마 공통) */
export const TITLE_MODS = ['용감한', '씩씩한', '반짝반짝', '신나는', '비밀의', '깜짝', '대단한', '꼬마', '멋진', '즐거운']
export const TITLE_TAILS = ['대모험', '대작전', '비밀 여행', '신나는 하루', '첫 번째 임무', '꿈같은 하루', '대출동', '깜짝 여행', '반짝 모험', '즐거운 하루']
