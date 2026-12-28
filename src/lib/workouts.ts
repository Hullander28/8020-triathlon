import type { Discipline, DistanceId, PhaseId, Segment, Workout, ZoneId } from '../types'
import { distanceInfo, LONG_CAPS } from './catalog'

export type SessionKind =
  | 'rest'
  | 'foundation'
  | 'technique'
  | 'long'
  | 'tempo'
  | 'cruise'
  | 'speed'
  | 'racepace'
  | 'brick'
  | 'recovery'
  | 'openers'
  | 'race'

interface BuildArgs {
  id: string
  kind: SessionKind
  discipline: Discipline
  minutes: number
  phase: PhaseId
  distance: DistanceId
}

function seg(label: string, detail: string, minutes: number, zone: ZoneId): Segment {
  return { label, detail, minutes: Math.max(1, Math.round(minutes)), zone }
}

function normalize(segments: Segment[], target: number): Segment[] {
  const total = segments.reduce((sum, item) => sum + item.minutes, 0)
  if (total === 0) return segments
  const scaled = segments.map((item) => ({
    ...item,
    minutes: Math.max(1, Math.round((item.minutes / total) * target)),
  }))
  const drift = target - scaled.reduce((sum, item) => sum + item.minutes, 0)
  const main = scaled.find((item) => item.label === 'Main set') ?? scaled[scaled.length - 1]
  if (main) main.minutes = Math.max(1, main.minutes + drift)
  return scaled
}

function titleFor(kind: SessionKind, discipline: Discipline): { code: string; title: string; focus: string } {
  switch (kind) {
    case 'rest':
      return { code: 'Rest', title: 'Rest Day', focus: 'Absorb the work. Walk, mobility, or full rest.' }
    case 'foundation':
      return { code: 'Foundation', title: `Foundation ${sportName(discipline)}`, focus: 'Stay in Zones 1–2. Conversational the whole way.' }
    case 'technique':
      return { code: 'Technique', title: `${sportName(discipline)} Technique`, focus: 'Skills first, then easy aerobic swimming.' }
    case 'long':
      return { code: 'Long Aerobic', title: `Long Aerobic ${sportName(discipline)}`, focus: 'Time on feet or in the saddle, almost all Zone 2.' }
    case 'tempo':
      return { code: 'Tempo', title: `${sportName(discipline)} Tempo`, focus: 'Controlled Zone 3. Smooth, not strained.' }
    case 'cruise':
      return { code: 'Cruise Intervals', title: `${sportName(discipline)} Cruise Intervals`, focus: 'Repeatable Zone 3–4 efforts with easy recoveries.' }
    case 'speed':
      return { code: 'Speed / VO2', title: `${sportName(discipline)} Speed / VO2`, focus: 'Short Zone 4–5 reps. Full recoveries, crisp form.' }
    case 'racepace':
      return { code: 'Race Pace', title: `${sportName(discipline)} Race Pace`, focus: 'Practice goal effort without emptying the tank.' }
    case 'brick':
      return { code: 'Brick', title: 'Bike-to-Run Brick', focus: 'Long aerobic bike, then a short run on tired legs.' }
    case 'recovery':
      return { code: 'Recovery', title: `Recovery ${sportName(discipline)}`, focus: 'Zone 1 only. Finish fresher than you started.' }
    case 'openers':
      return { code: 'Openers', title: `${sportName(discipline)} Openers`, focus: 'Short and sharp so race day feels familiar.' }
    case 'race':
      return { code: 'Race Day', title: 'Race Day', focus: 'Execute the plan: easy swim, steady bike, patient run.' }
  }
}

function sportName(discipline: Discipline): string {
  if (discipline === 'swim') return 'Swim'
  if (discipline === 'bike') return 'Bike'
  if (discipline === 'run') return 'Run'
  if (discipline === 'brick') return 'Brick'
  if (discipline === 'race') return 'Race'
  return 'Session'
}

function foundationSegments(discipline: Discipline, minutes: number): Segment[] {
  if (discipline === 'swim') {
    return normalize(
      [
        seg('Warm-up', 'Easy swim + 4 × 50 drill/swim', minutes * 0.22, '1'),
        seg('Main set', 'Aerobic repeats at Zone 2 with 15–20 s rest', minutes * 0.64, '2'),
        seg('Cool-down', 'Easy pull or swim', minutes * 0.14, '1'),
      ],
      minutes,
    )
  }
  return normalize(
    [
      seg('Warm-up', 'Easy spin or jog, gradually settle', minutes * 0.18, '1'),
      seg('Main set', 'Steady Zone 2 aerobic work', minutes * 0.7, '2'),
      seg('Cool-down', 'Very easy finish', minutes * 0.12, '1'),
    ],
    minutes,
  )
}

