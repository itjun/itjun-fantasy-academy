import { useRef, useState } from 'react'
import { combine, decode, encode, maxBytes, type Entry } from './archive'

type Props = { entries: Entry[], persist: (batch: Entry[]) => Promise<number> }

export function Sync({ entries, persist }: Props) {
  const [selection, setSelection] = useState<Entry[]>([])
  const [message, setMessage] = useState('')
  const [isBusy, setBusy] = useState(false)
  const lock = useRef(false)
  const [text, setText] = useState('')
  const [page, setPage] = useState(0)
  const pages = Math.max(1, Math.ceil(entries.length / 5000))
  const batch = entries.slice(page * 5000, (page + 1) * 5000)

  function download() {
    const data = new Blob([encode(batch)], { type: 'application/json' })
    const url = URL.createObjectURL(data)
    const link = document.createElement('a')
    link.download = 'fantasy-academy-' + Date.now() + '-' + (page + 1) + '.json'
    link.href = url
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1500)
  }

  async function process(input?: File | string) {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setMessage('')
    try {
      if (input !== undefined) {
        setSelection([])
        if (typeof input !== 'string' && input.size > maxBytes) throw new Error('文件超过 16 MB。')
        const data = decode(typeof input === 'string' ? input : await input.text())
        const count = combine(entries, data).length - entries.length
        if (count) setSelection(data)
        setMessage(count ? '找到 ' + count + ' 条新记录，确认后合并。' : '没有新记录。')
      } else if (selection.length) {
        const added = await persist(selection)
        setMessage('已合并 ' + added + ' 条新记录。')
        setSelection([])
        setText('')
      }
    } catch (error) {
      if (input === undefined) setMessage('合并失败，本机记录没有改变。请检查存储空间后重试。')
      else setMessage(error instanceof Error && !(error instanceof SyntaxError) ? error.message : '文件读不出来，请检查档案是否完整。')
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  return <section className="paper page sync">
    <h2>同步学习档案</h2>
    <p>在这台设备导出，把文件传到另一台设备，再在那里导入。两边都有新记录时，合并后再传回来一次。</p>
    <h3>本机共 {entries.length} 轮</h3>
    {pages > 1 && <select aria-label="导出分卷" value={page} onChange={e => setPage(Number(e.target.value))}>
      {Array.from({ length: pages }, (_, i) => <option value={i} key={i}>第 {i + 1} 份，共 {pages} 份</option>)}
    </select>}
    <button onClick={download} disabled={!entries.length || isBusy}>导出档案</button>
    <h3>从其他设备导入</h3>
    <input type="file" accept=".json,application/json" aria-label="选择学习档案" disabled={isBusy}
      onChange={e => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (file) void process(file)
      }}/>
    <details>
      <summary>无法传文件？复制或粘贴档案</summary>
      <button className="link" disabled={!entries.length || isBusy} onClick={() => {
        setText(encode(batch)); setMessage('请复制文本框里的整段内容。'); setSelection([])
      }}>显示本机档案</button>
      <textarea value={text} aria-label="档案文本" disabled={isBusy} onFocus={e => e.target.select()}
        onChange={e => { setText(e.target.value); setSelection([]); setMessage('') }} />
      <button className="secondary" disabled={isBusy || !text} onClick={() => process(text)}>检查档案</button>
    </details>
    <p role="status">{isBusy ? '正在处理…' : message}</p>
    {selection.length > 0 && <button disabled={isBusy} onClick={() => process()}>确认合并</button>}
    <p>档案含答题内容和时间，请只传给家人。只新增练习记录，重复导入不会多算星星。清除应用数据前记得导出。</p>
  </section>
}
