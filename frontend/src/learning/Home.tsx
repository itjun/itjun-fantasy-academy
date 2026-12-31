import { Picture } from '../art/Picture'
import { useState } from 'react'
import { limits, type Limit, type Operation } from '../subjects/math/arithmetic'
import { courses, lessonById, mathCourse, mixedCourse, modes, subjects, type Course, type Lesson, type Subject } from './courses'
import type { Report } from './archive'

const emblems = ['＋', '文', 'Aa', <Picture name="globe"/>, <Picture name="hourglass"/>, <Picture name="planet"/>] as const
const taglines = ['算一算，点亮十颗星。', '读准汉字，接上下一句诗。', '跟着小兔认识新单词。', '在世界地图上找一找。', '穿过时间，认识古人。', '从一粒种子看到整个太阳系。']

export function Home({ initial, reports, start }: { initial: Course, reports: Report[], start: (c: Course) => void }) {
  const [selected, setSelected] = useState<Lesson>('parts' in initial ? lessonById('mix30') : initial)
  const [limit, setLimit] = useState<Limit>('limit' in initial ? initial.limit : 30)
  const subject = selected.subject
  const count = subjects.indexOf(subject)
  const isTable = 'mode' in selected && ['times', 'divide', 'all'].includes(selected.mode)
  function chooseSubject(name: Subject) {
    if (name === subject) return
    if (name === '数学') setSelected(mathCourse('mix', limit))
    else setSelected(courses.find(c => c.subject === name)!)
  }

  return <section className="home">
    <div className="subject-list">
      <h2>今天学什么？</h2>
      {subjects.map((name, i) => {
        const done = reports.filter(r => r.details.some(d => d.lesson.subject === name)).length
        return <button key={name} aria-pressed={name === subject} onClick={() => chooseSubject(name)}>
          <span aria-hidden="true">{emblems[i]}</span>{name}
          <small>{done ? '练过 ' + done + ' 轮' : '去探索'}</small>
        </button>
      })}
    </div>
    <div className="lesson">
      <img src="./bunny.webp" alt="" />
      <h2>{selected.title}</h2>
      <p>{taglines[count]}</p>
      {'mode' in selected ? <>
        <div className="picker operations" aria-label="运算方式">
          {Object.entries(modes).map(([mode, name]) => <button key={mode} aria-pressed={mode === selected.mode}
            onClick={() => {
              const next = mathCourse(mode as Operation, limit)
              if (mode === 'carry' && limit === 10) setLimit(20)
              setSelected(next)
            }}>{name}</button>)}
        </div>
        {!isTable && <div className="picker limits" aria-label="练习范围">
          {limits.filter(n => selected.mode !== 'carry' || n > 10).map(n => <button key={n} aria-pressed={n === limit}
            onClick={() => { setLimit(n); setSelected(mathCourse(selected.mode, n)) }}>{n}</button>)}
          <span>以内</span>
        </div>}
      </> : <div className="picker">
        {courses.filter(c => c.subject === subject).map(c => <button key={c.id} aria-pressed={selected.id === c.id}
          onClick={() => setSelected(c)}>{c.title}</button>)}
      </div>}
      <button className="begin" onClick={() => start(selected)}>开始练习</button>
    </div>
  </section>
}

export function Mixer({ initial, start }: { initial: Course, start: (course: Course) => void }) {
  const [parts, setParts] = useState<Lesson[]>('parts' in initial ? initial.parts : [])
  const [preferences, setPreferences] = useState(() => subjects.map(name =>
    parts.find(c => c.subject === name) ?? courses.find(c => c.subject === name)!))

  return <section className="page mixer">
    <div className="line">
      <h2>混合练习</h2>
      <button className="link" onClick={() => setParts(parts.length === subjects.length ? [] : preferences)}>
        {parts.length === subjects.length ? '清空选择' : '全选学科'}
      </button>
    </div>
    <p>至少选两科，每科两道题，轮流出题。</p>
    {preferences.map(course => {
      const name = course.subject
      const isChosen = parts.some(c => c.subject === name)
      const others = parts.filter(c => c.subject !== name)
      return <div key={name} className="mix-line">
        <label><input type="checkbox" checked={isChosen} onChange={() => setParts(isChosen ? others : [...parts, course])}/>{name}</label>
        <select aria-label={name + '练习内容'} value={course.id} onChange={e => {
          const next = lessonById(e.target.value)
          setPreferences(preferences.map(c => c.subject === name ? next : c))
          setParts([...others, next])
        }}>
          {courses.filter(c => c.subject === name).map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
      </div>
    })}
    <div className="actions">
      <button disabled={parts.length < 2} onClick={() => start(mixedCourse(parts))}>
        开始混合练习（{parts.length * 2} 题）
      </button>
    </div>
  </section>
}
