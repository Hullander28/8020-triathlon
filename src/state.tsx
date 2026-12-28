import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type {
  AppState,
  DistanceId,
  LevelId,
  TabId,
  Thresholds,
  TrainingPlan,
  Units,
  WorkoutLog,
} from './types'
import { distanceInfo } from './lib/catalog'
import { defaultRaceDate, todayISO } from './lib/dates'
import { applySwaps, buildPlan, planKey, swapDays, weekIndexForDate } from './lib/plan'
import {
  activeThresholds,
  emptyLog,
  exportState,
  importState,
  loadState,
  saveState,
} from './lib/storage'
import { convertRunPace, convertSwimCss } from './lib/format'
import { computeZones, type ComputedZones } from './lib/zones'

interface Store {
  state: AppState
  plan: TrainingPlan
  zones: ComputedZones
  tab: TabId
  weekIndex: number
  selectedDate: string
  setTab: (tab: TabId) => void
  setWeekIndex: (index: number) => void
  setSelectedDate: (iso: string) => void
  jumpToToday: () => void
  setDistance: (distance: DistanceId) => void
  setLevel: (level: LevelId) => void
  setRaceDate: (raceDate: string) => void
  setUnits: (units: Units) => void
  setThresholds: (patch: Partial<Thresholds>) => void
  toggleComplete: (workoutId: string) => void
  updateLog: (workoutId: string, patch: Partial<WorkoutLog>) => void
  swapWeekDays: (weekIndex: number, a: number, b: number) => void
  resetSwaps: (weekIndex: number) => void
  exportBackup: () => void
  importBackup: (text: string) => boolean
  resetLogs: () => void
}

const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState())
  const [tab, setTab] = useState<TabId>('today')
  const plan = useMemo(
    () => applySwaps(buildPlan(state.distance, state.level, state.raceDate), state.swaps),
    [state.distance, state.level, state.raceDate, state.swaps],
  )
  const [weekIndex, setWeekIndex] = useState(() => weekIndexForDate(plan, todayISO()))
  const [selectedDate, setSelectedDate] = useState(() => todayISO())
  const safeWeekIndex = Math.min(weekIndex, plan.weeks.length - 1)

  useEffect(() => {
    saveState(state)
  }, [state])

  const zones = useMemo(
    () => computeZones(activeThresholds(state), state.units),
    [state],
  )

  const value = useMemo<Store>(() => {
    const patch = (updater: (prev: AppState) => AppState) => setState(updater)

    return {
      state,
      plan,
      zones,
      tab,
      weekIndex: safeWeekIndex,
      selectedDate,
      setTab,
      setWeekIndex,
      setSelectedDate,
      jumpToToday: () => {
        const today = todayISO()
        setSelectedDate(today)
        setWeekIndex(weekIndexForDate(plan, today))
        setTab('today')
      },
      setDistance: (distance) => {
        patch((prev) => ({
          ...prev,
          distance,
          raceDate: defaultRaceDate(distanceInfo(distance).weeks),
        }))
        setWeekIndex(0)
      },
      setLevel: (level) => patch((prev) => ({ ...prev, level })),
      setRaceDate: (raceDate) => {
        patch((prev) => ({ ...prev, raceDate }))
      },
      setUnits: (units) => patch((prev) => ({ ...prev, units })),
      setThresholds: (next) => {
        patch((prev) => {
          const current =
            prev.units === 'metric'
              ? { ...prev.thresholdsMetric, ...next }
              : { ...prev.thresholdsImperial, ...next }
          const imperial =
            prev.units === 'imperial'
              ? current
              : {
                  swimCssSec: convertSwimCss(current.swimCssSec, 'metric', 'imperial'),
                  bikeFtp: current.bikeFtp,
                  bikeLthr: current.bikeLthr,
                  runThresholdSec: convertRunPace(current.runThresholdSec, 'metric', 'imperial'),
                  runLthr: current.runLthr,
                }
          const metric =
            prev.units === 'metric'
              ? current
              : {
                  swimCssSec: convertSwimCss(current.swimCssSec, 'imperial', 'metric'),
                  bikeFtp: current.bikeFtp,
                  bikeLthr: current.bikeLthr,
                  runThresholdSec: convertRunPace(current.runThresholdSec, 'imperial', 'metric'),
                  runLthr: current.runLthr,
                }
          return { ...prev, thresholdsImperial: imperial, thresholdsMetric: metric }
        })
      },
      toggleComplete: (workoutId) => {
        patch((prev) => {
          const current = prev.logs[workoutId] ?? emptyLog()
          const completed = !current.completed
          return {
            ...prev,
            logs: {
              ...prev.logs,
              [workoutId]: {
                ...current,
                completed,
                completedAt: completed ? new Date().toISOString() : null,
              },
            },
          }
        })
      },
      updateLog: (workoutId, next) => {
        patch((prev) => {
          const current = prev.logs[workoutId] ?? emptyLog()
          return {
            ...prev,
            logs: {
              ...prev.logs,
              [workoutId]: { ...current, ...next },
            },
          }
        })
      },
      swapWeekDays: (index, a, b) => {
        patch((prev) => {
          const key = `${planKey(prev.distance, prev.level, prev.raceDate)}:${index}`
          return {
            ...prev,
            swaps: {
              ...prev.swaps,
              [key]: swapDays(prev.swaps[key], a, b),
            },
          }
        })
      },
      resetSwaps: (index) => {
        patch((prev) => {
          const key = `${planKey(prev.distance, prev.level, prev.raceDate)}:${index}`
          const swaps = { ...prev.swaps }
          delete swaps[key]
          return { ...prev, swaps }
        })
      },
      exportBackup: () => {
        const blob = new Blob([exportState(state)], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `8020-triathlon-backup-${todayISO()}.json`
        link.click()
        URL.revokeObjectURL(url)
      },
      importBackup: (text) => {
        const next = importState(text)
        if (!next) return false
        setState(next)
        return true
      },
      resetLogs: () => patch((prev) => ({ ...prev, logs: {} })),
    }
  }, [state, plan, zones, tab, safeWeekIndex, selectedDate])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const value = useContext(StoreContext)
  if (!value) throw new Error('StoreProvider missing')
  return value
}
