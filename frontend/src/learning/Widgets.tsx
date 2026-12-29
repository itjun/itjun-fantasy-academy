import { useEffect, useState } from 'react'
import { formatTime } from '../records'

export function Clock({ start, elapsed }: { start: number, elapsed?: number }) {
  const [now, setNow] = useState(start)
  useEffect(() => {
    if (elapsed !== undefined) return
    const timer = setInterval(() => setNow(performance.now()), 250)
    return () => clearInterval(timer)
  }, [start, elapsed])
  return <strong>{formatTime(elapsed ?? Math.max(now - start, 0))}</strong>
}

export function Stars({ values }: { values: string[] }) {
  return <div className="stars" aria-hidden="true">{values.map((value, i) =>
    <svg key={i} className={value ? 'lit' : ''} viewBox="0 0 24 24">
      <path d="M12 2 15.3 8.3 22 9.4 17.1 14.4 18.2 21.4 12 18.2 5.8 21.4 6.9 14.4 2 9.4 8.7 8.3Z"/>
    </svg>)}
  </div>
}

export const stages = [
  [0, '入学小兔', '🌱'], [15, '读书小兔', '📖'], [40, '探索小兔', '🔭'],
  [80, '星光小兔', '🌟'], [150, '学园小博士', '🎓'],
] as const

export function Bunny({ stars }: { stars: number }) {
  const level = stages.filter(([threshold]) => stars >= threshold).length - 1
  const next = stages[level + 1]
  return <div className="companion">
    <img src="./bunny.png" alt="拿铅笔写字的小兔" />
    <div>{stages[level][2]} {stages[level][1]}</div>
    <small>{next ? '再收集 ' + (next[0] - stars) + ' 颗星升级' : '小兔毕业啦！'}</small>
  </div>
}
