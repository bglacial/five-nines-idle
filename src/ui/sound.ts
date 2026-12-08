export type SoundName =
  'click' | 'buy' | 'contract' | 'milestone' | 'incident' | 'achievement' | 'error' | 'victory' | 'challenge'

const recipes: Readonly<Record<SoundName, ReadonlyArray<readonly [number, number, number, OscillatorType]>>> = {
  click: [[320, 0, 0.05, 'square']],
  buy: [
    [440, 0, 0.07, 'sine'],
    [660, 0.07, 0.09, 'sine'],
  ],
  contract: [
    [392, 0, 0.07, 'triangle'],
    [523, 0.07, 0.07, 'triangle'],
    [659, 0.14, 0.1, 'triangle'],
  ],
  milestone: [
    [523, 0, 0.09, 'triangle'],
    [659, 0.09, 0.09, 'triangle'],
    [784, 0.18, 0.16, 'triangle'],
  ],
  incident: [
    [300, 0, 0.12, 'sawtooth'],
    [240, 0.14, 0.12, 'sawtooth'],
    [300, 0.28, 0.12, 'sawtooth'],
  ],
  achievement: [
    [880, 0, 0.06, 'sine'],
    [1174, 0.06, 0.06, 'sine'],
    [1568, 0.12, 0.1, 'sine'],
  ],
  error: [[110, 0, 0.12, 'sawtooth']],
  victory: [
    [523, 0, 0.12, 'triangle'],
    [659, 0.12, 0.12, 'triangle'],
    [784, 0.24, 0.12, 'triangle'],
    [1046, 0.36, 0.3, 'triangle'],
  ],
  challenge: [
    [330, 0, 0.08, 'square'],
    [440, 0.08, 0.1, 'square'],
  ],
}

export function createSound(isMuted: () => boolean) {
  let context: AudioContext | undefined
  return {
    play(name: SoundName) {
      if (isMuted()) return
      try {
        context ??= new AudioContext()
        if (context.state === 'suspended') void context.resume()
        const now = context.currentTime
        for (const [frequency, start, duration, type] of recipes[name]) {
          const oscillator = context.createOscillator()
          const gain = context.createGain()
          oscillator.type = type
          oscillator.frequency.value = frequency
          gain.gain.setValueAtTime(0.0001, now + start)
          gain.gain.exponentialRampToValueAtTime(0.12, now + start + 0.01)
          gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration)
          oscillator.connect(gain)
          gain.connect(context.destination)
          oscillator.start(now + start)
          oscillator.stop(now + start + duration + 0.02)
        }
      } catch {
        // Audio unavailable: the game simply stays silent.
      }
    },
  }
}
