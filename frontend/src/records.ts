export function formatTime(ms: number) {
  const seconds = Math.floor(ms / 1000)
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':')
}

export function loadRecord(key: string) {
  try {
    const saved = localStorage.getItem(key)
    if (saved === null) return { best: null, warning: '' }
    const value = Number(saved)
    if (Number.isFinite(value) && value > 0) return { best: value, warning: '' }
    return { best: null, warning: '最佳用时记录有误，仍然可以练习。' }
  } catch {
    return { best: null, warning: '无法读取最佳用时，仍然可以练习。' }
  }
}

export function isNewRecord(best: number | null, elapsed: number, isReview: boolean, score: number) {
  return !isReview && score === 100 && (best === null || elapsed < best)
}
