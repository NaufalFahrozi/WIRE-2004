import { describe, expect, it, vi, beforeEach } from 'vitest'
import { deflateRawSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { readZip } from './zip.js'
import { checkKit, durationProblem, kitRoot, neededFiles, pinProblem, shortPrint } from './kitfile.js'

// A stand-in for IndexedDB, so the whole import runs here.
const disk = vi.hoisted(() => ({ files: new Map(), meta: null }))
vi.mock('./store.js', () => ({
  putFile: async (name, blob) => void disk.files.set(name, blob),
  getFile: async (name) => disk.files.get(name),
  putMeta: async (meta) => void (disk.meta = meta),
  getMeta: async () => disk.meta,
  clearKit: async () => {
    disk.files.clear()
    disk.meta = null
  },
  keep: async () => true,
  freeSpace: async () => Infinity,
}))
const { importKit, importMessage } = await import('./importKit.js')

// Just enough of a zip writer: local headers, central directory, end record.
function zip(files, { deflate = false } = {}) {
  const parts = []
  const central = []
  let offset = 0
  for (const [name, data] of Object.entries(files)) {
    const raw = typeof data === 'string' ? Buffer.from(data) : Buffer.from(data)
    const body = deflate ? deflateRawSync(raw) : raw
    const nameBuf = Buffer.from(name)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(deflate ? 8 : 0, 8)
    local.writeUInt32LE(body.length, 18)
    local.writeUInt32LE(raw.length, 22)
    local.writeUInt16LE(nameBuf.length, 26)
    const dir = Buffer.alloc(46)
    dir.writeUInt32LE(0x02014b50, 0)
    dir.writeUInt16LE(deflate ? 8 : 0, 10)
    dir.writeUInt32LE(body.length, 20)
    dir.writeUInt32LE(raw.length, 24)
    dir.writeUInt16LE(nameBuf.length, 28)
    dir.writeUInt32LE(offset, 42)
    parts.push(local, nameBuf, body)
    central.push(dir, nameBuf)
    offset += 30 + nameBuf.length + body.length
  }
  const dirBuf = Buffer.concat(central)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(Object.keys(files).length, 8)
  end.writeUInt16LE(Object.keys(files).length, 10)
  end.writeUInt32LE(dirBuf.length, 12)
  end.writeUInt32LE(offset, 16)
  return new File([Buffer.concat([...parts, dirBuf, end])], 'wire-kit.zip', { type: 'application/zip' })
}

const sha = (x) => createHash('sha256').update(x).digest('hex')

const KIT = {
  title: 'Through the Wire',
  bpm: 82.99,
  firstBeat: 0.42,
  duration: 228.5,
  start: 10,
  stems: [{ id: 'full', label: 'FULL MIX', file: 'full.flac' }],
  pads: [
    { name: 'DRUMS', kind: 'loop', file: 'loop_drums.flac', bars: 12 },
    { name: '', kind: 'empty' },
    { name: 'CHOP 01', kind: 'shot', file: 'source_chop01.flac', source: 193.1 },
  ],
  drums: [{ name: 'KICK', file: 'kick.flac' }],
}
const AUDIO = {
  'full.flac': 'full mix bytes',
  'loop_drums.flac': 'drum loop bytes',
  'source_chop01.flac': 'chop bytes',
  'kick.flac': 'kick bytes',
}

function packed(kit = KIT, audio = AUDIO, opts) {
  const kitText = JSON.stringify(kit)
  const manifest = {
    format: 'wire-kit',
    version: 1,
    kit: sha(kitText),
    files: Object.fromEntries(Object.entries(audio).map(([n, d]) => [n, { sha256: sha(d), bytes: d.length }])),
  }
  return { 'kit.json': kitText, 'wire-kit.json': JSON.stringify(manifest), ...audio, ...opts }
}

beforeEach(() => {
  disk.files.clear()
  disk.meta = null
})

describe('readZip', () => {
  it('reads stored entries without unpacking the rest', async () => {
    const entries = await readZip(zip({ 'a.txt': 'hello', 'dir/b.txt': 'world' }))
    expect(entries.map((e) => e.name)).toEqual(['a.txt', 'dir/b.txt'])
    expect(await (await entries[1].blob()).text()).toBe('world')
  })

  it('reads deflated entries, the way Windows and macOS zip a folder', async () => {
    const big = 'chop '.repeat(5000)
    const [e] = await readZip(zip({ 'big.txt': big }, { deflate: true }))
    expect(await (await e.blob()).text()).toBe(big)
  })

  it('refuses a file that is not a zip', async () => {
    await expect(readZip(new File(['just an mp3, honest'], 'song.mp3'))).rejects.toThrow('NOT_A_ZIP')
  })
})

describe('kit files', () => {
  it('finds the kit inside a zipped folder', () => {
    expect(kitRoot(['kit/kit.json', 'kit/full.flac'])).toBe('kit/')
    expect(kitRoot(['kit.json'])).toBe('')
    expect(kitRoot(['song.mp3'])).toBe(null)
  })

  it('lists every audio file the app will ask for, once', () => {
    expect(neededFiles(KIT).sort()).toEqual(Object.keys(AUDIO).sort())
  })

  it('tells a kit from some other json', () => {
    expect(checkKit(KIT)).toBe(null)
    expect(checkKit({ hello: 1 })).toBe('NOT_A_KIT')
    expect(checkKit({ ...KIT, pads: [{ file: '../../etc/passwd' }] })).toBe('NOT_A_KIT')
  })

  it('flags a song of a different length, and a kit that is not the pinned one', () => {
    expect(durationProblem(KIT, 228.51)).toBe(null)
    expect(durationProblem(KIT, 229.4)).toBe('OTHER_LENGTH')
    expect(pinProblem('abc', null)).toBe(null)
    expect(pinProblem('abc', 'abc')).toBe(null)
    expect(pinProblem('abc', 'def')).toBe('OTHER_VERSION')
    expect(shortPrint('0123456789abcdef')).toBe('0123-4567-89AB')
  })
})

describe('importKit', () => {
  it('checks and stores a packed kit byte for byte', async () => {
    const meta = await importKit([zip(packed())])
    expect(meta.files).toBe(4)
    expect(meta.fingerprint).toBe(sha(JSON.stringify(KIT)))
    expect(await disk.files.get('source_chop01.flac').text()).toBe('chop bytes')
    expect(JSON.parse(await disk.files.get('kit.json').text())).toEqual(KIT)
    expect(disk.meta.short).toBe(meta.short)
  })

  it('takes the kit folder zipped by hand, with no manifest', async () => {
    const folder = Object.fromEntries(
      Object.entries({ 'kit.json': JSON.stringify(KIT), ...AUDIO, 'sample_map.json': '{}' }).map(([n, d]) => [`kit/${n}`, d]),
    )
    folder['__MACOSX/kit/._full.flac'] = 'junk'
    await importKit([zip(folder, { deflate: true })])
    expect(await disk.files.get('full.flac').text()).toBe('full mix bytes')
    expect(disk.files.has('sample_map.json')).toBe(false)
  })

  it('takes the loose files picked all at once', async () => {
    const files = Object.entries({ 'kit.json': JSON.stringify(KIT), ...AUDIO }).map(([n, d]) => new File([d], n))
    await importKit(files)
    expect(disk.files.size).toBe(5)
  })

  it('catches a file damaged on the way, and keeps the kit already stored', async () => {
    await importKit([zip(packed())])
    const err = await importKit([zip(packed(KIT, AUDIO, { 'kick.flac': 'kick bytez' }))]).catch((e) => e)
    expect(err.message).toBe('DAMAGED')
    expect(err.files).toEqual(['kick.flac'])
    expect(importMessage(err)).toMatch(/DAMAGED/)
    expect(await disk.files.get('kick.flac').text()).toBe('kick bytes')
  })

  it('says what is missing', async () => {
    const { 'kick.flac': _, ...rest } = AUDIO
    const err = await importKit([zip(packed(KIT, rest))]).catch((e) => e)
    expect(err.message).toBe('MISSING_FILES')
    expect(err.files).toEqual(['kick.flac'])
    expect(importMessage(err)).toBe('KIT IS MISSING 1 FILE')
  })

  it('turns a bare mp3 away with a reason', async () => {
    const err = await importKit([new File(['mp3'], 'Through The Wire.mp3')]).catch((e) => e)
    expect(importMessage(err)).toMatch(/NO KIT.JSON/)
  })
})
