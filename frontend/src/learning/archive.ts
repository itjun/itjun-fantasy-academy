import { courseById, lookup, roundSize, sourceOf, type Lesson, type Course, type Round } from './courses.ts'
import { trail } from './trail.ts'

export type Entry = {
  stage?: number
  id: string
  at: number
  elapsed: number
  courseId: string
  isReview: boolean
  items: { key: string, value: string }[]
}

export function finish(round: Round, values: string[]): Entry {
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')
  return {
    stage: round.stage, id, at: Date.now(), elapsed: Math.max(1, Math.round(performance.now() - round.start)),
    courseId: round.course.id, isReview: round.isReview,
    items: round.keys.map((key, i) => ({ key, value: values[i] })),
  }
}

export function grade(entry: Entry) {
  const course = courseById(entry.courseId)
  const details = entry.items.map(({ key, value }) => {
    const { prompt, answer, note } = lookup(course, key)
    return { ...sourceOf(course, key), key, value, prompt, answer, note, isRight: value === answer }
  })
  const mistakes = details.filter(item => !item.isRight)
  const correct = details.length - mistakes.length
  const score = Math.round(100 * correct / details.length)
  const stars = entry.isReview ? correct : correct + (score === 100 ? 2 : 0)
  return { ...entry, course, details, mistakes, correct, score, stars }
}
export type Report = ReturnType<typeof grade>

export function pending(reports: Report[]) {
  const groups = new Map<Lesson, Map<string, Report['details'][number]>>()
  // 按提交顺序重放。某道题答对后从错题本移除，再答错时重新加入。
  for (const report of reports) {
    for (const item of report.details) {
      const group = groups.get(item.lesson) ?? new Map()
      if (item.isRight) group.delete(item.itemKey)
      else group.set(item.itemKey, { ...item, key: item.itemKey })
      if (group.size) groups.set(item.lesson, group)
      else groups.delete(item.lesson)
    }
  }
  return groups
}

export function dayKey(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-')
}

export function progress(reports: Report[]) {
  const days = new Set(reports.map(r => dayKey(new Date(r.at))))
  const date = new Date()
  const today = dayKey(date)
  let streak = 0
  if (!days.has(today)) date.setDate(date.getDate() - 1)
  while (days.has(dayKey(date))) {
    streak++
    date.setDate(date.getDate() - 1)
  }
  const stars = reports.reduce((total, r) => total + r.stars, 0)
  const todayCount = reports.filter(r => dayKey(new Date(r.at)) === today).length
  return { days: days.size, stars, streak, todayCount }
}

export function combine(current: Entry[], incoming: Entry[]) {
  const entries = new Map(current.map(e => [e.id, e]))
  for (const e of incoming) {
    const old = entries.get(e.id)
    if (old && JSON.stringify(old) !== JSON.stringify(e)) throw new Error('同一条记录内容不同，合并已取消。')
    entries.set(e.id, e)
  }
  return [...entries.values()].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))
}

export const maxBytes = 16 * 1024 * 1024

export function encode(entries: Entry[]) {
  return JSON.stringify({ type: 'itjun-fantasy-academy', version: 1, entries })
}

function checkValue(course: Course, key: string, value: string) {
  const question = lookup(course, key)
  if (question.kind === 'number') return /^(0|[1-9]\d{0,2})$/.test(value)
  if (question.kind !== 'order') return question.options.includes(value)
  const order = value.split(' → ')
  return order.length === question.options.length && question.options.every(v => order.includes(v))
}

function parseEntry(e: Entry): Entry {
  if (!e || typeof e.id !== 'string' || !/^[a-f0-9]{32}$/.test(e.id) ||
      !Number.isSafeInteger(e.at) || e.at < 1 || e.at > Date.now() + 86400000 ||
      !Number.isSafeInteger(e.elapsed) || e.elapsed <= 0 || e.elapsed > 31536000000 ||
      typeof e.isReview !== 'boolean' || !Array.isArray(e.items)) {
    throw new Error('记录的编号、时间或题目有误。')
  }
  const course = courseById(e.courseId)
  if (e.stage !== undefined && (!Number.isInteger(e.stage) || e.isReview || trail[e.stage]?.course.id !== e.courseId)) {
    throw new Error('闯关记录有误。')
  }
  const count = roundSize(course)
  if (e.items.length < 1 || e.items.length > count || (!e.isReview && e.items.length !== count)) {
    throw new Error('题目数量有误。')
  }
  const keys = new Set<string>()
  const items = e.items.map(item => {
    if (!item || typeof item.key !== 'string' || typeof item.value !== 'string' || keys.has(item.key) ||
        item.key.length > 40 || item.value.length > 150 || !checkValue(course, item.key, item.value)) {
      throw new Error('题目或答案有误。')
    }
    keys.add(item.key)
    return { key: item.key, value: item.value }
  })
  if ('parts' in course) {
    for (const part of course.parts) {
      const n = items.filter(item => item.key.startsWith(part.id + ':')).length
      if (n > 2 || (!e.isReview && n !== 2)) throw new Error('混合练习的学科题数有误。')
    }
  }
  return { stage: e.stage, id: e.id, at: e.at, elapsed: e.elapsed, courseId: e.courseId, isReview: e.isReview, items }
}

export function decode(text: string) {
  if (new Blob([text]).size > maxBytes) throw new Error('文件超过 16 MB，请分批导入。')
  const data = JSON.parse(text)
  if (data?.type !== 'itjun-fantasy-academy' || data.version !== 1 || !Array.isArray(data.entries)) {
    throw new Error('请选择奇幻学园导出的学习档案。')
  }
  return combine([], data.entries.map(parseEntry))
}
