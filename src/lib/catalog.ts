import type { DistanceId, LevelId, PhaseId } from '../types'

export interface DistanceInfo {
  id: DistanceId
  name: string
  short: string
  weeks: number
  swim: string
  bike: string
  run: string
  raceMin: number
}

export interface LevelInfo {
  id: LevelId
  name: string
  subtitle: string
  blurb: string
}

export interface VolumeRange {
  low: number
  avg: number
  peak: number
}

export const DISTANCES: DistanceInfo[] = [
  {
    id: 'sprint',
    name: 'Sprint',
    short: 'Sprint',
    weeks: 12,
    swim: '750 m',
    bike: '20 km',
    run: '5 km',
    raceMin: 90,
  },
  {
    id: 'olympic',
    name: 'Olympic',
    short: 'Olympic',
    weeks: 16,
    swim: '1.5 km',
    bike: '40 km',
    run: '10 km',
    raceMin: 150,
  },
  {
    id: 'half',
    name: 'Half Distance / 70.3',
    short: '70.3',
    weeks: 18,
    swim: '1.9 km',
    bike: '90 km',
    run: '21.1 km',
    raceMin: 330,
  },
  {
    id: 'full',
    name: 'Full Distance / Ironman',
    short: 'Ironman',
    weeks: 21,
    swim: '3.8 km',
    bike: '180 km',
    run: '42.2 km',
    raceMin: 720,
  },
]

export const LEVELS: LevelInfo[] = [
  {
    id: 0,
    name: 'Level 0',
    subtitle: 'Beginner / Finish',
    blurb: 'Two swims, two rides, two runs, and two days off.',
  },
  {
    id: 1,
    name: 'Level 1',
    subtitle: 'Low Volume',
    blurb: 'Three sessions in each sport with one day off.',
  },
  {
    id: 2,
    name: 'Level 2',
    subtitle: 'Moderate Volume',
    blurb: 'More weekday doubles, a weekly brick, and one day off.',
  },
  {
    id: 3,
    name: 'Level 3',
    subtitle: 'High Volume',
    blurb: 'Highest sustainable load, frequent bricks, and minimal rest.',
  },
]

export const VOLUME: Record<DistanceId, Record<LevelId, VolumeRange>> = {
  sprint: {
    0: { low: 4.0, avg: 5.25, peak: 7.75 },
    1: { low: 5.5, avg: 7.25, peak: 8.75 },
    2: { low: 6.5, avg: 8.5, peak: 10.5 },
    3: { low: 7.25, avg: 9.5, peak: 12 },
  },
  olympic: {
    0: { low: 4.5, avg: 5.75, peak: 8 },
    1: { low: 5.75, avg: 7.5, peak: 9.5 },
    2: { low: 7, avg: 9.25, peak: 12 },
    3: { low: 7.75, avg: 10, peak: 13.25 },
  },
  half: {
    0: { low: 4.75, avg: 6, peak: 10 },
    1: { low: 6, avg: 7.75, peak: 11.25 },
    2: { low: 7.5, avg: 10, peak: 13.5 },
    3: { low: 8.25, avg: 11, peak: 15.25 },
  },
  full: {
    0: { low: 5.5, avg: 7.25, peak: 12.5 },
    1: { low: 7.25, avg: 9.75, peak: 14.25 },
    2: { low: 8.5, avg: 11.25, peak: 16.5 },
    3: { low: 9.5, avg: 12.75, peak: 19 },
  },
}

export function distanceInfo(id: DistanceId): DistanceInfo {
  return DISTANCES.find((item) => item.id === id) ?? DISTANCES[1]!
}

export function levelInfo(id: LevelId): LevelInfo {
  return LEVELS.find((item) => item.id === id) ?? LEVELS[1]!
}

export function phaseForWeek(weekIndex: number, totalWeeks: number): PhaseId {
  const taper = 2
  const peak = totalWeeks >= 21 ? 4 : totalWeeks >= 16 ? 3 : 2
  const remaining = totalWeeks - taper - peak
  const base = Math.round(remaining * 0.5)
  if (weekIndex < base) return 'base'
  if (weekIndex < base + (remaining - base)) return 'build'
  if (weekIndex < totalWeeks - taper) return 'peak'
  return 'taper'
}

export function isRecoveryWeek(weekIndex: number, totalWeeks: number): boolean {
  const weekNumber = weekIndex + 1
  if (weekNumber % 4 !== 0) return false
  return phaseForWeek(weekIndex, totalWeeks) !== 'taper'
}

export function phaseLabel(phase: PhaseId, recovery: boolean): string {
  if (recovery) return `${capitalize(phase)} · Recovery`
  return capitalize(phase)
}

function capitalize(value: string): string {
  return value.slice(0, 1).toUpperCase() + value.slice(1)
}

export const LONG_CAPS: Record<DistanceId, { bike: number; run: number }> = {
  sprint: { bike: 120, run: 60 },
  olympic: { bike: 150, run: 80 },
  half: { bike: 210, run: 120 },
  full: { bike: 300, run: 165 },
}
