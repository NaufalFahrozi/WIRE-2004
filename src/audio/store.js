// Where a kit loaded from this device is kept: IndexedDB, in this browser
// only. Nothing here is ever sent anywhere. The audio files are stored as
// they came out of the kit (FLAC or WAV), so later visits start straight away
// without picking the file again.

const DB = 'wire2004'
const FILES = 'files'
const META = 'meta'

let opening = null

function open() {
  if (opening) return opening
  opening = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('NO_STORAGE'))
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore(FILES)
      req.result.createObjectStore(META)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error || new Error('NO_STORAGE'))
    req.onblocked = () => reject(new Error('NO_STORAGE'))
  })
  opening.catch(() => (opening = null))
  return opening
}

function run(store, mode, fn) {
  return open().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(store, mode)
        const req = fn(tx.objectStore(store))
        tx.oncomplete = () => resolve(req?.result)
        tx.onerror = () => reject(tx.error || new Error('STORAGE_FAILED'))
        tx.onabort = () => reject(tx.error || new Error('STORAGE_FAILED'))
      }),
  )
}

export const putFile = (name, blob) => run(FILES, 'readwrite', (s) => s.put(blob, name))
export const getFile = (name) => run(FILES, 'readonly', (s) => s.get(name))
export const putMeta = (meta) => run(META, 'readwrite', (s) => s.put(meta, 'kit'))
export const getMeta = () => run(META, 'readonly', (s) => s.get('kit')).catch(() => null)

export async function clearKit() {
  await run(META, 'readwrite', (s) => s.clear())
  await run(FILES, 'readwrite', (s) => s.clear())
}

// Ask the browser not to clear the kit when the device runs low on space.
export async function keep() {
  try {
    return (await navigator.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}

export async function freeSpace() {
  try {
    const { quota, usage } = await navigator.storage.estimate()
    return quota - usage
  } catch {
    return Infinity
  }
}
