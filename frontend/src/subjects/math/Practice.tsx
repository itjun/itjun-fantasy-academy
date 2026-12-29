import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { isCorrect, nextQuestion, parseQuestion, type Limit, type Operation } from './arithmetic'
import { Stars } from '../../learning/Widgets'

type Props = { keys: string[], mode: Operation, limit: Limit, isReview: boolean, onFinish: (values: string[]) => void }

export function Practice({ keys, mode, limit, isReview, onFinish }: Props) {
  const [questions] = useState(() => keys.map(key => parseQuestion(key, mode, limit)))
  const [inputs, setInputs] = useState<string[]>(() => questions.map(() => ''))
  const [hint, setHint] = useState('')
  const fields = useRef<(HTMLInputElement | null)[]>([])
  const filled = inputs.filter(Boolean).length

  useEffect(() => { fields.current[0]?.focus({ preventScroll: true }) }, [])

  function submit(values: string[]) {
    const empty = values.indexOf('')
    if (empty >= 0) {
      fields.current[empty]?.focus()
      setHint('第 ' + (empty + 1) + ' 题还没填，先来试试吧。')
      return
    }
    onFinish(values.map(value => String(Number(value))))
  }

  function changeAnswer(index: number, value: string) {
    if (!/^[0-9]{0,3}$/.test(value)) return
    setHint('')
    const updated = [...inputs]
    updated[index] = value
    setInputs(updated)
    if (!isCorrect(questions[index], value)) return
    const target = nextQuestion(questions, updated, index)
    if (target === -1) submit(updated)
    else fields.current[target]?.focus()
  }

  function navigate(event: KeyboardEvent<HTMLInputElement>, index: number) {
    if (event.nativeEvent.isComposing || event.ctrlKey || event.altKey || event.metaKey) return
    if (event.key === 'Enter') {
      event.preventDefault()
      if (!event.repeat) submit(inputs)
      return
    }
    const columns = window.matchMedia('(max-width: 680px)').matches ? 1 : 2
    const offsets: Record<string, number> = {
      arrowleft: -1, a: -1, arrowright: 1, d: 1,
      arrowup: -columns, w: -columns, arrowdown: columns, s: columns,
    }
    const offset = offsets[event.key.toLowerCase()]
    if (offset) {
      event.preventDefault()
      fields.current[index + offset]?.focus()
    }
  }

  return <>
    <section className="paper" aria-label={isReview ? '错题重练' : '算术练习'}>
      <div className="paper-head">
        <h2>{isReview ? '错题重练' : '口算练习'}</h2>
        <Stars values={inputs} />
        <span>已填 {filled} / {questions.length}</span>
      </div>
      <div className="exercises">
        {questions.map((q, i) => {
          const isRight = isCorrect(q, inputs[i])
          const status = !inputs[i] ? '' : isRight ? 'right' : 'retry'
          return <label key={i} className={'question ' + status}>
            <small>{i + 1}</small>
            <span>{q.left}</span><span>{q.sign}</span><span>{q.right}</span><span>=</span>
            <input value={inputs[i]} inputMode="numeric" autoComplete="off" maxLength={limit === 100 ? 3 : 2}
              ref={node => { fields.current[i] = node }}
              aria-label={'第' + (i + 1) + '题，' + q.left + q.sign + q.right + '等于'}
              onChange={e => changeAnswer(i, e.target.value)}
              onFocus={e => e.target.select()} onKeyDown={event => navigate(event, i)} />
            <span className="feedback" aria-live="polite">{status && (isRight ? '✓' : '?')}</span>
          </label>
        })}
      </div>
    </section>
    <footer>
      <p role="status">{hint || (isReview ? '只练错题，这次不计入历史最佳。' : '答对自动跳题，按 Enter 提交。')}</p>
      <button onClick={() => submit(inputs)}>提交答案</button>
    </footer>
  </>
}
