import type {
  DayPlan,
  Discipline,
  DistanceId,
  LevelId,
  PhaseId,
  TrainingPlan,
  WeekPlan,
  Workout,
} from '../types'
import {
  distanceInfo,
  isRecoveryWeek,
  LONG_CAPS,
  phaseForWeek,
  phaseLabel,
  VOLUME,
} from './catalog'
import { addDays, startOfWeekMonday, weekdayShort } from './dates'
import { buildWorkout, type SessionKind } from './workouts'

interface Slot {
  discipline: Discipline
  kind: SessionKind
  minutes: number
}

function qualityKind(phase: PhaseId, weekIndex: number): SessionKind {
  if (phase === 'base') return weekIndex % 2 === 0 ? 'foundation' : 'tempo'
  if (phase === 'build') return weekIndex % 2 === 0 ? 'cruise' : 'tempo'
  if (phase === 'peak') return weekIndex % 2 === 0 ? 'racepace' : 'speed'
  return 'openers'
}

function longKind(phase: PhaseId): SessionKind {
  if (phase === 'taper') return 'foundation'
  if (phase === 'peak') return 'long'
  return 'long'
}

function brickOrLong(phase: PhaseId, level: LevelId, weekIndex: number): SessionKind {
  if (phase === 'taper') return 'foundation'
  if (level === 0) return phase === 'base' ? 'long' : weekIndex % 2 === 0 ? 'brick' : 'long'
  if (level === 1) return phase === 'base' && weekIndex < 2 ? 'long' : 'brick'
  return 'brick'
}

function slotsForLevel(level: LevelId, phase: PhaseId, weekIndex: number, distance: DistanceId): Slot[][] {
  const q = qualityKind(phase, weekIndex)
  const long = longKind(phase)
  const weekend = brickOrLong(phase, level, weekIndex)
  const caps = LONG_CAPS[distance]
  const taper = phase === 'taper'
  const easy: SessionKind = taper ? 'recovery' : 'foundation'

  if (level === 0) {
    return [
      [{ discipline: 'rest', kind: 'rest', minutes: 0 }],
      [{ discipline: 'swim', kind: taper ? 'openers' : 'technique', minutes: taper ? 30 : 40 }],
      [{ discipline: 'bike', kind: easy, minutes: taper ? 35 : 50 }],
      [{ discipline: 'run', kind: q === 'foundation' ? easy : q, minutes: taper ? 30 : 40 }],
      [{ discipline: 'rest', kind: 'rest', minutes: 0 }],
      [{ discipline: weekend === 'brick' ? 'brick' : 'bike', kind: weekend, minutes: taper ? 40 : Math.min(caps.bike, 80) }],
      [{ discipline: 'run', kind: long, minutes: taper ? 30 : Math.min(caps.run, 55) }],
    ]
  }

  if (level === 1) {
    return [
      [{ discipline: 'rest', kind: 'rest', minutes: 0 }],
      [{ discipline: 'swim', kind: taper ? 'openers' : 'foundation', minutes: taper ? 30 : 45 }],
      [{ discipline: 'bike', kind: q === 'foundation' ? easy : q, minutes: taper ? 40 : 60 }],
      [{ discipline: 'run', kind: easy, minutes: taper ? 30 : 40 }],
      [
        { discipline: 'swim', kind: 'technique', minutes: taper ? 25 : 35 },
        { discipline: 'bike', kind: easy, minutes: taper ? 30 : 40 },
      ],
      [{ discipline: weekend === 'brick' ? 'brick' : 'bike', kind: weekend, minutes: taper ? 45 : Math.min(caps.bike, 95) }],
      [
        { discipline: 'run', kind: long, minutes: taper ? 30 : Math.min(caps.run, 65) },
        { discipline: 'swim', kind: 'recovery', minutes: taper ? 20 : 30 },
      ],
    ]
  }

  if (level === 2) {
    return [
      [{ discipline: 'rest', kind: 'rest', minutes: 0 }],
      [
        { discipline: 'swim', kind: taper ? 'openers' : 'foundation', minutes: taper ? 35 : 50 },
        { discipline: 'run', kind: easy, minutes: taper ? 25 : 35 },
      ],
      [{ discipline: 'bike', kind: q === 'foundation' ? 'tempo' : q, minutes: taper ? 40 : 70 }],
      [{ discipline: 'swim', kind: 'technique', minutes: taper ? 30 : 40 }],
      [
        { discipline: 'bike', kind: easy, minutes: taper ? 30 : 50 },
        { discipline: 'run', kind: q === 'foundation' ? 'tempo' : q, minutes: taper ? 30 : 45 },
      ],
      [{ discipline: 'brick', kind: taper ? 'foundation' : 'brick', minutes: taper ? 50 : Math.min(caps.bike + 20, 120) }],
      [
        { discipline: 'run', kind: long, minutes: taper ? 35 : Math.min(caps.run, 80) },
        { discipline: 'swim', kind: 'recovery', minutes: taper ? 20 : 30 },
      ],
    ]
  }

  return [
    [{ discipline: 'swim', kind: taper ? 'recovery' : 'foundation', minutes: taper ? 30 : 45 }],
    [{ discipline: 'bike', kind: q === 'foundation' ? 'tempo' : q, minutes: taper ? 45 : 75 }],
    [
      { discipline: 'run', kind: easy, minutes: taper ? 30 : 45 },
      { discipline: 'swim', kind: 'technique', minutes: taper ? 25 : 40 },
    ],
    [{ discipline: 'bike', kind: phase === 'base' ? 'foundation' : 'cruise', minutes: taper ? 35 : 65 }],
    [{ discipline: 'run', kind: q === 'foundation' ? 'tempo' : q, minutes: taper ? 30 : 50 }],
    [{ discipline: 'brick', kind: taper ? 'openers' : 'brick', minutes: taper ? 40 : Math.min(caps.bike + 25, 140) }],
    [
      { discipline: 'run', kind: long, minutes: taper ? 35 : Math.min(caps.run, 95) },
      { discipline: 'swim', kind: 'recovery', minutes: taper ? 20 : 35 },
    ],
  ]
}

