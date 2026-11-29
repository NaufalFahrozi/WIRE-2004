// A small zip reader for the kit file, with no dependencies.
//
// It reads the zip's directory from the end of the file and hands back one
// lazy entry per file. Nothing is read into memory until an entry is opened,
// which matters on a phone: a kit is a few hundred megabytes.
//
// Stored entries (what tools/pack_kit.py writes) are sliced straight out of
// the file. Deflated ones (what Windows "Send to > Compressed folder" or
// macOS "Compress" writes) go through the browser's own DecompressionStream.

const EOCD = 0x06054b50
const CENTRAL = 0x02014b50
const LOCAL = 0x04034b50

async function bytes(blob, start, end) {
  return new DataView(await blob.slice(start, end).arrayBuffer())
}

function findEnd(view) {
  // The end record is 22 bytes plus a comment of up to 64 KB.
  for (let i = view.byteLength - 22; i >= 0; i--) {
    if (view.getUint32(i, true) === EOCD) return i
  }
  return -1
}

export async function readZip(blob) {
  const tailStart = Math.max(0, blob.size - 22 - 65535)
  const tail = await bytes(blob, tailStart, blob.size)
  const at = findEnd(tail)
  if (at < 0) throw new Error('NOT_A_ZIP')
  const count = tail.getUint16(at + 10, true)
  const dirSize = tail.getUint32(at + 12, true)
  const dirOffset = tail.getUint32(at + 16, true)
  if (count === 0xffff || dirOffset === 0xffffffff) throw new Error('ZIP64_UNSUPPORTED')

  const dir = await bytes(blob, dirOffset, dirOffset + dirSize)
  const decoder = new TextDecoder()
  const entries = []
  let p = 0
  for (let n = 0; n < count; n++) {
    if (dir.getUint32(p, true) !== CENTRAL) throw new Error('BROKEN_ZIP')
    const flags = dir.getUint16(p + 8, true)
    const method = dir.getUint16(p + 10, true)
    const compressedSize = dir.getUint32(p + 20, true)
    const size = dir.getUint32(p + 24, true)
    const nameLen = dir.getUint16(p + 28, true)
    const extraLen = dir.getUint16(p + 30, true)
    const commentLen = dir.getUint16(p + 32, true)
    const localOffset = dir.getUint32(p + 42, true)
    const name = decoder.decode(new Uint8Array(dir.buffer, dir.byteOffset + p + 46, nameLen))
    p += 46 + nameLen + extraLen + commentLen
    if (name.endsWith('/')) continue
    if (flags & 1) throw new Error('ENCRYPTED_ZIP')
    entries.push({ name, method, size, compressedSize, localOffset })
  }

  return entries.map((e) => ({
    name: e.name,
    size: e.size,
    async blob() {
      const head = await bytes(blob, e.localOffset, e.localOffset + 30)
      if (head.getUint32(0, true) !== LOCAL) throw new Error('BROKEN_ZIP')
      const start = e.localOffset + 30 + head.getUint16(26, true) + head.getUint16(28, true)
      const raw = blob.slice(start, start + e.compressedSize)
      if (e.method === 0) return raw
      if (e.method === 8) {
        if (typeof DecompressionStream === 'undefined') throw new Error('DEFLATE_UNSUPPORTED')
        return new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob()
      }
      throw new Error('UNSUPPORTED_COMPRESSION')
    },
  }))
}
