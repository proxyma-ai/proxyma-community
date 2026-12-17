import { test } from 'node:test'
import assert from 'node:assert/strict'
import { faderValue, knobFraction, knobStep, knobText, knobWheelSteps, meterFill, meterZones, shiftFill } from './knobMath.ts'

test('a knob sits on its arc by its value, held to the ends', () => {
  assert.equal(knobFraction(0, 0, 10), 0)
  assert.equal(knobFraction(5, 0, 10), 0.5)
  assert.equal(knobFraction(12, 0, 10), 1)
  assert.equal(knobFraction(-3, -6, 6), 0.25)
  assert.equal(knobFraction(1, 1, 1), 0)
})

test('a knob steps on its grid and stays in its range', () => {
  assert.equal(knobStep(1.5, 1, -6, 6, 0.5), 2)
  assert.equal(knobStep(1.5, -10, -6, 6, 0.5), -3.5)
  assert.equal(knobStep(5.8, 10, -6, 6, 0.5), 6)
  assert.equal(knobStep(1.26, 0, 0, 10, 0.5), 1.5)
  assert.equal(knobStep(0.3, 0, 0.1, 1, 0.1), 0.3)
})

test('a fader puts the value at its height on the grid, held to its travel', () => {
  assert.equal(faderValue(0, -40, 12, 0.5), -40)
  assert.equal(faderValue(1, -40, 12, 0.5), 12)
  assert.equal(faderValue(0.5, -40, 12, 0.5), -14)
  assert.equal(faderValue(1.4, -40, 12, 0.5), 12)
  assert.equal(faderValue(0.3333, -40, 12, 0.5), -22.5)
})

test('a level fills its meter in dB from -60 to 0; a reduction hangs by its range', () => {
  assert.equal(meterFill(0, 'level'), 1)
  assert.equal(meterFill(-30, 'level'), 0.5)
  assert.equal(meterFill(-90, 'level'), 0)
  assert.equal(meterFill(null, 'level'), 0)
  assert.equal(meterFill(-6, 'reduction', 12), 0.5)
  assert.equal(meterFill(0, 'reduction'), 0)
  assert.equal(meterFill(-20, 'reduction', 12), 1)
})

test('a level meter turns orange near full scale and red where it clips', () => {
  const z = meterZones()
  assert.equal(z.warn, meterFill(-6, 'level'))
  assert.equal(z.danger, meterFill(-1, 'level'))
  assert.ok(z.warn < z.danger && z.danger < 1)
})

test('a shift fills the arc from its middle, either way, held to its range', () => {
  assert.equal(shiftFill(50), 0.5)
  assert.equal(shiftFill(-25, 50), -0.5)
  assert.equal(shiftFill(400), 1)
  assert.equal(shiftFill(null), 0)
  assert.equal(shiftFill(Number.NaN), 0)
})

test('a notch of the wheel turns a knob a fiftieth of its range in whole steps, Shift one step', () => {
  assert.equal(knobWheelSteps(-24, 6, 0.5), 1)
  assert.equal(knobWheelSteps(0, 1, 0.01), 2)
  assert.equal(knobWheelSteps(20, 20000, 10), 40)
  assert.equal(knobWheelSteps(20, 20000, 10, true), 1)
  assert.equal(knobWheelSteps(0, 1, 0), 1)
})

test('a value as words never has more than two digits after the point', () => {
  assert.equal(knobText(0.4000000059604645), '0.4')
  assert.equal(knobText(-10), '-10')
  assert.equal(knobText(1 / 3), '0.33')
  assert.equal(knobText(12.346), '12.35')
})
