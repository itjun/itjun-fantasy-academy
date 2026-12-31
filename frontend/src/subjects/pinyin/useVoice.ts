import { useLayoutEffect, useRef, useState } from 'react'
import { compare } from './compare'
import { record } from './record'
import references from './references.json'
import timings from './voice.json'
import voice from './voice.mp3'

const clips: Record<string, number[]> = timings

async function load(signal: AbortSignal) {
  const response = await fetch(voice, { signal })
  if (!response.ok) throw new Error('无法读取拼音语音')
  return decode(await response.arrayBuffer())
}

function decode(bytes: ArrayBuffer) {
  return new OfflineAudioContext(1, 1, 16000).decodeAudioData(bytes)
}

type Feedback = 'close' | 'again' | 'quiet' | 'help' | 'failed' | ''
type Phase = 'ready' | 'asking' | 'recording' | 'checking'

export function useVoice() {
  const audio = useRef<AudioContext | null>(null)
  const resource = useRef<AbortController | null>(null)
  const buffer = useRef<Promise<AudioBuffer> | null>(null)
  const playing = useRef<AudioBufferSourceNode[]>([])
  const recording = useRef<AbortController | null>(null)
  const [phase, setPhase] = useState<Phase>('ready')
  const [feedback, setFeedback] = useState<Feedback>('')
  const [take, setTake] = useState<AudioBuffer | null>(null)
  const [isReviewed, setReviewed] = useState(false)
  const [isHeard, setHeard] = useState(false)
  const [isSilent, setSilent] = useState(false)

  function stop() {
    for (const node of playing.current) node.stop()
    playing.current = []
    recording.current?.abort()
    recording.current = null
  }

  function reset() {
    stop()
    setPhase('ready')
    setFeedback('')
    setTake(null)
    setReviewed(false)
    setHeard(false)
    setSilent(false)
  }

  useLayoutEffect(() => {
    resource.current = new AbortController()
    function hide() {
      if (document.hidden) reset()
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', reset)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', reset)
      stop()
      resource.current?.abort()
      buffer.current = null
      void audio.current?.close()
      audio.current = null
    }
  }, [])

  async function play(...lines: (string | AudioBuffer)[]) {
    if (recording.current) return
    stop()
    const nodes = playing.current
    setHeard(false)
    setSilent(false)
    try {
      const context = audio.current ??= new AudioContext()
      if (context.state === 'suspended') await context.resume()
      if (nodes !== playing.current) return
      const data = await (buffer.current ??= load(resource.current!.signal))
      if (nodes !== playing.current || document.hidden || document.querySelector('dialog[open]')) return
      let at = context.currentTime + .04
      for (const line of lines) {
        const node = context.createBufferSource()
        node.connect(context.destination)
        node.buffer = typeof line === 'string' ? data : line
        const [start, length] = typeof line === 'string' ? clips[line] : [0, line.duration * 1000]
        node.onended = () => {
          if (nodes !== playing.current) return
          if (typeof line !== 'string') setReviewed(true)
          if (node === nodes.at(-1)) setHeard(true)
        }
        node.start(at, start / 1000, length / 1000)
        nodes.push(node)
        at += length / 1000 + .15
      }
    } catch {
      if (nodes !== playing.current) return
      stop()
      buffer.current = null
      setSilent(true)
    }
  }

  async function read(target: string) {
    if (recording.current) return
    reset()
    const controller = new AbortController()
    recording.current = controller
    setPhase('asking')
    const timeout = window.setTimeout(() => {
      if (controller !== recording.current) return
      reset()
      setFeedback('failed')
    }, 30000)
    controller.signal.addEventListener('abort', () => window.clearTimeout(timeout), { once: true })
    try {
      const blob = await record(controller.signal, () => setPhase('recording'))
      if (controller.signal.aborted) return
      setPhase('checking')
      const clip = await decode(await blob.arrayBuffer())
      if (controller.signal.aborted) return
      const result = compare(clip.getChannelData(0), target, references)
      if (result !== 'quiet') setTake(clip)
      setFeedback(result)
      recording.current = null
      if (result === 'quiet') void play('quiet')
      else if (result === 'again') void play('compare', target, clip, 'try', 'hint-' + target, target)
      else void play('compare', target, clip, 'close')
    } catch (error) {
      if (controller.signal.aborted) return
      const isDenied = !navigator.mediaDevices?.getUserMedia || !window.MediaRecorder ||
        (error instanceof DOMException && ['NotAllowedError', 'NotFoundError', 'SecurityError'].includes(error.name))
      setFeedback(isDenied ? 'help' : 'failed')
      recording.current = null
      void play('help')
    } finally {
      window.clearTimeout(timeout)
      if (!controller.signal.aborted) setPhase('ready')
    }
  }

  return { play, read, reset, stop, phase, feedback, take, isSilent, isReviewed, isHeard }
}
