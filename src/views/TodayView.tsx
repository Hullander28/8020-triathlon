import { formatLongDate, todayISO } from '../lib/dates'
import { formatHours } from '../lib/format'
import { findDay } from '../lib/plan'
import { weekStats } from '../lib/stats'
import { useStore } from '../state'
import { WorkoutCard } from '../components/WorkoutCard'

export function TodayView() {
  const { state, plan, selectedDate, setSelectedDate, jumpToToday, weekIndex, setWeekIndex } = useStore()
  const today = todayISO()
  const date = selectedDate
  const found = findDay(plan, date)
  const week = found?.week ?? plan.weeks[weekIndex] ?? plan.weeks[0]!
  const day = found?.day ?? week.days[0]!
  const stats = weekStats(state, week)
  const inPlan = Boolean(found)

  return (
    <section className="view">
      <header className="view-head">
        <div>
          <p className="eyebrow">Week {week.index + 1} · {week.label}</p>
          <h1>{formatLongDate(day.date)}</h1>
        </div>
        <button type="button" className="ghost-btn" onClick={jumpToToday}>
          Jump to Today
        </button>
      </header>

      {!inPlan && (
        <div className="notice">
          {today < plan.startDate
            ? `Your plan starts ${plan.startDate}. Showing the first training day.`
            : `Race block ended ${plan.weeks[plan.weeks.length - 1]?.endDate}. Showing race week.`}
        </div>
      )}

      <div className="chip-row" role="tablist" aria-label="Days this week">
          {week.days.map((item) => (
            <button
              key={item.date}
              type="button"
              className={`day-chip ${item.date === day.date ? 'on' : ''} ${item.date === today ? 'today' : ''}`}
              onClick={() => {
                setSelectedDate(item.date)
                setWeekIndex(week.index)
              }}
            >
              {item.weekday}
            </button>
          ))}
        </div>
      <div className="day-switch">
        <button
          type="button"
          className="ghost-btn"
          onClick={() => {
            const idx = week.days.findIndex((item) => item.date === day.date)
            if (idx > 0) setSelectedDate(week.days[idx - 1]!.date)
            else if (week.index > 0) {
              const prev = plan.weeks[week.index - 1]!
              setWeekIndex(prev.index)
              setSelectedDate(prev.days[6]!.date)
            }
          }}
        >
          Prev
        </button>
        <button
          type="button"
          className="ghost-btn"
          onClick={() => {
            const idx = week.days.findIndex((item) => item.date === day.date)
            if (idx < 6) setSelectedDate(week.days[idx + 1]!.date)
            else if (week.index < plan.weeks.length - 1) {
              const next = plan.weeks[week.index + 1]!
              setWeekIndex(next.index)
              setSelectedDate(next.days[0]!.date)
            }
          }}
        >
          Next
        </button>
      </div>

      <div className="mini-stats">
        <div>
          <span>This week</span>
          <strong>{formatHours(week.plannedMin)}</strong>
        </div>
        <div>
          <span>Logged low</span>
          <strong>{stats.split.lowPct || 0}%</strong>
        </div>
        <div>
          <span>Race</span>
          <strong>{plan.raceDate.slice(5)}</strong>
        </div>
      </div>

      <div className="stack">
        {day.sessions.map((session) => (
          <WorkoutCard key={session.id} workout={session} />
        ))}
      </div>
    </section>
  )
}
