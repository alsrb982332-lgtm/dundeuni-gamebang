import { Dundeuni } from './Dundeuni'
import { Tap } from './Tap'

/* 22차 2-3: 아직 스티커가 없는 판 — 글 한 줄 대신 든든이와 「놀이하러 가기」 큰 단추 */
export function EmptyBoard({ onGo }: { onGo: () => void }) {
  return (
    <div className="empty-board">
      <Dundeuni face="joy" className="empty-dun" />
      <Tap className="big-btn go" onTap={onGo}>놀이하러 가기</Tap>
    </div>
  )
}
