import { fingerFor, keyNames, type newDrill } from './keys.ts'

type Drill = ReturnType<typeof newDrill>

const introductions = [
  '先找找 F 和 J，摸摸上面的小横线。',
  '来找中间这一排。',
  '这次找上排的键。',
  '看看下面这一排。',
  '一起找数字吧。',
  '来找找不同的字母吧。',
]

export function guidance(round: Drill, isGuided: boolean) {
  const { sequence, index, position, wrong, missed } = round
  const target = sequence[position]
  if (!target) {
    const finish = missed.length ? '都找到了，你坚持到了最后！' : '十次全对，太棒啦！'
    return { prompt: [finish], reminder: [] }
  }

  const key = keyNames[target] ?? target
  const reminder = [key]
  if (isGuided || wrong) reminder.push('试试你的' + fingerFor(target)!.name + '。')
  if (wrong) return { prompt: ['没关系，再试试。', ...reminder], reminder: [] }

  const prompt = []
  if (!position && isGuided) prompt.push(introductions[index])
  else if (sequence[position - 1] === target) prompt.push('再按一次。')
  else if (position === 5) prompt.push('对啦！')
  prompt.push(key)
  return { prompt, reminder }
}
