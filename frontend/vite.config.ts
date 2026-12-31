import { execFileSync } from 'node:child_process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

function prepareSpeech(directory: string) {
  const python = process.platform === 'win32' ? 'python' : 'python3'
  execFileSync(python, ['prepare_speech.py', directory], { stdio: 'inherit' })
}

export default defineConfig(({ mode }) => {
  const plugins = [react()]
  if (mode !== 'pages') return {
    plugins: [...plugins, {
      name: 'offline-speech',
      configureServer() { prepareSpeech('.') },
      writeBundle(options) { prepareSpeech(options.dir!) },
    }],
  }

  // 网页版部署在项目子目录，不加载依赖 Wails 的窗口控件和更新服务。
  return {
    plugins,
    base: './',
    build: { outDir: 'dist-pages' },
    resolve: { alias: { './Desktop': '/src/WebDownload.tsx' } },
  }
})
