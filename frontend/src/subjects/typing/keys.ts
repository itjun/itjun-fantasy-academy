import { shuffled } from '../../learning/courses.ts'

// 改编自 QuickQWERTY 的基础键、成对练习和 5–6 分区。许可见 public/QuickQWERTY-LICENSE.txt。
export const drills = [
  { name: '定位键', keys: 'FJJFJFFJFJ' },
  { name: '中排', keys: 'ASDF;LKJGH' },
  { name: '上排', keys: 'RUEITYWOQP' },
  { name: '下排', keys: 'VMC,BNX.Z/' },
  { name: '数字', keys: '4738562910' },
  { name: '字母混练', keys: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' },
]

export const fingers = [
  { name: '左手小指', keys: '1QAZ' },
  { name: '左手无名指', keys: '2WSX' },
  { name: '左手中指', keys: '3EDC' },
  { name: '左手食指', keys: '45RTFGVB' },
  { name: '右手食指', keys: '67YUHJNM' },
  { name: '右手中指', keys: '8IK,' },
  { name: '右手无名指', keys: '9OL.' },
  { name: '右手小指', keys: '0P;/' },
]

export const keyNames: Record<string, string> = { ';': '分号', ',': '逗号', '.': '句点', '/': '斜杠' }

export function fingerFor(key: string) {
  return fingers.find(finger => finger.keys.includes(key))
}

const punctuation: Record<string, string> = {
  Semicolon: ';', Comma: ',', Period: '.', Slash: '/', Backquote: '`',
  Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Quote: "'",
}

// 认键位按物理位置判断，大小写和输入法不改变目标。
export function physicalKey(event: KeyboardEvent) {
  if (event.isComposing || event.metaKey || event.altKey || event.ctrlKey || event.repeat) return
  if (/^(Key[A-Z]|Digit[0-9])$/.test(event.code)) return event.code.at(-1)
  return punctuation[event.code]
}

export function newDrill(index: number, isReplay = false) {
  const { keys } = drills[index]
  const sequence = isReplay || keys.length > 10 ? shuffled([...keys]).slice(0, 10) : [...keys]
  return { index, sequence, position: 0, wrong: '', missed: [] as string[] }
}

export function pressKey(round: ReturnType<typeof newDrill>, key: string) {
  const target = round.sequence[round.position]
  if (!target) return round
  if (target === key) return { ...round, position: round.position + 1, wrong: '' }
  // 同一个位置反复试，仍只算一次没找对。
  const missed = round.wrong ? round.missed : [...round.missed, target]
  return { ...round, wrong: key, missed }
}
