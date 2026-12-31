// MeloTTS 词典每行依次是词、音素、同等数量的声调。按需解析命中的词。
export function createLexicon(tokens: string, entries: string) {
  const ids = new Map<string, number>()
  for (const row of tokens.trim().split('\n')) {
    const [symbol, id] = row.split(' ')
    ids.set(symbol, Number(id))
  }
  const words = new Map<string, string>()
  for (const row of entries.trim().split('\n')) {
    const space = row.indexOf(' ')
    words.set(row.slice(0, space), row.slice(space + 1))
  }
  // 模型词典分开收录 school 和 bag。
  words.set('schoolbag', 's k uw l b ae g 7 7 9 7 7 9 7')
  for (const mark of ['!', '?', ',', '.', '…', '-']) words.set(mark, mark + ' 0')

  return (text: string) => {
    // 给单独朗读的词留出停顿，避免开头的辅音被截掉。
    const pause = ids.get('.')
    if (pause === undefined) throw new Error('读音数据缺少停顿标记')
    const phones = [0, pause, 0]
    const tones = [0, 0, 0]
    const parts = text.trim().toLowerCase().replaceAll('。', '.').normalize('NFKC')
      .match(/[a-z]+(?:'[a-z]+)*|[\p{Script=Han}]+|[^\s]/gu)
    if (!parts) throw new Error('没有可朗读的文字')
    for (let part of parts) {
      while (part) {
        let word = part
        if (/^\p{Script=Han}/u.test(part)) {
          while (word.length > 1 && !words.has(word)) word = word.slice(0, -1)
        }
        const entry = words.get(word)
        if (!entry) throw new Error('发音词典缺少：' + word)
        const fields = entry.split(' ')
        const count = fields.length / 2
        for (let i = 0; i < count; i++) {
          const id = ids.get(fields[i])
          const tone = Number(fields[i + count])
          if (id === undefined || !Number.isInteger(tone)) throw new Error('读音数据无效：' + word)
          // 模型在首尾和相邻音素间都需要一个空白标记。
          phones.push(id, 0)
          tones.push(tone, 0)
        }
        part = part.slice(word.length)
      }
    }
    if (phones.at(-2) !== pause) {
      phones.push(pause, 0)
      tones.push(0, 0)
    }
    return { phones, tones }
  }
}
