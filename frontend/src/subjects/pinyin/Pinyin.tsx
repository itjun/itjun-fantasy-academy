import { Picture } from '../../art/Picture'
import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, Check, Ear, Headphones, Mic, Square, Volume2 } from 'lucide-react'
import { category, groups, lessons, letters, parseProgress, shuffled, type Progress } from './lessons'
import { writing } from './writing'
import { Step, StudyBar, StudyOptions } from '../../learning/Study'
import { useVoice } from './useVoice'
import './pinyin.css'

const key = 'fantasy-academy:pinyin:v1'
const feedback = {
  close: '听起来很像！再听听自己的声音吧。',
  again: '小兔还拿不准。听一听，再试一次吧。',
  quiet: '小兔没听清。靠近一点，只读一个音。',
  help: '请大人检查麦克风权限。也可以先听音找一找。',
  failed: '录音没成功，请再试一次，或先听音找一找。',
  '': '点小话筒，跟我读一遍。',
}
const phases = { asking: '等麦克风打开…', recording: '轮到你读啦！', checking: '小兔听一听…' }

function load() {
  try {
    return { progress: parseProgress(localStorage.getItem(key)), warning: '' }
  } catch {
    return { progress: parseProgress(null), warning: '读不到拼音进度，本次只在这里练习。' }
  }
}

