// Load a kit from a file on this device into the browser's storage.
//
// Takes what the file picker hands over: one zip (wire-kit.zip from
// tools/pack_kit.py, or the public/kit folder zipped by hand), or the kit's
// loose files picked all at once. Every file is checked before anything is
// stored, and nothing leaves the device.

import { readZip } from './zip.js'
import { MANIFEST, checkKit, kitRoot, neededFiles, pinProblem, sha256, shortPrint } from './kitfile.js'
import * as store from './store.js'

// Turn the picked files into { name: entry } with the kit folder as the root.
export async function collect(files) {
  const entries = []
  for (const file of files) {
    if (/\.zip$/i.test(file.name) || file.type === 'application/zip' || file.type === 'application/x-zip-compressed') {
      entries.push(...(await readZip(file)))
    } else {
      entries.push({ name: file.name, size: file.size, blob: async () => file })
    }
  }
  const root = kitRoot(entries.map((e) => e.name))
  if (root == null) throw new Error('NO_KIT_JSON')
  const byName = {}
  for (const e of entries) {
    if (!e.name.startsWith(root)) continue
    const name = e.name.slice(root.length)
    // macOS zips carry a shadow copy of every file under __MACOSX.
    if (name.startsWith('__MACOSX/') || name.split('/').pop().startsWith('._')) continue
    byName[name] = e
  }
  return byName
}

const text = async (entry) => new TextDecoder().decode(await (await entry.blob()).arrayBuffer())

// Read, check and store a kit. Resolves to the stored kit's description.
export async function importKit(files, onProgress = () => {}) {
  onProgress({ phase: 'reading' })
  const entries = await collect(files)
  const kitText = await text(entries['kit.json'])
  let kit
  try {
    kit = JSON.parse(kitText)
  } catch {
    throw new Error('NOT_A_KIT')
  }
  const bad = checkKit(kit)
  if (bad) throw new Error(bad)

  const manifest = entries[MANIFEST] ? JSON.parse(await text(entries[MANIFEST])) : null
  const kitBytes = new TextEncoder().encode(kitText)
  const print = await sha256(kitBytes)
  if (manifest?.kit && manifest.kit !== print) throw new Error('DAMAGED')

  const names = neededFiles(kit)
  const missing = names.filter((n) => !entries[n])
  if (missing.length) {
    const err = new Error('MISSING_FILES')
    err.files = missing
    throw err
  }
  const total = names.reduce((sum, n) => sum + entries[n].size, 0) + kitBytes.length
  // Space already taken by a kit stored earlier is freed by this one.
  const old = await store.getMeta()
  if ((await store.freeSpace()) + (old?.bytes ?? 0) < total) throw new Error('NO_SPACE')

  // Check every file first, so a bad kit never replaces a good one.
  let done = 0
  const checked = []
  for (const name of names) {
    const blob = await entries[name].blob()
    const want = manifest?.files?.[name]?.sha256
    if (want) {
      const got = await sha256(await blob.arrayBuffer())
      if (got !== want) {
        const err = new Error('DAMAGED')
        err.files = [name]
        throw err
      }
    }
    checked.push([name, blob])
    done += entries[name].size
    onProgress({ phase: 'checking', done, total })
  }

  onProgress({ phase: 'saving', done: 0, total })
  await store.clearKit()
  try {
    done = 0
    for (const [name, blob] of checked) {
      // Copy the bytes in, rather than keep a reference to the picked file,
      // which some browsers lose once the page reloads.
      await store.putFile(name, new Blob([await blob.arrayBuffer()], { type: blob.type }))
      done += blob.size
      onProgress({ phase: 'saving', done, total })
    }
    await store.putFile('kit.json', new Blob([kitBytes], { type: 'application/json' }))
    const meta = {
      title: kit.title,
      fingerprint: print,
      short: shortPrint(print),
      pinned: !pinProblem(print),
      bytes: total,
      files: names.length,
      savedAt: new Date().toISOString(),
    }
    await store.putMeta(meta)
    await store.keep()
    return meta
  } catch (e) {
    await store.clearKit().catch(() => {})
    throw e.message === 'NO_STORAGE' ? e : new Error('NO_SPACE')
  }
}

// What to tell the player when it goes wrong, in the screen's voice.
export function importMessage(err) {
  return (
    {
      NOT_A_ZIP: 'THAT FILE IS NOT A ZIP',
      ZIP64_UNSUPPORTED: 'ZIP TOO BIG. USE TOOLS/PACK_KIT.PY',
      ENCRYPTED_ZIP: 'THAT ZIP HAS A PASSWORD',
      BROKEN_ZIP: 'THAT ZIP IS DAMAGED',
      DEFLATE_UNSUPPORTED: 'THIS BROWSER CANNOT UNZIP. USE TOOLS/PACK_KIT.PY',
      UNSUPPORTED_COMPRESSION: 'UNKNOWN ZIP FORMAT. USE TOOLS/PACK_KIT.PY',
      NO_KIT_JSON: 'NO KIT.JSON IN THERE. PICK THE KIT, NOT THE SONG',
      NOT_A_KIT: 'THAT KIT.JSON IS NOT A WIRE-2004 KIT',
      MISSING_FILES: `KIT IS MISSING ${err.files?.length ?? 'SOME'} FILE${err.files?.length === 1 ? '' : 'S'}`,
      DAMAGED: 'KIT DAMAGED ON THE WAY. COPY IT AGAIN',
      NO_SPACE: 'NOT ENOUGH SPACE ON THIS DEVICE',
      NO_STORAGE: 'THIS BROWSER WILL NOT STORE IT. TRY OUTSIDE PRIVATE MODE',
    }[err.message] ?? 'COULD NOT LOAD THAT KIT'
  )
}
