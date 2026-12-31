// 输入统一为 16 kHz 单声道。每 10 毫秒观察一次音量，去掉首尾的安静部分。
const hop = 160
const frame = 320
const windowWeights = Float32Array.from({ length: frame }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / frame))
const edges = [2, 5, 8, 11, 15, 19, 23, 28, 34, 41, 49, 58, 68, 80, 94, 110, 128, 149]
const coefficients = Float32Array.from({ length: edges.at(-1)! }, (_, i) => 2 * Math.cos(2 * Math.PI * i / frame))
const steps = 12

// 用 Goertzel 算法统计各频带强度。保留送气、摩擦声和韵尾随时间的变化。
function spectrum(samples: Float32Array, start: number) {
  const input = new Float32Array(frame)
  for (let i = 0; i < frame; i++) {
    const at = start + i
    input[i] = (samples[at] - .97 * (samples[at - 1] ?? 0)) * windowWeights[i]
  }
  const bands = []
  for (let b = 1; b < edges.length; b++) {
    let power = 0
    for (let bin = edges[b - 1]; bin < edges[b]; bin++) {
      const coefficient = coefficients[bin]
      let prev = 0
      let older = 0
      for (let i = 0; i < frame; i++) {
        const next = input[i] + coefficient * prev - older
        older = prev
        prev = next
      }
      power += prev * prev + older * older - coefficient * prev * older
    }
    bands.push(power / (edges[b] - edges[b - 1]))
  }
  return bands
}

export function fingerprint(samples: Float32Array) {
  const levels: number[] = []
  for (let i = 0; i + frame <= samples.length; i += hop) {
    let power = 0
    for (let j = i; j < i + frame; j++) power += samples[j] ** 2
    levels.push(Math.sqrt(power / frame))
  }
  const peak = Math.max(...levels)
  if (!Number.isFinite(peak) || peak < .008) return null
  const first = levels.findIndex(v => v > peak * .065)
  let last = levels.length - 1
  while (levels[last] < peak * .065) last--
  const count = last - first + 1
  if (count < 13 || count > 145 || levels.filter(v => v > peak * .25).length < 8) return null

  const frames = []
  for (let i = first; i <= last; i++) frames.push(spectrum(samples, i * hop))
  // 拉到相同长度，并按每段的相对响度归一化，弱化音量和语速差异。
  const result = []
  for (let i = 0; i < steps; i++) {
    const slice = frames.slice(Math.floor(i * count / steps), Math.ceil((i + 1) * count / steps))
    const bands = slice[0].map((_, b) => slice.reduce((total, f) => total + f[b], 0) / slice.length)
    const floor = Math.max(...bands) * .0001 + 1e-10
    const logs = bands.map(v => Math.log(v + floor))
    const mean = logs.reduce((a, b) => a + b) / logs.length
    const norm = Math.sqrt(logs.reduce((total, value) => total + (value - mean) ** 2, 0))
    for (const value of logs) result.push(Math.round(100 * (value - mean) / (norm || 1)))
  }
  return result
}

export type References = Record<string, number[][]>

// 动态时间规整，允许嘴巴张开、收拢的时机稍有差别。
function similarity(sample: number[], reference: number[]) {
  const width = edges.length - 1
  const path = new Float64Array(steps + 1).fill(Infinity)
  path[0] = 0
  for (let i = 1; i <= steps; i++) {
    let diagonal = path[0]
    path[0] = Infinity
    for (let j = 1; j <= steps; j++) {
      const up = path[j]
      let sum = 0
      for (let b = 0; b < width; b++) {
        sum += sample[(i - 1) * width + b] * reference[(j - 1) * width + b]
      }
      path[j] = Math.min(diagonal, path[j - 1] + .02, up + .02) + 1 - sum / 10000
      diagonal = up
    }
  }
  return 1 - path[steps] / steps
}

function soundOf(key: string) {
  if (key === 'y') return 'i'
  if (key === 'w') return 'u'
  return key
}

// 只提示相似，不凭音量、转写文字或单次比对认定孩子已读准。
export function compare(samples: Float32Array, target: string, references: References) {
  const input = fingerprint(samples)
  if (!input) return 'quiet'
  let match = 0
  let other = 0
  for (const [key, examples] of Object.entries(references)) {
    const score = Math.max(...examples.map(example => similarity(input, example)))
    if (soundOf(key) === soundOf(target)) match = Math.max(match, score)
    else other = Math.max(other, score)
  }
  if (match >= .76 && match - other >= .035) return 'close'
  return 'again'
}
