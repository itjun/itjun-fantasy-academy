import { useEffect, useState } from 'react'
import { Volume2 } from 'lucide-react'
import { Step, StudyBar, StudyOptions } from '../../learning/Study'
import { drills, fingerFor, fingers, keyNames, newDrill, physicalKey, pressKey } from './keys'
import { useGuidance } from './useGuidance'
import './typing.css'

const isMac = navigator.platform.startsWith('Mac')
const rows = [
  ['`', ...'1234567890-=', '⌫'],
  ['Tab', ...'QWERTYUIOP[]\\'],
  ['Caps', ..."ASDFGHJKL;'", 'Enter'],
  ['Shift', ...'ZXCVBNM,./', 'Shift'],
  isMac ? ['Ctrl', '⌥', '⌘', '空格', '⌘', '⌥', 'Ctrl'] : ['Ctrl', 'Win', 'Alt', '空格', 'Alt', 'Win', 'Ctrl'],
]

function Keyboard({ target, wrong }: { target?: string, wrong: string }) {
  return <div className="typing-board" aria-label="键盘布局">
    {rows.map((row, i) => <div className="typing-row" key={i}>
      {row.map((key, j) => <kbd key={j} data-finger={fingerFor(key)?.name.slice(2)} data-bump={key === 'F' || key === 'J'}
        className={key === target ? 'aim' : key === wrong ? 'wrong' : ''}>{key}</kbd>)}
    </div>)}
  </div>
}

function Hands({ target }: { target?: string }) {
  const finger = target && fingerFor(target)
  return <svg className="typing-hands" viewBox="0 0 204 96" aria-hidden="true">
    {[0, 1].map(side => <g key={side} transform={side ? 'translate(204 0) scale(-1 1)' : undefined}>
      <path d="M8 60V33a8 8 0 0 1 16 0V19a8 8 0 0 1 16 0v-8a8 8 0 0 1 16 0v7a8 8 0 0 1 16 0v36l11-12c8-9 19 1 13 10L76 80Q68 92 55 92H35Q8 92 8 60Z"/>
      <path d="M24 33v15m16-29v25m16-26v26"/>
      {[34, 20, 12, 19].map((y, i) => {
        const digit = fingers[side ? 7 - i : i]
        return <circle key={i} cx={16 + 16 * i} cy={y} r="5" data-finger={digit.name.slice(2)}
          className={finger === digit ? 'aim' : ''}/>
      })}
    </g>)}
  </svg>
}

export function Typing({ back }: { back: () => void }) {
  const [isChoosing, setChoosing] = useState(false)
  const [round, setRound] = useState(() => newDrill(0))
  const [isGuided, setGuided] = useState(true)
  const voice = useGuidance(round, isGuided, isChoosing)
  const { sequence, position, wrong, missed, index } = round
  const target = sequence[position]
  const isComplete = !target
  const hint = isGuided || wrong ? target : undefined
  const next = drills[index + 1]

  useEffect(() => {
    if (isComplete) return
    function type(event: KeyboardEvent) {
      if (event.defaultPrevented || document.querySelector('dialog[open]')) return
      const key = physicalKey(event)
      if (!key) return
      event.preventDefault()
      setRound(current => pressKey(current, key))
    }
    window.addEventListener('keydown', type)
    return () => window.removeEventListener('keydown', type)
  }, [isComplete])

  return <>
    <StudyBar back={back} title={'打字练习　' + drills[index].name}>
      <StudyOptions onOpen={() => setChoosing(true)} onClose={() => setChoosing(false)}>
        <div className="picker" aria-label="键位范围">
          {drills.map((drill, i) => <button key={drill.name} aria-pressed={index === i}
            onClick={() => { if (index !== i) setRound(newDrill(i)) }}>{drill.name}</button>)}
          <label><input type="checkbox" checked={isGuided} onChange={e => setGuided(e.target.checked)}/>键位提示</label>
          <label><input type="checkbox" checked={voice.isEnabled} onChange={e => voice.toggle(e.target.checked)}/>语音引导</label>
        </div>
      </StudyOptions>
    </StudyBar>
    <section className="exercise typing" aria-label="打字练习">
      <Step current={Math.min(position + 1, sequence.length)} total={sequence.length}/>
      {voice.message && <p className="typing-notice" role="status">{voice.message}</p>}
      <div className="typing-guide" role="status">
        {target ? <>
          <kbd className="typing-target" key={position}>{target}</kbd>
          <div className="typing-instruction">
            <h3>{hint ? '用' + fingerFor(target)?.name + '按 ' : '在键盘上找一找 '}{keyNames[target] ?? target}</h3>
            {wrong ? <p className="retry-key">刚才按了 {keyNames[wrong] ?? wrong}，再试试！</p> :
              <p>{index === 0 ? '摸摸 F 和 J 上的小凸起。' : '在电脑键盘上按下这个键。'}</p>}
          </div>
          <Hands target={hint}/>
        </> : <>
          <img src="./bunny.webp" alt=""/>
          <div>
            <h3>{missed.length ? '这一轮完成啦！' : '每个键都一次找对啦！'}</h3>
            <p>{missed.length ? '下次留意 ' + [...new Set(missed)].join(' ') : '10 次全对！'}</p>
          </div>
          <div className="typing-again">
            <button className={next ? 'secondary' : ''} onClick={() => setRound(newDrill(index, true))}>再练一次</button>
            {next && <button onClick={() => setRound(newDrill(index + 1))}>下一组</button>}
          </div>
        </>}
      </div>
      {!isComplete && <>
        <Keyboard target={hint} wrong={wrong}/>
        {voice.isEnabled && <button className="link repeat-voice" onClick={voice.repeat}><Volume2/>再听一次</button>}
      </>}
    </section>
  </>
}
