import Blend from '../blending-factory/Blend'
import type { PlayProps } from '../../index'

/* 🔤 과정 F: 파닉스 2단계 (Phonics Plus) — 5세 이후용, 부모 설정에서 열어야 지도에 자물쇠가 풀림
   놀이는 소리 합치기 공장 그대로, 블록 하나가 두 글자(sh ch th ck). 자음 섞임(bl fr st sn)·매직 e 는 blending.json plus.later 에 자리만 */
export default function Plus(p: PlayProps) {
  return <Blend {...p} plus />
}
