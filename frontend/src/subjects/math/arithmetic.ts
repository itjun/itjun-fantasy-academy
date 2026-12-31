export const limits = [10, 20, 30, 50, 100] as const
export type Limit = typeof limits[number]
export type Operation = 'mix' | 'plus' | 'minus' | 'times' | 'divide' | 'all' | 'carry'

export type Question = {
  left: number
  sign: '+' | '−' | '×' | '÷'
  right: number
  answer: number
}

export function makeRound(limit: Limit, mode: Operation = 'mix'): Question[] {
  if (mode === 'all') {
    // 四类题库大小不同，分别抽题，保证每轮四种运算都有。
    const result = [
      ...makeRound(limit, 'plus').slice(0, 3), ...makeRound(limit, 'minus').slice(0, 3),
      ...makeRound(limit, 'times').slice(0, 2), ...makeRound(limit, 'divide').slice(0, 2),
    ]
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[result[i], result[j]] = [result[j], result[i]]
    }
    return result
  }
  const pool: Question[] = []
  if (mode !== 'times' && mode !== 'divide') {
    for (let left = 0; left <= limit; left++) {
      for (let right = 0; right <= limit - left; right++) {
        if (mode === 'carry' && left % 10 + right % 10 < 10) continue
        if (mode !== 'minus') pool.push({ left, sign: '+', right, answer: left + right })
        if (mode !== 'plus') pool.push({ left: left + right, sign: '−', right, answer: left })
      }
    }
  }
  if (mode === 'times' || mode === 'divide') {
    for (let a = 1; a <= 9; a++) {
      for (let b = 1; b <= 9; b++) {
        if (mode !== 'divide') pool.push({ left: a, sign: '×', right: b, answer: a * b })
        if (mode !== 'times') pool.push({ left: a * b, sign: '÷', right: b, answer: a })
      }
    }
  }

  const questions: Question[] = []
  while (questions.length < 10) {
    const index = Math.floor(Math.random() * pool.length)
    questions.push(pool[index])
    pool[index] = pool[pool.length - 1]
    pool.pop()
  }
  return questions
}

export function formula(q: Question) {
  return q.left + ' ' + q.sign + ' ' + q.right
}

export function calculationHint({ left, sign, right }: Question) {
  if (sign === '÷') return `想一想，${right} 乘几等于 ${left}？`
  if (sign === '×') {
    if (left === 1 || right === 1) return '一个数乘 1，还是它自己。'
    return `先算 ${left} × ${right - 1}，再加一个 ${left}。`
  }
  if (sign === '+' && (!left || !right)) return '一个数加上 0，还是它自己。'
  if (sign === '−' && !right) return '减去 0，原来的数不变。'
  if (sign === '−' && left === right) return '全部拿走，还剩多少？'

  const ones = right % 10
  const tens = right - ones
  if (tens && ones) {
    const action = sign === '+' ? '加' : '减'
    return `把 ${right} 拆开，先${action} ${tens}，再${action} ${ones}。`
  }
  if (tens) return `把 ${right} 看成 ${tens / 10} 个十，十个十个地${sign === '+' ? '加' : '减'}。`
  if (sign === '+') {
    const step = 10 - left % 10
    if (step < right) return `先给 ${left} 加 ${step} 凑成 ${left + step}，再加 ${right - step}。`
    return `从 ${Math.max(left, right)} 开始，往后数 ${Math.min(left, right)} 下。`
  }
  const step = left % 10
  if (!step) return `从 ${left} 里拿出一个十，先算 10 − ${right}。`
  if (step < right) return `先从 ${left} 减去 ${step} 到 ${left - step}，再减 ${right - step}。`
  return `从 ${left} 开始，倒着数 ${right} 下。`
}

export function parseQuestion(key: string, mode: Operation, limit: Limit): Question {
  const parts = /^(0|[1-9]\d{0,2}) ([+−×÷]) (0|[1-9]\d{0,2})$/.exec(key)
  if (!parts) throw new Error('算式格式有误')
  const left = Number(parts[1])
  const right = Number(parts[3])
  const sign = parts[2] as Question['sign']
  const allowed = { mix: '+−', plus: '+', minus: '−', times: '×', divide: '÷', all: '+−×÷', carry: '+−' }
  if (!allowed[mode].includes(sign)) throw new Error('运算符与练习不符')
  let answer: number
  switch (sign) {
    case '+': answer = left + right; break
    case '−': answer = left - right; break
    case '×': answer = left * right; break
    case '÷': answer = left / right; break
  }
  if (sign === '×' || sign === '÷') {
    const factor = sign === '×' ? left : answer
    if (!Number.isInteger(factor) || factor < 1 || factor > 9 || right < 1 || right > 9) {
      throw new Error('乘除法超出口诀范围')
    }
  } else if (answer < 0 || left > limit || answer > limit) {
    throw new Error('算式超出练习范围')
  }
  if (mode === 'carry' && (sign === '+' ? left : answer) % 10 + right % 10 < 10) {
    throw new Error('不是进退位算式')
  }
  return { left, sign, right, answer }
}

export function isCorrect(question: Question, input: string) {
  return /^[0-9]{1,3}$/.test(input) && Number(input) === question.answer
}

export function nextQuestion(questions: Question[], inputs: string[], current: number) {
  for (let step = 1; step <= questions.length; step++) {
    const index = (current + step) % questions.length
    if (!isCorrect(questions[index], inputs[index])) return index
  }
  return -1
}
