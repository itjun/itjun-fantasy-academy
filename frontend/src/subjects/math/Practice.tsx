import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { calculationHint, isCorrect, nextQuestion, parseQuestion, type Limit, type Operation } from './arithmetic'
import { Step } from '../../learning/Study'

type Props = { keys: string[], mode: Operation, limit: Limit, isReview: boolean, onFinish: (values: string[]) => void }

export function Practice({ keys, mode, limit, isReview, onFinish }: Props) {
  const [questions] = useState(() => keys.map(key => parseQuestion(key, mode, limit)))
  const [inputs, setInputs] = useState<string[]>(() => questions.map(() => ''))
  const [index, setIndex] = useState(0)
  const [hint, setHint] = useState('')
  const field = useRef<HTMLInputElement>(null)
  const q = questions[index]
  const isLast = index === questions.length - 1
  const isRight = isCorrect(q, inputs[index])

  useLayoutEffect(() => {
    field.current?.focus({ preventScroll: true })
    field.current?.select()
  }, [index])

  function move(target: number) {
    setHint('')
    setIndex(target)
  }

  function submit(values: string[]) {
    const empty = values.indexOf('')
    if (empty >= 0) {
      setIndex(empty)
      field.current?.focus()
      setHint('第 ' + (empty + 1) + ' 题还没填，先来试试吧。')
      return
    }
    onFinish(values.map(value => String(Number(value))))
  }

  function changeAnswer(value: string) {
    if (!/^[0-9]{0,3}$/.test(value)) return
    setHint('')
    const updated = [...inputs]
    updated[index] = value
    setInputs(updated)
    if (!isCorrect(q, value)) return
    const target = nextQuestion(questions, updated, index)
    if (target === -1) submit(updated)
    else move(target)
  }

  function navigate(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || event.ctrlKey || event.altKey || event.metaKey) return
    if (event.key === 'Enter') {
      event.preventDefault()
      if (!event.repeat) submit(inputs)
      return
    }
    const key = event.key.toLowerCase()
    const isBack = ['arrowleft', 'arrowup', 'a', 'w'].includes(key)
    const isForward = ['arrowright', 'arrowdown', 'd', 's'].includes(key)
    if (!isBack && !isForward && key !== 'tab') return
    const target = index + (isBack || event.shiftKey ? -1 : 1)
    if (target < 0 || target >= questions.length) return
    event.preventDefault()
    move(target)
  }

  return <section className="exercise arithmetic" aria-label={isReview ? '错题重练' : '算术练习'}>
    <Step current={index + 1} total={questions.length}/>
    <label className="equation">
      <span>{q.left}</span><span>{q.sign}</span><span>{q.right}</span><span>=</span>
      <input value={inputs[index]} inputMode="numeric" autoComplete="off" maxLength={limit === 100 ? 3 : 2}
        ref={field} aria-label={'第' + (index + 1) + '题，' + q.left + q.sign + q.right + '等于'}
        onChange={e => changeAnswer(e.target.value)} onFocus={e => e.target.select()} onKeyDown={navigate} />
    </label>
    <p role="status">{hint || (isRight ? '答对啦！' : inputs[index] && !String(q.answer).startsWith(inputs[index])
      ? calculationHint(q) : '填上答案，答对就自动跳题。')}</p>
    <div className="actions">
      <button className="secondary" disabled={!index} onClick={() => move(index - 1)}><ArrowLeft/>上一题</button>
      {!isLast && <button className="secondary" onClick={() => move(index + 1)}>下一题<ArrowRight/></button>}
      {(isLast || !inputs.includes('')) && <button onClick={() => submit(inputs)}>提交答案</button>}
    </div>
  </section>
}
