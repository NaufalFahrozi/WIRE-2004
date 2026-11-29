<p align="center">
  <img src="docs/banner.svg" alt="WIRE-2004, a chipmunk soul sampler: Kanye West's Through the Wire, taken apart and put back in your hands" width="100%">
</p>

<p align="center">
  <img alt="React 18" src="https://img.shields.io/badge/React-18-1f1513?style=for-the-badge&logo=react&logoColor=e8a923&labelColor=1f1513&color=3a2b27">
  <img alt="Vite 6" src="https://img.shields.io/badge/Vite-6-1f1513?style=for-the-badge&logo=vite&logoColor=e8a923&labelColor=1f1513&color=3a2b27">
  <img alt="Web Audio API" src="https://img.shields.io/badge/Web_Audio-API-1f1513?style=for-the-badge&labelColor=1f1513&color=3a2b27">
  <img alt="Python" src="https://img.shields.io/badge/Python-analysis-1f1513?style=for-the-badge&logo=python&logoColor=e8a923&labelColor=1f1513&color=3a2b27">
  <img alt="No audio in this repository" src="https://img.shields.io/badge/audio_in_repo-none-1f1513?style=for-the-badge&labelColor=1f1513&color=7d1f2c">
  <a href="https://github.com/NaufalFahrozi/WIRE-2004/actions/workflows/ci.yml"><img alt="CI status" src="https://img.shields.io/github/actions/workflow/status/NaufalFahrozi/WIRE-2004/ci.yml?branch=main&style=for-the-badge&label=tests&labelColor=1f1513&color=3a2b27"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-1f1513?style=for-the-badge&labelColor=1f1513&color=3a2b27"></a>
</p>

<p align="center">
  <a href="https://wire2004.vercel.app"><b>Live site</b></a> ·
  <a href="#what-it-found">What it found</a> ·
  <a href="docs/how-it-was-worked-out.md">How it was worked out</a> ·
  <a href="#build-the-kit">Build the kit</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

<p align="center">
  <img src="docs/demo.gif" alt="The sampler running: the drum, bass and sample loops lit, the playhead crossing the waveform, pads flashing as they are hit" width="100%">
</p>

**WIRE-2004 reverse-engineers one beat and puts it on pads.** It lines Kanye West's "Through the Wire" up against the record it samples, Chaka Khan's "Through the Fire", works out exactly how the beat was built, and rebuilds it in the browser from the source record: every chop, at the speed, level and tone it has on the finished song.

Most sampler demos slice a song into equal pieces. This one finds the pieces that were actually used.

> **About the live site.** It runs the same code, but no recording is published with it. There you get Apple's official 30-second preview to chop and a synthesized drum kit. The rebuilt beat, with the chops off the source record, appears once you [build the kit](#build-the-kit) from your own copies of the two songs, and on any phone or browser once you [load it there](#play-it-on-your-phone).

## What it found

The source recording is inside the finished mix, so the two waveforms correlate. That places every piece of sample to within a millisecond, with no guessing by ear.

<p align="center">
  <img src="docs/beat-map.svg" alt="Bars 1 to 12, 27 to 38 and 61 to 72 of the song play the last chorus of the source straight through. Bars 13 to 20 and 39 to 54 loop one bar of music from just after it. Bars 21 to 26, 55 to 60 and 73 to 75 loop a two-bar sung phrase after that." width="100%">
</p>

Every bit of sample in the song comes from **one minute** of the source, 3:11 to 4:10:

| In the song | Bars | From "Through the Fire" |
| --- | --- | --- |
| Chorus, three times | 1–12, 27–38, 61–72 | 3:13 to 3:57, twelve bars straight through, entered on a two-beat pickup from 3:11 |
| Verse | 13–20, 39–54 | One bar of music from 3:58, looped one beat late, with a turnaround every four bars |
| Verse and outro | 21–26, 55–60, 73–75 | A two-bar sung phrase from 4:02, looped |

And this is how it was treated on the way in:

| | Measured |
| --- | --- |
| **Speed** | 1.2595 times faster, +3.99 semitones: four semitones up on the sampler |
| **Chops** | Two beats each, played in order, each one re-triggered on the grid |
| **Channel** | Mono, from the **left channel only**. The right channel of the source is not on the record |
| **Tone** | Flat up to 4 kHz, about 5 dB down at 4–8 kHz, gone above 8 kHz, the way a sampler's filter does it |
| **Level** | About a quarter of the source's level, polarity flipped |
| **On top** | New drums and bass at a steady 82.99 BPM |

<p align="center">
  <img src="docs/chop-shifts.svg" alt="The shift of each of the chorus's 24 chops against an unbroken copy of the source lined up on the first chop. It climbs unevenly from zero to about 226 milliseconds." width="100%">
</p>

The source was played by people and its tempo wanders. A straight copy would slide a quarter of a second out of time over twelve bars. Cutting it into chops and re-triggering each one on the grid is what holds it in the pocket, and it is why the chops, not one long sample, are the real building blocks.

