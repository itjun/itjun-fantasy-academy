import { useEffect, useRef, useState } from 'react'
import { Application, Call, System, Window } from '@wailsio/runtime'
import { ChevronRight, Info, Copy, Maximize, Minimize, Power, RefreshCw, RotateCw, Settings as Gear, Square, X } from 'lucide-react'

type View = '设置' | '关于应用' | '重启应用' | '关闭应用'
type Props = {
  isSaving: boolean
  isLoading: boolean
  version?: string
  hasUpdate?: boolean
  checkUpdate: () => void
}

export function Settings({ isSaving, isLoading, version, hasUpdate, checkUpdate }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const lock = useRef(false)
  const [isOpen, setOpen] = useState(false)
  const [view, setView] = useState<View>('设置')
  const [isPending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [mode, setMode] = useState<{ isFullscreen: boolean, isMaximised: boolean }>()

  useEffect(() => {
    if (view === '设置') return
    dialog.current?.querySelector<HTMLButtonElement>('.settings-back')?.focus()
  }, [view])

  useEffect(() => {
    if (!isOpen) return
    let request = 0
    async function refresh() {
      const id = ++request
      try {
        const [isFullscreen, isMaximised] = await Promise.all([Window.IsFullscreen(), Window.IsMaximised()])
        if (id === request) setMode({ isFullscreen, isMaximised })
      } catch (err) {
        if (id === request) setError('无法读取窗口状态：' + String(err))
      }
    }
    void refresh()
    window.addEventListener('resize', refresh)
    return () => {
      request++
      window.removeEventListener('resize', refresh)
    }
  }, [isOpen])

  function open() {
    setView('设置')
    setError('')
    setMode(undefined)
    dialog.current?.showModal()
    setOpen(true)
  }

  async function run(action: () => Promise<unknown>) {
    if (lock.current || isSaving) return
    lock.current = true
    setPending(true)
    setError('')
    try {
      await action()
      if (view === '重启应用' || view === '关闭应用') return
      dialog.current?.close()
    } catch (err) {
      setError('操作失败：' + String(err))
    }
    lock.current = false
    setPending(false)
  }

  return <>
    <button className="link settings-trigger" aria-haspopup="dialog" disabled={isSaving} onClick={open}>
      <Gear size={19} />设置{hasUpdate && <span aria-label="有新版本" />}
    </button>
    <dialog className="updates settings" ref={dialog} aria-labelledby="settings-title" onClose={() => setOpen(false)}
      onCancel={event => { if (lock.current) event.preventDefault() }}>
      <div className="update-title">
        <h2 id="settings-title">{view}</h2>
        <button className="link" aria-label="关闭设置" disabled={isPending} onClick={() => dialog.current?.close()}><X /></button>
      </div>
      {view === '设置' ? <div className="settings-list">
        <button disabled={isPending || !mode} onClick={() => run(() => Window.ToggleFullscreen())}>
          {mode?.isFullscreen ? <><Minimize />退出全屏</> : <><Maximize />全屏</>}<small>F11</small>
        </button>
        <button disabled={isPending || !mode || mode.isFullscreen} onClick={() => run(() => Window.ToggleMaximise())}>
          {mode?.isMaximised && !mode.isFullscreen ? <><Copy />还原窗口</> : <><Square />最大化</>}
          {mode?.isFullscreen && <small>请先退出全屏</small>}
        </button>
        <hr />
        <button disabled={isPending || isLoading} onClick={() => { dialog.current?.close(); checkUpdate() }}>
          <RefreshCw />检查更新{hasUpdate && <small>发现新版</small>}<ChevronRight />
        </button>
        <button disabled={isPending} onClick={() => setView('关于应用')}>
          <Info />关于应用<small>{version}</small><ChevronRight />
        </button>
        <hr />
        <button disabled={isPending} onClick={() => setView('重启应用')}><RotateCw />重启应用</button>
        <button disabled={isPending} onClick={() => setView('关闭应用')}><Power />关闭应用</button>
      </div> : <>
        {view === '关于应用' ? <div className="about">
          <img src="./bunny.webp" alt="" />
          <h3>奇幻学园</h3>
          <p>{version || '版本信息暂不可用'}　{System.IsMac() ? 'macOS' : System.IsWindows() ? 'Windows' : 'Linux'}</p>
          <p>离线也能练习，学习档案保存在这台设备上。</p>
        </div> : <p>确定要{view === '重启应用' ? '重启' : '关闭'}奇幻学园吗？</p>}
        <div className="actions">
          <button className="secondary settings-back" disabled={isPending} onClick={() => { setView('设置'); setError('') }}>
            {view === '关于应用' ? '返回设置' : '取消'}
          </button>
          {view !== '关于应用' && <button disabled={isPending} onClick={() => run(
            view === '重启应用' ? () => Call.ByName('main.AppUpdate.RestartApp') : Application.Quit
          )}>{isPending ? '请稍候…' : view}</button>}
        </div>
      </>}
      {error && <p role="alert">{error}</p>}
    </dialog>
  </>
}
