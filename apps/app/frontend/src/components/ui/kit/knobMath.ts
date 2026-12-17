/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/knobMath.ts
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

/** The arithmetic of Knob and LevelMeter (Knob.tsx), apart so it can be tested without a DOM. */

/** Where a value sits on the arc, 0-1. */
export function knobFraction(value: number, min: number, max: number): number {
  if (max <= min) return 0
  return Math.max(0, Math.min(1, (value - min) / (max - min)))
}

/**
 * A value as words, where the knob has no readout of its own to say it: never more than two digits after the point (the
 * maintainer, 2026-12-07, of a tooltip reading "0.4000000059604645": "Never show more than 2 digist after the decimal").
 */
export function knobText(value: number): string {
  return Number.isFinite(value) ? String(Number(value.toFixed(2))) : String(value)
}

/** A value moved by `steps` steps and held to the range and the step grid. */
export function knobStep(value: number, steps: number, min: number, max: number, step: number): number {
  const v = Math.max(min, Math.min(max, value + steps * step))
  const snapped = min + Math.round((v - min) / step) * step
  return Math.max(min, Math.min(max, Number(snapped.toFixed(6))))
}

/**
 * How many of its steps a knob moves for one notch of the mouse wheel: a fiftieth of its range, whole steps, at least one;
 * `fine` (Shift held) one step.
 */
export function knobWheelSteps(min: number, max: number, step: number, fine = false): number {
  if (fine || !(step > 0)) return 1
  return Math.max(1, Math.round((max - min) / 50 / step))
}

/** The value at a height up a fader's travel, 0 at the bottom and 1 at the top, on the step grid. */
export function faderValue(fraction: number, min: number, max: number, step: number): number {
  return knobStep(min + Math.max(0, Math.min(1, fraction)) * (max - min), 0, min, max, step)
}

/** The bottom of a level meter, in dBFS: quieter is empty. */
export const METER_FLOOR = -60

/**
 * A SHIFT AS A METER SHOWS IT (the maintainer, 2026-12-05: "The tune rack should have a VU meter showing pitch shifting
 * up/down when live"): -1 to 1, a shift of `range` either way the full arc; nothing or no number, 0.
 */
export function shiftFill(shift: number | null | undefined, range = 100): number {
  if (shift == null || !Number.isFinite(shift) || range <= 0) return 0
  return Math.max(-1, Math.min(1, shift / range))
}

/**
 * WHERE A LEVEL METER TURNS (the maintainer, 2026-12-05: "the part that exceeds recommended signal range should be turned
 * orange and then red"): peaks above -6 dBFS leave little room, above -1 dBFS they clip. Its zones as fills of the meter
 * (meterFill), from the bottom: the theme color to `warn`, orange to `danger`, red above.
 */
export const METER_WARN_DB = -6
export const METER_DANGER_DB = -1

export function meterZones(): { warn: number; danger: number } {
  return { warn: meterFill(METER_WARN_DB, 'level'), danger: meterFill(METER_DANGER_DB, 'level') }
}

/** A level in dBFS as a fill, 0-1, linear in dB from METER_FLOOR to 0; a reduction in dB as a fill of `range` dB. */
export function meterFill(db: number | null | undefined, kind: 'level' | 'reduction', range = 12): number {
  if (db == null || !Number.isFinite(db)) return 0
  if (kind === 'reduction') return Math.max(0, Math.min(1, -db / range))
  return Math.max(0, Math.min(1, (db - METER_FLOOR) / -METER_FLOOR))
}

