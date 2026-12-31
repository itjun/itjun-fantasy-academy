import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowRight, ChevronDown, ChevronLeft, LockKeyhole } from 'lucide-react'
import { Islet } from '../art/Islet'
import { Picture } from '../art/Picture'
import type { Report } from './archive'
import { legSize, stageStars, trail, trailProgress } from './trail'

// 每个航段从下往上走。第三项指定岛名放在哪一侧，避开转弯处的航线。
type Stop = [number, number, 'left' | 'right']
const wide: Stop[] = [
  [584,810,'right'], [385,764,'left'], [266,675,'left'], [344,590,'left'], [526,522,'right'],
  [700,448,'right'], [790,360,'right'], [702,272,'right'], [483,197,'right'], [325,164,'left'],
]
const narrow: Stop[] = [
  [193,1374,'right'], [303,1248,'left'], [294,1110,'left'], [151,1000,'right'], [108,860,'right'],
  [211,745,'left'], [311,623,'left'], [272,483,'left'], [131,371,'right'], [163,222,'right'],
]

// 相邻两段用同一方向的切线，让虚线平滑地穿过小岛。
function segment(points: Stop[], i: number) {
  const [x, y] = points[i]
  const [u, v] = points[i + 1]
  const [px, py] = points[Math.max(0, i - 1)]
  const [qx, qy] = points[Math.min(points.length - 1, i + 2)]
  return `M${x} ${y} C${x + (u - px) / 5} ${y + (v - py) / 5} ${u - (qx - x) / 5} ${v - (qy - y) / 5} ${u} ${v}`
}

const compact = window.matchMedia('(max-width: 800px), (max-aspect-ratio: 6/5)')
function watchLayout(update: () => void) {
  compact.addEventListener('change', update)
  return () => compact.removeEventListener('change', update)
}

type Props = { reports: Report[], enter: (index: number) => void, back: () => void }

export function Trail({ reports, enter, back }: Props) {
  const { scores, total, unlocked } = trailProgress(reports)
  const next = Math.min(unlocked, trail.length - 1)
  const [current, setCurrent] = useState(next)
  const start = Math.floor(current / legSize) * legSize
  const islands = trail.slice(start, start + legSize)
  const stage = trail[current]
  const course = stage.course
  const description = 'parts' in course ? course.parts.map(c => c.subject).join('、') : course.title
  const isCompact = useSyncExternalStore(watchLayout, () => compact.matches)
  const points = isCompact ? narrow : wide
  const width = isCompact ? 430 : 1440
  const height = isCompact ? 1590 : 900
  const viewport = useRef<HTMLDivElement>(null)
  const selected = useRef<HTMLButtonElement>(null)

  useLayoutEffect(() => {
    const port = viewport.current!
    if (!isCompact) {
      port.scrollTop = 0
      return
    }
    const island = selected.current!
    const center = () => { port.scrollTop = island.offsetTop - port.clientHeight / 2 }
    center()
    const observer = new ResizeObserver(center)
    observer.observe(port)
    return () => observer.disconnect()
  }, [current, isCompact])

  return <>
    <header className="voyage-bar">
      <button className="exit" onClick={back}><ChevronLeft/>返回学园</button>
      <h1>奇幻航线</h1>
      <label className="legs">
        <select aria-label="切换航段" value={start} onChange={e => {
          const first = Number(e.target.value)
          setCurrent(next >= first && next < first + legSize ? next : first)
        }}>
          {trail.map((_, i) => i % legSize === 0 && <option key={i} value={i}>第 {i / legSize + 1} 航段</option>)}
        </select>
        <ChevronDown/>
      </label>
      <div className="voyage-tally">
        <span>{unlocked === trail.length ? '全部通关' : '已过 ' + unlocked + ' / ' + trail.length}</span>
        <b><Picture name="star"/> {total} / {trail.length * 3}</b>
      </div>
      <span className="sun"><Picture name="sun"/></span>
      {!isCompact && <span className="cloud"><Picture name="cloud"/></span>}
    </header>
    <div className="waters" ref={viewport}>
      <div className="sea">
        <img className="palm-tree" src="./island.svg" alt=""/>
        <svg className="gulls" viewBox="0 0 100 54" fill="none" stroke="#68a0b0" strokeWidth="4" strokeLinecap="round" aria-hidden="true">
          <path d="M4 41Q15 35 25 46Q26 33 41 29M58 17Q70 11 77 22Q78 10 91 7"/>
        </svg>
        <svg className="course-line" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
          {islands.slice(1).map((island, i) => <path key={island.name}
            d={segment(points, i)} className={start + i < unlocked ? 'passed' : ''}/>)}
        </svg>
        {islands.map((island, i) => {
          const index = start + i
          const [x, y, side] = points[i]
          const stars = stageStars(scores[index])
          const isLocked = index > unlocked
          return <button key={island.name} className={'island ' + side}
            style={{ left: x / width * 100 + '%', top: y / height * 100 + '%' }}
            ref={index === current ? selected : undefined}
            aria-pressed={index === current} disabled={isLocked}
            aria-label={'第' + (index + 1) + '关 ' + island.name + (isLocked ? ' 未解锁' : ' ' + stars + '星')}
            onClick={() => setCurrent(index)}>
            <Islet isSelected={index === current} isFlipped={i % 2 === 1}/>
            <Picture name={island.icon}/>
            {stars > 0 && <Stars count={stars}/>}
            <span className="place">{isLocked && <LockKeyhole/>}{index + 1} {island.name}</span>
          </button>
        })}
      </div>
    </div>
    <aside className="departure">
      <img src="./bunny.webp" alt="小兔"/>
      <div aria-live="polite">
        <div className="level">第 {current + 1} 关</div>
        <h2>{stage.name}</h2>
        <p>{description}</p>
      </div>
      {current > unlocked
        ? <button onClick={() => setCurrent(next)}>回到第 {next + 1} 关</button>
        : <button onClick={() => enter(current)}>{current < unlocked ? '再闯一次' : '出发'} <ArrowRight/></button>}
      <small>{current > unlocked ? '通过第 ' + current + ' 关后解锁。' :
        <>{scores[current] > 0 && <span>最好成绩 {scores[current]} 分</span>}60 分过关，80 分两星，满分三星。</>}</small>
    </aside>
  </>
}

export function Stars({ count }: { count: number }) {
  return <span role="img" aria-label={count + ' 星'} className="stars">
    {[1, 2, 3].map(n => <Picture key={n} name={n <= count ? 'star' : 'emptyStar'}/>)}
  </span>
}
