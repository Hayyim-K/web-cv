/**
 * Every sound on the site is synthesised here with the Web Audio API: no sample files.
 * The context can only start after a user gesture, so `init()` is called from the entrance click.
 */

type Opt = { pan?: number; gain?: number; when?: number }

const rand = (a: number, b: number) => a + Math.random() * (b - a)
const MUTE_KEY = 'limbo:muted'

class AudioEngine {
  ctx: AudioContext | null = null
  private master!: GainNode
  private sfx!: GainNode
  private amb!: GainNode
  private send!: GainNode
  private noise!: AudioBuffer
  private wind: { stop: (t?: number) => void } | null = null
  private beetleAcc = 0
  private beetleLast = 0
  private musicTimer: number | null = null
  muted = typeof localStorage !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1'

  get ready() {
    return this.ctx !== null && this.ctx.state === 'running'
  }

  init() {
    if (this.ctx) {
      void this.ctx.resume()
      return
    }
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    this.ctx = ctx

    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.ratio.value = 4
    this.master = ctx.createGain()
    this.master.gain.value = this.muted ? 0 : 0.9
    this.master.connect(comp).connect(ctx.destination)

    this.sfx = ctx.createGain()
    this.sfx.gain.value = 1
    this.sfx.connect(this.master)
    this.amb = ctx.createGain()
    this.amb.gain.value = 1
    this.amb.connect(this.master)

    const reverb = ctx.createConvolver()
    reverb.buffer = this.impulse(2.8)
    this.send = ctx.createGain()
    this.send.gain.value = 0.32
    this.send.connect(reverb).connect(this.master)

    const len = ctx.sampleRate * 2
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = this.noise.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    void ctx.resume()
  }

  setMuted(m: boolean) {
    this.muted = m
    localStorage.setItem(MUTE_KEY, m ? '1' : '0')
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.master.gain.cancelScheduledValues(t)
    this.master.gain.setTargetAtTime(m ? 0 : 0.9, t, 0.05)
  }

  // ───────────────────────── building blocks ─────────────────────────

