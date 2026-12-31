// 书写格的四条线依次在 0、100、200、300。笔宽 12，笔画中心留出半个笔宽。
// 拼音使用单层的 ɑ、ɡ，i 和 l 的竖笔不带钩。宽度包括两端的圆头。
type Glyph = { width: number, path: string, rows: '中格' | '上中格' | '中下格' | '上中下格' }

const leftBowl = 'M80 147C80 91 6 93 6 150C6 208 80 208 80 151'
const rightBowl = 'M6 147C6 91 80 93 80 150C80 208 6 208 6 151'
const arch = 'M6 142C6 99 75 91 75 139V194'
const cup = 'M6 106V161C6 209 76 202 76 157M76 106V194'

const glyphs: Record<string, Glyph> = {
  a: { width: 97, rows: '中格', path: leftBowl + 'M80 106V172Q80 194 91 194' },
  o: { width: 88, rows: '中格', path: 'M44 106C-7 106 -7 194 44 194C95 194 95 106 44 106Z' },
  e: { width: 84, rows: '中格', path: 'M6 147H78C78 91 6 93 6 150C6 192 47 207 74 182' },
  i: { width: 12, rows: '上中格', path: 'M6 106V194M6 63v1' },
  u: { width: 82, rows: '中格', path: cup },
  ü: { width: 82, rows: '上中格', path: cup + 'M21 63v1M61 63v1' },
  b: { width: 86, rows: '上中格', path: 'M6 25V194' + rightBowl },
  p: { width: 86, rows: '中下格', path: 'M6 106V275' + rightBowl },
  m: { width: 132, rows: '中格', path: 'M6 106V194M6 141C6 100 66 90 66 138V194M66 141C66 100 126 90 126 138V194' },
  f: { width: 68, rows: '上中格', path: 'M62 27Q23 18 23 61V194M6 106H56' },
  d: { width: 86, rows: '上中格', path: leftBowl + 'M80 25V194' },
  t: { width: 64, rows: '上中格', path: 'M23 25V161Q23 202 58 192M6 106H56' },
  n: { width: 81, rows: '中格', path: 'M6 106V194' + arch },
  l: { width: 12, rows: '上中格', path: 'M6 25V194' },
  g: { width: 86, rows: '中下格', path: leftBowl + 'M80 106V231C80 275 48 286 15 266' },
  k: { width: 82, rows: '上中格', path: 'M6 25V194M72 106L6 160M33 138L76 194' },
  h: { width: 81, rows: '上中格', path: 'M6 25V194' + arch },
  j: { width: 50, rows: '上中下格', path: 'M44 106V235Q44 281 6 274M44 63v1' },
  q: { width: 86, rows: '中下格', path: leftBowl + 'M80 106V275' },
  x: { width: 82, rows: '中格', path: 'M6 106L76 194M76 106L6 194' },
  z: { width: 82, rows: '中格', path: 'M6 106H76L6 194H76' },
  c: { width: 77, rows: '中格', path: 'M71 116C47 94 6 110 6 150C6 190 47 206 71 184' },
  s: { width: 73, rows: '中格', path: 'M63 115C43 99 9 106 9 126C9 154 67 141 67 171C67 196 29 201 6 184' },
  r: { width: 60, rows: '中格', path: 'M6 106V194M6 150Q14 105 54 106' },
  y: { width: 90, rows: '中下格', path: 'M6 106L49 193M84 106L15 275' },
  w: { width: 132, rows: '中格', path: 'M6 106L36 194L66 106L96 194L126 106' },
}

export function writing(sound: string) {
  const shapes = Array.from(sound, letter => glyphs[letter])
  const gap = 18
  const width = shapes.reduce((sum, shape) => sum + shape.width, 0) + gap * (shapes.length - 1)
  let x = -width / 2
  const strokes = shapes.map(shape => {
    const stroke = { x, path: shape.path }
    x += shape.width + gap
    return stroke
  })
  const rows = shapes.map(shape => shape.rows)
  if (rows.every(row => row === rows[0])) return { strokes, hint: '占' + rows[0] }

  const parts: string[] = []
  let start = 0
  for (let i = 0; i < rows.length; i++) {
    if (rows[i] === rows[i + 1]) continue
    const names = sound.slice(start, i + 1).split('').join('、')
    parts.push(names + ' 占' + rows[i])
    start = i + 1
  }
  return { strokes, hint: parts.join('，') }
}
