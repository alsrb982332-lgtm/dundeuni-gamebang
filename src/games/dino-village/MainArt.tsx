import { Pic } from '../../shared/art/Pic'
import { dinoImg } from '../../shared/myDino'
import css from './dino-village.module.css'
/** 메인 카드 그림: 화산과 야자나무 앞 티라노와 트리케라 (멈춘 그림) */
export const DvArt = () => <span className={css.mainArt} data-raw=""><Pic e="🌋" className={css.mVol} /><Pic e="🌴" className={css.mPalm} /><img src={dinoImg(50, 'happy')} alt="" draggable={false} className={css.mRex} /><img src={dinoImg(71)} alt="" draggable={false} className={css.mTri} /></span>