export function Pinyin({ back }: { back: () => void }) {
  const [{ progress, warning }, setRecord] = useState(load)
  const [index, setIndex] = useState(0)
  const [sound, setSound] = useState(groups[0][0])
  const [quiz, setQuiz] = useState<string[] | null>(null)
  const [picked, setPicked] = useState('')
  const voice = useVoice()
  const lastPrompt = useRef<{ index: number, sound: string, quiz: string[] | null } | null>(null)
  const [isChoosing, setChoosing] = useState(false)
  const group = groups[index]
  const [picture, word, hint] = lessons[sound]
  const sample = writing(sound)
  const isBusy = voice.phase !== 'ready'
  const isRight = !!quiz && picked === quiz[0]
  const next = group[group.indexOf(sound) + 1]

  function mark(kind: keyof Progress, target: string) {
    if (progress[kind].includes(target)) return
    const updated = { ...progress, [kind]: [...progress[kind], target] }
    if (!warning) {
      try {
        localStorage.setItem(key, JSON.stringify(updated))
      } catch {
        setRecord({ progress: updated, warning: '本次拼音进度没能保存，可以继续练习。' })
        return
      }
    }
    setRecord({ progress: updated, warning })
  }

  useLayoutEffect(() => {
    if (isChoosing) return
    const previous = lastPrompt.current
    if (previous && previous.index === index && previous.sound === sound && previous.quiz === quiz) {
      // 只查看了选项，保留首次作答和录音，补播被中断的听辨或回放。
      if (quiz?.length && !voice.isHeard && !isRight) void voice.play(quiz[0])
      if (voice.take && !voice.isReviewed) void voice.play('compare', sound, voice.take)
      return
    }
    lastPrompt.current = { index, sound, quiz }
    voice.reset()
    setPicked('')
    if (quiz) {
      if (quiz.length) void voice.play(...(quiz.length === group.length ? ['choose'] : []), quiz[0])
      else void voice.play('done')
    } else {
      const intro = !previous ? ['start'] : []
      void voice.play(...intro, sound, 'hint-' + sound, sound, 'mic')
    }
  }, [index, sound, quiz, isChoosing])

  function choose(target: string) {
    if (!quiz || isRight || !voice.isHeard) return
    setPicked(target)
    if (target === quiz[0]) {
      if (!picked) mark('heard', target)
      void voice.play('hit', target, 'next')
    } else {
      void voice.play('picked', target, 'retry', quiz[0])
    }
  }

  return <>
    <StudyBar title={quiz ? '听音找拼音' : '拼音跟读'} back={back}>
      <StudyOptions isDisabled={isBusy} onOpen={() => { voice.stop(); setChoosing(true) }} onClose={() => setChoosing(false)}>
        <select aria-label="选一组拼音" value={index} onChange={e => {
          const i = Number(e.target.value)
          setIndex(i)
          setSound(groups[i][0])
          setQuiz(null)
        }}>
          {groups.map((list, i) => <option key={i} value={i}>
            {i + 1}　{category(i)}　{list.map(letters).join('　')}
          </option>)}
        </select>
        <div className="picker">
          <button aria-pressed={!quiz} onClick={() => setQuiz(null)}><Volume2/>跟读</button>
          <button aria-pressed={!!quiz} onClick={() => { if (!quiz) setQuiz(shuffled(group)) }}><Ear/>找一找</button>
        </div>
        {!quiz && <div className="sounds">
          {group.map(item => <button key={item} aria-pressed={item === sound} onClick={() => { setQuiz(null); setSound(item) }}>
            {letters(item)}
          </button>)}
        </div>}
        <div className="phonics-log">
          <span>听音认出　{group.filter(s => progress.heard.includes(s)).map(letters).join('　') || '—'}</span>
          <span>家长确认　{group.filter(s => progress.confirmed.includes(s)).map(letters).join('　') || '—'}</span>
        </div>
        <details><summary>给家长的话</summary>
          <p>已认出 {progress.heard.length} 个，家长确认读准了 {progress.confirmed.length} 个。第 16 组起可专练容易混淆的音。</p>
          <p>一次学一组。点大字听示范，声母用呼读音。点话筒后只读一个音，约 3 秒自动停。录音只在本机临时回放，切换练习就清除。</p>
          <p>自动比对只提示相似度，童声和近音可能听不准。示范和录音放完后，由家长确认。点「对比听」可以重放。听音首次选对才记为认出。</p>
        </details>
      </StudyOptions>
    </StudyBar>
    <section className="exercise pinyin" aria-label="拼音练习">
      <Step current={quiz ? Math.min(group.length, group.length - quiz.length + 1) : group.indexOf(sound) + 1} total={group.length}/>
      {quiz ? <div className="listen-game">
        <img src="./bunny.webp" alt=""/>
        {quiz.length ? <>
          <h2>听到的是哪一个？</h2>
          <button className="link" onClick={() => voice.play(quiz[0])}><Volume2/>再听一次</button>
          <div className="sounds">
            {group.map(item => <button key={item} disabled={!voice.isHeard || isRight} aria-pressed={picked === item}
              className={picked === item ? isRight ? 'found' : 'try' : ''} onClick={() => choose(item)}>
              {letters(item)}
            </button>)}
          </div>
          <p role="status">{isRight ? '找对啦！' : picked ? '再听一听，找一找。' : '点一下你听到的拼音。'}</p>
          {isRight && <button onClick={() => setQuiz(quiz.slice(1))}>下一个<ArrowRight/></button>}
        </> : <>
          <h2>这一组找完啦！</h2>
          <p>听音认出　{group.filter(s => progress.heard.includes(s)).map(letters).join('　') || '再练一遍试试吧'}</p>
          <div className="actions">
            <button className="secondary" onClick={() => setQuiz(shuffled(group))}>再找一次</button>
            {index + 1 < groups.length && <button onClick={() => {
              setIndex(index + 1)
              setQuiz(null)
              setSound(groups[index + 1][0])
            }}>下一组<ArrowRight/></button>}
          </div>
        </>}
      </div> : <>
        <div className="pronounce">
          <button className="letter" aria-label={'听 ' + sound} aria-describedby="writing-hint" disabled={isBusy} onClick={() => voice.play(sound)}>
            <svg className="writing" viewBox="-172 -3 344 306" fill="none" aria-hidden="true">
              <path d="M-1000 0H1000M-1000 300H1000" stroke="#89c9e8" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
              <path d="M-1000 100H1000M-1000 200H1000" stroke="#78bfdf" strokeWidth="2" strokeDasharray="8 5" vectorEffect="non-scaling-stroke"/>
              <g stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
                {sample.strokes.map(({ path, x }) => <path key={x} d={path} transform={`translate(${x})`}/>)}
              </g>
            </svg>
            <span id="writing-hint">{letters(sample.hint)}<Volume2/></span>
          </button>
          <div><h2><Picture name={picture}/> {word}</h2>
            <p>{hint}</p>
            <button className="link guide" disabled={isBusy} onClick={() => voice.play('hint-' + sound, sound)}>
              听小兔教我<Volume2/>
            </button>
          </div>
        </div>
        <p role="status">{voice.phase === 'ready' ? feedback[voice.feedback] : phases[voice.phase]}</p>
        <div className="actions">
          {voice.take
            ? <button className="secondary" onClick={() => voice.play('compare', sound, voice.take!)}><Headphones/>对比听</button>
            : <button className="secondary" disabled={isBusy} onClick={() => voice.play(sound, sound)}><Volume2/>再听</button>}
          {isBusy ? <button className={voice.phase === 'recording' ? 'stop-take' : 'secondary'} onClick={voice.reset}><Square/>取消录音</button> :
            <button className="read-aloud" onClick={() => voice.read(sound)}><Mic/>{voice.feedback ? '再读一次' : '我来读'}</button>}
          <button className="secondary" disabled={isBusy} onClick={() => next ? setSound(next) : setQuiz(shuffled(group))}>
            {next ? '下一个' : '找一找'}<ArrowRight/>
          </button>
        </div>
        {voice.take && <div className="review">
          {voice.isReviewed && !progress.confirmed.includes(sound) &&
            <button className="link" onClick={() => { mark('confirmed', sound); void voice.play('praise') }}>
              <Check/>家长确认读准了
            </button>}
        </div>}
      </>}
      {voice.isSilent && <p role="alert">语音没能播放，请点喇叭再试一次。</p>}
      {warning && <p role="alert">{warning}</p>}
    </section>
  </>
}
