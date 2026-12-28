export function formatClock(totalSec: number): string {
  const safe = Math.max(0, Math.round(totalSec))
  const m = Math.floor(safe / 60)
  const s = safe % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function parseClock(value: string): number | null {
  const match = value.trim().match(/^(\d{1,2}):([0-5]\d)$/)
  if (!match) return null
  const minutes = Number(match[1])
  const seconds = Number(match[2])
  const total = minutes * 60 + seconds
  return total > 0 ? total : null
}

export function formatHours(minutes: number): string {
  const hours = minutes / 60
  if (hours < 10) return `${hours.toFixed(1)} h`
  return `${Math.round(hours)} h`
}

export function formatDuration(minutes: number): string {
  const rounded = Math.max(0, Math.round(minutes))
  const h = Math.floor(rounded / 60)
  const m = rounded % 60
  if (h === 0) return `${m} min`
  if (m === 0) return `${h} h`
  return `${h} h ${m} min`
}

export function swimUnit(units: 'imperial' | 'metric'): string {
  return units === 'imperial' ? '100 yd' : '100 m'
}

export function runUnit(units: 'imperial' | 'metric'): string {
  return units === 'imperial' ? 'mi' : 'km'
}

export function convertSwimCss(sec: number, from: 'imperial' | 'metric', to: 'imperial' | 'metric'): number {
  if (from === to) return sec
  // 100 m is about 9.4% longer than 100 yd, so metric CSS is slower.
  return from === 'imperial' ? Math.round(sec * 1.0936) : Math.round(sec / 1.0936)
}

export function convertRunPace(sec: number, from: 'imperial' | 'metric', to: 'imperial' | 'metric'): number {
  if (from === to) return sec
  return from === 'imperial' ? Math.round(sec / 1.60934) : Math.round(sec * 1.60934)
}

export function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step
}
