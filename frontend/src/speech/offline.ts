import SpeechWorker from './synth.worker?worker&inline'
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'

async function asset(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error('无法加载内置语音资源：' + url)
  return response
}

// 从窗口读取随应用打包的文件，避免后台线程依赖各平台 WebView 的自定义协议。
export async function loadVoice(signal: AbortSignal) {
  const [model, wasm, tokens, lexicon] = await Promise.all([
    asset('./speech/model.onnx', signal).then(r => r.arrayBuffer()),
    asset(wasmUrl, signal).then(r => r.arrayBuffer()),
    asset('./speech/tokens.txt', signal).then(r => r.text()),
    asset('./speech/lexicon.txt', signal).then(r => r.text()),
  ])
  signal.throwIfAborted()
  const worker = new SpeechWorker()
  signal.addEventListener('abort', () => worker.terminate(), { once: true })
  worker.postMessage({ model, wasm, tokens, lexicon }, [model, wasm])

  let id = 0
  return (text: string, playback: AbortSignal) => new Promise<Float32Array>((resolve, reject) => {
    playback.throwIfAborted()
    const request = ++id
    const timeout = setTimeout(() => finish(new Error('语音合成超时')), 60000)
    const cancel = () => finish(playback.reason)
    function finish(error?: Error, samples?: Float32Array) {
      clearTimeout(timeout)
      playback.removeEventListener('abort', cancel)
      if (error) reject(error)
      else resolve(samples!)
    }
    playback.addEventListener('abort', cancel, { once: true })
    worker.onerror = event => finish(new Error(event.message))
    worker.onmessage = ({ data }) => {
      if (data.id !== request) return
      if (data.error) finish(new Error(data.error))
      else finish(undefined, data.samples)
    }
    worker.postMessage({ id: request, text })
  })
}
