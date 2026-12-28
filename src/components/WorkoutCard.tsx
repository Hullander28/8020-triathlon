import { useState } from 'react'
import type { Workout, ZoneBand, ZoneId } from '../types'
import { formatDuration } from '../lib/format'
import { formatZoneTarget, zoneById } from '../lib/zones'
import { useStore } from '../state'
import { ZoneBar } from './ZoneBar'

function primaryBands(workout: Workout, zones: ReturnType<typeof useStore>['zones']): ZoneBand[] | null {
  if (workout.discipline === 'swim') return zones.swimPace
  if (workout.discipline === 'bike') return zones.bikePower
  if (workout.discipline === 'run') return zones.runPace
  if (workout.discipline === 'brick' || workout.discipline === 'race') return zones.bikePower
  return null
}

function secondaryLine(workout: Workout, zone: ZoneId, zones: ReturnType<typeof useStore>['zones']): string | null {
  if (workout.discipline === 'bike' || workout.discipline === 'brick') {
    return formatZoneTarget(zoneById(zones.bikeHr, zone))
  }
  if (workout.discipline === 'run') {
    return formatZoneTarget(zoneById(zones.runHr, zone))
  }
  if (workout.discipline === 'race') {
    return `Run ${formatZoneTarget(zoneById(zones.runPace, zone))}`
  }
  return null
}

export function WorkoutCard({ workout, compact = false }: { workout: Workout; compact?: boolean }) {
  const { state, zones, toggleComplete, updateLog } = useStore()
  const log = state.logs[workout.id]
  const [open, setOpen] = useState(!compact && workout.discipline !== 'rest')
  const [drawer, setDrawer] = useState(false)
  const bands = primaryBands(workout, zones)
  const mainZone = workout.segments.find((segment) => segment.label.includes('Main') || segment.label === 'Bike' || segment.label === 'Run')?.zone ?? '2'

  if (workout.discipline === 'rest') {
    return (
      <article className="card rest-card">
        <div className="card-top">
          <span className="badge rest">Rest</span>
          <strong>Rest Day</strong>
        </div>
        <p className="muted">{workout.focus}</p>
      </article>
    )
  }

  return (
    <article className={`card workout-card ${workout.discipline} ${log?.completed ? 'done' : ''}`}>
      <div className="card-top">
        <span className={`badge ${workout.discipline}`}>{workout.discipline}</span>
        <span className="code">{workout.code}</span>
        <span className="duration">{formatDuration(workout.durationMin)}</span>
      </div>
      <h3>{workout.title}</h3>
      <p className="muted">{workout.focus}</p>
      {bands && (
        <p className="targets">
          Target {formatZoneTarget(zoneById(bands, mainZone))}
          {secondaryLine(workout, mainZone, zones) ? ` · ${secondaryLine(workout, mainZone, zones)}` : ''}
        </p>
      )}
      <ZoneBar workout={workout} />
      <div className="card-actions">
        <button
          type="button"
          className={`complete-btn ${log?.completed ? 'on' : ''}`}
          onClick={() => toggleComplete(workout.id)}
        >
          {log?.completed ? 'Completed' : 'Mark done'}
        </button>
        <button type="button" className="ghost-btn" onClick={() => setOpen((value) => !value)}>
          {open ? 'Hide sets' : 'Sets'}
        </button>
        <button type="button" className="ghost-btn" onClick={() => setDrawer((value) => !value)}>
          Log
        </button>
      </div>
      {open && (
        <ol className="segments">
          {workout.segments.map((segment, index) => (
            <li key={`${segment.label}-${index}`}>
              <div>
                <strong>{segment.label}</strong>
                <span>{segment.detail}</span>
                {bands && (
                  <em>
                    Z{segment.zone} · {formatZoneTarget(zoneById(bands, segment.zone))}
                    {workout.discipline === 'brick' && segment.label.startsWith('Run')
                      ? ` · ${formatZoneTarget(zoneById(zones.runPace, segment.zone))}`
                      : ''}
                  </em>
                )}
              </div>
              <b>{segment.minutes}′</b>
            </li>
          ))}
        </ol>
      )}
      {drawer && (
        <div className="log-drawer">
          <label>
            Actual duration (min)
            <input
              inputMode="numeric"
              type="number"
              min={0}
              value={log?.durationMin ?? ''}
              placeholder={String(workout.durationMin)}
              onChange={(event) =>
                updateLog(workout.id, {
                  durationMin: event.target.value === '' ? null : Number(event.target.value),
                })
              }
            />
          </label>
          <label>
            RPE 1–10
            <input
              type="range"
              min={1}
              max={10}
              value={log?.rpe ?? 5}
              onChange={(event) => updateLog(workout.id, { rpe: Number(event.target.value) })}
            />
            <span className="rpe-val">{log?.rpe ?? '—'}</span>
          </label>
          <label>
            Notes
            <textarea
              rows={3}
              value={log?.notes ?? ''}
              placeholder="How did the zones feel?"
              onChange={(event) => updateLog(workout.id, { notes: event.target.value })}
            />
          </label>
        </div>
      )}
    </article>
  )
}
