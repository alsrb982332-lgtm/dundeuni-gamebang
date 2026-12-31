import type { PlayProps } from '../../index'
import { EnTrain } from './EnTrain'

/* effects-ok-file: 축하는 EnTrain 이 함 (화면만 넘김)
   영어 마을의 집 「문장 기차」 — 한글 마을 문장 기차의 English 기차와 같은 화면·같은 기록 */
export default function SenTrain({ who, onDone }: PlayProps) {
  return <EnTrain kid={who === 'both' ? 'hyeong' : who} title={<>🚂 English 기차</>} onFin={onDone} />
}
