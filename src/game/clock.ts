export const stepMs = 1_000
const maxCatchupMs = 5 * stepMs

export function createClock(step: () => void) {
  let last: number | undefined
  let remainder = 0

  return {
    update(now: number) {
      const elapsed = last === undefined ? 0 : now - last
      last = now
      remainder += Math.max(0, Math.min(elapsed, maxCatchupMs))
      while (remainder >= stepMs) {
        remainder -= stepMs
        step()
      }
    },
    suspend() {
      last = undefined
    },
    reset() {
      last = undefined
      remainder = 0
    },
  }
}
