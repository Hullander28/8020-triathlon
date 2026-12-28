export type Units = 'imperial' | 'metric'
export type DistanceId = 'sprint' | 'olympic' | 'half' | 'full'
export type LevelId = 0 | 1 | 2 | 3
export type PhaseId = 'base' | 'build' | 'peak' | 'taper'
export type Discipline = 'swim' | 'bike' | 'run' | 'brick' | 'rest' | 'race'
export type ZoneId = '1' | '2' | 'X' | '3' | 'Y' | '4' | '5'
export type TabId = 'today' | 'plan' | 'zones' | 'progress'

export interface Thresholds {
  swimCssSec: number
  bikeFtp: number
  bikeLthr: number
  runThresholdSec: number
  runLthr: number
}

export interface ZoneBand {
  id: ZoneId
  name: string
  intensity: 'low' | 'moderate' | 'high' | 'transition'
  lowLabel: string
  highLabel: string
  cue: string
}

export interface Segment {
  label: string
  detail: string
  minutes: number
  zone: ZoneId
}

export interface Workout {
  id: string
  discipline: Discipline
  code: string
  title: string
  durationMin: number
  segments: Segment[]
  bikeMin?: number
  runMin?: number
  swimMin?: number
  focus: string
}

export interface DayPlan {
  date: string
  weekday: string
  originalIndex: number
  sessions: Workout[]
}

export interface WeekPlan {
  index: number
  phase: PhaseId
  recovery: boolean
  label: string
  startDate: string
  endDate: string
  days: DayPlan[]
  plannedMin: number
}

export interface TrainingPlan {
  distance: DistanceId
  level: LevelId
  raceDate: string
  startDate: string
  weeks: WeekPlan[]
}

export interface WorkoutLog {
  completed: boolean
  durationMin: number | null
  rpe: number | null
  notes: string
  completedAt: string | null
}

export interface AppState {
  version: 1
  units: Units
  distance: DistanceId
  level: LevelId
  raceDate: string
  thresholdsImperial: Thresholds
  thresholdsMetric: Thresholds
  swaps: Record<string, number[]>
  logs: Record<string, WorkoutLog>
}
