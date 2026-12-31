import timings from './voice.json' with { type: 'json' }
import type { loadVoice } from '../../speech/offline'

const clips: Record<string, number[]> = timings

// 一轮练习共用读音缓存和语音引擎。切题只停播放，离开练习才释放模型。
export class WordPlayer {
  private url: string
  private loadVoice?: typeof loadVoice
  private context?: AudioContext
  private engine?: ReturnType<typeof loadVoice>
  private lifetime = new AbortController()
  private playback?: AbortController
  private buffer?: Promise<AudioBuffer>
  private source?: AudioBufferSourceNode

  constructor(url: string, load?: typeof loadVoice) {
    this.url = url
    this.loadVoice = load
  }

  private async loadRecording(context: AudioContext, signal: AbortSignal) {
    const response = await fetch(this.url, { signal })
    if (!response.ok) throw new Error('无法读取单词读音')
    return context.decodeAudioData(await response.arrayBuffer())
  }

  private recording(context: AudioContext) {
    if (!this.buffer) {
      const { signal } = this.lifetime
      this.buffer = this.loadRecording(context, signal).catch(error => {
        if (!signal.aborted) this.buffer = undefined
        throw error
      })
    }
    return this.buffer
  }

  async play(text: string) {
    this.stop()
    const playback = this.playback = new AbortController()
    const signal = playback.signal
    try {
      const context = this.context ??= new AudioContext()
      if (context.state === 'suspended') await context.resume()
      if (signal.aborted) return

      const clip = Object.hasOwn(clips, text) ? clips[text] : undefined
      let audio: AudioBuffer | undefined
      if (clip) {
        try {
          audio = await this.recording(context)
        } catch (error) {
          if (!this.loadVoice) throw error
        }
      }
      if (signal.aborted) return

      const source = context.createBufferSource()
      source.connect(context.destination)
      if (audio && clip) {
        source.buffer = audio
        source.start(0, clip[0] / 1000, clip[1] / 1000)
      } else {
        if (!this.loadVoice) throw new Error('未找到内置读音')
        const synthesize = await (this.engine ??= this.loadVoice(this.lifetime.signal))
        if (signal.aborted) return
        const samples = await synthesize(text, signal)
        if (signal.aborted) return
        const buffer = context.createBuffer(1, samples.length, 44100)
        buffer.getChannelData(0).set(samples)
        source.buffer = buffer
        source.start()
      }
      this.source = source
    } catch (error) {
      if (signal.aborted) return
      this.close()
      throw error
    }
  }

  stop() {
    this.playback?.abort()
    this.playback = undefined
    this.source?.stop()
    this.source = undefined
  }

  close() {
    this.stop()
    this.lifetime.abort()
    this.lifetime = new AbortController()
    this.engine = undefined
    this.buffer = undefined
    void this.context?.close()
    this.context = undefined
  }
}
