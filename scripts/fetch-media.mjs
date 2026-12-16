// Downloads and processes every picture the site uses.
// Run: npm run media   (needs network; re-run any time, results are cached in .media-cache)
//
// Sources: the public App Store lookup API, YouTube thumbnails, the HintKit README
// images on GitHub, a headless-Chrome screenshot of the club website, and a few
// local files from ~/Desktop/MyAppData. Every image is converted to grayscale WebP.

import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const run = promisify(execFile)
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CACHE = path.join(ROOT, '.media-cache')
const OUT = path.join(ROOT, 'public', 'media')
const MANIFEST = path.join(ROOT, 'src', 'data', 'media.generated.json')
const HOME = os.homedir()
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

/** @type {Record<string, {appStore?: string, youtube?: string[], playlist?: string, urls?: {url: string, kind: string}[], local?: {file: string, kind: string}[], site?: string, maxShots?: number}>} */
const SOURCES = {
  'preussen-app': { appStore: '6747702715', youtube: ['Tdt04ZoFo2M'], maxShots: 6 },
  'preussen-game': { youtube: ['oof2O67Ksn8'] },
  vyonic: { appStore: '6795037072', maxShots: 6 },
  'preussen-web': { site: 'https://preussen.1648.tech/de/news' },
  hintkit: {
    urls: [
      { url: 'https://raw.githubusercontent.com/Hayyim-K/HintKit/master/Documentation/Images/demo-light.png', kind: 'screen' },
      { url: 'https://raw.githubusercontent.com/Hayyim-K/HintKit/master/Documentation/Images/demo-dark.png', kind: 'screen' },
    ],
  },
  'ar-shape': { appStore: '6578450590' },
  gnome: {
    appStore: '6599855507',
    local: [
      { file: 'Desktop/MyAppData/Gnome/new Achievements/DALL·E Bruegel inspired painting.jpeg', kind: 'art' },
      { file: 'Desktop/MyAppData/Gnome/new Achievements/surreal nose.jpg', kind: 'art' },
    ],
  },
  'ear-postcard': { appStore: '6461267864' },
  'math-kids': { appStore: '6467006533' },
  hayyim21: {
    appStore: '6450484387',
    local: [{ file: 'Desktop/MyAppData/36byHayyimK/AceOfSpades.png', kind: 'art' }],
  },
  synagogues: { appStore: '6450954858' },
  messenger: { youtube: ['M70AYcYPTaU'] },
  ml: { youtube: ['AfYiVDBS-JY'] },
  'space-range': { youtube: ['8d7YOkFdNNY'] },
  wildfires: { playlist: 'PL6_bLzYER11JlO6NQVzz1HTIVA1ENreyB' },
  numbers: { youtube: ['PoW9W_k5fjc'] },
  cirque: { youtube: ['4kOEFE6nv8s'] },
}

async function exists(p) {
  try { await fs.access(p); return true } catch { return false }
}

async function download(url, file) {
  if (await exists(file)) return file
  const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (portfolio-media-script)' } })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  const buf = Buffer.from(await res.arrayBuffer())
  await fs.writeFile(file, buf)
  return file
}

async function json(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.json()
}

async function youtubeThumb(id, dir) {
  for (const name of ['maxresdefault', 'hq720', 'sddefault', 'hqdefault']) {
    const file = path.join(dir, `yt-${id}-${name}.jpg`)
    try {
      await download(`https://i.ytimg.com/vi/${id}/${name}.jpg`, file)
      const meta = await sharp(file).metadata()
      if ((meta.width ?? 0) > 200) return file
    } catch { /* try next size */ }
  }
  return null
}

async function siteShot(url, dir) {
  const shots = []
  for (const [name, size] of [['desktop', '1440,900'], ['mobile', '430,900']]) {
    const file = path.join(dir, `site-${name}.png`)
    if (!(await exists(file))) {
      await run(CHROME, [
        '--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio',
        `--window-size=${size}`, '--virtual-time-budget=8000', `--screenshot=${file}`, url,
      ], { timeout: 60000 })
    }
    shots.push({ file, kind: 'screen' })
  }
  return shots
}

/** 256-bit average hash: near-identical images give near-identical bit strings. */
async function averageHash(file) {
  const px = await sharp(file).resize(16, 16, { fit: 'fill' }).grayscale().raw().toBuffer()
  const mean = px.reduce((a, b) => a + b, 0) / px.length
  return Array.from(px, (v) => (v > mean ? '1' : '0')).join('')
}
const hamming = (a, b) => [...a].filter((c, i) => c !== b[i]).length

