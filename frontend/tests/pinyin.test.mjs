import test from 'node:test'
import assert from 'node:assert/strict'
import { groups, lessons, letters, parseProgress, shuffled } from '../src/subjects/pinyin/lessons.ts'
import { writing } from '../src/subjects/pinyin/writing.ts'
import { compare, fingerprint } from '../src/subjects/pinyin/compare.ts'
import { record } from '../src/subjects/pinyin/record.ts'
import clips from '../src/subjects/pinyin/voice.json' with { type: 'json' }
import references from '../src/subjects/pinyin/references.json' with { type: 'json' }

test('基础课完整覆盖 23 个声母和 24 个韵母，每组最多四个音，有独立示范和口型提示', () => {
  const all = 'b p m f d t n l g k h j q x zh ch sh r z c s y w a o e i u ü ai ei ui ao ou iu ie üe er an en in un ün ang eng ing ong'.split(' ')
  assert.deepEqual(groups.slice(0, 15).flat().sort(), all.sort())
  assert.deepEqual(Object.keys(lessons).sort(), all)
  assert.deepEqual(Object.keys(references).sort(), all)
  for (const group of groups) {
    assert.ok(group.length >= 2 && group.length <= 4)
    assert.equal(new Set(group).size, group.length)
    assert.deepEqual(shuffled(group).sort(), [...group].sort())
    for (const sound of group) {
      assert.ok(lessons[sound].every(Boolean))
      assert.ok(clips[sound] && clips['hint-' + sound])
      assert.ok(references[sound].length >= 2)
      for (const example of references[sound]) assert.equal(example.length, 204)
    }
  }
  let end = 0
  for (const [start, length] of Object.values(clips)) {
    assert.ok(start >= end && length > 0)
    end = start + length
  }
  assert.equal(letters('ang'), 'ɑnɡ')
})

test('四线三格按字母标明占格，组合韵母依次展示每个字母', () => {
  for (const [row, alphabet] of Object.entries({
    中格: 'aoeumnwzxcsr', 上中格: 'iübfdtlkh', 中下格: 'pgqy', 上中下格: 'j',
  })) {
    for (const symbol of alphabet) assert.equal(writing(symbol).hint, '占' + row, symbol)
  }
  for (const sound of Object.keys(lessons)) {
    const { strokes } = writing(sound)
    assert.deepEqual(strokes.map(s => s.path), Array.from(sound, letter => writing(letter).strokes[0].path))
  }
  assert.equal(letters(writing('ang').hint), 'ɑ、n 占中格，ɡ 占中下格')
  assert.equal(writing('üe').hint, 'ü 占上中格，e 占中格')
  assert.equal(letters(writing('ing').hint), 'i 占上中格，n 占中格，ɡ 占中下格')
})

test('听辨、家长确认分别去重，损坏的进度不会视为学会', () => {
  assert.deepEqual(parseProgress(null), { heard: [], confirmed: [] })
  assert.deepEqual(parseProgress('{"heard":["ü","ü"],"confirmed":["u"]}'), { heard: ['ü'], confirmed: ['u'] })
  for (const invalid of ['null', '[]', '{"heard":["__proto__"],"confirmed":[]}', '{"heard":[],"confirmed":true}']) {
    assert.throws(() => parseProgress(invalid))
  }
})

test('静音、短促杂音和连续噪声不给相似反馈', () => {
  for (const samples of [new Float32Array(48000), new Float32Array(900).fill(.5),
    Float32Array.from({ length: 48000 }, (_, i) => .1 * Math.sin(i))]) {
    assert.equal(compare(samples, 'a', references), 'quiet')
  }
})

test('同样响的不同声音不能通用，近似平局时不判相似', () => {
  const signal = freq => Float32Array.from({ length: 8000 }, (_, i) => .2 * Math.sin(2 * Math.PI * i * freq / 16000))
  const low = signal(410)
  const high = signal(2100)
  const examples = { a: [fingerprint(low)], o: [fingerprint(high)] }
  assert.equal(compare(low.map(x => x * .3), 'a', examples), 'close')
  assert.equal(compare(high, 'a', examples), 'again')
  assert.equal(compare(low, 'a', { ...examples, e: examples.a }), 'again')
  assert.equal(compare(low, 'y', { i: examples.a, y: examples.a }), 'close')
})

test('已切换练习时才拿到录音权限，立即释放音轨，不开始录音', async t => {
  let resolveStream
  let stopped = 0
  const original = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: {
    getUserMedia: () => new Promise(resolve => { resolveStream = resolve }),
  } })
  t.after(() => {
    if (original) Object.defineProperty(navigator, 'mediaDevices', original)
    else delete navigator.mediaDevices
  })
  const controller = new AbortController()
  const result = record(controller.signal, () => assert.fail('不该启动录音'))
  controller.abort()
  resolveStream({ getTracks: () => [{ stop: () => stopped++ }] })
  await assert.rejects(result, { name: 'AbortError' })
  assert.equal(stopped, 1)
})
