import test from 'node:test'
import assert from 'node:assert/strict'
import { calculationHint, parseQuestion, limits, makeRound, isCorrect, nextQuestion } from '../src/subjects/math/arithmetic.ts'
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

test('算术错题按题目提示凑十、拆数、退位和乘除关系', () => {
  const hint = key => calculationHint(parseQuestion(key, 'all', 100))
  assert.match(hint('8 + 7'), /加 2 凑成 10，再加 5/)
  assert.match(hint('34 + 28'), /先加 20，再加 8/)
  assert.match(hint('13 − 5'), /减去 3 到 10，再减 2/)
  assert.match(hint('30 − 7'), /10 − 7/)
  assert.match(hint('6 × 8'), /6 × 7，再加一个 6/)
  assert.match(hint('48 ÷ 6'), /6 乘几等于 48/)
  assert.match(hint('0 + 6'), /加上 0/)
  assert.match(hint('7 − 7'), /拿走/)
})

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
