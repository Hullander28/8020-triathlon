import { useState } from 'react'
import { DISTANCES, LEVELS, VOLUME, distanceInfo, levelInfo } from '../lib/catalog'
import { formatShortDate, formatWeekRange } from '../lib/dates'
import { formatDuration, formatHours } from '../lib/format'
import { useStore } from '../state'
import { WorkoutCard } from '../components/WorkoutCard'

export function PlanView() {
  const {
    state,
    plan,
    weekIndex,
    setWeekIndex,
    setSelectedDate,
    setTab,
    setDistance,
    setLevel,
    setRaceDate,
    swapWeekDays,
    resetSwaps,
    jumpToToday,
  } = useStore()
  const [swapFrom, setSwapFrom] = useState<number | null>(null)
  const week = plan.weeks[weekIndex] ?? plan.weeks[0]!
  const volume = VOLUME[state.distance][state.level]
  const info = distanceInfo(state.distance)
  const level = levelInfo(state.level)

  return (
    <section className="view">
      <header className="view-head">
        <div>
          <p className="eyebrow">Race calendar</p>
          <h1>Training plan</h1>
        </div>
        <button type="button" className="ghost-btn" onClick={jumpToToday}>
          Jump to Today
        </button>
      </header>

      <div className="setup-card">
        <label>
          Distance
          <select value={state.distance} onChange={(event) => setDistance(event.target.value as typeof state.distance)}>
            {DISTANCES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} · {item.weeks} weeks
              </option>
            ))}
          </select>
        </label>
        <label>
          Level
          <select
            value={state.level}
            onChange={(event) => setLevel(Number(event.target.value) as typeof state.level)}
          >
            {LEVELS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} · {item.subtitle}
              </option>
            ))}
          </select>
        </label>
        <label>
          Race date
          <input type="date" value={state.raceDate} onChange={(event) => setRaceDate(event.target.value)} />
        </label>
        <p className="muted">
          {info.swim} / {info.bike} / {info.run}. {level.blurb} Weekly load {volume.low}–{volume.peak} h
          (avg {volume.avg} h, peak {volume.peak} h). Plan maps {formatShortDate(plan.startDate)} to race day.
        </p>
      </div>

      <div className="week-nav">
        <button type="button" className="ghost-btn" disabled={weekIndex === 0} onClick={() => setWeekIndex(weekIndex - 1)}>
          Prev week
        </button>
        <div>
          <strong>
            Week {week.index + 1} / {plan.weeks.length}
          </strong>
          <span>
            {week.label} · {formatWeekRange(week.startDate, week.endDate)} · {formatHours(week.plannedMin)}
          </span>
        </div>
        <button
          type="button"
          className="ghost-btn"
          disabled={weekIndex >= plan.weeks.length - 1}
          onClick={() => setWeekIndex(weekIndex + 1)}
        >
          Next week
        </button>
      </div>

      <div className="phase-strip">
        {plan.weeks.map((item) => (
          <button
            key={item.index}
            type="button"
            className={`phase-pip ${item.phase} ${item.recovery ? 'recovery' : ''} ${item.index === week.index ? 'on' : ''}`}
            onClick={() => setWeekIndex(item.index)}
            aria-label={`Week ${item.index + 1} ${item.label}`}
          />
        ))}
      </div>

      <div className="swap-bar">
        <p>
          {swapFrom == null
            ? 'Tap Swap, then two days in this week to reschedule.'
            : 'Now tap the second day to swap.'}
        </p>
        <button type="button" className="ghost-btn" onClick={() => resetSwaps(week.index)}>
          Reset week
        </button>
      </div>

      <div className="stack">
        {week.days.map((day, index) => (
          <div key={day.date} className={`day-block ${swapFrom === index ? 'picking' : ''}`}>
            <div className="day-head">
              <div>
                <strong>
                  {day.weekday} · {formatShortDate(day.date)}
                </strong>
                <span>
                  {day.sessions.every((session) => session.discipline === 'rest')
                    ? 'Rest'
                    : day.sessions.map((session) => session.code).join(' + ')}
                </span>
              </div>
              <div className="day-head-actions">
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() => {
                    setSelectedDate(day.date)
                    setTab('today')
                  }}
                >
                  Open
                </button>
                <button
                  type="button"
                  className={`ghost-btn ${swapFrom === index ? 'on' : ''}`}
                  onClick={() => {
                    if (swapFrom == null) setSwapFrom(index)
                    else if (swapFrom === index) setSwapFrom(null)
                    else {
                      swapWeekDays(week.index, swapFrom, index)
                      setSwapFrom(null)
                    }
                  }}
                >
                  Swap
                </button>
              </div>
            </div>
            {day.sessions.map((session) =>
              session.discipline === 'rest' ? (
                <p key={session.id} className="rest-line">
                  Rest · recover for the next quality day
                </p>
              ) : (
                <WorkoutCard key={session.id} workout={session} compact />
              ),
            )}
            <p className="day-total">
              {formatDuration(day.sessions.reduce((sum, session) => sum + session.durationMin, 0))}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}
