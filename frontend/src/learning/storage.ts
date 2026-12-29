import { combine, type Entry } from './archive.ts'

function openJournal() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('itjun-fantasy-academy', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('rounds', { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

// 读和合并在同一事务内完成。两个窗口同时交卷也各自保留一份。
export async function journal(incoming: Entry[] = []) {
  const db = await openJournal()
  try {
    return await new Promise<{ entries: Entry[], added: number }>((resolve, reject) => {
      const tx = db.transaction('rounds', incoming.length ? 'readwrite' : 'readonly')
      const store = tx.objectStore('rounds')
      const read = store.getAll()
      let entries: Entry[] = []
      let added = 0
      tx.oncomplete = () => resolve({ entries, added })
      tx.onabort = () => reject(tx.error ?? new Error('写入已取消。'))
      read.onsuccess = () => {
        try {
          entries = combine(read.result, incoming)
          const known = new Set(read.result.map(r => r.id))
          for (const entry of entries) {
            if (!known.has(entry.id)) {
              store.add(entry)
              added++
            }
          }
        } catch (error) {
          reject(error)
          tx.abort()
        }
      }
    })
  } finally {
    db.close()
  }
}
