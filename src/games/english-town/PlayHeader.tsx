import { HouseIcon } from './HouseIcon'
import { PLAY_NAME, type PlayId } from './progress'
import css from './english.module.css'

/* 놀이 위 정보 띠 (따라 쓰기 위 띠처럼): 집 그림 · 놀이 이름 · 영어 이름 · 어떻게 노는지 한 줄
   왼쪽 위 집 버튼 자리는 비워 둠 */
export const PLAY_INFO: Record<PlayId, { en: string; how: string }> = {
  balloon: { en: 'Balloon Pop', how: '영어 낱말을 듣고 맞는 풍선을 콕!' },
  train: { en: 'Alphabet Train', how: '글자 소리로 시작하는 그림을 기차에 태워요' },
  errand: { en: 'Errand Time', how: '부탁한 물건을 찾아 바구니에 넣어요' },
  star: { en: 'Star Letters', how: '별을 따라 손가락으로 글자를 그려요' },
  parrot: { en: 'Parrot Echo', how: '👂 듣고 → 🎤 꾹 누르고 따라 말해요' },
  library: { en: 'Picture Books', how: '그림책을 듣고 같이 읽어요' },
  sight: { en: 'Sight Words', how: '자주 보는 단어를 찾아 콕!' },
  blend: { en: 'Sound Factory', how: '소리 블록을 쭉 밀어 낱말을 만들어요' },
  talk: { en: 'Talk Time', how: '친구 질문에 대답을 골라요' },
  song: { en: 'Sing Along', how: '노래를 듣고 따라 불러요' },
  plus: { en: 'Phonics Plus', how: '두 글자가 만드는 소리를 배워요' },
  fishing: { en: 'Fishing Fun', how: '영어 부탁을 듣고 물고기·장난감을 낚아요' },
  sentrain: { en: 'Sentence Train', how: '낱말을 차례로 태우면 기차가 출발해요' },
  eggpop: { en: 'Egg Pop', how: '영어를 듣고 맞는 알이 있는 줄을 콕!' },
  spell: { en: 'Spelling Shop', how: '글자 소리를 듣고 낱말을 만들어요' },
}

export function PlayHeader({ p }: { p: PlayId }) {
  const i = PLAY_INFO[p]
  return (
    <header className={css.playHead}>
      <HouseIcon id={p} className={css.playHeadIc} />
      <div className={css.playHeadTxt}>
        <p className={css.playHeadName}>{PLAY_NAME[p]} <span lang="en">{i.en}</span></p>
        <p className={css.playHeadHow}>{i.how}</p>
      </div>
    </header>
  )
}
