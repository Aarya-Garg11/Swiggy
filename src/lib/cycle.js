// Period Pantry "cycle buddy". A simple calendar estimate, stored only on this
// device. Cycles naturally vary, so predictions are shown as a ±2 day window.
// Not a medical, fertility or contraceptive tool.
import { parseYmd, ymd } from './mess.js'

const DAY = 86400000
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime() }

export function cycleStatus(cycle, now = startOfToday()) {
  if (!cycle?.lastStart) return null
  const len = Math.min(45, Math.max(21, cycle.cycleLen || 28))
  const periodLen = Math.min(10, Math.max(2, cycle.periodLen || 5))
  const start = parseYmd(cycle.lastStart).getTime()
  if (start > now) return { invalid: true }
  const since = Math.round((now - start) / DAY)
  const cyclesPassed = Math.floor(since / len)
  const currentStart = start + cyclesPassed * len * DAY
  const day = since - cyclesPassed * len + 1 // 1-based day of the current (estimated) cycle
  const next = currentStart + len * DAY
  const daysToNext = Math.round((next - now) / DAY)
  const onPeriod = day <= periodLen
  return {
    day, len, periodLen, onPeriod,
    periodDay: onPeriod ? day : null,
    next: new Date(next), windowFrom: new Date(next - 2 * DAY), windowTo: new Date(next + 2 * DAY),
    daysToNext,
    restockSoon: !onPeriod && daysToNext <= 4,
    stale: cyclesPassed >= 2, // last logged start is old → estimate is less reliable
  }
}

export const fmtDay = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
export const todayYmd = () => ymd(new Date())