## What you can do with it

<p align="center">
  <img src="docs/screenshot.png" alt="The sampler with the drum, bass and sample loops running: an amber waveform screen with twelve numbered bars, four banks of pads, knobs for pitch, tone, swing and volume, and a step sequencer" width="100%">
</p>

| Bank | What is on the pads |
| --- | --- |
| **A · The Beat** | The chorus rebuilt. Four twelve-bar loops that stack in time: the added **drums**, the added **bass**, the **sample** cut clean from the source, and the finished **record** to check your rebuild against. Under them, the sample phrase by phrase: the lead-in, the five lines of the chorus, the bar of music the verses loop, and the sung phrase the verses loop. Then four drum hits |
| **B and C · The Chops** | The sample the way it sat on the pads: the pickup, the chorus's 24 chops, and the 7 the verses are built from. In order they make the record. Out of order they make something new |
| **D · Chop It** | Twelve chops you place yourself anywhere in the song, on the beat or on the transients, from the full mix or any of five stems |

- **Loops come in on the bar.** Tap one and it waits for the bar line, then joins at the bar the others have reached. The sample and the record come in on their pickup, half a bar early, as they do on the song.
- **Phrases are cut where the singer breathes**, not on bar lines. A sung line starts before the bar and rings on past it; cut on the bar and every pad holds the tail of one line and the head of the next.
- **Pitch** re-pitches the chops by ±12 semitones, varispeed, the way chipmunk soul was made. Change the tempo and the loops speed up with it, like tape.
- **Sequencer**: sixteen steps and a pattern for every pad, live recording, swing, tap tempo.
- **Choke and gate**: chops cut each other off, and can stop when you let go.
- The screen shows the selected sound, its playhead, and for a chop, where in the source it comes from.
- Every pad says what it will do: how long a phrase runs, where in the source a chop comes from, whether a loop is playing or waiting for the bar.

```
             Bank A                        Bank B              Bank C         Bank D
1 2 3 4      drums, bass, sample, record   pickup, chops 1-3   chops 16-19    your chops 1-4
Q W E R      lead-in, lines 1-3            chops 4-7           chops 20-23    your chops 5-8
A S D F      lines 4-5, verse bed, vox     chops 8-11          chops 24-27    your chops 9-12
Z X C V      kick, snare, hat, snare 2     chops 12-15         chops 28-31    kick, snare, hat, snare 2
SPACE        play / stop
ESC          silence everything
← →          previous / next bank
```

## How it was worked out

The short version is below. The long one, with the full chop map, is in [docs/how-it-was-worked-out.md](docs/how-it-was-worked-out.md).

```mermaid
flowchart LR
    wire(["Through The Wire"]) --> sep["separate.py<br/>stems"]
    sep --> kit1["build_kit.py<br/>tempo, bar lines, drum hits"]
    fire(["Through the Fire"]) --> match["match_sample.py<br/>speed, chop map, tone"]
    kit1 --> match
    phr["phrases.json<br/>where each line starts"] --> match
    match --> kit2["build_kit.py<br/>loops and 48 pads"]
    kit2 --> app(["the app"])
```

1. **Split the song into stems** with Demucs, and read the tempo and bar lines off the drum stem.
2. **Find the speed.** On a log-frequency axis a change of playback speed is a plain shift, so every speed from 1.0x to 1.9x can be tried cheaply against the source's pitch content.
3. **Find the chops.** With the speed known, slide short windows of the finished record along the sped-up source. Where the lag stays constant, that is one chop; where it jumps, the next one starts. The jumps fall every two beats.
4. **Find how far the sample runs.** Follow the source outwards from the clean part of the chorus for as long as it turns up the same way every time the chorus comes round. That gives twelve bars and a pickup, where the part nobody raps over is only eight.
5. **Find how it was sampled.** Ask which blend of the source's left and right channels is on the record (left only), and compare the two an octave at a time for level and tone.
6. **Map the rest.** Look for the bars that follow the chorus anywhere in the song. They turn up under the verses.
7. **Cut the pads.** The chops come straight out of the source record, sped up, low-passed and levelled to match. The phrase pads are cut at the gaps where the singer breathes.

## Run it

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:5173.

A fresh clone has no audio in it. Without a kit the app falls back to Apple's official 30-second preview of the song and a synthesized drum kit, so there is something to play straight away.

## Build the kit

The kit is built on your own machine from copies of the two songs that you own. Everything lands in `public/kit/`, which is git-ignored, and the app picks it up on its own.

```bash
python -m venv --system-site-packages .venv
```

```bash
.venv/Scripts/python -m pip install demucs soundfile
```

```bash
.venv/Scripts/python tools/separate.py "Through The Wire.mp3"
```

```bash
.venv/Scripts/python tools/build_kit.py
```

```bash
.venv/Scripts/python tools/match_sample.py "Through the Fire.mp3"
```