function raceWeekSlots(raceWeekday: number, distance: DistanceId, level: LevelId): Slot[][] {
  const days: Slot[][] = Array.from({ length: 7 }, () => [{ discipline: 'rest', kind: 'rest', minutes: 0 }])
  const short = level === 0 ? 25 : 30

  for (let i = 0; i < 7; i += 1) {
    if (i === raceWeekday) {
      days[i] = [{ discipline: 'race', kind: 'race', minutes: distanceInfo(distance).raceMin }]
    } else if (i === raceWeekday - 1) {
      days[i] = [{ discipline: 'bike', kind: 'openers', minutes: short }]
    } else if (i === raceWeekday - 2) {
      days[i] = [{ discipline: 'rest', kind: 'rest', minutes: 0 }]
    } else if (i < raceWeekday) {
      const cycle: Slot[] = [
        { discipline: 'swim', kind: 'openers', minutes: short },
        { discipline: 'run', kind: 'recovery', minutes: short },
        { discipline: 'bike', kind: 'foundation', minutes: short + 10 },
      ]
      days[i] = [cycle[i % cycle.length]!]
    } else {
      days[i] = [{ discipline: 'rest', kind: 'rest', minutes: 0 }]
    }
  }
  return days
}

function targetMinutes(
  distance: DistanceId,
  level: LevelId,
  phase: PhaseId,
  recovery: boolean,
  weekIndex: number,
  totalWeeks: number,
): number {
  const volume = VOLUME[distance][level]
  let hours = volume.avg
  if (phase === 'base') hours = volume.avg * 0.88
  if (phase === 'build') hours = volume.avg
  if (phase === 'peak') hours = volume.peak * 0.92
  if (phase === 'taper') hours = weekIndex === totalWeeks - 1 ? volume.avg * 0.35 : volume.avg * 0.58
  if (recovery) hours *= 0.7
  return Math.round(hours * 60)
}

function scaleSlots(days: Slot[][], target: number, distance: DistanceId): Slot[][] {
  const raw = days.flat().reduce((sum, slot) => sum + slot.minutes, 0)
  if (raw <= 0) return days
  const factor = target / raw
  const caps = LONG_CAPS[distance]
  return days.map((slots) =>
    slots.map((slot) => {
      if (slot.kind === 'rest' || slot.kind === 'race') return slot
      let minutes = Math.max(20, Math.round((slot.minutes * factor) / 5) * 5)
      if (slot.kind === 'long' && slot.discipline === 'bike') minutes = Math.min(minutes, caps.bike)
      if (slot.kind === 'long' && slot.discipline === 'run') minutes = Math.min(minutes, caps.run)
      if (slot.kind === 'brick') minutes = Math.min(minutes, caps.bike + Math.round(caps.run * 0.4))
      return { ...slot, minutes }
    }),
  )
}

