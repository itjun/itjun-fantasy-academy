import test from 'node:test'
import assert from 'node:assert/strict'
import clips from '../src/subjects/typing/voice.json' with { type: 'json' }
import { guidance } from '../src/subjects/typing/guidance.ts'
import { drills, fingerFor, newDrill, physicalKey, pressKey } from '../src/subjects/typing/keys.ts'

test('分排练习覆盖所有字母、数字和四个标点，每个目标都有指法', () => {
  const expected = ['FJ', 'ASDFGHJKL;', 'QWERTYUIOP', 'ZXCVBNM,./', '1234567890']
  for (const [index, keys] of expected.entries()) {
    for (const isReplay of [false, true]) {
      const { sequence } = newDrill(index, isReplay)
      assert.equal(sequence.length, 10)
      assert.deepEqual(new Set(sequence), new Set(keys))
      for (const key of sequence) assert.ok(fingerFor(key))
    }
  }
  assert.equal(fingerFor('F').name, '左手食指')
  assert.equal(fingerFor('J').name, '右手食指')
  const mixed = newDrill(drills.length - 1)
  assert.equal(new Set(mixed.sequence).size, 10)
  assert.match(mixed.sequence.join(''), /^[A-Z]{10}$/)
})

test('看物理键位，忽略长按、输入法组字、组合快捷键和小键盘', () => {
  assert.equal(physicalKey({ code: 'KeyF', key: 'f' }), 'F')
  assert.equal(physicalKey({ code: 'KeyF', key: 'F', shiftKey: true }), 'F')
  assert.equal(physicalKey({ code: 'KeyJ', key: 'Process' }), 'J')
  assert.equal(physicalKey({ code: 'Digit0' }), '0')
  assert.equal(physicalKey({ code: 'Semicolon', key: '；' }), ';')
  assert.equal(physicalKey({ code: 'Numpad0' }), undefined)
  assert.equal(physicalKey({ code: 'Tab' }), undefined)
  for (const flag of ['ctrlKey', 'metaKey', 'altKey', 'repeat', 'isComposing']) {
    assert.equal(physicalKey({ code: 'KeyF', [flag]: true }), undefined)
  }
})

test('按错留在原位，按对清空提示，练完后再按不会改变结果', () => {
  let round = newDrill(0)
  round = pressKey(pressKey(round, 'G'), 'D')
  assert.equal(round.wrong, 'D')
  assert.equal(round.position, 0)
  assert.deepEqual(round.missed, ['F'])
  for (const [i, key] of round.sequence.entries()) {
    round = pressKey(round, key)
    assert.equal(round.position, i + 1)
    assert.equal(round.wrong, '')
  }
  assert.deepEqual(round.missed, ['F'])
  assert.equal(pressKey(round, 'A'), round)
  assert.deepEqual(newDrill(0, true).missed, [])
})

test('语音读当前键，停顿时给指法，隐藏提示后只在按错时说出手指', () => {
  let round = newDrill(0)
  assert.deepEqual(guidance(round, true).reminder, ['F', '试试你的左手食指。'])
  assert.deepEqual(guidance(round, false), { prompt: ['F'], reminder: ['F'] })
  round = pressKey(round, 'G')
  assert.deepEqual(guidance(round, false).prompt, ['没关系，再试试。', 'F', '试试你的左手食指。'])
  round = pressKey(round, 'F')
  assert.deepEqual(guidance(round, true).prompt, ['J'])
  assert.deepEqual(guidance(pressKey(round, 'J'), true).prompt, ['再按一次。', 'J'])
  for (const key of round.sequence.slice(1)) round = pressKey(round, key)
  assert.deepEqual(guidance(round, true).reminder, [])
  assert.match(guidance(round, true).prompt[0], /坚持/)
})

test('语音能引导全部键位，包括数字 0 和标点', () => {
  const names = new Set()
  for (const [index] of drills.entries()) {
    let round = newDrill(index)
    for (const key of round.sequence) {
      const { prompt, reminder } = guidance(round, true)
      names.add(prompt.at(-1))
      assert.equal(reminder[0], prompt.at(-1))
      assert.ok(reminder[1].includes(fingerFor(key).name))
      round = pressKey(round, key)
    }
    assert.match(guidance(round, true).prompt[0], /全对/)
  }
  for (const name of ['0', '分号', '逗号', '句点', '斜杠']) assert.ok(names.has(name))
})

test('每组引导、重试、手指提示和结束语都能找到录音，片段互不重叠', () => {
  const used = new Set()
  for (const [index] of drills.entries()) {
    let round = newDrill(index)
    const record = state => {
      const { prompt, reminder } = guidance(state, true)
      for (const line of [...prompt, ...reminder]) used.add(line)
    }
    for (const key of round.sequence) {
      record(round)
      record(pressKey(round, '-'))
      round = pressKey(round, key)
    }
    record(round)
    record({ ...round, missed: ['F'] })
  }
  assert.deepEqual(used, new Set(Object.keys(clips)))
  let end = 0
  for (const [start, length] of Object.values(clips).sort(([a], [b]) => a - b)) {
    assert.ok(start >= end && length > 0)
    end = start + length
  }
})
