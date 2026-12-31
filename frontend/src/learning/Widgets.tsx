import { Picture } from '../art/Picture'

export const stages = [
  [0, '入学小兔', 'sprout'], [15, '读书小兔', 'book'], [40, '探索小兔', 'telescope'],
  [80, '星光小兔', 'star'], [150, '学园小博士', 'hat'],
] as const

export function Bunny({ stars }: { stars: number }) {
  const level = stages.filter(([threshold]) => stars >= threshold).length - 1
  const next = stages[level + 1]
  return <div className="companion">
    <img src="./bunny.webp" alt="拿铅笔写字的小兔" />
    <div><Picture name={stages[level][2]}/> {stages[level][1]}</div>
    <small>{next ? '再收集 ' + (next[0] - stars) + ' 颗星升级' : '小兔毕业啦！'}</small>
  </div>
}
