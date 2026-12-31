import { env, InferenceSession, Tensor } from 'onnxruntime-web/wasm'
import { createLexicon } from './lexicon'

type Assets = { wasm: ArrayBuffer, model: ArrayBuffer, tokens: string, lexicon: string }

async function load({ wasm, model, tokens, lexicon }: Assets) {
  env.wasm.numThreads = 1
  env.wasm.wasmBinary = wasm
  const session = await InferenceSession.create(model, { executionProviders: ['wasm'] })
  return { session, encode: createLexicon(tokens, lexicon) }
}

let assets: Assets | undefined
let engine: ReturnType<typeof load>
self.onmessage = async ({ data }: MessageEvent<Assets | { id: number, text: string }>) => {
  if ('model' in data) {
    assets = data
    return
  }
  const { id, text } = data
  try {
    if (assets) {
      engine = load(assets)
      assets = undefined
    }
    const { session, encode } = await engine
    const { phones, tones } = encode(text)
    const result = await session.run({
      x: new Tensor('int64', phones, [1, phones.length]),
      x_lengths: new Tensor('int64', [phones.length]),
      tones: new Tensor('int64', tones, [1, tones.length]),
      // 这个模型的唯一说话人编号是 1。
      sid: new Tensor('int64', [1]),
      noise_scale: new Tensor('float32', [0.45]),
      noise_scale_w: new Tensor('float32', [0.45]),
      length_scale: new Tensor('float32', [1.14]),
    })
    const samples = result.y.data as Float32Array
    let peak = 0
    for (const sample of samples) peak = Math.max(peak, Math.abs(sample))
    if (!Number.isFinite(peak) || peak < 0.01) throw new Error('没有合成有效的读音')
    for (let i = 0; i < samples.length; i++) samples[i] *= 0.7 / peak
    self.postMessage({ id, samples }, { transfer: [samples.buffer] })
  } catch (error) {
    self.postMessage({ id, error: String(error) })
  }
}
