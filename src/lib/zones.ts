import type { Thresholds, Units, ZoneBand, ZoneId } from '../types'
import { formatClock, runUnit, swimUnit } from './format'

export const ZONE_ORDER: ZoneId[] = ['1', '2', 'X', '3', 'Y', '4', '5']

export const ZONE_META: Record<
  ZoneId,
  { name: string; intensity: ZoneBand['intensity']; cue: string }
> = {
  '1': { name: 'Zone 1', intensity: 'low', cue: 'Very easy recovery' },
  '2': { name: 'Zone 2', intensity: 'low', cue: 'Aerobic foundation' },
  X: { name: 'Zone X', intensity: 'transition', cue: 'Transition — do not linger' },
  '3': { name: 'Zone 3', intensity: 'moderate', cue: 'Tempo / threshold' },
  Y: { name: 'Zone Y', intensity: 'transition', cue: 'Transition — do not linger' },
  '4': { name: 'Zone 4', intensity: 'high', cue: 'VO2 / speed' },
  '5': { name: 'Zone 5', intensity: 'high', cue: 'Neuromuscular / sprint' },
}

interface PctBand {
  id: ZoneId
  low: number
  high: number | null
}

const HR_BANDS: PctBand[] = [
  { id: '1', low: 72, high: 81 },
  { id: '2', low: 81, high: 90 },
  { id: 'X', low: 90, high: 95 },
  { id: '3', low: 95, high: 100 },
  { id: 'Y', low: 100, high: 102 },
  { id: '4', low: 102, high: 105 },
  { id: '5', low: 105, high: null },
]

const BIKE_POWER_BANDS: PctBand[] = [
  { id: '1', low: 50, high: 70 },
  { id: '2', low: 70, high: 83 },
  { id: 'X', low: 83, high: 91 },
  { id: '3', low: 91, high: 100 },
  { id: 'Y', low: 100, high: 102 },
  { id: '4', low: 102, high: 110 },
  { id: '5', low: 110, high: null },
]

const RUN_SPEED_BANDS: PctBand[] = [
  { id: '1', low: 60, high: 76 },
  { id: '2', low: 76, high: 87 },
  { id: 'X', low: 87, high: 93 },
  { id: '3', low: 93, high: 100 },
  { id: 'Y', low: 100, high: 102 },
  { id: '4', low: 102, high: 115 },
  { id: '5', low: 115, high: null },
]

const SWIM_SPEED_BANDS: PctBand[] = [
  { id: '1', low: 75, high: 84 },
  { id: '2', low: 84, high: 91 },
  { id: 'X', low: 91, high: 96 },
  { id: '3', low: 96, high: 100 },
  { id: 'Y', low: 100, high: 102 },
  { id: '4', low: 102, high: 106 },
  { id: '5', low: 106, high: null },
]

function hrZones(lthr: number): ZoneBand[] {
  return HR_BANDS.map((band) => {
    const meta = ZONE_META[band.id]
    const low = Math.round((lthr * band.low) / 100)
    const high = band.high == null ? null : Math.round((lthr * band.high) / 100)
    return {
      id: band.id,
      name: meta.name,
      intensity: meta.intensity,
      cue: meta.cue,
      lowLabel: band.id === '5' ? `> ${low}` : `${low}`,
      highLabel: high == null ? 'bpm' : `${high} bpm`,
    }
  })
}

function powerZones(ftp: number): ZoneBand[] {
  return BIKE_POWER_BANDS.map((band) => {
    const meta = ZONE_META[band.id]
    const low = Math.round((ftp * band.low) / 100)
    const high = band.high == null ? null : Math.round((ftp * band.high) / 100)
    return {
      id: band.id,
      name: meta.name,
      intensity: meta.intensity,
      cue: meta.cue,
      lowLabel: band.id === '5' ? `> ${low}` : `${low}`,
      highLabel: high == null ? 'W' : `${high} W`,
    }
  })
}

function paceZones(thresholdSec: number, bands: PctBand[], unit: string): ZoneBand[] {
  return bands.map((band) => {
    const meta = ZONE_META[band.id]
    const slow = Math.round(thresholdSec / (band.low / 100))
    const fast = band.high == null ? null : Math.round(thresholdSec / (band.high / 100))
    if (band.id === '5' || fast == null) {
      return {
        id: band.id,
        name: meta.name,
        intensity: meta.intensity,
        cue: meta.cue,
        lowLabel: `faster than ${formatClock(slow)}`,
        highLabel: `/ ${unit}`,
      }
    }
    return {
      id: band.id,
      name: meta.name,
      intensity: meta.intensity,
      cue: meta.cue,
      lowLabel: formatClock(slow),
      highLabel: `${formatClock(fast)} / ${unit}`,
    }
  })
}

export interface ComputedZones {
  swimPace: ZoneBand[]
  bikePower: ZoneBand[]
  bikeHr: ZoneBand[]
  runPace: ZoneBand[]
  runHr: ZoneBand[]
}

export function computeZones(thresholds: Thresholds, units: Units): ComputedZones {
  return {
    swimPace: paceZones(thresholds.swimCssSec, SWIM_SPEED_BANDS, swimUnit(units)),
    bikePower: powerZones(thresholds.bikeFtp),
    bikeHr: hrZones(thresholds.bikeLthr),
    runPace: paceZones(thresholds.runThresholdSec, RUN_SPEED_BANDS, runUnit(units)),
    runHr: hrZones(thresholds.runLthr),
  }
}

export function zoneById(bands: ZoneBand[], id: ZoneId): ZoneBand {
  return bands.find((band) => band.id === id) ?? bands[0]!
}

export function formatZoneTarget(band: ZoneBand): string {
  if (band.id === '5') return `${band.lowLabel} ${band.highLabel}`.trim()
  return `${band.lowLabel}–${band.highLabel}`
}

export function defaultThresholds(units: Units): Thresholds {
  if (units === 'metric') {
    return {
      swimCssSec: 120, // 2:00 / 100 m
      bikeFtp: 200,
      bikeLthr: 150,
      runThresholdSec: 298, // 4:58 / km
      runLthr: 162,
    }
  }
  return {
    swimCssSec: 110, // 1:50 / 100 yd
    bikeFtp: 200,
    bikeLthr: 150,
    runThresholdSec: 480, // 8:00 / mi
    runLthr: 162,
  }
}

export function isLowZone(zone: ZoneId): boolean {
  return zone === '1' || zone === '2'
}
