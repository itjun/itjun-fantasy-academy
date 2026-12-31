import { Picture } from '../art/Picture'
import { useEffect, useRef, useState } from 'react'
import { continents, type Card } from '../subjects/bank'
import { lookup, shuffled, sourceOf, type Round } from './courses'
import { Step } from './Study'

function Pronounce({ word }: { word: string }) {
  const [message, setMessage] = useState('')
  useEffect(() => () => window.speechSynthesis?.cancel(), [])
  function speak() {
    const voice = window.speechSynthesis?.getVoices().find(v => v.localService && v.lang.startsWith('en'))
    if (!voice) {
      setMessage('设备上没有可用的本地英语语音。')
      return
    }
    const utterance = new SpeechSynthesisUtterance(word)
    utterance.voice = voice
    utterance.rate = 0.8
    utterance.onerror = e => {
      if (!['canceled', 'interrupted'].includes(e.error)) setMessage('这次没能播放读音。')
    }
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utterance)
    setMessage('')
  }
  return <div className="sound">
    <button className="link" onClick={speak}>听读音</button>
    <small role="status">{message}</small>
  </div>
}

function NumberAnswer({ choose }: { choose: (value: string) => void }) {
  const [text, setText] = useState('')
  return <form className="number-form" onSubmit={e => {
    e.preventDefault()
    if (text) choose(String(Number(text)))
  }}>
    <input aria-label="填入答案" inputMode="numeric" autoComplete="off" maxLength={3}
      value={text} onChange={e => { if (/^\d{0,3}$/.test(e.target.value)) setText(e.target.value) }}/>
    <button disabled={!text}>确定</button>
  </form>
}

function World({ answer, value, choose }: { answer: string, value: string, choose: (name: string) => void }) {
  return <div className="world" aria-label="世界陆地示意图">
    <img src="./world.svg" alt="世界陆地轮廓" />
    {continents.map(({ name, lon, lat }, i) => <button key={name}
      style={{ left: (lon + 180) / 3.6 + '%', top: (90 - lat) / 1.8 + '%' }}
      disabled={!!value}
      aria-label={value ? name : '地图位置 ' + (i + 1)}
      className={value && name === answer ? 'hit' : name === value ? 'miss' : ''}
      onClick={() => choose(name)}>{value ? name : i + 1}</button>)}
  </div>
}

function Challenge({ card, isLast, next }: { card: Card, isLast: boolean, next: (answer: string) => void }) {
  const [options] = useState(() => {
    const order = shuffled(card.options)
    if (card.kind === 'order' && order.join(' → ') === card.answer) order.reverse()
    return order
  })
  const [order, setOrder] = useState<string[]>([])
  const [value, setValue] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const isRight = value === card.answer
  const isOrder = card.kind === 'order'
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [])

  return <div className="challenge">
    <h3 ref={heading} tabIndex={-1} lang={card.word === card.prompt ? 'en' : 'zh-CN'}>{card.prompt}</h3>
    {card.word && (card.prompt === card.word || value) && <Pronounce word={card.word} />}
    {card.kind === 'number' && !value && <NumberAnswer choose={setValue} />}
    {card.kind === 'map' && <World answer={card.answer} value={value} choose={setValue} />}
    {(card.kind === 'choice' || isOrder) &&
      <div className="options">
        {options.map(option => <button key={option}
          className={value && card.answer === option ? 'hit' : value === option ? 'miss' : ''}
          disabled={!!value || order.includes(option)}
          onClick={() => isOrder ? setOrder([...order, option]) : setValue(option)}>
          {isOrder && order.includes(option) && <span>{order.indexOf(option) + 1}</span>}{option}
        </button>)}
      </div>}
    {isOrder && !value && <>
      <p aria-live="polite">{order.join(' → ') || '按先后顺序点选上面的选项。'}</p>
      <div className="actions">
        <button className="secondary" disabled={!order.length} onClick={() => setOrder(order.slice(0, -1))}>撤回</button>
        <button disabled={order.length !== options.length} onClick={() => setValue(order.join(' → '))}>确定顺序</button>
      </div>
    </>}
    {value && <div className="explain" role="status">
      <p>{isRight ? <b className="correct"><Picture name="star"/> 答对啦！</b> : <>你的答案是 <del>{value}</del>，正确答案是 <b>{card.answer}</b></>}</p>
      {card.note && (card.kind !== 'number' || !isRight) && <p>{card.note}</p>}
      <button autoFocus onClick={() => next(value)}>{isLast ? '查看成绩' : '下一题'}</button>
    </div>}
  </div>
}

export function Quiz({ round, onFinish }: { round: Round, onFinish: (values: string[]) => void }) {
  const [answers, setAnswers] = useState<string[]>([])
  const index = answers.length
  const key = round.keys[index]
  const card = lookup(round.course, key)
  const { lesson } = sourceOf(round.course, key)
  function next(answer: string) {
    const values = [...answers, answer]
    if (values.length === round.keys.length) onFinish(values)
    else setAnswers(values)
  }
  return <section className="exercise quiz" aria-label={lesson.subject + (round.isReview ? '重练' : '练习')}>
    <Step current={index + 1} total={round.keys.length}/>
    <Challenge key={key} card={card} next={next} isLast={index === round.keys.length - 1} />
  </section>
}
