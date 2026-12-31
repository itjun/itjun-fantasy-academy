import { useLayoutEffect, useRef, useState } from 'react'
import { guidance } from './guidance'
import type { newDrill } from './keys'
import timings from './voice.json'
import voiceUrl from './voice.mp3'

const preference = 'fantasy-academy:typing:voice'
const clips: Record<string, number[]> = timings

function readPreference() {
  try {
    return localStorage.getItem(preference) !== 'off'
  } catch {
    return true
  }
}

async function loadVoice(context: AudioContext, signal: AbortSignal) {
  const response = await fetch(voiceUrl, { signal })
  if (!response.ok) throw new Error('无法读取打字语音')
  return context.decodeAudioData(await response.arrayBuffer())
}

export function useGuidance(round: ReturnType<typeof newDrill>, isGuided: boolean, isChoosing: boolean) {
  const [isEnabled, setEnabled] = useState(readPreference)
  const [message, setMessage] = useState('')
  const [replay, setReplay] = useState(0)
  const player = useRef<{ context: AudioContext, signal: AbortSignal, buffer?: Promise<AudioBuffer> } | null>(null)

  function toggle(isOn: boolean) {
    setEnabled(isOn)
    setMessage('')
    try {
      localStorage.setItem(preference, isOn ? 'on' : 'off')
    } catch {
      setMessage('语音设置只在本次练习生效。')
    }
  }

  // 在进入打字页或打开语音的操作中启用音频，离开后释放解码缓存。
  useLayoutEffect(() => {
    if (!isEnabled) return
    let context: AudioContext
    try {
      context = new AudioContext()
    } catch {
      setMessage('这台设备暂时不能播放语音，可以看键盘提示。')
      return
    }
    const controller = new AbortController()
    player.current = { context, signal: controller.signal }
    return () => {
      controller.abort()
      player.current = null
      void context.close()
    }
  }, [isEnabled])

  useLayoutEffect(() => {
    const audio = player.current
    if (!audio || isChoosing) return
    const { context } = audio
    const sources: AudioBufferSourceNode[] = []
    let isStopped = false
    function stop() {
      if (isStopped) return
      isStopped = true
      for (const source of sources) source.stop()
    }

    const play = async () => {
      if (context.state === 'suspended') await context.resume()
      if (isStopped) return
      audio.buffer ??= loadVoice(context, audio.signal)
      const buffer = await audio.buffer
      if (isStopped || document.hidden || document.querySelector('dialog[open]')) return

      const { prompt, reminder } = guidance(round, isGuided)
      let at = context.currentTime + 0.09
      function schedule(lines: string[]) {
        for (const line of lines) {
          const [start, length] = clips[line]
          const source = context.createBufferSource()
          source.buffer = buffer
          source.connect(context.destination)
          source.start(at, start / 1000, length / 1000)
          sources.push(source)
          at += length / 1000 + 0.1
        }
      }
      schedule(prompt)
      // 等孩子自己找，停顿后只提醒一次。
      at += 5
      schedule(reminder)
    }

    void play().catch(() => {
      if (isStopped) return
      stop()
      audio.buffer = undefined
      setMessage('语音没能播放，请点「再听一次」。')
    })
    window.addEventListener('blur', stop)
    return () => {
      window.removeEventListener('blur', stop)
      stop()
    }
  }, [round, isEnabled, isGuided, isChoosing, replay])

  return { isEnabled, toggle, message, repeat: () => { setMessage(''); setReplay(n => n + 1) } }
}
