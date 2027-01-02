/* 2027-01-02 부모: 그림 카드에는 한글과 영어 글자를 같이 — 한글 이름 → 영어 낱말 (글자로만 씀, 소리는 그대로)
   새 낱말을 그림 카드에 쓰면 여기에도 한 줄. 표에 없으면 한글만 나옴 */
const T = `
아빠 dad|엄마 mom|아기 baby|할머니 grandma|할아버지 grandpa|형 brother|누나 sister|동생 little brother|삼촌 uncle|친구 friend|가족 family|인사 bow
눈 eye|코 nose|입 mouth|귀 ear|손 hand|발 foot|머리 hair|이 tooth|팔 arm|다리 leg|얼굴 face
밥 rice|빵 bread|우유 milk|국 soup|달걀 egg|국수 noodles|과자 cookie|사탕 candy|피자 pizza|김밥 gimbap|케이크 cake|주스 juice|물 water|고기 meat
사과 apple|바나나 banana|포도 grapes|딸기 strawberry|수박 watermelon|귤 orange|당근 carrot|옥수수 corn|감자 potato|오이 cucumber|토마토 tomato|버섯 mushroom
토끼 rabbit|강아지 dog|고양이 cat|곰 bear|사자 lion|코끼리 elephant|원숭이 monkey|돼지 pig|소 cow|오리 duck|병아리 chick|개구리 frog|기린 giraffe
물고기 fish|고래 whale|문어 octopus|게 crab|꽃게 crab|상어 shark|조개 shell|거북 turtle|거북이 turtle|파도 wave|배 boat|모래 sand|오징어 squid|새우 shrimp|복어 puffer fish
자동차 car|버스 bus|기차 train|비행기 airplane|자전거 bike|소방차 fire truck|경찰차 police car|트럭 truck|헬리콥터 helicopter|로켓 rocket|택시 taxi|지하철 subway
집 house|문 door|의자 chair|침대 bed|시계 clock|전화 phone|텔레비전 TV|열쇠 key|컵 cup|숟가락 spoon|책 book|전등 lamp
옷 shirt|바지 pants|원피스 dress|모자 hat|양말 socks|신발 shoes|장갑 gloves|목도리 scarf|단추 button|외투 coat|안경 glasses|가방 bag|반창고 bandage
공 ball|풍선 balloon|인형 teddy bear|블록 blocks|퍼즐 puzzle|회전목마 carousel|관람차 Ferris wheel|킥보드 scooter|요요 yo-yo|북 drum|나팔 trumpet|미끄럼틀 slide
해 sun|비 rain|눈송이 snowflake|구름 cloud|바람 wind|무지개 rainbow|번개 lightning|천둥 thunder|우산 umbrella|눈사람 snowman|달 moon|별 star
공룡 dinosaur|알 egg|화석 fossil|발자국 footprint|화산 volcano|초식공룡 dinosaur|익룡 pterosaur|나무 tree|풀 grass|악어 crocodile|도마뱀 lizard|숲 forest
빨강 red|빨간색 red|빨간 red|노랑 yellow|노란색 yellow|노란 yellow|파랑 blue|파란 blue|초록 green|초록색 green
동그라미 circle|네모 square|세모 triangle|하트 heart
커요 big|작아요 small|많아요 many|적어요 few
기뻐요 happy|슬퍼요 sad|무서워요 scared|화나요 angry|안아 줘 hug
아기 공룡 baby dinosaur|봄 꽃밭 spring|여름 바다 summer|가을 나무 autumn|겨울 눈사람 snowman|칙칙폭폭 기차 train
`
const EN = new Map(T.trim().split(/[|\n]/).map((x) => { const i = x.search(/ [A-Za-z]/); return [x.slice(0, i), x.slice(i + 1)] as const }))
/** 「사과」 → 「apple」 (표에 없으면 undefined) */
export const enOf = (ko?: string): string | undefined => (ko ? EN.get(ko.replace(/[!.]$/, '')) : undefined)