  private impulse(seconds: number) {
    const ctx = this.ctx!
    const len = Math.floor(ctx.sampleRate * seconds)
    const buf = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const ch = buf.getChannelData(c)
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2)
    }
    return buf
  }

  private out(o: Opt = {}, reverb = 0): AudioNode {
    const ctx = this.ctx!
    const g = ctx.createGain()
    g.gain.value = o.gain ?? 1
    const p = ctx.createStereoPanner()
    p.pan.value = Math.max(-1, Math.min(1, o.pan ?? 0))
    g.connect(p).connect(this.sfx)
    if (reverb > 0) {
      const s = ctx.createGain()
      s.gain.value = reverb
      p.connect(s).connect(this.send)
    }
    return g
  }

  /** A burst of filtered noise with a fast attack and exponential decay. */
  private burst(dest: AudioNode, t: number, o: { type?: BiquadFilterType; f: number; q?: number; peak: number; decay: number; attack?: number; f2?: number }) {
    const ctx = this.ctx!
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const filt = ctx.createBiquadFilter()
    filt.type = o.type ?? 'bandpass'
    filt.frequency.setValueAtTime(o.f, t)
    if (o.f2) filt.frequency.exponentialRampToValueAtTime(o.f2, t + o.decay)
    filt.Q.value = o.q ?? 1
    const g = ctx.createGain()
    const a = o.attack ?? 0.001
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(o.peak, t + a)
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + o.decay)
    src.connect(filt).connect(g).connect(dest)
    src.start(t, Math.random() * 1.5, a + o.decay + 0.05)
  }

  private tone(dest: AudioNode, t: number, o: { type?: OscillatorType; f: number; f2?: number; peak: number; decay: number; attack?: number }) {
    const ctx = this.ctx!
    const osc = ctx.createOscillator()
    osc.type = o.type ?? 'sine'
    osc.frequency.setValueAtTime(o.f, t)
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + o.decay)
    const g = ctx.createGain()
    const a = o.attack ?? 0.002
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(o.peak, t + a)
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + o.decay)
    osc.connect(g).connect(dest)
    osc.start(t)
    osc.stop(t + a + o.decay + 0.05)
  }

  private can() {
    return this.ctx !== null && !this.muted
  }

  private now(o?: Opt) {
    return this.ctx!.currentTime + (o?.when ?? 0)
  }

  // ───────────────────────── interface sounds ─────────────────────────

  /** Hover: a typewriter key. */
  typeKey(o: Opt = {}) {
    if (!this.can()) return
    const t = this.now(o)
    const d = this.out({ gain: 0.85, ...o }, 0.15)
    const k = rand(0.9, 1.12)
    this.burst(d, t, { f: 2600 * k, q: 1.3, peak: 0.5, decay: 0.022 })
    this.tone(d, t, { f: 150 * k, f2: 80, peak: 0.35, decay: 0.05 })
    this.tone(d, t + 0.004, { f: 3200 * k, peak: 0.035, decay: 0.09 })
  }

  /** Hover out: a dry tick. */
  tick(o: Opt = {}) {
    if (!this.can()) return
    const t = this.now(o)
    this.burst(this.out({ gain: 0.6, ...o }), t, { type: 'highpass', f: 3800, peak: 0.22, decay: 0.008 })
  }

  /** Opening a dossier: a slide projector changing slides. */
  slideOpen() {
    if (!this.can()) return
    const t = this.now()
    const d = this.out({ gain: 0.9 }, 0.2)
    this.burst(d, t, { f: 1900, q: 1.5, peak: 0.45, decay: 0.018 })
    this.burst(d, t + 0.01, { type: 'lowpass', f: 520, peak: 0.12, decay: 0.2, attack: 0.03 })
    this.burst(d, t + 0.17, { f: 720, q: 1.2, peak: 0.55, decay: 0.05 })
    this.tone(d, t + 0.17, { f: 95, f2: 55, peak: 0.45, decay: 0.12 })
  }

  slideClose() {
    if (!this.can()) return
    const t = this.now()
    const d = this.out({ gain: 0.8 }, 0.2)
    this.burst(d, t, { f: 820, q: 1.2, peak: 0.45, decay: 0.04 })
    this.tone(d, t, { f: 80, f2: 50, peak: 0.35, decay: 0.1 })
    this.burst(d, t + 0.12, { f: 2300, q: 1.5, peak: 0.3, decay: 0.015 })
  }

  /** Something flies past: filtered noise swept up or down, panned to where it happens. */
  whoosh(o: Opt & { up?: boolean; dur?: number } = {}) {
    if (!this.can()) return
    const ctx = this.ctx!
    const t = this.now(o)
    const dur = o.dur ?? rand(0.35, 0.7)
    const d = this.out({ gain: 0.55, ...o }, 0.25)
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.Q.value = 0.9
    const [a, b] = o.up === false ? [2200, 300] : [300, 2400]
    f.frequency.setValueAtTime(a * rand(0.8, 1.2), t)
    f.frequency.exponentialRampToValueAtTime(b * rand(0.8, 1.2), t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.5, t + dur * 0.45)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(f).connect(g).connect(d)
    src.start(t, Math.random(), dur + 0.05)
  }

  /** Old wood creaking: a stick-slip buzz through a resonant filter. */
  creak(o: Opt = {}) {
    if (!this.can()) return
    const ctx = this.ctx!
    const t = this.now(o)
    const dur = rand(0.35, 0.6)
    const d = this.out({ gain: 0.5, ...o }, 0.3)
    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    const base = rand(70, 130)
    const steps = 12
    const curve = new Float32Array(steps)
    for (let i = 0; i < steps; i++) curve[i] = base * (1 + Math.sin(i * 1.7) * 0.18 + rand(-0.08, 0.08))
    osc.frequency.setValueCurveAtTime(curve, t, dur)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = rand(700, 1300)
    bp.Q.value = 5
    const g = ctx.createGain()
    const pulses = new Float32Array(40)
    for (let i = 0; i < pulses.length; i++) pulses[i] = Math.random() < 0.55 ? rand(0.05, 0.3) : 0.001
    pulses[0] = 0.001
    pulses[pulses.length - 1] = 0.0001
    g.gain.setValueCurveAtTime(pulses, t, dur)
    osc.connect(bp).connect(g).connect(d)
    osc.start(t)
    osc.stop(t + dur + 0.05)
  }

  /** A paper figure flapping open, like a pop-up book. */
  paperFlap(o: Opt = {}) {
    if (!this.can()) return
    const t = this.now(o)
    const d = this.out({ gain: 0.6, ...o }, 0.1)
    this.burst(d, t, { f: 1400, q: 0.7, peak: 0.35, decay: 0.05 })
    this.burst(d, t + 0.035, { f: 900, q: 0.7, peak: 0.28, decay: 0.07 })
  }

  /** Paper tags rustling in the catalog. */
  rustle(o: Opt = {}) {
    if (!this.can()) return
    const t = this.now(o)
    const d = this.out({ gain: 0.5, ...o })
    this.burst(d, t, { f: 3200, q: 0.5, peak: 0.14, decay: 0.04 })
    this.burst(d, t + 0.025, { f: 2400, q: 0.5, peak: 0.1, decay: 0.03 })
  }

  /** A heavy knife switch and the hum of a spotlight warming up. */
  switchOn() {
    if (!this.can()) return
    const ctx = this.ctx!
    const t = this.now()
    const d = this.out({ gain: 0.85 }, 0.35)
    this.burst(d, t, { type: 'highpass', f: 1500, peak: 0.6, decay: 0.012 })
    this.tone(d, t, { f: 230, peak: 0.2, decay: 0.03 })
    this.tone(d, t, { f: 62, f2: 40, peak: 0.5, decay: 0.16 })
    const hum = ctx.createOscillator()
    hum.type = 'sawtooth'
    hum.frequency.value = 100
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 320
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t + 0.05)
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.2)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3)
    hum.connect(lp).connect(g).connect(d)
    hum.start(t + 0.05)
    hum.stop(t + 1.4)
  }

  switchOff() {
    if (!this.can()) return
    const t = this.now()
    const d = this.out({ gain: 0.7 }, 0.3)
    this.burst(d, t, { type: 'highpass', f: 1200, peak: 0.45, decay: 0.015 })
    this.tone(d, t, { f: 55, f2: 35, peak: 0.35, decay: 0.12 })
  }

  /** Gramophone needle dropping onto the record. */
  needle() {
    if (!this.ctx) return
    const t = this.now()
    const d = this.out({ gain: 0.7 })
    this.tone(d, t, { f: 70, f2: 40, peak: 0.4, decay: 0.15 })
    for (let i = 0; i < 6; i++) this.burst(d, t + i * rand(0.02, 0.06), { type: 'highpass', f: 2500, peak: rand(0.08, 0.25), decay: 0.006 })
  }

  // ───────────────────────── intro ─────────────────────────

  /** Film-leader countdown tick. */
  leaderTick() {
    if (!this.can()) return
    const t = this.now()
    const d = this.out({ gain: 0.7 }, 0.2)
    this.burst(d, t, { f: 1200, q: 2, peak: 0.35, decay: 0.03 })
    this.tone(d, t, { f: 110, f2: 70, peak: 0.25, decay: 0.07 })
  }

  /** The "two-pop": the 1 kHz beep on the 2 of a film leader. */
  twoPop() {
    if (!this.can()) return
    const t = this.now()
    this.tone(this.out({ gain: 0.6 }), t, { f: 1000, peak: 0.3, decay: 0.045, attack: 0.001 })
  }

  /** Wind rising for the whole length of the fall. */
  startWind(duration: number) {
    if (!this.can()) return
    const ctx = this.ctx!
    const t = ctx.currentTime
    const d = this.out({ gain: 1 })
    const make = (type: BiquadFilterType, f0: number, f1: number, q: number, peak: number) => {
      const src = ctx.createBufferSource()
      src.buffer = this.noise
      src.loop = true
      const f = ctx.createBiquadFilter()
      f.type = type
      f.Q.value = q
      f.frequency.setValueAtTime(f0, t)
      f.frequency.exponentialRampToValueAtTime(f1, t + duration)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(peak * 0.25, t + duration * 0.5)
      g.gain.exponentialRampToValueAtTime(peak, t + duration)
      src.connect(f).connect(g).connect(d)
      src.start(t, Math.random())
      return { src, g }
    }
    const parts = [make('bandpass', 250, 1700, 0.7, 0.45), make('lowpass', 120, 380, 0.5, 0.55), make('bandpass', 2600, 5200, 4, 0.06)]
    this.wind = {
      stop: (at?: number) => {
        const s = at ?? ctx.currentTime
        for (const p of parts) {
          p.g.gain.cancelScheduledValues(s)
          p.g.gain.setValueAtTime(p.g.gain.value, s)
          p.g.gain.exponentialRampToValueAtTime(0.0001, s + 0.03)
          p.src.stop(s + 0.1)
        }
      },
    }
  }

  stopWind() {
    this.wind?.stop()
    this.wind = null
  }

  /** Landing: a deep thud, a crunch, then the click of a film splice. */
  impact() {
    this.stopWind()
    if (!this.can()) return
    const t = this.now()
    const d = this.out({ gain: 1 }, 0.5)
    this.tone(d, t, { f: 85, f2: 26, peak: 0.95, decay: 0.9 })
    this.burst(d, t, { type: 'lowpass', f: 260, peak: 0.8, decay: 0.35 })
    this.burst(d, t, { f: 950, q: 0.8, peak: 0.3, decay: 0.08 })
    this.splice(0.55)
  }

  splice(when = 0) {
    if (!this.can()) return
    const t = this.now({ when })
    const d = this.out({ gain: 0.6 })
    this.burst(d, t, { type: 'highpass', f: 2000, peak: 0.4, decay: 0.01 })
    this.burst(d, t + 0.012, { type: 'lowpass', f: 900, peak: 0.2, decay: 0.03 })
  }

  // ───────────────────────── ambience ─────────────────────────

  /** Projector clatter, hum and film crackle, plus a far-away detuned music box. */
  startAmbient() {
    if (!this.ctx || this.musicTimer !== null) return
    const ctx = this.ctx
    const sr = ctx.sampleRate
    const len = sr * 4
    const buf = ctx.createBuffer(2, len, sr)
    for (let c = 0; c < 2; c++) {
      const ch = buf.getChannelData(c)
      for (let i = 0; i < len; i++) {
        const t = i / sr
        // mains hum with harmonics
        ch[i] = 0.05 * Math.sin(2 * Math.PI * 50 * t) + 0.025 * Math.sin(2 * Math.PI * 100 * t + 1) + 0.012 * Math.sin(2 * Math.PI * 150 * t)
        ch[i] += (Math.random() * 2 - 1) * 0.012 // hiss
      }
      // 24 fps shutter clatter
      const frame = sr / 24
      for (let f = 0; f < len / frame; f++) {
        const start = Math.floor(f * frame + (c ? 40 : 0))
        const amp = 0.09 + Math.random() * 0.05
        for (let j = 0; j < 220 && start + j < len; j++) ch[start + j] += (Math.random() * 2 - 1) * amp * Math.exp(-j / 40)
      }
      // crackle
      for (let k = 0; k < 26; k++) {
        const p = Math.floor(Math.random() * (len - 200))
        const amp = Math.random() < 0.15 ? 0.6 : 0.18
        for (let j = 0; j < 30; j++) ch[p + j] += (Math.random() * 2 - 1) * amp * Math.exp(-j / 6)
      }
    }
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.loop = true
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 3800
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.32, ctx.currentTime + 2.5)
    src.connect(lp).connect(g).connect(this.amb)
    src.start()

    // Distant drone: a slowly beating open fifth.
    for (const [f, det] of [[55, -6], [82.4, 5], [110, 9]] as const) {
      const o = ctx.createOscillator()
      o.type = 'triangle'
      o.frequency.value = f
      o.detune.value = det
      const og = ctx.createGain()
      og.gain.value = 0.018
      const lfo = ctx.createOscillator()
      lfo.frequency.value = rand(0.05, 0.12)
      const lg = ctx.createGain()
      lg.gain.value = 0.012
      lfo.connect(lg).connect(og.gain)
      const olp = ctx.createBiquadFilter()
      olp.type = 'lowpass'
      olp.frequency.value = 400
      o.connect(olp).connect(og).connect(this.amb)
      o.start()
      lfo.start()
    }
    this.scheduleMusicBox()
  }

  private scheduleMusicBox() {
    const scale = [0, 2, 3, 5, 7, 8, 11, 12, 14, 15] // harmonic minor
    const play = () => {
      if (this.can()) {
        const ctx = this.ctx!
        const t = ctx.currentTime
        const notes = Math.random() < 0.4 ? 3 : 1
        for (let n = 0; n < notes; n++) {
          const semis = scale[Math.floor(Math.random() * scale.length)]
          const f = 440 * Math.pow(2, (semis + 3) / 12) * (1 + rand(-0.012, 0.012))
          const d = this.out({ gain: 0.11, pan: rand(-0.7, 0.7) }, 0.9)
          const at = t + n * rand(0.28, 0.45)
          this.tone(d, at, { f, f2: f * 0.985, peak: 0.25, decay: 2.4 })
          this.tone(d, at, { type: 'triangle', f: f * 2.01, peak: 0.06, decay: 0.9 })
        }
      }
      this.musicTimer = window.setTimeout(play, rand(5000, 11000))
    }
    this.musicTimer = window.setTimeout(play, 4000)
  }

  // ───────────────────────── the beetle ─────────────────────────

  /**
   * Called every frame with the scroll speed (pages per second).
   * Emits tiny scratch grains at a rate proportional to the speed: a beetle in a matchbox.
   */
  beetle(speed: number) {
    if (!this.can()) return
    const ctx = this.ctx!
    const now = ctx.currentTime
    const dt = Math.min(0.1, now - this.beetleLast)
    this.beetleLast = now
    const s = Math.min(1, Math.abs(speed) / 3)
    if (s < 0.02) {
      this.beetleAcc = 0
      return
    }
    this.beetleAcc += dt * (8 + 90 * s)
    let d: AudioNode | null = null
    while (this.beetleAcc >= 1) {
      this.beetleAcc -= 1
      d ??= this.out({ gain: 0.5 + s * 0.5, pan: 0.55 })
      const t = now + Math.random() * 0.03
      this.burst(d, t, { f: rand(2200, 6500), q: rand(2, 6), peak: rand(0.05, 0.22) * (0.4 + s), decay: rand(0.004, 0.016) })
      if (Math.random() < 0.12) this.burst(d, t, { type: 'lowpass', f: 420, peak: 0.18 * (0.5 + s), decay: 0.025 })
    }
  }
}

export const audio = new AudioEngine()
