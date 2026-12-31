import { Picture } from '../art/Picture'
import { useState } from 'react'
import type { Report } from './archive'
import { stageStars, trail, trailProgress } from './trail'

export function Trail({ reports, enter }: { reports: Report[], enter: (index: number) => void }) {
  const { scores, total, unlocked } = trailProgress(reports)
  const [current, setCurrent] = useState(Math.min(unlocked, trail.length - 1))
  const stage = trail[current]
  const course = stage.course
  const completed = unlocked === trail.length
  const description = 'parts' in course ? course.parts.map(c => c.subject).join('、') : course.title
  return <section className="voyage">
    <div className="line">
      <h2>{completed ? '十座小岛都点亮了！' : '奇幻航线'}</h2>
      <span>已过 {unlocked} / {trail.length}　<Picture name="star"/> {total} / {trail.length * 3}</span>
    </div>
    <div className="sea">
      <svg viewBox="0 0 1000 400" aria-hidden="true" preserveAspectRatio="none">
        <path d="M110 288 Q214 355 310 308 T500 256 C570 250 620 332 680 312 S810 306 880 264 Q998 172 870 100 Q785 62 680 124 C590 189 570 45 500 68 S388 141 310 120 T110 84"/>
        <path className="ripples" d="M50 193q13 12 26 0t26 0M354 224q13 12 26 0t26 0M697 220q13 12 26 0t26 0M535 356q13 12 26 0t26 0M805 37q13 12 26 0t26 0"/>
      </svg>
      {trail.map((island, i) => {
        const stars = stageStars(scores[i])
        return <button key={island.name} style={{ left: island.x + '%', top: island.y + '%' }}
          className="island" disabled={i > unlocked} aria-pressed={i === current}
          aria-label={'第' + (i + 1) + '关 ' + island.name + (i > unlocked ? ' 未解锁' : ' ' + stars + '星')}
          onClick={() => setCurrent(i)}>
          <span><Picture name={island.icon}/></span>
          <b>{i + 1} {island.name}</b>
          <small>{i > unlocked ? '未解锁' : <Stars count={stars}/>}</small>
        </button>
      })}
    </div>
    <div className="departure">
      <img src="./bunny.webp" alt="小兔" />
      <div>
        <h3>第 {current + 1} 关　{stage.name}</h3>
        <p>{description}</p>
        <small>{scores[current] ? '最好成绩 ' + scores[current] + ' 分。' : ''}60 分过关，80 分两星，满分三星。</small>
      </div>
      <button onClick={() => enter(current)}>{current < unlocked ? '再闯一次' : '出发'}</button>
    </div>
  </section>
}

export function Stars({ count }: { count: number }) {
  return <span role="img" aria-label={count + ' 星'} className="stars">
    {[1, 2, 3].map(n => <Picture key={n} name={n <= count ? 'star' : 'emptyStar'}/>)}
  </span>
}
