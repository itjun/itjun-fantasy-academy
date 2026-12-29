import { courseById } from './courses.ts'
import type { Report } from './archive.ts'

// 关卡编号会写入学习档案，新增岛屿接在末尾。
export const trail = [
  { name: '贝壳湾', icon: '🐚', course: 'mix10', x: 11, y: 72 },
  { name: '花语坡', icon: '🌷', course: 'hanzi', x: 31, y: 77 },
  { name: '鹦鹉林', icon: '🦜', course: 'words', x: 50, y: 64 },
  { name: '彩虹桥', icon: '🌈', course: 'multi:mix20,poem,meaning', x: 68, y: 78 },
  { name: '风帆港', icon: '⛵', course: 'atlas', x: 88, y: 66 },
  { name: '时光塔', icon: '🏰', course: 'timeline', x: 87, y: 25 },
  { name: '蝴蝶谷', icon: '🦋', course: 'nature', x: 68, y: 31 },
  { name: '水晶洞', icon: '💎', course: 'carry30', x: 50, y: 17 },
  { name: '观星台', icon: '🔭', course: 'multi:landmarks,people,space', x: 31, y: 30 },
  { name: '星光岛', icon: '🌟', course: 'multi:all100,poem,words,atlas,people,nature', x: 11, y: 21 },
].map(stage => ({ ...stage, course: courseById(stage.course) }))

export function stageStars(score: number) {
  if (score === 100) return 3
  if (score >= 80) return 2
  if (score >= 60) return 1
  return 0
}

export function trailProgress(reports: Report[]) {
  const scores = trail.map(() => 0)
  for (const report of reports) {
    if (report.stage !== undefined && !report.isReview) {
      scores[report.stage] = Math.max(scores[report.stage], report.score)
    }
  }
  const first = scores.findIndex(score => !stageStars(score))
  const unlocked = first < 0 ? trail.length : first
  return { scores, unlocked, total: scores.reduce((n, score) => n + stageStars(score), 0) }
}