function workoutId(distance: DistanceId, level: LevelId, raceDate: string, week: number, day: number, slot: number): string {
  return `${distance}-L${level}-${raceDate}-w${week}-d${day}-s${slot}`
}

export function planKey(distance: DistanceId, level: LevelId, raceDate: string): string {
  return `${distance}-L${level}-${raceDate}`
}

export function buildPlan(distance: DistanceId, level: LevelId, raceDate: string): TrainingPlan {
  const info = distanceInfo(distance)
  const raceMonday = startOfWeekMonday(raceDate)
  const startDate = addDays(raceMonday, -(info.weeks - 1) * 7)
  const raceWeekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(weekdayShort(raceDate))
  const weeks: WeekPlan[] = []

  for (let week = 0; week < info.weeks; week += 1) {
    const phase = phaseForWeek(week, info.weeks)
    const recovery = isRecoveryWeek(week, info.weeks)
    const weekStart = addDays(startDate, week * 7)
    const isRaceWeek = week === info.weeks - 1
    let slots = isRaceWeek
      ? raceWeekSlots(raceWeekday < 0 ? 5 : raceWeekday, distance, level)
      : slotsForLevel(level, recovery ? 'base' : phase, week, distance)

    if (recovery && !isRaceWeek) {
      slots = slots.map((day) =>
        day.map((slot) =>
          slot.kind === 'rest' || slot.kind === 'race'
            ? slot
            : {
                ...slot,
                kind: slot.kind === 'long' || slot.kind === 'brick' ? 'foundation' : 'recovery',
              },
        ),
      )
    }

    if (!isRaceWeek) {
      slots = scaleSlots(slots, targetMinutes(distance, level, phase, recovery, week, info.weeks), distance)
    }

    const days: DayPlan[] = slots.map((daySlots, dayIndex) => {
      const date = addDays(weekStart, dayIndex)
      const sessions: Workout[] = daySlots.map((slot, slotIndex) =>
        buildWorkout({
          id: workoutId(distance, level, raceDate, week, dayIndex, slotIndex),
          kind: slot.kind,
          discipline: slot.discipline,
          minutes: slot.minutes,
          phase,
          distance,
        }),
      )
      return {
        date,
        weekday: weekdayShort(date),
        originalIndex: dayIndex,
        sessions,
      }
    })

    const plannedMin = days.reduce(
      (sum, day) => sum + day.sessions.reduce((inner, session) => inner + session.durationMin, 0),
      0,
    )

    weeks.push({
      index: week,
      phase,
      recovery,
      label: phaseLabel(phase, recovery),
      startDate: weekStart,
      endDate: addDays(weekStart, 6),
      days,
      plannedMin,
    })
  }

  return {
    distance,
    level,
    raceDate,
    startDate,
    weeks,
  }
}

export function applySwaps(plan: TrainingPlan, swaps: Record<string, number[]>): TrainingPlan {
  const key = planKey(plan.distance, plan.level, plan.raceDate)
  return {
    ...plan,
    weeks: plan.weeks.map((week) => {
      const order = swaps[`${key}:${week.index}`]
      if (!order || order.length !== 7) return week
      const days = order.map((originalIndex, newIndex) => {
        const source = week.days[originalIndex] ?? week.days[newIndex]!
        const date = week.days[newIndex]!.date
        return {
          ...source,
          date,
          weekday: weekdayShort(date),
        }
      })
      return { ...week, days }
    }),
  }
}

export function swapDays(order: number[] | undefined, a: number, b: number): number[] {
  const next = order && order.length === 7 ? [...order] : [0, 1, 2, 3, 4, 5, 6]
  const tmp = next[a]!
  next[a] = next[b]!
  next[b] = tmp
  return next
}

export function findDay(plan: TrainingPlan, iso: string): { week: WeekPlan; day: DayPlan } | null {
  for (const week of plan.weeks) {
    const day = week.days.find((item) => item.date === iso)
    if (day) return { week, day }
  }
  return null
}

export function weekIndexForDate(plan: TrainingPlan, iso: string): number {
  const found = plan.weeks.findIndex((week) => iso >= week.startDate && iso <= week.endDate)
  if (found >= 0) return found
  if (iso < plan.startDate) return 0
  return plan.weeks.length - 1
}
