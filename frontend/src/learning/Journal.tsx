import { Picture } from '../art/Picture'
import { useState } from 'react'
import { formatTime } from '../records'
import { dayKey, pending, progress, type Report } from './archive'
import { subjects, type Course } from './courses'
import { legSize, trail, trailProgress } from './trail'
import { Bunny, stages } from './Widgets'

export function Answers({ items }: { items: Report['details'] }) {
  return <ol className="answer-list">{items.map(item => <li key={item.key}>
    <div>{item.prompt}</div>
    <div>{!item.isRight && <del>{item.value}</del>} <b>{item.answer}</b></div>
    {item.note && <small>{item.note}</small>}
  </li>)}</ol>
}

type JournalProps = { reports: Report[], retry: (course: Course, keys: string[]) => void }

export function Mistakes({ reports, retry }: JournalProps) {
  const groups = [...pending(reports)]
  return <section className="page">
    <h2>错题本</h2>
    {!groups.length && <div className="empty"><img src="./bunny.webp" alt="" /><p>暂时没有需要重练的题。</p></div>}
    {groups.map(([course, items]) => {
      const batch = [...items.values()].slice(0, 'mode' in course ? 10 : 5)
      return <div key={course.id} className="group">
        <div className="line">
          <h3>{course.subject}　{course.title}（{items.size} 题）</h3>
          <button onClick={() => retry(course, batch.map(item => item.key))}>重练 {batch.length} 题</button>
        </div>
        <details>
          <summary>查看错题和答案</summary>
          <Answers items={batch} />
          {items.size > batch.length && <p>先练这一组，答对后再看下一组。</p>}
        </details>
      </div>
    })}
  </section>
}

function Week({ reports, filter }: { reports: Report[], filter: string }) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - 6 + i)
    const today = reports.filter(r => dayKey(new Date(r.at)) === dayKey(date))
    return {
      label: i === 6 ? '今天' : (date.getMonth() + 1) + '/' + date.getDate(),
      count: today.reduce((total, r) => total + r.details.filter(d => filter === '全部学科' || d.lesson.subject === filter).length, 0),
    }
  })
  const largest = Math.max(1, ...days.map(d => d.count))
  return <div className="week">
    {days.map(day => <div key={day.label}>
      <span>{day.count}</span>
      <div style={{ height: day.count / largest * 68 + 'px' }} />
      <small>{day.label}</small>
    </div>)}
  </div>
}

export function History({ reports, retry }: JournalProps) {
  const [filter, setFilter] = useState('全部学科')
  const [count, setCount] = useState(10)
  const list = reports.filter(r => filter === '全部学科' || r.details.some(d => d.lesson.subject === filter)).reverse()
  const details = list.flatMap(r => r.details.filter(d => filter === '全部学科' || d.lesson.subject === filter))
  const total = details.length
  const correct = details.filter(item => item.isRight).length
  const elapsed = list.reduce((n, r) => n + r.elapsed, 0)
  const focus = [...pending(reports)]
    .filter(([course]) => filter === '全部学科' || course.subject === filter)
    .sort((a, b) => b[1].size - a[1].size)[0]
  return <section className="page">
    <div className="line">
      <h2>学习记录</h2>
      <select aria-label="按学科筛选" value={filter} onChange={e => { setFilter(e.target.value); setCount(10) }}>
        {['全部学科', ...subjects].map(name => <option key={name}>{name}</option>)}
      </select>
    </div>
    <p className="totals">共 {list.length} 轮　答对 {correct} / {total} 题　正确率 {total ? Math.round(100 * correct / total) + '%' : '—'}　用时 {formatTime(elapsed)}</p>
    {focus && <button className="link" onClick={() => retry(focus[0],
      [...focus[1].keys()].slice(0, 'mode' in focus[0] ? 10 : 5))}>
      先复习{focus[0].title}（待练 {focus[1].size} 题）
    </button>}
    <h3>近七天练习题数</h3>
    <Week reports={list} filter={filter} />
    {filter !== '全部学科' && list.some(r => 'parts' in r.course) && <small>混合练习只统计本科题数，时间和下方成绩按整轮显示。</small>}
    {!list.length && <p>还没有记录，完成一轮练习就能在这里看到。</p>}
    {list.slice(0, count).map(r => <details className="history" key={r.id}>
      <summary>
        <span>{r.stage !== undefined && trail[r.stage].name + '　'}{r.course.title}{r.isReview && '（重练）'}</span>
        <b>{r.score} 分</b>
        <small>{new Date(r.at).toLocaleString('zh-CN', { hour12: false })}　用时 {formatTime(r.elapsed)}　+{r.stars} 星</small>
      </summary>
      <Answers items={r.details} />
      {r.mistakes.length > 0 && <button onClick={() => retry(r.course, r.mistakes.map(item => item.key))}>再练错题</button>}
    </details>)}
    {list.length > count && <button className="link" onClick={() => setCount(count + 10)}>再看 10 轮</button>}
  </section>
}

export function Growth({ reports }: { reports: Report[] }) {
  const { stars, days, streak, todayCount } = progress(reports)
  const journey = trailProgress(reports)
  const achievements = [
    ['sprout', '第一次交卷', reports.length > 0],
    ['trophy', '常规练习满分', reports.some(r => !r.isReview && r.score === 100)],
    ['rainbow', '一轮错题全对', reports.some(r => r.isReview && r.score === 100)],
    ['books', '六科都练过', new Set(reports.flatMap(r => r.details.map(d => d.lesson.subject))).size === subjects.length],
    ['sun', '学习满七天', days >= 7],
    ['hundred', '累计答对百题', reports.reduce((n, r) => n + r.correct, 0) >= 100],
    ['boat', '走完第一航段', journey.unlocked >= legSize],
    ['star', '第一航段全三星', journey.scores.slice(0, legSize).every(score => score === 100)],
    ['globe', '走完奇幻航线', journey.unlocked === trail.length],
    ['gem', '每关都是三星', journey.total === trail.length * 3],
  ] as const
  return <section className="page growth">
    <div>
      <h2>小兔成长册</h2>
      <Bunny stars={stars} />
      <h3>共收集 {stars} 颗星</h3>
      <p>每答对一题收集 1 颗星，常规练习满分再送 2 颗。</p>
      <ol>{stages.map(([n, name, icon]) => <li key={n}><Picture name={icon}/> {name}　{n} 星 {stars >= n && '✓'}</li>)}</ol>
    </div>
    <div>
      <h2>今天完成 {todayCount} 轮</h2>
      <p>累计学习 {days} 天，连续学习 {streak} 天</p>
      <h3>我的贴纸</h3>
      <ul>{achievements.map(([icon, name, isEarned]) =>
        <li key={name} className={isEarned ? 'earned' : ''}>
          <Picture name={icon}/>{name}<small>{isEarned ? '已获得' : '未获得'}</small>
        </li>)}</ul>
    </div>
  </section>
}
