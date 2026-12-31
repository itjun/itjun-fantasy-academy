export function WindowBar() {
  return null
}

export function Updates({ isPracticing }: { isPracticing?: boolean }) {
  if (isPracticing) return null
  return <div className="web-links">
    <a href="https://itjun.github.io/#project-fantasy-academy">个人项目首页</a>
    <a href="https://github.com/itjun/itjun-fantasy-academy/releases/latest"
      target="_blank" rel="noopener noreferrer">下载桌面版</a>
  </div>
}
