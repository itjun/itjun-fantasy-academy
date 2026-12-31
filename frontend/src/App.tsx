import { Picture } from './art/Picture'
import { Seaside } from './art/Seaside'
import { useEffect, useMemo, useRef, useState } from 'react'
import { formatTime, isNewRecord, loadRecord } from './records'
import { Practice } from './subjects/math/Practice'
import { Pinyin } from './subjects/pinyin/Pinyin'
import { Typing } from './subjects/typing/Typing'
import { Quiz } from './learning/Quiz'
import { BookMarked, Sprout, History as HistoryIcon, RefreshCw } from 'lucide-react'
import { StudyBar } from './learning/Study'
import { stages } from './learning/Widgets'
import { Home, Mixer } from './learning/Home'
import { Stars, Trail } from './learning/Voyage'
import { trail, stageStars } from './learning/trail'
import { Answers, Growth, History, Mistakes } from './learning/Journal'
import { Sync } from './learning/Sync'
import { startRound, courseById, type Round, type Course } from './learning/courses'
import { finish, grade, pending, progress, type Entry, type Report } from './learning/archive'
import { Updates } from './Desktop'
import { journal } from './learning/storage'

const activities = { 闯关: 'flag', 单科: 'book', 混合: 'books', 拼音: 'mic', 打字: 'keyboard' } as const
const tools = { 错题本: BookMarked, 成长册: Sprout, 学习记录: HistoryIcon, 同步: RefreshCw }
type Page = '学园' | keyof typeof activities | keyof typeof tools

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
  const [page, setPage] = useState<Page>('学园')
  const [course, setCourse] = useState(() => courseById('mix30'))
  const [mix, setMix] = useState(() => courseById('multi:mix30,hanzi,words'))
  const [round, setRound] = useState<Round | null>(null)
  const [result, setResult] = useState<Report | null>(null)
  const [unsaved, setUnsaved] = useState<Entry | null>(null)
  const [pendingLeave, setPendingLeave] = useState<(() => void) | null>(null)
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

  function leave(next: () => void) {
    if (isLocked.current) return
    function proceed() {
      setPendingLeave(null)
      setUnsaved(null)
      setResult(null)
      next()
    }
    if (unsaved || (round && !result)) {
      setPendingLeave(() => proceed)
      return
    }
    proceed()
  }

  function start(next: Course, review?: string[], stage?: number) {
    leave(() => {
      setCourse(next)
      if (page === '混合' && 'parts' in next) setMix(next)
      setRound(startRound(next, review, stage))
      isSubmitted.current = false
    })
  }

  function enter(stage: number) {
    start(trail[stage].course, undefined, stage)
  }

  function go(target: Page) {
    leave(() => {
      setRound(null)
      setPage(target)
    })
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

  if (page === '学园') return <main className="campus">
    <Seaside/>
    <header className="mast">
      <h1><Picture name="star"/> 奇幻学园</h1>
      <div className="tally">今天 {todayCount} 轮　<span className="coin"><Picture name="star"/> {stars} 星</span></div>
      <Updates isSaving={isSaving} />
    </header>
    <section className="lobby">
      <img src="./bunny.webp" alt=""/>
      <h2>今天学什么？</h2>
      <nav aria-label="学园导航">{Object.entries(activities).map(([name, icon]) =>
        <button key={name} onClick={() => go(name as Page)}><Picture name={icon}/>{name}</button>)}</nav>
      <nav aria-label="学习档案">{Object.entries(tools).map(([name, Icon]) =>
        <button className="link" key={name} onClick={() => go(name as Page)}><Icon/>{name}
          {name === '错题本' && wrong > 0 && <small>{wrong}</small>}
        </button>)}</nav>
    </section>
    {warning && <p role="alert">{warning}</p>}
  </main>

  const home = () => go('学园')
  if (!round && page === '闯关') return <main className="voyage">
    <Updates isSaving={isSaving} isPracticing/>
    <Trail reports={reports} enter={enter} back={home}/>
    {warning && <p role="alert">{warning}</p>}
  </main>

  if (!round) return <main className="study">
    <Updates isSaving={isSaving} isPracticing/>
    {page === '拼音' ? <Pinyin back={home}/> : page === '打字' ? <Typing back={home}/> : <>
      <StudyBar back={home} title={page} isSaving={isSaving}/>
      <div className="module">
        {page === '单科' && <Home initial={course} reports={reports} start={start} />}
        {page === '混合' && <Mixer initial={mix} start={start} />}
        {page === '错题本' && <Mistakes reports={reports} retry={start} />}
        {page === '成长册' && <Growth reports={reports} />}
        {page === '学习记录' && <History reports={reports} retry={start} />}
        {page === '同步' && <Sync entries={entries} persist={persist} />}
        {warning && <p role="alert">{warning}</p>}
      </div>
    </>}
  </main>

  const stage = round.stage
  const isPassed = !!result && stageStars(result.score) > 0
  const promotion = result && !unsaved && !isSaving
    ? stages.find(([target]) => target > stars - result.stars && target <= stars)
    : undefined
  return <main className="study">
    <StudyBar back={() => go(page)} label={page} isSaving={isSaving}
      title={stage === undefined ? course.title : trail[stage].name}/>
    {pendingLeave && <dialog className="updates" ref={dialog => dialog?.showModal()}
      aria-labelledby="leave-title" aria-describedby="leave-message" onClose={() => setPendingLeave(null)}>
      <h2 id="leave-title">{unsaved ? '成绩还没保存，确定离开吗？' : '确定返回' + page + '吗？'}</h2>
      <p id="leave-message">{unsaved ? '离开后会丢失这一轮的成绩。' : '还没交卷，返回后不会保留这一轮的答案。'}</p>
      <form method="dialog" className="actions">
        <button>{unsaved ? '留在这里' : '继续答题'}</button>
        <button type="button" className="secondary" onClick={pendingLeave}>{unsaved ? '确认离开' : '确认返回'}</button>
      </form>
    </dialog>}
    {result ? <section className="result" aria-live="polite">
      {stage !== undefined && <>
        <div className="medals">
          {isPassed && <span className="landmark"><Picture name={trail[stage].icon}/></span>}
          <Stars count={stageStars(result.score)}/>
        </div>
        <h3>{isPassed ? (stage === trail.length - 1 ? '到达奇迹岛，整条航线走完啦！' : '过关啦！下一站是' + trail[stage + 1].name) : '再练一轮，60 分就能过关。'}</h3>
      </>}
      <h2>{result.score} 分</h2>
      <p>答对 {result.correct} / {result.items.length} 题　用时 {formatTime(result.elapsed)}</p>
      {record.best !== null && <p className="best-time">历史最佳 {formatTime(record.best)}</p>}
      {isSaving ? <p>正在保存…</p> : unsaved ?
        <p role="alert">没保存成功，请检查本机空间。<button className="link" onClick={() => save(unsaved)}>重试保存</button></p> :
        <p className="reward">{isRecord && '刷新最佳用时！'}{result.score === 100 && !isRecord && '全部答对啦！'} <Picture name="star"/> +{result.stars} 星</p>}
      {promotion && <p className="promotion"><Picture name={promotion[2]}/> 小兔升级啦！现在是{promotion[1]}。</p>}
      {result.mistakes.length > 0 ? <Answers items={result.mistakes} /> : stage === undefined && <img src="./bunny.webp" alt="" />}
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
