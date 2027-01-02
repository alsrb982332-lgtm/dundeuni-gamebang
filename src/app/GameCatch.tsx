import { Component, type ReactNode } from 'react'
import { Dundeuni } from '../shared/Dundeuni'
import { noteError } from './gameErrors'
import { sayText } from '../shared/useVoice'
import css from './app.module.css'

/* 33번 2-8: 놀이 하나가 고장 나도 앱은 살아 있게 — 든든이가 「어? 다른 놀이 하자!」 하고 메인으로.
   오류 글자는 아이에게 보이지 않고 부모 설정에 마지막 3개만 남김 */
export class GameCatch extends Component<{ game: string; onBroken: () => void; children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  componentDidCatch(e: unknown) {
    noteError(this.props.game, e)
    void sayText('어? 다른 놀이 하자!')
    window.setTimeout(this.props.onBroken, 2600)
  }
  render() { return this.state.bad ? <div className={css.center} data-broken=""><Dundeuni face="think" className={css.emptyPic} /></div> : this.props.children }
}
