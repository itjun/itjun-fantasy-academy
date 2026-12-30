import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const plugins = [react()]
  if (mode !== 'pages') return { plugins }

  // 网页版部署在项目子目录，不加载依赖 Wails 的窗口控件和更新服务。
  return {
    plugins,
    base: './',
    build: { outDir: 'dist-pages' },
    resolve: { alias: { './Desktop': '/src/WebDownload.tsx' } },
  }
})
