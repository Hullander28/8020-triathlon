import type { AppState, DistanceId, LevelId, Thresholds, Units, WorkoutLog } from '../types'
import { defaultRaceDate } from './dates'
import { distanceInfo } from './catalog'
import { defaultThresholds } from './zones'

export const STORAGE_KEY = '8020-triathlon-v1'

export function emptyLog(): WorkoutLog {
  return {
    completed: false,
    durationMin: null,
    rpe: null,
    notes: '',
    completedAt: null,
  }
}

export function defaultState(now = new Date()): AppState {
  const distance: DistanceId = 'olympic'
  const level: LevelId = 1
  return {
    version: 1,
    units: 'imperial',
    distance,
    level,
    raceDate: defaultRaceDate(distanceInfo(distance).weeks, now),
    thresholdsImperial: defaultThresholds('imperial'),
    thresholdsMetric: defaultThresholds('metric'),
    swaps: {},
    logs: {},
  }
}

function isUnits(value: unknown): value is Units {
  return value === 'imperial' || value === 'metric'
}

function isDistance(value: unknown): value is DistanceId {
  return value === 'sprint' || value === 'olympic' || value === 'half' || value === 'full'
}

function isLevel(value: unknown): value is LevelId {
  return value === 0 || value === 1 || value === 2 || value === 3
}

function readThresholds(value: unknown, fallback: Thresholds): Thresholds {
  if (!value || typeof value !== 'object') return fallback
  const raw = value as Partial<Thresholds>
  return {
    swimCssSec: positive(raw.swimCssSec, fallback.swimCssSec),
    bikeFtp: positive(raw.bikeFtp, fallback.bikeFtp),
    bikeLthr: positive(raw.bikeLthr, fallback.bikeLthr),
    runThresholdSec: positive(raw.runThresholdSec, fallback.runThresholdSec),
    runLthr: positive(raw.runLthr, fallback.runLthr),
  }
}

function positive(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback
}

function readLogs(value: unknown): Record<string, WorkoutLog> {
  if (!value || typeof value !== 'object') return {}
  const out: Record<string, WorkoutLog> = {}
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if (!item || typeof item !== 'object') continue
    const raw = item as Partial<WorkoutLog>
    out[key] = {
      completed: Boolean(raw.completed),
      durationMin: typeof raw.durationMin === 'number' ? raw.durationMin : null,
      rpe: typeof raw.rpe === 'number' ? raw.rpe : null,
      notes: typeof raw.notes === 'string' ? raw.notes : '',
      completedAt: typeof raw.completedAt === 'string' ? raw.completedAt : null,
    }
  }
  return out
}

function readSwaps(value: unknown): Record<string, number[]> {
  if (!value || typeof value !== 'object') return {}
  const out: Record<string, number[]> = {}
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if (!Array.isArray(item) || item.length !== 7) continue
    if (item.every((n) => typeof n === 'number' && n >= 0 && n <= 6)) {
      out[key] = item as number[]
    }
  }
  return out
}

export function parseState(value: unknown): AppState | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Partial<AppState>
  const fallback = defaultState()
  if (raw.version !== 1) return null
  return {
    version: 1,
    units: isUnits(raw.units) ? raw.units : fallback.units,
    distance: isDistance(raw.distance) ? raw.distance : fallback.distance,
    level: isLevel(raw.level) ? raw.level : fallback.level,
    raceDate: typeof raw.raceDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.raceDate) ? raw.raceDate : fallback.raceDate,
    thresholdsImperial: readThresholds(raw.thresholdsImperial, fallback.thresholdsImperial),
    thresholdsMetric: readThresholds(raw.thresholdsMetric, fallback.thresholdsMetric),
    swaps: readSwaps(raw.swaps),
    logs: readLogs(raw.logs),
  }
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    return parseState(JSON.parse(raw) as unknown) ?? defaultState()
  } catch {
    return defaultState()
  }
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function exportState(state: AppState): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: '8020-triathlon',
      state,
    },
    null,
    2,
  )
}

export function importState(text: string): AppState | null {
  try {
    const parsed = JSON.parse(text) as unknown
    if (parsed && typeof parsed === 'object' && 'state' in parsed) {
      return parseState((parsed as { state: unknown }).state)
    }
    return parseState(parsed)
  } catch {
    return null
  }
}

export function activeThresholds(state: AppState): Thresholds {
  return state.units === 'metric' ? state.thresholdsMetric : state.thresholdsImperial
}