/** Grayscale, gentle contrast, trimmed black bars, resized, WebP. */
async function processImage(input, output, kind) {
  let img = sharp(input, { failOn: 'none' }).rotate()
  if (kind === 'video') img = img.trim({ threshold: 18 })
  const max = kind === 'icon' ? 256 : 1100
  const buf = await img
    .resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true })
    .grayscale()
    .normalise({ lower: 1, upper: 99 })
    .linear(1.06, -6)
    .webp({ quality: kind === 'icon' ? 80 : 68 })
    .toBuffer({ resolveWithObject: true })
  await fs.writeFile(output, buf.data)
  return { width: buf.info.width, height: buf.info.height }
}

async function main() {
  await fs.mkdir(CACHE, { recursive: true })
  await fs.mkdir(OUT, { recursive: true })
  const manifest = {}

  for (const [id, src] of Object.entries(SOURCES)) {
    const cache = path.join(CACHE, id)
    const out = path.join(OUT, id)
    await fs.mkdir(cache, { recursive: true })
    await fs.rm(out, { recursive: true, force: true })
    await fs.mkdir(out, { recursive: true })

    /** @type {{file: string, kind: string}[]} */
    const items = []
    let icon = null

    if (src.appStore) {
      const data = await json(`https://itunes.apple.com/lookup?id=${src.appStore}&country=de`)
      const r = data.results?.[0]
      if (r) {
        icon = await download(r.artworkUrl512, path.join(cache, 'icon.jpg'))
        const shots = (r.screenshotUrls ?? []).slice(0, src.maxShots ?? 5)
        for (const [i, url] of shots.entries()) {
          const big = url.replace(/\/\d+x\d+bb\.(\w+)$/, '/600x0w.$1')
          items.push({ file: await download(big, path.join(cache, `shot-${i}.${big.split('.').pop()}`)), kind: 'screen' })
        }
      }
    }
    for (const yt of src.youtube ?? []) {
      const f = await youtubeThumb(yt, cache)
      if (f) items.push({ file: f, kind: 'video' })
    }
    if (src.playlist) {
      try {
        const o = await json(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/playlist?list=${src.playlist}`)}`)
        const m = /\/vi\/([^/]+)\//.exec(o.thumbnail_url ?? '')
        const f = m ? await youtubeThumb(m[1], cache) : await download(o.thumbnail_url, path.join(cache, 'playlist.jpg'))
        if (f) items.push({ file: f, kind: 'video' })
      } catch (e) { console.warn(`  ${id}: playlist thumbnail failed`, e.message) }
    }
    for (const [i, u] of (src.urls ?? []).entries()) {
      items.push({ file: await download(u.url, path.join(cache, `url-${i}${path.extname(u.url) || '.png'}`)), kind: u.kind })
    }
    if (src.site) {
      try { items.push(...(await siteShot(src.site, cache))) } catch (e) { console.warn(`  ${id}: site screenshot failed`, e.message) }
    }
    for (const l of src.local ?? []) {
      const f = path.join(HOME, l.file)
      if (await exists(f)) items.push({ file: f, kind: l.kind })
      else console.warn(`  ${id}: missing local file ${l.file}`)
    }

    const entry = { icon: null, images: [] }
    if (icon) {
      await processImage(icon, path.join(out, 'icon.webp'), 'icon')
      entry.icon = `media/${id}/icon.webp`
    }
    const seen = new Set()
    for (const it of items) {
      // The App Store API sometimes lists the same screenshot twice: skip exact duplicates.
      const hash = await averageHash(it.file)
      if ([...seen].some((h) => hamming(h, hash) <= 10)) continue
      seen.add(hash)
      const name = `${String(entry.images.length + 1).padStart(2, '0')}-${it.kind}.webp`
      const size = await processImage(it.file, path.join(out, name), it.kind)
      entry.images.push({ src: `media/${id}/${name}`, kind: it.kind, ...size })
    }
    manifest[id] = entry
    console.log(`${id.padEnd(14)} ${entry.images.length} images${entry.icon ? ' + icon' : ''}`)
  }

  await fs.writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n')
  console.log(`\nmanifest → ${path.relative(ROOT, MANIFEST)}`)
}

main().catch((e) => { console.error(e); process.exit(1) })
