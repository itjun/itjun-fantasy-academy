import { useEffect, useRef, useState } from 'react'
import { Browser, Call, Events } from '@wailsio/runtime'
import { Settings } from './Settings'

type State = {
  enabled: boolean, disabledReason: string, current: string, latest: string
  status: 'idle' | 'checking' | 'downloading' | 'installing' | 'error'
  hasUpdate: boolean, mandatory: boolean, prompt: boolean, autoCheck: boolean
  notes: string, previousNotes?: { version: string, notes: string }[]
  downloaded: number, total: number, size: number, error: string, lastChecked: string
}

const releasePage = 'https://github.com/itjun/itjun-fantasy-academy/releases/latest'
const call = (method: string, ...args: unknown[]) => Call.ByName('main.AppUpdate.' + method, ...args)
const size = (bytes: number) => (bytes / 1048576).toFixed(1) + ' MB'

// 练习模块只显示强制更新和安装进度，可选提醒留到学园首页。
export default function Updates({ isSaving, isPracticing }: { isSaving: boolean, isPracticing?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const lock = useRef(false)
  const [isPending, setPending] = useState(false)
  const [state, setState] = useState<State>()
  const [error, setError] = useState('')
  const isDownloading = state?.status === 'downloading'
  const isInstalling = state?.status === 'installing'
  const isChecking = state?.status === 'checking'
  const isBusy = isPending || isChecking || isDownloading || isInstalling
  const isBlocked = state?.mandatory || isDownloading || isInstalling

  useEffect(() => {
    let isActive = true
    const off = Events.On('update-state', event => setState(event.data as State))
    async function refresh(isFocus: boolean) {
      try {
        if (isFocus) await call('PokeUpdateCheck')
        const current = await call('GetUpdateState')
        if (isActive) setState(current)
      } catch (err) {
        if (isActive) setError(String(err))
      }
    }
    const focus = () => void refresh(true)
    window.addEventListener('focus', focus)
    void refresh(false)
    return () => {
      isActive = false
      off()
      window.removeEventListener('focus', focus)
    }
  }, [])

  useEffect(() => {
    if (!isSaving && (isBlocked || (state?.prompt && !isPracticing))) dialog.current?.showModal()
  }, [state?.prompt, isSaving, isBlocked, isPracticing])

  async function run(method: string, ...args: unknown[]) {
    if (lock.current || isSaving) return
    lock.current = true
    setPending(true)
    setError('')
    try {
      if (method === 'ReleasePage') await Browser.OpenURL(releasePage)
      else {
        await call(method, ...args)
        const current: State = await call('GetUpdateState')
        setState(current)
        if ((method === 'SkipVersion' || method === 'RemindLater') && !current.mandatory) dialog.current?.close()
      }
    } catch (err) {
      setError(String(err))
    } finally {
      lock.current = false
      setPending(false)
    }
  }

  function open() {
    dialog.current?.showModal()
    if (state?.enabled && !isBusy && !state.hasUpdate) void run('CheckUpdate')
  }

  return <>
    {!isPracticing && <Settings isSaving={isSaving} version={state?.current} hasUpdate={state?.hasUpdate}
      isLoading={!state && !error} checkUpdate={open} />}
    <dialog className="updates" ref={dialog} aria-labelledby="update-title"
      onCancel={event => { if (isBlocked || isPending) event.preventDefault() }}>
      <div className="update-title">
        <h2 id="update-title">{state?.mandatory ? '请先更新奇幻学园' : '奇幻学园更新'}</h2>
        {!isBlocked && <button className="link" disabled={isPending} onClick={() => dialog.current?.close()}>关闭</button>}
      </div>
      {state && <>
        <p>当前版本 {state.current}</p>
        {!state.enabled ? <p>{state.disabledReason}</p> : <>
          {isChecking ? <p role="status">正在检查更新…</p> : state.hasUpdate ? <>
            <h3>新版本 {state.latest} {state.size > 0 && '(' + size(state.size) + ')'}</h3>
            <p>{state.size ? '安装完成后会自动重启，学习记录会保留。' : '没有适用于当前系统的安装包，请查看发布页。'}</p>
            {state.notes && <pre>{state.notes}</pre>}
            {state.previousNotes?.map(item => <details key={item.version}>
              <summary>{item.version}</summary><pre>{item.notes || '此版本没有更新说明。'}</pre>
            </details>)}
            {isDownloading && <p role="status">
              正在下载 {size(state.downloaded)} / {size(state.total)}
              <progress max={state.total} value={state.downloaded} />
            </p>}
            {isInstalling && <p role="status">正在安装，请稍候…</p>}
          </> : state.lastChecked && !state.error && <p role="status">已是最新版本。</p>}
          {!state.mandatory && <label>
            <input type="checkbox" checked={state.autoCheck} disabled={isBusy}
              onChange={e => run('SetAutoCheck', e.target.checked)} /> 自动提醒可选更新
          </label>}
        </>}
      </>}
      {(error || state?.error) && <p role="alert">{error || state?.error}</p>}
      <div className="actions">
        {isDownloading ? <button disabled={isPending} onClick={() => run('CancelUpdate')}>取消下载</button> :
          !isInstalling && <>
            {state?.hasUpdate && state.size > 0 && <button disabled={isBusy} onClick={() => run('StartUpdate')}>安装并重启</button>}
            {state?.hasUpdate && !state.mandatory && <>
              <button className="secondary" disabled={isBusy} onClick={() => run('RemindLater', state.latest)}>明天提醒</button>
              <button className="link" disabled={isBusy} onClick={() => run('SkipVersion', state.latest)}>跳过此版</button>
            </>}
            {state?.enabled && <button className="link" disabled={isBusy} onClick={() => run('CheckUpdate')}>重新检查</button>}
            <button className="link" disabled={isPending} onClick={() => run('ReleasePage')}>前往发布页</button>
          </>}
      </div>
    </dialog>
  </>
}
