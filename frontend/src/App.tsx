import { useEffect, useMemo, useRef, useState } from 'react'
import { formatTime, isNewRecord, loadRecord } from './records'
import { Practice } from './subjects/math/Practice'
import { Typing } from './subjects/typing/Typing'
import { Quiz } from './learning/Quiz'
import { Clock, stages } from './learning/Widgets'
import { Home, Mixer } from './learning/Home'
import { Trail } from './learning/Voyage'
import { trail, stageStars } from './learning/trail'
import { Answers, Growth, History, Mistakes } from './learning/Journal'
import { Sync } from './learning/Sync'
import { startRound, courseById, type Round, type Course } from './learning/courses'
import { finish, grade, pending, progress, type Entry, type Report } from './learning/archive'
import { Updates } from './Desktop'
import { journal } from './learning/storage'

const pages = ['闯关', '单科', '混合', '打字', '错题本', '成长册', '学习记录', '同步'] as const
type Page = typeof pages[number]

function bestFor(course: Course, reports: Report[]) {
  const old = 'mode' in course && course.mode === 'mix'
    ? loadRecord('fantasy-island:math:add-subtract:' + course.limit + ':10:best-ms')
    : { best: null, warning: '' }
  let best = old.best
  for (const r of reports) {
    if (r.courseId === course.id && isNewRecord(best, r.elapsed, r.isReview, r.score)) best = r.elapsed
  }
  return { best, warning: old.warning }
}

