import test from 'node:test'
import assert from 'node:assert/strict'
import { courses, courseById, lessonById, mixedCourse, lookup, roundSize, startRound } from '../src/learning/courses.ts'
import { grade, pending, finish, encode, decode, combine, progress } from '../src/learning/archive.ts'
import { legSize, trail, stageStars, trailProgress } from '../src/learning/trail.ts'
import { makeRound } from '../src/subjects/math/arithmetic.ts'

function perfect(round) {
  return finish(round, round.keys.map(key => lookup(round.course, key).answer))
}

test('每个练习都能独立出题、判分、写入和还原档案', () => {
  for (const course of courses) {
    const round = startRound(course)
    assert.equal(new Set(round.keys).size, roundSize(course))
    const e = perfect(round)
    const restored = decode(encode([e]))
    assert.deepEqual(restored, [e])
    assert.equal(grade(restored[0]).score, 100)
    if ('cards' in course) {
      assert.equal(new Set(course.cards.map(c => c.id)).size, course.cards.length)
      for (const card of course.cards) {
        assert.equal(new Set(card.options).size, card.options.length)
        if (card.kind !== 'order') assert.ok(card.options.includes(card.answer))
      }
    }
  }
})

test('混合练习每科两道、相邻不同科，错误按原学科重练', () => {
  const course = courseById('multi:mix30,hanzi,words,atlas,timeline,space')
  const r = startRound(course)
  const entry = perfect(r)
  const initial = grade(entry)
  const names = initial.details.map(d => d.lesson.subject)
  assert.equal(new Set(names).size, 6)
  for (const name of names) assert.equal(names.filter(n => n === name).length, 2)
  for (let i = 1; i < names.length; i++) assert.notEqual(names[i - 1], names[i])
  const i = names.indexOf('数学')
  entry.items[i].value = '99'
  const g = grade(decode(encode([entry]))[0])
  assert.equal(g.score, 92)
  const [[math, errors]] = [...pending([g])]
  assert.equal(math.subject, '数学')
  const correction = perfect(startRound(math, [...errors.keys()]))
  assert.equal(pending([g, grade(correction)]).size, 0)
  const a = lessonById('mix30')
  assert.throws(() => mixedCourse([a]))
  assert.throws(() => mixedCourse([a, lessonById('plus10')]))
})

test('四则混合每轮四种运算都有，整除无余数，进退位符合条件', () => {
  for (let i = 0; i < 50; i++) {
    const mixed = makeRound(100, 'all')
    assert.equal(new Set(mixed.map(q => q.sign)).size, 4)
    for (const q of mixed) {
      if (q.sign === '÷') assert.equal(q.left % q.right, 0)
      if (q.sign === '×') assert.equal(q.left * q.right, q.answer)
    }
    for (const q of makeRound(30, 'carry')) {
      if (q.sign === '+') assert.ok(q.left % 10 + q.right % 10 >= 10)
      else assert.ok(q.left % 10 < q.right % 10)
    }
  }
})

test('60 分过关，补星只取最高分，重练和自由练习不能解锁', () => {
  assert.deepEqual([59, 60, 79, 80, 99, 100].map(stageStars), [0, 1, 1, 2, 2, 3])
  const reports = [grade(perfect(startRound(trail[0].course)))]
  assert.equal(trailProgress(reports).unlocked, 0)
  const entries = trail.slice(0, 10).map((stage, i) => perfect(startRound(stage.course, undefined, i)))
  for (const entry of decode(encode(entries))) reports.push(grade(entry))
  const less = structuredClone(entries[0])
  less.items[0].value = '99'
  reports.push(grade(less))
  assert.equal(trailProgress(reports).total, 30)
  assert.equal(trailProgress(reports).unlocked, 10)
  const review = perfect(startRound(trail[0].course, entries[0].items.map(item => item.key)))
  assert.equal(trailProgress([grade(review)]).unlocked, 0)
})

test('旧航线课程编号不变，通关档案能接着走完四个航段', () => {
  assert.equal(legSize, 10)
  assert.equal(trail.length, 40)
  assert.equal(new Set(trail.map(s => s.name)).size, 40)
  assert.deepEqual(trail.slice(0, 10).map(s => s.course.id), [
    'mix10', 'hanzi', 'words', 'multi:mix20,poem,meaning', 'atlas', 'timeline', 'nature', 'carry30',
    'multi:landmarks,people,space', 'multi:all100,poem,words,atlas,people,nature',
  ])
  const entries = trail.map((stage, i) => perfect(startRound(stage.course, undefined, i)))
  const reports = decode(encode(entries)).map(grade)
  for (const n of [10, 11, 20, 21, 30, 31, 40]) {
    const state = trailProgress(reports.filter(r => r.stage < n))
    assert.equal(state.unlocked, n)
    assert.equal(state.total, n * 3)
  }
  assert.equal(trailProgress(reports.filter(r => r.stage !== 9)).unlocked, 9)
})

test('重复合并不重复奖励，冲突或畸形档案整批拒绝', () => {
  const entry = perfect(startRound(courseById('mix10')))
  const combined = combine([entry], decode(encode([entry, entry])))
  assert.equal(combined.length, 1)
  assert.equal(progress(combined.map(grade)).stars, 12)
  assert.throws(() => combine(combined, [{ ...entry, elapsed: entry.elapsed + 1 }]))
  for (const patch of [{ stage: 100 }, { stage: 1 }, { items: [] }, { elapsed: -1 }, { courseId: 'multi:words,words' }]) {
    assert.throws(() => decode(encode([entry, { ...entry, ...patch }])))
  }
  entry.items[0].key = '3 ÷ 0'
  assert.throws(() => decode(encode([entry])))
  assert.throws(() => decode('{}'))
})
