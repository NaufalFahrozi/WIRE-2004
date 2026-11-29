// What a kit is made of, and how to tell one kit from another.
//
// A kit is what tools/build_kit.py writes into public/kit/: kit.json, which
// holds every timing (tempo, bar lines, where each chop and phrase starts),
// and the audio files it names. Packed by tools/pack_kit.py it also carries
// wire-kit.json, a list of every file with its SHA-256, so a copy that has
// been damaged or swapped on the way to a phone is caught.

import { KIT_PIN } from './kitPin.js'

export const MANIFEST = 'wire-kit.json'

// The folder inside the zip that holds kit.json, so a zip of the kit
// folder itself ("kit/kit.json") works as well as a flat one.
export function kitRoot(names) {
  const hits = names.filter((n) => n === 'kit.json' || n.endsWith('/kit.json'))
  if (!hits.length) return null
  hits.sort((a, b) => a.length - b.length)
  return hits[0].slice(0, -'kit.json'.length)
}

// Every audio file the app will ask for.
export function neededFiles(kit) {
  const files = new Set()
  for (const s of kit.stems ?? []) if (s.file) files.add(s.file)
  for (const p of kit.pads ?? []) if (p.file) files.add(p.file)
  for (const d of kit.drums ?? []) if (d.file) files.add(d.file)
  return [...files]
}

// Is this a kit this app can play? Returns the problem, or null.
export function checkKit(kit) {
  if (!kit || typeof kit !== 'object') return 'NOT_A_KIT'
  if (!(kit.bpm > 0) || !Number.isFinite(kit.firstBeat)) return 'NOT_A_KIT'
  if (!Array.isArray(kit.stems) || !kit.stems.length) return 'NOT_A_KIT'
  if (!Array.isArray(kit.pads) || !Array.isArray(kit.drums)) return 'NOT_A_KIT'
  if (!kit.stems.some((s) => s.id === 'full')) return 'NOT_A_KIT'
  for (const f of neededFiles(kit)) if (typeof f !== 'string' || f.includes('..') || f.startsWith('/')) return 'NOT_A_KIT'
  return null
}

export async function sha256(data) {
  const digest = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

// The kit's fingerprint is the hash of its kit.json: the same timings give
// the same fingerprint on every device. Shown as three groups of four.
export const shortPrint = (hex) => hex.slice(0, 12).toUpperCase().match(/.{4}/g).join('-')

// When a fingerprint is pinned in kitPin.js, any other kit is a different
// build of the record and gets flagged.
export function pinProblem(print, pin = KIT_PIN) {
  return pin && print !== pin ? 'OTHER_VERSION' : null
}

// The record the kit was cut from runs as long as kit.json says, to within
// a few milliseconds. A different master or edit of the song will not.
export function durationProblem(kit, seconds) {
  if (!kit?.duration) return null
  return Math.abs(kit.duration - seconds) > 0.05 ? 'OTHER_LENGTH' : null
}