export function App() {
  const [entries, setEntries] = useState<Entry[]>([])
  const reports = useMemo(() => entries.map(grade), [entries])
  const [isLoading, setLoading] = useState(true)
  const [warning, setWarning] = useState('')
  const [page, setPage] = useState<Page>('闯关')
  const [course, setCourse] = useState(() => courseById('mix30'))
  const [mix, setMix] = useState(() => courseById('multi:mix30,hanzi,words'))
  const [round, setRound] = useState<Round | null>(null)
  const [result, setResult] = useState<Report | null>(null)
  const [unsaved, setUnsaved] = useState<Entry | null>(null)
  const [isSaving, setSaving] = useState(false)
  const [isRecord, setRecord] = useState(false)
  const isLocked = useRef(false)
  const isSubmitted = useRef(false)
  const record = useMemo(() => bestFor(course, reports), [course, reports])
  const { stars, todayCount } = useMemo(() => progress(reports), [reports])
  const wrong = useMemo(() => [...pending(reports).values()].reduce((n, group) => n + group.size, 0), [reports])

  useEffect(() => {
    journal().then(data => setEntries(data.entries))
      .catch(() => setWarning('无法读取本机档案，请检查应用的存储权限。仍然可以练习。'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { window.scrollTo(0, 0) }, [page, round, result])

  async function persist(batch: Entry[]) {
    if (isLocked.current) throw new Error('正在保存。')
    isLocked.current = true
    setSaving(true)
    try {
      const data = await journal(batch)
      setEntries(data.entries)
      setWarning('')
      return data.added
    } finally {
      isLocked.current = false
      setSaving(false)
    }
  }

  function leave() {
    if (isLocked.current) return false
    if (unsaved && !window.confirm('这一轮还没保存，离开会丢失成绩。确定离开吗？')) return false
    setUnsaved(null)
    setResult(null)
    return true
  }

  function start(next: Course, review?: string[], stage?: number) {
    if (!leave()) return
    setCourse(next)
    if (page === '混合' && 'parts' in next) setMix(next)
    setRound(startRound(next, review, stage))
    isSubmitted.current = false
  }

  function enter(stage: number) {
    start(trail[stage].course, undefined, stage)
  }

  function go(target: Page) {
    if (round && !result && !window.confirm('还没交卷，离开会放弃本轮。确定返回吗？')) return
    if (!leave()) return
    setRound(null)
    setPage(target)
  }

  async function save(entry: Entry) {
    if (isLocked.current) return
    try {
      await persist([entry])
      setUnsaved(null)
    } catch {
      setUnsaved(entry)
    }
  }

  function submit(values: string[]) {
    if (!round || isSubmitted.current || isLocked.current) return
    isSubmitted.current = true
    const entry = finish(round, values)
    const report = grade(entry)
    setRecord(isNewRecord(record.best, entry.elapsed, entry.isReview, report.score))
    setResult(report)
    void save(entry)
  }

  if (isLoading) return <main>正在打开学习档案…</main>

  if (!round) return <main className="campus">
    <header className="mast">
      <h1><span aria-hidden="true">✦</span> 奇幻学园</h1>
      <div>今天 {todayCount} 轮　<span className="coin">★ {stars}</span></div>
      <Updates isSaving={isSaving} isTyping={page === '打字'} />
    </header>
    <nav aria-label="学园导航">{pages.map(name => <button key={name} onClick={() => go(name)}
      disabled={isSaving} aria-current={page === name ? 'page' : undefined}>
      {name}{name === '错题本' && wrong > 0 && <small>{wrong}</small>}
    </button>)}</nav>
    {warning && <p role="alert">{warning}</p>}
    {page === '闯关' && <Trail reports={reports} enter={enter} />}
    {page === '单科' && <Home initial={course} reports={reports} start={start} />}
    {page === '混合' && <Mixer initial={mix} start={start} />}
    {page === '打字' && <Typing />}
    {page === '错题本' && <Mistakes reports={reports} retry={start} />}
    {page === '成长册' && <Growth reports={reports} />}
    {page === '学习记录' && <History reports={reports} retry={start} />}
    {page === '同步' && <Sync entries={entries} persist={persist} />}
  </main>

  const stage = round.stage
  const isPassed = !!result && stageStars(result.score) > 0
  const promotion = result && !unsaved && !isSaving
    ? stages.find(([target]) => target > stars - result.stars && target <= stars)
    : undefined
  return <main className="practice">
    <header>
      <img className="bunny" src="./bunny.png" alt="" />
      <div className="title">
        <button className="link" disabled={isSaving} onClick={() => go(page)}>‹ 返回{page}</button>
        <h1>{stage === undefined ? course.title : trail[stage].name}</h1>
      </div>
      <div className="metric"><div>本轮用时<Clock start={round.start} elapsed={result?.elapsed}/></div></div>
      <div className="metric best"><div>历史最佳<strong>{record.best === null ? '––:––' : formatTime(record.best)}</strong></div></div>
    </header>
    {result ? <section className="paper result" aria-live="polite">
      {stage !== undefined && <>
        <div className="medals" aria-label={stageStars(result.score) + ' 星'}>{[1, 2, 3].map(n =>
          <span key={n}>{n <= stageStars(result.score) ? '★' : '☆'}</span>)}</div>
        <h3>{isPassed ? (stage === trail.length - 1 ? '到达星光岛，整条航线走完啦！' : '过关啦！下一站是' + trail[stage + 1].name) : '再练一轮，60 分就能过关。'}</h3>
      </>}
      <h2>{result.score} 分</h2>
      <p>答对 {result.correct} / {result.items.length} 题　用时 {formatTime(result.elapsed)}</p>
      {isSaving ? <p>正在保存…</p> : unsaved ?
        <p role="alert">没保存成功，请检查本机空间。<button className="link" onClick={() => save(unsaved)}>重试保存</button></p> :
        <p className="reward">{isRecord && '刷新最佳用时！'}{result.score === 100 && !isRecord && '全部答对啦！'}★ +{result.stars}</p>}
      {promotion && <p className="promotion">{promotion[2]} 小兔升级啦！现在是{promotion[1]}。</p>}
      {result.mistakes.length > 0 ? <Answers items={result.mistakes} /> : <img src="./bunny.png" alt="" />}
      <div className="actions">
        {result.mistakes.length > 0 && <button disabled={isSaving}
          onClick={() => start(course, result.mistakes.map(item => item.key))}>再练错题</button>}
        {stage !== undefined && isPassed && stage + 1 < trail.length &&
          <button disabled={isSaving} onClick={() => enter(stage + 1)}>前往下一关</button>}
        <button disabled={isSaving} className={result.mistakes.length || (stage !== undefined && isPassed) ? 'secondary' : ''}
          onClick={() => start(course, undefined, stage)}>{stage === undefined ? '继续答题' : '再闯一次'}</button>
        <button className="link" disabled={isSaving} onClick={() => go('成长册')}>看成长册</button>
      </div>
    </section> : 'mode' in course ?
      <Practice keys={round.keys} mode={course.mode} limit={course.limit} isReview={round.isReview} onFinish={submit} /> :
      <Quiz round={round} onFinish={submit} />}
    {(warning || record.warning) && <p role="alert">{warning || record.warning}</p>}
  </main>
}
