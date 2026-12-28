import { formatDuration } from '../lib/format'
import { computeProgress } from '../lib/stats'
import { useStore } from '../state'

function Gauge({ lowPct, qualityPct, label }: { lowPct: number; qualityPct: number; label: string }) {
  return (
    <div className="gauge-card">
      <div className="gauge-head">
        <h2>80/20 intensity split</h2>
        <span>{label}</span>
      </div>
      <div className="gauge">
        <div className="gauge-low" style={{ width: `${lowPct}%` }} />
        <div className="gauge-high" style={{ width: `${qualityPct}%` }} />
        <i className="gauge-target" />
      </div>
      <div className="gauge-labels">
        <strong>{lowPct}% low</strong>
        <span>Target 80 / 20</span>
        <strong>{qualityPct}% mod/high</strong>
      </div>
    </div>
  )
}

export function ProgressView() {
  const { state, plan, weekIndex } = useStore()
  const week = plan.weeks[weekIndex] ?? plan.weeks[0]!
  const stats = computeProgress(state, plan, week)
  const volumeTotal = stats.weekVolume.swim + stats.weekVolume.bike + stats.weekVolume.run || 1

  return (
    <section className="view">
      <header className="view-head">
        <div>
          <p className="eyebrow">Week {week.index + 1}</p>
          <h1>Progress</h1>
        </div>
      </header>

      <Gauge
        lowPct={stats.weekSplit.lowPct}
        qualityPct={stats.weekSplit.qualityPct}
        label={stats.weekSplitIsActual ? 'Completed sessions this week' : 'Planned this week — log a session to see actuals'}
      />

      <div className="stat-grid">
        <article>
          <span>Plan complete</span>
          <strong>{stats.completionPct}%</strong>
          <p>
            {stats.completedSessions} / {stats.totalSessions} sessions
          </p>
        </article>
        <article>
          <span>Training streak</span>
          <strong>{stats.streak}</strong>
          <p>days on plan</p>
        </article>
        <article>
          <span>Plan actual split</span>
          <strong>
            {stats.planSplit.lowPct}/{stats.planSplit.qualityPct}
          </strong>
          <p>low / mod-high</p>
        </article>
      </div>

      <section className="volume-card">
        <h2>This week’s volume</h2>
        <p className="muted">Completed swim, bike, and run time. Bricks split into bike and run.</p>
        {(
          [
            ['Swim', stats.weekVolume.swim, 'swim'],
            ['Bike', stats.weekVolume.bike, 'bike'],
            ['Run', stats.weekVolume.run, 'run'],
          ] as const
        ).map(([label, minutes, key]) => (
          <div key={key} className="vol-row">
            <span className={`badge ${key}`}>{label}</span>
            <div className="vol-track">
              <i className={key} style={{ width: `${(minutes / volumeTotal) * 100}%` }} />
            </div>
            <b>{formatDuration(minutes)}</b>
          </div>
        ))}
      </section>
    </section>
  )
}
