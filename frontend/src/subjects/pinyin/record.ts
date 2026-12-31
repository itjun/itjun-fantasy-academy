// 浏览器可能在离开页面后才返回授权结果。即使已经取消，也要关掉迟到的音轨。
export async function record(signal: AbortSignal, onStart: () => void) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  try {
    signal.throwIfAborted()
    const recorder = new MediaRecorder(stream)
    const chunks: Blob[] = []
    const stop = () => {
      if (recorder.state !== 'inactive') recorder.stop()
    }
    const timer = window.setTimeout(stop, 3200)
    signal.addEventListener('abort', stop, { once: true })
    try {
      await new Promise<void>((resolve, reject) => {
        recorder.ondataavailable = event => chunks.push(event.data)
        recorder.onstop = () => resolve()
        recorder.onerror = () => reject(new Error('录音中断'))
        recorder.start()
        onStart()
      })
      signal.throwIfAborted()
      return new Blob(chunks, { type: recorder.mimeType })
    } finally {
      window.clearTimeout(timer)
      signal.removeEventListener('abort', stop)
      stop()
    }
  } finally {
    for (const track of stream.getTracks()) track.stop()
  }
}
