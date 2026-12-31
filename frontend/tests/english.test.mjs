import test from 'node:test'
import assert from 'node:assert/strict'
import { createLexicon } from '../src/speech/lexicon.ts'
import { vocabulary } from '../src/subjects/bank.ts'
import clips from '../src/subjects/english/voice.json' with { type: 'json' }
import { WordPlayer } from '../src/subjects/english/WordPlayer.ts'

test('两种英语题的每个单词都有独立的内置读音', () => {
  for (const isReverse of [false, true]) {
    assert.deepEqual(new Set(vocabulary(isReverse).flatMap(card => [card.word, card.meaning])), new Set(Object.keys(clips)))
  }
  let end = 0
  for (const [start, length] of Object.values(clips).sort(([a], [b]) => a - b)) {
    assert.ok(start >= end && length > 0)
    end = start + length
  }
})

function setup(t, load) {
  const played = []
  const stopped = []
  class Context {
    destination = {}
    async decodeAudioData() { return {} }
    createBuffer(_, size) { return { getChannelData: () => new Float32Array(size) } }
    createBufferSource() {
      return {
        connect() {},
        start(_, start, length) { played.push([start, length]) },
        stop() { stopped.push(played.length) },
      }
    }
    async close() {}
  }
  globalThis.AudioContext = Context
  t.after(() => { delete globalThis.AudioContext })
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('audio'))
  const player = new WordPlayer('voice.mp3', load)
  t.after(() => player.close())
  return { player, played, stopped, fetch }
}

test('没有系统语音也能首次播放，连点只播一次，换题会停掉旧读音', async t => {
  const { player, played, stopped, fetch } = setup(t)
  await Promise.all([player.play('elephant'), player.play('elephant')])
  assert.deepEqual(played, [clips.elephant.map(ms => ms / 1000)])
  player.stop()
  assert.deepEqual(stopped, [1])
  await player.play('cat')
  assert.deepEqual(played[1], clips.cat.map(ms => ms / 1000))
  assert.equal(fetch.mock.callCount(), 1)
})

test('切题后旧题加载失败不影响下一题', async t => {
  const { player, played, fetch } = setup(t)
  fetch.mock.mockImplementationOnce(async () => new Response(null, { status: 404 }))
  const first = player.play('elephant')
  player.stop()
  await first
  await player.play('cat')
  assert.deepEqual(played, [clips.cat.map(ms => ms / 1000)])
})

test('读音加载失败后可以再次点击重试', async t => {
  const { player, played, fetch } = setup(t)
  fetch.mock.mockImplementationOnce(async () => new Response(null, { status: 500 }))
  await assert.rejects(player.play('elephant'), /无法读取单词读音/)
  await player.play('elephant')
  assert.deepEqual(played, [clips.elephant.map(ms => ms / 1000)])
})

test('桌面内置引擎朗读未缓存的中英文，丢失录音时也能合成', async t => {
  const synthesize = t.mock.fn(async () => new Float32Array([0, 0.5, 0]))
  const load = t.mock.fn(async () => synthesize)
  const { player, played, fetch } = setup(t, load)
  await player.play('大象')
  assert.deepEqual(played[0], clips['大象'].map(ms => ms / 1000))
  assert.equal(load.mock.callCount(), 0)
  await player.play('早上好')
  await player.play('Good morning.')
  assert.equal(load.mock.callCount(), 1)
  player.close()
  assert.ok(load.mock.calls[0].arguments[0].aborted)
  fetch.mock.mockImplementationOnce(async () => new Response(null, { status: 404 }))
  await player.play('elephant')
  assert.deepEqual(synthesize.mock.calls.map(call => call.arguments[0]), ['早上好', 'Good morning.', 'elephant'])
  assert.equal(played.length, 4)
})

test('按词组和英文单词查音，保留停顿和声调，未知词不能漏读', () => {
  const encode = createLexicon('. 107\na 8\nb 19\nc 21\nd 23', '大 a 4\n大象 b c 4 4\ncat d 7')
  const { phones, tones } = encode('大象 Cat。')
  assert.deepEqual(phones, [0, 107, 0, 19, 0, 21, 0, 23, 0, 107, 0])
  assert.deepEqual(tones, [0, 0, 0, 4, 0, 4, 0, 7, 0, 0, 0])
  assert.throws(() => encode('cat unknown'), /unknown/)
})

test('切题时取消还在合成的读音，迟到的结果不会播出来', async t => {
  const pending = Promise.withResolvers()
  const started = Promise.withResolvers()
  const { player, played } = setup(t, async () => async (_, signal) => {
    started.resolve(signal)
    return pending.promise
  })
  const reading = player.play('早上好')
  const signal = await started.promise
  player.stop()
  assert.ok(signal.aborted)
  pending.resolve(new Float32Array([0.5]))
  await reading
  assert.deepEqual(played, [])
})
