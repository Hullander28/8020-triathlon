import type { AppState, TrainingPlan, WeekPlan, Workout, WorkoutLog } from '../types'
import { addDays, todayISO } from './dates'
import { isLowZone } from './zones'
import { zoneMinutes } from './workouts'

export interface SplitStats {
  lowMin: number
  qualityMin: number
  lowPct: number
  qualityPct: number
}

export interface VolumeStats {
  swim: number
  bike: number
  run: number
}

export interface ProgressStats {
  weekSplit: SplitStats
  weekSplitIsActual: boolean
  plannedWeekSplit: SplitStats
  planSplit: SplitStats
  weekVolume: VolumeStats
  completionPct: number
  completedSessions: number
  totalSessions: number
  streak: number
}

function logFor(state: AppState, workout: Workout): WorkoutLog | undefined {
  return state.logs[workout.id]
}

function sessionMinutes(workout: Workout, log: WorkoutLog | undefined): number {
  if (log?.durationMin && log.durationMin > 0) return log.durationMin
  return workout.durationMin
}

function addSplit(target: { low: number; quality: number }, workout: Workout, minutes: number): void {
  if (workout.discipline === 'rest' || workout.durationMin <= 0) return
  const zones = zoneMinutes(workout)
  const planned = workout.durationMin || 1
  const scale = minutes / planned
  for (const [zone, zoneMin] of Object.entries(zones)) {
    const scaled = zoneMin * scale
    if (isLowZone(zone as keyof typeof zones)) target.low += scaled
    else target.quality += scaled
  }
}

function toSplit(low: number, quality: number): SplitStats {
  const total = low + quality
  if (total <= 0) return { lowMin: 0, qualityMin: 0, lowPct: 0, qualityPct: 0 }
  return {
    lowMin: Math.round(low),
    qualityMin: Math.round(quality),
    lowPct: Math.round((low / total) * 100),
    qualityPct: Math.round((quality / total) * 100),
  }
}

function addVolume(target: VolumeStats, workout: Workout, minutes: number): void {
  if (workout.discipline === 'rest') return
  const planned = workout.durationMin || 1
  const scale = minutes / planned
  if (workout.swimMin) target.swim += workout.swimMin * scale
  if (workout.bikeMin) target.bike += workout.bikeMin * scale
  if (workout.runMin) target.run += workout.runMin * scale
  if (workout.discipline === 'swim' && !workout.swimMin) target.swim += minutes
  if (workout.discipline === 'bike' && !workout.bikeMin) target.bike += minutes
  if (workout.discipline === 'run' && !workout.runMin) target.run += minutes
}

function trainingSessions(plan: TrainingPlan): Workout[] {
  return plan.weeks.flatMap((week) =>
    week.days.flatMap((day) => day.sessions.filter((session) => session.discipline !== 'rest')),
  )
}

export function weekStats(state: AppState, week: WeekPlan): { split: SplitStats; volume: VolumeStats } {
  const split = { low: 0, quality: 0 }
  const volume: VolumeStats = { swim: 0, bike: 0, run: 0 }
  for (const day of week.days) {
    for (const session of day.sessions) {
      const log = logFor(state, session)
      if (!log?.completed) continue
      const minutes = sessionMinutes(session, log)
      addSplit(split, session, minutes)
      addVolume(volume, session, minutes)
    }
  }
  return { split: toSplit(split.low, split.quality), volume }
}

export function plannedWeekSplit(week: WeekPlan): SplitStats {
  const split = { low: 0, quality: 0 }
  for (const day of week.days) {
    for (const session of day.sessions) {
      addSplit(split, session, session.durationMin)
    }
  }
  return toSplit(split.low, split.quality)
}

export function computeProgress(state: AppState, plan: TrainingPlan, week: WeekPlan): ProgressStats {
  const sessions = trainingSessions(plan)
  const completedSessions = sessions.filter((session) => state.logs[session.id]?.completed).length
  const planSplit = { low: 0, quality: 0 }
  for (const session of sessions) {
    const log = state.logs[session.id]
    if (!log?.completed) continue
    addSplit(planSplit, session, sessionMinutes(session, log))
  }
  const current = weekStats(state, week)
  const actual = current.split.lowMin + current.split.qualityMin > 0
  return {
    weekSplit: actual ? current.split : plannedWeekSplit(week),
    weekSplitIsActual: actual,
    plannedWeekSplit: plannedWeekSplit(week),
    planSplit: toSplit(planSplit.low, planSplit.quality),
    weekVolume: current.volume,
    completionPct: sessions.length === 0 ? 0 : Math.round((completedSessions / sessions.length) * 100),
    completedSessions,
    totalSessions: sessions.length,
    streak: computeStreak(state, plan),
  }
}

export function computeStreak(state: AppState, plan: TrainingPlan): number {
  const today = todayISO()
  let cursor = today
  const start = plan.startDate
  const end = plan.weeks[plan.weeks.length - 1]?.endDate ?? today
  if (today < start) return 0
  if (today > end) cursor = end

  const dayComplete = (iso: string): boolean => {
    const week = plan.weeks.find((item) => iso >= item.startDate && iso <= item.endDate)
    const day = week?.days.find((item) => item.date === iso)
    if (!day) return false
    const sessions = day.sessions.filter((session) => session.discipline !== 'rest')
    if (sessions.length === 0) return true
    return sessions.every((session) => state.logs[session.id]?.completed)
  }

  if (cursor === today && !dayComplete(today)) {
    cursor = addDays(today, -1)
  }

  let streak = 0
  while (cursor >= start) {
    if (!dayComplete(cursor)) break
    streak += 1
    cursor = addDays(cursor, -1)
  }
  return streak
}

export function dayIsComplete(state: AppState, sessions: Workout[]): boolean {
  const training = sessions.filter((session) => session.discipline !== 'rest')
  if (training.length === 0) return true
  return training.every((session) => state.logs[session.id]?.completed)
}
