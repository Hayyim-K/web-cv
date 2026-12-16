import * as THREE from 'three'
import { iconSvg, INK, PAPER, type DecorId } from '../icons/icons'
import type { IconId } from '../data/projects'

export const FIG_W = 512
export const FIG_H = 640

const loadSvg = (svg: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  })

let fontsReady: Promise<unknown> | null = null
export function ensureFonts() {
  fontsReady ??= Promise.all([
    document.fonts.load('32px "Special Elite"'),
    document.fonts.load('32px "IM Fell English"'),
  ]).catch(() => undefined)
  return fontsReady
}

function drawTag(ctx: CanvasRenderingContext2D, text: string, cx: number, cy: number, maxW: number) {
  let size = 36
  ctx.font = `${size}px "Special Elite", "Courier New", monospace`
  while (ctx.measureText(text).width > maxW - 44 && size > 18) {
    size -= 1
    ctx.font = `${size}px "Special Elite", "Courier New", monospace`
  }
  const w = Math.min(maxW, ctx.measureText(text).width + 44)
  const h = size + 30
  ctx.save()
  ctx.translate(cx, cy)
  ctx.fillStyle = PAPER
  ctx.strokeStyle = INK
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.rect(-w / 2, -h / 2, w, h)
  ctx.fill()
  ctx.stroke()
  ctx.lineWidth = 1.5
  ctx.strokeRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12)
  ctx.fillStyle = INK
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 0, 2)
  ctx.restore()
}

function toTexture(canvas: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** A paper figure: the engraving on top, a typewritten label tag underneath. */
export async function figureTexture(icon: IconId | null, label: string) {
  await ensureFonts()
  const c = document.createElement('canvas')
  c.width = FIG_W
  c.height = FIG_H
  const ctx = c.getContext('2d')!
  if (icon) ctx.drawImage(await loadSvg(iconSvg(icon)), 0, 0, 512, 512)
  drawTag(ctx, label, FIG_W / 2, 586, 500)
  return toTexture(c)
}

export async function decorTexture(id: DecorId) {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  c.getContext('2d')!.drawImage(await loadSvg(iconSvg(id)), 0, 0, 512, 512)
  return toTexture(c)
}

/** Black-and-white chevron floor, a nod to a certain red room. */
export function chevronTexture() {
  const s = 256
  const c = document.createElement('canvas')
  c.width = c.height = s
  const ctx = c.getContext('2d')!
  const img = ctx.createImageData(s, s)
  for (let y = 0; y < s; y++)
    for (let x = 0; x < s; x++) {
      const zig = Math.abs((x % 128) - 64)
      const band = Math.floor((y + zig) / 32) % 2
      const v = band ? 104 : 14
      const n = (Math.random() - 0.5) * 10
      const i = (y * s + x) * 4
      img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.max(0, Math.min(255, v + n))
      img.data[i + 3] = 255
    }
  ctx.putImageData(img, 0, 0)
  const t = toTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  return t
}

/** Velvet curtain folds. */
export function curtainTexture() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 256
  const ctx = c.getContext('2d')!
  for (let x = 0; x < c.width; x++) {
    const f = 0.5 + 0.5 * Math.sin(x / 9) * Math.sin(x / 23 + 1) + 0.15 * Math.sin(x / 3.1)
    const v = Math.floor(18 + f * 70)
    ctx.fillStyle = `rgb(${v},${v},${v})`
    ctx.fillRect(x, 0, 1, c.height)
  }
  const g = ctx.createLinearGradient(0, 0, 0, c.height)
  g.addColorStop(0, 'rgba(0,0,0,0.85)')
  g.addColorStop(0.35, 'rgba(0,0,0,0)')
  g.addColorStop(1, 'rgba(0,0,0,0.3)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, c.width, c.height)
  const t = toTexture(c)
  t.wrapS = THREE.RepeatWrapping
  return t
}

/** Soft radial blob: pools of light, shadows, spotlights. */
export function radialTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  g.addColorStop(0, inner)
  g.addColorStop(1, outer)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  return toTexture(c)
}

/** Vertical beam: bright at the top, fading out at the bottom and at the sides. */
export function beamTexture() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 256
  const ctx = c.getContext('2d')!
  for (let x = 0; x < 128; x++) {
    const edge = Math.sin((x / 127) * Math.PI)
    const g = ctx.createLinearGradient(0, 0, 0, 256)
    g.addColorStop(0, `rgba(255,255,255,${0.0})`)
    g.addColorStop(0.15, `rgba(255,255,255,${0.55 * edge * edge})`)
    g.addColorStop(1, `rgba(255,255,255,${0.12 * edge})`)
    ctx.fillStyle = g
    ctx.fillRect(x, 0, 1, 256)
  }
  return toTexture(c)
}

/** A cloud: overlapping soft blobs. */
export function cloudTexture(seed: number) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')!
  let r = seed
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280)
  for (let i = 0; i < 26; i++) {
    const x = 60 + rnd() * 136
    const y = 70 + rnd() * 116
    const rad = 30 + rnd() * 50
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad)
    const v = Math.floor(170 + rnd() * 80)
    g.addColorStop(0, `rgba(${v},${v},${v},0.32)`)
    g.addColorStop(1, `rgba(${v},${v},${v},0)`)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
  }
  return toTexture(c)
}

/** Matcap for the polyhedron's balls and rods: an etched, lit sphere. */
export function matcapTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(96, 84, 8, 128, 128, 128)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.45, '#d8d8d2')
  g.addColorStop(0.85, '#5a5a5a')
  g.addColorStop(1, '#151515')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  return toTexture(c)
}
