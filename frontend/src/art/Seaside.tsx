import { Picture } from './Picture'
import './seaside.css'

export function Seaside() {
  return <div className="seaside" aria-hidden="true">
    <div className="sun"><Picture name="sun"/></div>
    <div className="cloud"><Picture name="cloud"/></div>
    <svg className="gulls" viewBox="0 0 100 54" fill="none" stroke="#68a0b0" strokeWidth="4" strokeLinecap="round">
      <path d="M4 41Q15 35 25 46Q26 33 41 29M58 17Q70 11 77 22Q78 10 91 7"/>
    </svg>
    {/* 只有海岸线横向延展，岸边的树、船和天空的图案单独等比绘制。 */}
    <svg className="coast" viewBox="0 0 1440 500" preserveAspectRatio="none">
      <path fill="#addfce" d="M0 98Q65 38 117 66Q205 1 311 99H1140Q1250 18 1310 70Q1380 19 1440 32V120H0Z"/>
      <path fill="var(--sea)" stroke="#83cdd0" strokeWidth="3" d="M-5 103Q68 90 151 103T443 98T850 96T1282 95T1445 99V510H-5Z"/>
      <path fill="#80d7dd" d="M0 273Q190 210 443 287T907 287T1440 252V500H0Z"/>
      <path fill="var(--sand)" stroke="#fff6dc" strokeWidth="8" d="M-5 404Q206 471 522 453T1066 464Q1229 486 1445 396V510H-5Z"/>
    </svg>
    <div className="palm"/>
    <div className="sail"><Picture name="boat"/></div>
    <div className="waves"/>
    <div className="fronds"/>
    <div className="fronds right"/>
  </div>
}
