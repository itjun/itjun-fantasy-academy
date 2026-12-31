import { createRoot } from 'react-dom/client'
import { App } from './App'
import { WindowBar } from './Desktop'
import './style.css'
import './academy.css'
import './voyage.css'
import './updates.css'
import './study.css'

createRoot(document.getElementById('root')!).render(<><WindowBar /><App /></>)
