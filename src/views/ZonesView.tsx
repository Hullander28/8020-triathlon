import { useState } from 'react'
import type { ZoneBand } from '../types'
import { formatClock, parseClock, runUnit, swimUnit } from '../lib/format'
import { activeThresholds } from '../lib/storage'
import { useStore } from '../state'

function ZoneTable({ title, bands, note }: { title: string; bands: ZoneBand[]; note: string }) {
  return (
    <section className="zone-table">
      <header>
        <h2>{title}</h2>
        <p>{note}</p>
      </header>
      <ul>
        {bands.map((band) => (
          <li key={band.id} className={band.intensity === 'transition' ? 'transition' : band.intensity}>
            <div>
              <strong>{band.name}</strong>
              <span>{band.cue}</span>
            </div>
            <b>
              {band.id === '5' ? `${band.lowLabel} ${band.highLabel}` : `${band.lowLabel}–${band.highLabel}`}
            </b>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ClockField({
  label,
  seconds,
  onCommit,
}: {
  label: string
  seconds: number
  onCommit: (value: number) => void
}) {
  const [text, setText] = useState(formatClock(seconds))
  const [seen, setSeen] = useState(seconds)
  if (seconds !== seen) {
    setSeen(seconds)
    setText(formatClock(seconds))
  }

  const commit = (value: string) => {
    const parsed = parseClock(value)
    if (parsed) {
      onCommit(parsed)
      setText(formatClock(parsed))
      return
    }
    setText(formatClock(seconds))
  }

  return (
    <label>
      {label}
      <input
        value={text}
        inputMode="numeric"
        placeholder="m:ss"
        onChange={(event) => {
          const next = event.target.value
          setText(next)
          const parsed = parseClock(next)
          if (parsed) onCommit(parsed)
        }}
        onBlur={() => commit(text)}
      />
    </label>
  )
}

function NumberField({
  label,
  value,
  min,
  onCommit,
}: {
  label: string
  value: number
  min: number
  onCommit: (value: number) => void
}) {
  const [text, setText] = useState(String(value))
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    setText(String(value))
  }

  return (
    <label>
      {label}
      <input
        inputMode="numeric"
        value={text}
        onChange={(event) => {
          const next = event.target.value
          setText(next)
          const parsed = Number(next)
          if (next.trim() !== '' && Number.isFinite(parsed) && parsed >= min) onCommit(parsed)
        }}
        onBlur={() => {
          const parsed = Number(text)
          if (text.trim() !== '' && Number.isFinite(parsed) && parsed >= min) {
            onCommit(parsed)
            setText(String(parsed))
          } else {
            setText(String(value))
          }
        }}
      />
    </label>
  )
}

export function ZonesView() {
  const { state, zones, setUnits, setThresholds } = useStore()
  const thresholds = activeThresholds(state)

  return (
    <section className="view">
      <header className="view-head">
        <div>
          <p className="eyebrow">Seven-zone system</p>
          <h1>Zone calculator</h1>
        </div>
        <div className="unit-toggle">
          <button type="button" className={state.units === 'imperial' ? 'on' : ''} onClick={() => setUnits('imperial')}>
            Imperial
          </button>
          <button type="button" className={state.units === 'metric' ? 'on' : ''} onClick={() => setUnits('metric')}>
            Metric
          </button>
        </div>
      </header>

      <p className="muted">
        Zones update live from your thresholds. Zone X and Zone Y are transition bands — useful as guardrails, poor places to linger.
      </p>

      <div className="setup-card">
        <ClockField
          label={`Swim CSS (min:sec / ${swimUnit(state.units)})`}
          seconds={thresholds.swimCssSec}
          onCommit={(swimCssSec) => setThresholds({ swimCssSec })}
        />
        <NumberField
          label="Bike FTP (watts)"
          value={thresholds.bikeFtp}
          min={50}
          onCommit={(bikeFtp) => setThresholds({ bikeFtp })}
        />
        <NumberField
          label="Bike LTHR (bpm)"
          value={thresholds.bikeLthr}
          min={80}
          onCommit={(bikeLthr) => setThresholds({ bikeLthr })}
        />
        <ClockField
          label={`Run threshold pace (min:sec / ${runUnit(state.units)})`}
          seconds={thresholds.runThresholdSec}
          onCommit={(runThresholdSec) => setThresholds({ runThresholdSec })}
        />
        <NumberField
          label="Run LTHR (bpm)"
          value={thresholds.runLthr}
          min={80}
          onCommit={(runLthr) => setThresholds({ runLthr })}
        />
      </div>

      <ZoneTable title="Swim pace" bands={zones.swimPace} note="Primary swim metric, from CSS." />
      <ZoneTable title="Bike power" bands={zones.bikePower} note="Primary bike metric, from FTP." />
      <ZoneTable title="Bike heart rate" bands={zones.bikeHr} note="Secondary check. Test bike LTHR separately from the run." />
      <ZoneTable title="Run pace" bands={zones.runPace} note="Primary run metric on flat ground." />
      <ZoneTable title="Run heart rate" bands={zones.runHr} note="Useful on hills, heat, and easy days." />
    </section>
  )
}
