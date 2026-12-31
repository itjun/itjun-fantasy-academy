import { Picture } from '../art/Picture'
import { useRef, type ReactNode } from 'react'
import { ChevronLeft, SlidersHorizontal, X } from 'lucide-react'

type BarProps = {
  back: () => void
  label?: string
  title: string
  isSaving?: boolean
  children?: ReactNode
}

export function StudyBar({ back, label = '学园', title, isSaving, children }: BarProps) {
  return <header className="study-bar">
    <button className="link" onClick={back} disabled={isSaving}><ChevronLeft/>返回{label}</button>
    <h1>{title}</h1>
    {children}
  </header>
}

type OptionsProps = {
  children: ReactNode
  onOpen: () => void
  onClose: () => void
  isDisabled?: boolean
}

export function StudyOptions({ children, onOpen, onClose, isDisabled }: OptionsProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  return <>
    <button className="link" aria-haspopup="dialog" disabled={isDisabled} onClick={() => {
      onOpen()
      dialog.current?.showModal()
    }}><SlidersHorizontal/>练习选项</button>
    <dialog className="updates study-options" ref={dialog} aria-labelledby="options-title" onClose={onClose}>
      <div className="update-title">
        <h2 id="options-title">练习选项</h2>
        <button className="link" aria-label="关闭练习选项" onClick={() => dialog.current?.close()}><X/></button>
      </div>
      {children}
      <form method="dialog"><button>继续练习</button></form>
    </dialog>
  </>
}

export function Step({ current, total }: { current: number, total: number }) {
  return <div className="step">
    <div className="passage">
      <progress aria-label="本组进度" max={total} value={current}/>
      <span style={{ left: current / total * 100 + '%' }}><Picture name="boat"/></span>
    </div>
    <span>{current} / {total}</span>
  </div>
}
