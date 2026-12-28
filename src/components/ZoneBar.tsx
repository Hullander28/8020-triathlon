import type { Workout, ZoneId } from '../types'
import { ZONE_ORDER } from '../lib/zones'
import { zoneMinutes } from '../lib/workouts'

const ZONE_CLASS: Record<ZoneId, string> = {
  '1': 'z1',
  '2': 'z2',
  X: 'zx',
  '3': 'z3',
  Y: 'zy',
  '4': 'z4',
  '5': 'z5',
}

export function ZoneBar({ workout }: { workout: Workout }) {
  if (workout.segments.length === 0) return null
  const totals = zoneMinutes(workout)
  const sum = ZONE_ORDER.reduce((acc, zone) => acc + totals[zone], 0) || 1

  return (
    <div className="zone-bar-wrap">
      <div className="zone-bar" role="img" aria-label="Zone 1 to 5 intensity breakdown">
        {ZONE_ORDER.map((zone) => {
          const pct = (totals[zone] / sum) * 100
          if (pct <= 0) return null
          return <span key={zone} className={`zone-seg ${ZONE_CLASS[zone]}`} style={{ width: `${pct}%` }} />
        })}
      </div>
      <div className="zone-legend">
        {ZONE_ORDER.filter((zone) => totals[zone] > 0).map((zone) => (
          <span key={zone}>
            Z{zone} {Math.round((totals[zone] / sum) * 100)}%
          </span>
        ))}
      </div>
    </div>
  )
}
