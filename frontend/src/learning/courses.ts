import { chinese, poems, vocabulary, mapCards, history, people, nature, space, type Card } from '../subjects/bank.ts'
import { calculationHint, limits, makeRound, formula, parseQuestion, type Limit, type Operation } from '../subjects/math/arithmetic.ts'

export const subjects = ['数学', '语文', '英语', '地理', '历史', '科学'] as const
export type Subject = typeof subjects[number]
export const modes = { mix: '加减法', plus: '加法', minus: '减法', carry: '进退位', times: '乘法口诀', divide: '整除', all: '四则混合' }
export type Lesson = { id: string, subject: Subject, title: string } & (
  { mode: Operation, limit: Limit } | { cards: Card[] }
)

export function mathCourse(mode: Operation, limit: Limit): Lesson {
  if (mode === 'carry' && limit === 10) limit = 20
  const isTable = mode === 'times' || mode === 'divide'
  if (isTable || mode === 'all') limit = 100
  return {
    id: mode + limit, subject: '数学', mode, limit,
    title: isTable ? modes[mode] : limit + ' 以内' + modes[mode],
  }
}

export type Course = Lesson | { id: string, subject: '混合', title: string, parts: Lesson[] }

export const courses: Lesson[] = [
  ...limits.flatMap(limit => [mathCourse('mix', limit), mathCourse('plus', limit), mathCourse('minus', limit)]),
  ...limits.filter(n => n !== 10).map(n => mathCourse('carry', n)),
  mathCourse('times', 100), mathCourse('divide', 100), mathCourse('all', 100),
  { id: 'hanzi', subject: '语文', title: '识字与词语', cards: chinese },
  { id: 'poem', subject: '语文', title: '古诗接龙', cards: poems },
  { id: 'words', subject: '英语', title: '看英文选中文', cards: vocabulary(false) },
  { id: 'meaning', subject: '英语', title: '看中文选英文', cards: vocabulary(true) },
  { id: 'atlas', subject: '地理', title: '找一找七大洲', cards: mapCards(false) },
  { id: 'landmarks', subject: '地理', title: '地标在哪里', cards: mapCards(true) },
  { id: 'timeline', subject: '历史', title: '时间排序', cards: history },
  { id: 'people', subject: '历史', title: '历史人物', cards: people },
  { id: 'nature', subject: '科学', title: '动植物', cards: nature },
  { id: 'space', subject: '科学', title: '太空探索', cards: space },
]

export function mixedCourse(parts: Lesson[]): Course {
  const selected = subjects.flatMap(name => parts.filter(c => c.subject === name))
  if (selected.length < 2 || new Set(selected.map(c => c.subject)).size !== selected.length) {
    throw new Error('混合练习至少需要两个不同学科。')
  }
  return {
    id: 'multi:' + selected.map(c => c.id).join(','), subject: '混合',
    title: selected.length + ' 科混合练习', parts: selected,
  }
}

export function courseById(id: string): Course {
  if (typeof id !== 'string' || id.length > 100) throw new Error('课程编号无效。')
  if (!id.startsWith('multi:')) return lessonById(id)
  const course = mixedCourse(id.slice(6).split(',').map(lessonById))
  if (id !== course.id) throw new Error('混合课程编号无效。')
  return course
}

export function lessonById(id: string) {
  const course = courses.find(c => c.id === id)
  if (!course) throw new Error('没有找到这门课程。')
  return course
}

export function shuffled<T>(items: T[]) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function draw(course: Lesson) {
  if ('mode' in course) return makeRound(course.limit, course.mode).map(formula)
  return shuffled(course.cards).slice(0, 5).map(card => card.id)
}

export function roundSize(course: Course) {
  if ('parts' in course) return course.parts.length * 2
  return 'mode' in course ? 10 : 5
}

function drawKeys(course: Course) {
  if (!('parts' in course)) return draw(course)
  const lanes = shuffled(course.parts).map(part => draw(part).slice(0, 2).map(key => part.id + ':' + key))
  return [...lanes.map(l => l[0]), ...lanes.map(l => l[1])]
}

export function startRound(course: Course, review?: string[], stage?: number) {
  const keys = review ?? drawKeys(course)
  return { course, keys, isReview: !!review, start: performance.now(), stage }
}
export type Round = ReturnType<typeof startRound>

export function sourceOf(course: Course, key: string) {
  if (!('parts' in course)) return { lesson: lessonById(course.id), itemKey: key }
  const separator = key.indexOf(':')
  const lesson = course.parts.find(part => part.id === key.slice(0, separator))
  if (!lesson || separator < 1) throw new Error('混合练习中有未知的学科。')
  return { lesson, itemKey: key.slice(separator + 1) }
}

export function lookup(course: Course, key: string): Card {
  const { lesson, itemKey } = sourceOf(course, key)
  if ('mode' in lesson) {
    const q = parseQuestion(itemKey, lesson.mode, lesson.limit)
    return { id: key, kind: 'number', options: [], prompt: itemKey + ' = ?', answer: String(q.answer), note: calculationHint(q) }
  }
  const card = lesson.cards.find(item => item.id === itemKey)
  if (!card) throw new Error('找不到题目。')
  return card
}
