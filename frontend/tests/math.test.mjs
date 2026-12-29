import test from 'node:test'
import assert from 'node:assert/strict'
import { limits, makeRound, isCorrect, nextQuestion } from '../src/subjects/math/arithmetic.ts'
import { formatTime, isNewRecord } from '../src/records.ts'

for (const limit of limits) {
  test(limit + ' 以内每轮有十道不同的题，结果不越界', () => {
    for (let i = 0; i < 100; i++) {
      const questions = makeRound(limit)
      assert.equal(questions.length, 10)
      assert.equal(new Set(questions.map(q => q.left + q.sign + q.right)).size, 10)
      for (const q of questions) {
        assert.ok([q.left, q.right, q.answer].every(n => n >= 0 && n <= limit))
        assert.equal(q.answer, q.sign === '+' ? q.left + q.right : q.left - q.right)
      }
    }
  })
}

test('空白不能算零，自动跳题会绕回未答对的题', () => {
  const questions = [{ left: 1, sign: '−', right: 1, answer: 0 }, { left: 1, sign: '+', right: 1, answer: 2 }]
  assert.equal(isCorrect(questions[0], ''), false)
  assert.equal(isCorrect(questions[0], '0'), true)
  assert.equal(nextQuestion(questions, ['1', '2'], 1), 0)
  assert.equal(nextQuestion(questions, ['0', '2'], 0), -1)
})

test('只有常规练习满分且更快才能刷新记录', () => {
  assert.ok(isNewRecord(null, 2000, false, 100))
  assert.ok(isNewRecord(3000, 2000, false, 100))
  assert.ok(!isNewRecord(3000, 2000, true, 100))
  assert.ok(!isNewRecord(3000, 2000, false, 90))
  assert.ok(!isNewRecord(2000, 3000, false, 100))
  assert.equal(formatTime(61050), '01:01')
})