function techniqueSegments(minutes: number): Segment[] {
  return normalize(
    [
      seg('Warm-up', 'Easy 300 + drills', minutes * 0.25, '1'),
      seg('Main set', 'Catch-up, fingertip drag, then 6 × 50 smooth Zone 2', minutes * 0.6, '2'),
      seg('Cool-down', 'Easy choice', minutes * 0.15, '1'),
    ],
    minutes,
  )
}

function longSegments(discipline: Discipline, minutes: number): Segment[] {
  return normalize(
    [
      seg('Warm-up', 'Easy Zone 1', minutes * 0.1, '1'),
      seg('Main set', discipline === 'run' ? 'Long Zone 2 run, fuel early' : 'Long Zone 2 endurance', minutes * 0.84, '2'),
      seg('Cool-down', 'Easy Zone 1', minutes * 0.06, '1'),
    ],
    minutes,
  )
}

function tempoSegments(minutes: number): Segment[] {
  const reps = minutes >= 70 ? '3 × 12 min' : minutes >= 50 ? '3 × 8 min' : '2 × 8 min'
  return normalize(
    [
      seg('Warm-up', 'Build from Zone 1 into Zone 2', minutes * 0.24, '2'),
      seg('Main set', `${reps} Zone 3, 3 min Zone 1 between`, minutes * 0.56, '3'),
      seg('Cool-down', 'Easy Zone 1', minutes * 0.2, '1'),
    ],
    minutes,
  )
}

function cruiseSegments(discipline: Discipline, minutes: number): Segment[] {
  const main =
    discipline === 'swim'
      ? '8–12 × 100 at Zone 3–4, 15–20 s rest'
      : discipline === 'bike'
        ? '4 × 6 min Zone 4, 3 min Zone 1'
        : '5 × 4 min Zone 4, 2 min jog'
  return normalize(
    [
      seg('Warm-up', 'Progressive warm-up with 4 strides or spin-ups', minutes * 0.22, '2'),
      seg('Main set', main, minutes * 0.28, '3'),
      seg('Main set', 'Harder cruise reps at Zone 4', minutes * 0.22, '4'),
      seg('Cool-down', 'Easy Zone 1', minutes * 0.28, '1'),
    ],
    minutes,
  )
}

function speedSegments(discipline: Discipline, minutes: number): Segment[] {
  const main =
    discipline === 'swim'
      ? '12 × 50 Zone 5, generous rest'
      : discipline === 'bike'
        ? '8 × 1 min Zone 5, 2 min easy'
        : '8 × 1 min Zone 5, 2 min jog'
  return normalize(
    [
      seg('Warm-up', 'Easy + drills or spin-ups', minutes * 0.28, '2'),
      seg('Main set', main, minutes * 0.18, '5'),
      seg('Main set', 'A few Zone 4 pickups to finish the set', minutes * 0.16, '4'),
      seg('Cool-down', 'Easy Zone 1', minutes * 0.38, '1'),
    ],
    minutes,
  )
}

function racePaceSegments(minutes: number, distance: DistanceId): Segment[] {
  const zone: ZoneId = distance === 'sprint' ? '4' : '3'
  return normalize(
    [
      seg('Warm-up', 'Easy into Zone 2', minutes * 0.22, '2'),
      seg('Main set', `Goal-effort blocks at ${zone === '4' ? 'Zone 4' : 'Zone 3'}`, minutes * 0.5, zone),
      seg('Cool-down', 'Easy Zone 1', minutes * 0.28, '1'),
    ],
    minutes,
  )
}

function recoverySegments(minutes: number): Segment[] {
  return normalize(
    [
      seg('Warm-up', 'Very easy', minutes * 0.2, '1'),
      seg('Main set', 'Relaxed Zone 1, form cues only', minutes * 0.65, '1'),
      seg('Cool-down', 'Easy finish', minutes * 0.15, '1'),
    ],
    minutes,
  )
}

function openerSegments(discipline: Discipline, minutes: number): Segment[] {
  return normalize(
    [
      seg('Warm-up', 'Easy Zone 1–2', minutes * 0.4, '2'),
      seg('Main set', discipline === 'swim' ? '6 × 50 race-pace' : '5 × 1 min race-pace', minutes * 0.3, '4'),
      seg('Cool-down', 'Easy Zone 1', minutes * 0.3, '1'),
    ],
    minutes,
  )
}

