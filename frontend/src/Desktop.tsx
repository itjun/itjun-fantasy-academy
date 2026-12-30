import { System, Window } from '@wailsio/runtime'
import './desktop.css'

export { default as Updates } from './Updates'

export function WindowBar() {
  return <div className="window-bar">
    {(System.IsWindows() || System.IsLinux()) && <>
      <button aria-label="最小化" title="最小化" onClick={() => Window.Minimise()}>−</button>
      <button aria-label="最大化或还原" title="最大化或还原" onClick={() => Window.ToggleMaximise()}>□</button>
      <button aria-label="关闭窗口" title="关闭窗口" onClick={() => Window.Close()}>×</button>
    </>}
  </div>
}