```bash
.venv/Scripts/python tools/build_kit.py
```

| Step | What it does |
| --- | --- |
| `separate.py` | Splits the song into stems with Demucs. A few minutes on a CPU |
| `build_kit.py` | Finds the tempo, the bar lines and the cleanest eight bars of the chorus, and picks the best kick, snare and hi-hat hits out of the drum stem |
| `match_sample.py` | Traces the sample to the source: speed, chop map, how far the chorus runs, how it was sampled. Cuts the chops and the phrase pads out of the source. About a minute |
| `build_kit.py` again | Cuts the drum, bass and record loops to the chorus's full length and lays out the pads |
| `find_phrases.py` | Optional. Lists the sung phrases in a stretch of the source and the breaths between them, for filling in `tools/phrases.json` |
| `docs/make_figures.py` | Optional. Redraws the figures on this page from the measurements |
| `selftest.py` | Checks the matcher against a made-up piece of music with a known answer. Needs no recordings |
| `pack_kit.py` | Optional. Packs the kit into `wire-kit.zip` to load on a phone or another browser |

Stop after the second step and you still get a playable kit, with the sample pads taken from the stems of the finished song instead of the source.

## Play it on your phone

The live site plays the whole kit too, from a copy on your own device. Nothing is uploaded: the site stays free of recordings, and the kit lives in your browser.

```bash
.venv/Scripts/python tools/pack_kit.py
```

That writes `wire-kit.zip` (git-ignored) from `public/kit/`. Copy it to your phone any way you like, open the site, tap **LOAD YOUR KIT** and pick it. The browser keeps it, so the next visit plays straight away; do it once per device. **REMOVE** takes it off again.

- **Same cuts, to the millisecond.** The zip is the files your machine already plays, timings and all. The two songs themselves are not in it, so a different copy of the song cannot shift a chop.
- **Checked on the way in.** Every file carries its SHA-256, and a file damaged in the copy is refused before anything is replaced. The screen shows the kit's fingerprint, the same on every device. `--pin` writes it into `src/audio/kitPin.js`, after which the site flags any other kit as a different version, and a song that runs a different length than the kit expects is flagged too.
- **Smaller, not lossy.** WAV pads go in as FLAC, checked sample for sample after encoding. Zipping `public/kit` by hand also works.

## What is measured, and what is not

- **Measured.** The speed, the chop positions, the channel, the level and the song's structure all come from waveform correlation. Of the chorus's 24 chops, 22 are found in the record outright, each well clear of chance.
- **Placed from neighbours.** Two chorus chops sit under louder parts of the mix and take their position from the chops either side of them.
- **Estimated.** The treble roll-off is measured where drums and vocals cover much of the sample, so the 5 kHz corner is a best fit.
- **Separated, not original.** The drum and bass loops come from Demucs stems of the finished song, because those parts are not on the source record. Some bleed is audible.
- **Not rebuilt.** The verse loops are mapped, and their raw material is on the pads, but they are not offered as ready-made loops.

## Tests

```bash
npm test
```

```bash
python tools/selftest.py
```

The first covers the slicer. The second makes up a piece of music, speeds a stretch of it up 1.26 times, buries it in noise, and checks that the matcher finds the speed and the place: it lands within 0.1% and a tenth of a millisecond. Both run on every push.

## Inside

```
src/audio/engine.js      playback, kit loading, synced loops, sequencer, state
src/audio/slicer.js      transient detection and waveform peaks
src/audio/drums.js       fallback drum synth for when there is no kit
src/audio/importKit.js   loading a kit from your device: zip reader, checks, browser storage
src/components/          screen, pads, knobs, step sequencer
tools/separate.py        song -> stems
tools/build_kit.py       stems -> tempo, bar lines, loops, drum hits, kit.json
tools/match_sample.py    source record -> speed, chop map, the chops themselves
tools/find_phrases.py    source record -> where each sung phrase starts and ends
tools/phrases.json       the phrase cuts used for the pads
tools/selftest.py        the matcher, checked against a known answer
docs/make_figures.py     measurements -> the figures on this page
```

React and Vite, with no other runtime dependencies. All sound goes through the Web Audio API: a lookahead scheduler drives the sequencer and starts loops on the bar line, sample-accurately.

## Contributing

Reports of a cut that sounds wrong are the most useful thing you can send: the cuts are measured, not heard. See [CONTRIBUTING.md](CONTRIBUTING.md). One rule: no audio in the repository.

## Licence

The code is released under the [MIT Licence](LICENSE). That covers the software only. It grants nothing over the two recordings, which are not part of this repository.

## Credits

"Through the Wire" by Kanye West, from The College Dropout (2004). "Through the Fire" by Chaka Khan, from I Feel for You (1984), written by David Foster, Tom Keane and Cynthia Weil. Both recordings belong to their rights holders. This is a fan project made to study how a beat was put together, and it ships neither recording.
