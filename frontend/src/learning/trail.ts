import { courseById } from './courses.ts'
import type { Report } from './archive.ts'

export const legSize = 10

// 关卡编号会写入学习档案，新增岛屿接在末尾。
export const trail = ([
  { name: '贝壳湾', icon: 'shell', course: 'mix10' },
  { name: '花语坡', icon: 'tulip', course: 'hanzi' },
  { name: '鹦鹉林', icon: 'parrot', course: 'words' },
  { name: '彩虹桥', icon: 'rainbow', course: 'multi:mix20,poem,meaning' },
  { name: '风帆港', icon: 'boat', course: 'atlas' },
  { name: '时光塔', icon: 'tower', course: 'timeline' },
  { name: '蝴蝶谷', icon: 'butterfly', course: 'nature' },
  { name: '水晶洞', icon: 'gem', course: 'carry30' },
  { name: '观星台', icon: 'telescope', course: 'multi:landmarks,people,space' },
  { name: '星光岛', icon: 'star', course: 'multi:all100,poem,words,atlas,people,nature' },

  // 第二航段：分别练习识字、古诗、单词、地标和人物，再交叉复习。
  { name: '青竹湾', icon: 'sprout', course: 'plus20' },
  { name: '白鹅潭', icon: 'goose', course: 'poem' },
  { name: '猫咪村', icon: 'cat', course: 'meaning' },
  { name: '风筝坡', icon: 'kite', course: 'minus20' },
  { name: '远望角', icon: 'globe', course: 'landmarks' },
  { name: '学士阁', icon: 'hat', course: 'people' },
  { name: '月牙礁', icon: 'moon', course: 'space' },
  { name: '荷塘湾', icon: 'lotusRoot', course: 'multi:hanzi,words,nature' },
  { name: '星沙滩', icon: 'hourglass', course: 'multi:mix30,atlas,timeline' },
  { name: '云帆岛', icon: 'cloud', course: 'multi:carry30,poem,meaning,landmarks,people,space' },

  // 第三航段：从加减法过渡到乘除法。
  { name: '海龟湾', icon: 'turtle', course: 'mix50' },
  { name: '翠鸟林', icon: 'dove', course: 'multi:poem,nature' },
  { name: '葡萄园', icon: 'grapes', course: 'times100' },
  { name: '珊瑚港', icon: 'fish', course: 'multi:words,landmarks' },
  { name: '糖果滩', icon: 'candy', course: 'divide100' },
  { name: '古书阁', icon: 'book', course: 'multi:hanzi,people' },
  { name: '萤火谷', icon: 'bulb', course: 'multi:times100,meaning,space' },
  { name: '恐龙湾', icon: 'dinosaur', course: 'multi:atlas,timeline,nature' },
  { name: '晨曦峰', icon: 'sunrise', course: 'multi:divide100,poem,words' },
  { name: '太阳岛', icon: 'sun', course: 'multi:carry50,hanzi,words,atlas,people,space' },

  // 第四航段：百以内运算和六科综合挑战。
  { name: '百果园', icon: 'pineapple', course: 'mix100' },
  { name: '吟诗亭', icon: 'music', course: 'multi:poem,meaning,people' },
  { name: '飞鱼港', icon: 'balloon', course: 'carry100' },
  { name: '星云湾', icon: 'planet', course: 'multi:words,atlas,space' },
  { name: '百宝洞', icon: 'hundred', course: 'all100' },
  { name: '古道口', icon: 'door', course: 'multi:hanzi,landmarks,timeline,nature' },
  { name: '山海关', icon: 'mountain', course: 'multi:times100,poem,atlas,people' },
  { name: '千叶林', icon: 'leaf', course: 'multi:divide100,hanzi,meaning,landmarks,nature' },
  { name: '追风岬', icon: 'flag', course: 'multi:carry100,poem,words,timeline,space' },
  { name: '奇迹岛', icon: 'trophy', course: 'multi:all100,hanzi,meaning,landmarks,timeline,space' },
] as const).map(stage => ({ ...stage, course: courseById(stage.course) }))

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