function brickSegments(minutes: number, phase: PhaseId, distance: DistanceId): { segments: Segment[]; bikeMin: number; runMin: number } {
  const runShare = distance === 'full' || distance === 'half' ? 0.28 : 0.24
  const runMin = Math.max(12, Math.round(minutes * runShare))
  const bikeMin = Math.max(25, minutes - runMin)
  const bikeZone: ZoneId = phase === 'peak' ? '3' : '2'
  const runZone: ZoneId = phase === 'peak' || phase === 'build' ? '3' : '2'
  const segments = [
    seg('Bike warm-up', 'Easy Zone 1–2 spin', Math.round(bikeMin * 0.15), '1'),
    seg('Bike main', phase === 'peak' ? 'Zone 2 with a Zone 3 finish' : 'Steady Zone 2 endurance', Math.round(bikeMin * 0.75), bikeZone),
    seg('T2', 'Quick change, first run steps easy', Math.max(2, Math.round(bikeMin * 0.1)), '1'),
    seg('Run off bike', phase === 'base' ? 'Easy Zone 2 run' : 'Settle, then race-effort Zone 3', runMin, runZone),
  ]
  return { segments: normalize(segments, minutes), bikeMin, runMin }
}

function raceSegments(distance: DistanceId, minutes: number): Segment[] {
  const info = distanceInfo(distance)
  return normalize(
    [
      seg('Swim', `${info.swim} controlled, sight often`, minutes * 0.18, '3'),
      seg('Bike', `${info.bike} even power, fuel on schedule`, minutes * 0.52, distance === 'sprint' ? '4' : '3'),
      seg('Run', `${info.run} patient start, strong finish`, minutes * 0.3, distance === 'full' ? '2' : '3'),
    ],
    minutes,
  )
}

export function buildWorkout(args: BuildArgs): Workout {
  const minutes = args.kind === 'rest' ? 0 : Math.max(15, Math.round(args.minutes))
  const meta = titleFor(args.kind, args.discipline)

  if (args.kind === 'rest') {
    return {
      id: args.id,
      discipline: 'rest',
      code: meta.code,
      title: meta.title,
      durationMin: 0,
      segments: [],
      focus: meta.focus,
    }
  }

  if (args.kind === 'race') {
    const info = distanceInfo(args.distance)
    return {
      id: args.id,
      discipline: 'race',
      code: meta.code,
      title: `${info.short} Race`,
      durationMin: info.raceMin,
      segments: raceSegments(args.distance, info.raceMin),
      swimMin: Math.round(info.raceMin * 0.18),
      bikeMin: Math.round(info.raceMin * 0.52),
      runMin: Math.round(info.raceMin * 0.3),
      focus: meta.focus,
    }
  }

  if (args.kind === 'brick' || args.discipline === 'brick') {
    const caps = LONG_CAPS[args.distance]
    const capped = Math.min(minutes, caps.bike + Math.round(caps.run * 0.45))
    const brick = brickSegments(capped, args.phase, args.distance)
    return {
      id: args.id,
      discipline: 'brick',
      code: meta.code,
      title: meta.title,
      durationMin: capped,
      segments: brick.segments,
      bikeMin: brick.bikeMin,
      runMin: brick.runMin,
      focus: meta.focus,
    }
  }

  let segments: Segment[]
  switch (args.kind) {
    case 'technique':
      segments = techniqueSegments(minutes)
      break
    case 'long':
      segments = longSegments(args.discipline, minutes)
      break
    case 'tempo':
      segments = tempoSegments(minutes)
      break
    case 'cruise':
      segments = cruiseSegments(args.discipline, minutes)
      break
    case 'speed':
      segments = speedSegments(args.discipline, minutes)
      break
    case 'racepace':
      segments = racePaceSegments(minutes, args.distance)
      break
    case 'recovery':
      segments = recoverySegments(minutes)
      break
    case 'openers':
      segments = openerSegments(args.discipline, minutes)
      break
    default:
      segments = foundationSegments(args.discipline, minutes)
  }

  return {
    id: args.id,
    discipline: args.discipline,
    code: meta.code,
    title: meta.title,
    durationMin: minutes,
    segments,
    swimMin: args.discipline === 'swim' ? minutes : undefined,
    bikeMin: args.discipline === 'bike' ? minutes : undefined,
    runMin: args.discipline === 'run' ? minutes : undefined,
    focus: meta.focus,
  }
}

export function zoneMinutes(workout: Workout): Record<ZoneId, number> {
  const totals: Record<ZoneId, number> = { '1': 0, '2': 0, X: 0, '3': 0, Y: 0, '4': 0, '5': 0 }
  for (const segment of workout.segments) {
    totals[segment.zone] += segment.minutes
  }
  return totals
}

export function lowMinutes(workout: Workout): number {
  const zones = zoneMinutes(workout)
  return zones['1'] + zones['2']
}

export function qualityMinutes(workout: Workout): number {
  const zones = zoneMinutes(workout)
  return zones.X + zones['3'] + zones.Y + zones['4'] + zones['5']
}
