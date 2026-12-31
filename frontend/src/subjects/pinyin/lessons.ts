import type { PictureName } from '../../art/Picture'

const foundation = [
  ['a', 'o', 'e'], ['i', 'u', 'ü'],
  ['b', 'p', 'm', 'f'], ['d', 't', 'n', 'l'], ['g', 'k', 'h'], ['j', 'q', 'x'],
  ['z', 'c', 's'], ['zh', 'ch', 'sh', 'r'], ['y', 'w'],
  ['ai', 'ei', 'ui'], ['ao', 'ou', 'iu'], ['ie', 'üe', 'er'],
  ['an', 'en', 'in'], ['un', 'ün'], ['ang', 'eng', 'ing', 'ong'],
]

const pairs = [
  ['b', 'p'], ['d', 't'], ['n', 'l'], ['g', 'k'], ['j', 'q'], ['u', 'ü'],
  ['z', 'zh'], ['c', 'ch'], ['s', 'sh'], ['an', 'ang'], ['en', 'eng'], ['in', 'ing'],
]
export const groups = [...foundation, ...pairs]

export function category(index: number) {
  if (index < 2) return '单韵母'
  if (index < 9) return '声母'
  if (index < 12) return '韵母'
  if (index < 14) return '前鼻韵母'
  if (index < foundation.length) return '后鼻韵母'
  return '易混音'
}

// 例词帮孩子记住字形和音。声母单独示范时用呼读音。
export const lessons: Record<string, [PictureName, string, string]> = {
  a: ['mouth', '张嘴', '嘴巴张大，舌头放平。'],
  o: ['ring', '圆圈', '嘴巴拢圆，像个小圆圈。'],
  e: ['goose', '白鹅', '嘴角往两边拉一点，舌头往后缩。'],
  i: ['shirt', '衣服', '牙齿靠近，嘴角往两边拉。'],
  u: ['turtle', '乌龟', '嘴唇向前，拢成小圆孔。'],
  ü: ['fish', '小鱼', '先念衣，舌头不动，嘴唇拢圆。'],
  b: ['pineapple', '菠萝', '双唇闭紧，轻轻打开，手心几乎感觉不到风。'],
  p: ['grapes', '葡萄', '双唇闭紧，再送一口气，让手心感觉到风。'],
  m: ['cat', '小猫', '闭上嘴巴，鼻子哼一下，再张嘴。'],
  f: ['kite', '风筝', '上牙轻碰下嘴唇，让风从缝里吹出来。'],
  d: ['egg', '鸡蛋', '舌尖顶住上牙后面，轻轻松开。'],
  t: ['rabbit', '兔子', '舌尖顶住上牙后面，松开时送一口气。'],
  n: ['cow', '奶牛', '舌尖顶住上牙后面，让声音从鼻子里出来。'],
  l: ['tiger', '老虎', '舌尖顶住上牙后面，气从舌头两边出来。'],
  g: ['dove', '鸽子', '舌头后面抬高，轻轻放开。'],
  k: ['dinosaur', '恐龙', '舌头后面抬高，放开时送一口气。'],
  h: ['flower', '花朵', '嘴巴张开，像对着小镜子哈气。'],
  j: ['chick', '小鸡', '舌尖靠着下牙，抬起舌面，轻轻放开。'],
  q: ['balloon', '气球', '舌尖靠着下牙，抬起舌面，送一口气。'],
  x: ['melon', '西瓜', '舌尖靠着下牙，气从舌面上擦过去。'],
  z: ['purple', '紫色', '舌尖平平的，顶住上牙背，轻轻松开。'],
  c: ['hedgehog', '刺猬', '舌尖平平的，顶住上牙背，再送一口气。'],
  s: ['umbrella', '雨伞', '舌尖平平的，让气从牙缝里钻出来。'],
  zh: ['spider', '蜘蛛', '舌尖翘起，顶住上牙后面，轻轻松开。'],
  ch: ['car', '汽车', '舌尖翘起，松开时送一口气。'],
  sh: ['book', '书本', '舌尖翘起，留条小缝，让气擦过去。'],
  r: ['sunrise', '日出', '舌尖翘起，摸摸喉咙，感觉它在振动。'],
  y: ['duck', '鸭子', '嘴角向两边拉，读得轻一点，短一点。'],
  w: ['frog', '青蛙', '嘴唇拢圆，读得轻一点，短一点。'],
  ai: ['heart', '爱心', '嘴巴先张大，再慢慢合小，滑到衣。'],
  ei: ['cup', '杯子', '嘴巴半开，嘴角慢慢往两边拉。'],
  ui: ['turtle', '乌龟', '嘴巴从圆到扁，一口气读完。'],
  ao: ['cat', '小猫', '嘴巴先张大，再慢慢收圆。'],
  ou: ['lotusRoot', '莲藕', '嘴唇先拢圆，再往前收小。'],
  iu: ['ball', '皮球', '嘴角先拉开，再把嘴唇收圆。'],
  ie: ['leaf', '树叶', '先念衣，再把嘴巴打开一点。'],
  üe: ['moon', '月亮', '先念鱼，再把嘴巴打开一点。'],
  er: ['ear', '耳朵', '嘴巴半开，舌尖轻轻往上卷。'],
  an: ['mountain', '大山', '嘴巴张大，收尾时舌尖顶住上牙后面。'],
  en: ['door', '大门', '嘴巴半开，收尾时舌尖顶住上牙后面。'],
  in: ['music', '音乐', '先念衣，收尾时舌尖顶住上牙后面。'],
  un: ['wheel', '车轮', '嘴唇先拢圆，收尾时舌尖顶住上牙后面。'],
  ün: ['cloud', '白云', '先念鱼，收尾时舌尖顶住上牙后面。'],
  ang: ['candy', '糖果', '嘴巴张大，收尾时舌头后面抬高，舌尖放低。'],
  eng: ['bulb', '小灯', '嘴巴半开，收尾时舌头后面抬高，舌尖放低。'],
  ing: ['star', '星星', '先念衣，收尾时舌头后面抬高，舌尖放低。'],
  ong: ['clock', '小钟', '嘴唇拢圆，收尾时舌头后面抬高，舌尖放低。'],
}

export function letters(sound: string) {
  return sound.replace('a', 'ɑ').replace('g', 'ɡ')
}

export function shuffled(group: string[]) {
  const copy = [...group]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export type Progress = { heard: string[], confirmed: string[] }

export function parseProgress(raw: string | null): Progress {
  if (!raw) return { heard: [], confirmed: [] }
  const data = JSON.parse(raw)
  function check(items: unknown) {
    if (!Array.isArray(items) || !items.every(key => typeof key === 'string' && Object.hasOwn(lessons, key))) {
      throw new Error('拼音记录格式不正确')
    }
    return [...new Set<string>(items)]
  }
  return { heard: check(data?.heard), confirmed: check(data?.confirmed) }
}
