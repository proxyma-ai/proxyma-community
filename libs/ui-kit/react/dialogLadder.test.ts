import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  DIALOG_FILL_HEIGHT, DIALOG_LADDER, DIALOG_MAX_HEIGHT, DIALOG_MIN_HEIGHT, DIALOG_SIZES, DIALOG_WIDTH, nearestStep,
} from './dialogLadder.ts'

// Tailwind's named widths, in rem.
const NAMED: Record<string, number> = { sm: 24, md: 28, lg: 32, xl: 36, '2xl': 42, '3xl': 48, '4xl': 56, '5xl': 64, '6xl': 72, '7xl': 80 }

/** The widest a width class string allows, in rem: its last `max-w-*` (the widest breakpoint's). */
function widest(classes: string): number {
  const all = [...classes.matchAll(/max-w-(?:\[(\d+)rem\]|([a-z0-9]+))/g)]
  const m = all[all.length - 1]
  return m[1] ? Number(m[1]) : NAMED[m[2]]
}

test('six steps, each wider than the one before, none shorter', () => {
  assert.deepEqual(DIALOG_SIZES, ['sm', 'md', 'lg', 'form', 'wide', 'full'])
  for (let i = 1; i < DIALOG_SIZES.length; i++) {
    const a = DIALOG_LADDER[DIALOG_SIZES[i - 1]]
    const b = DIALOG_LADDER[DIALOG_SIZES[i]]
    assert.ok(b.width > a.width, `${DIALOG_SIZES[i]} is wider than ${DIALOG_SIZES[i - 1]}`)
    assert.ok(b.minHeight >= a.minHeight && b.maxHeight >= a.maxHeight, `${DIALOG_SIZES[i]} is no shorter`)
  }
  for (const size of DIALOG_SIZES) assert.ok(DIALOG_LADDER[size].minHeight <= DIALOG_LADDER[size].maxHeight, `${size}: its floor no higher than its ceiling`)
})

test('each step is two to three: no strip with little in it, no ribbon with much', () => {
  for (const size of DIALOG_SIZES) {
    const { width, minHeight, maxHeight } = DIALOG_LADDER[size]
    assert.ok(Math.abs(minHeight / width - 2 / 3) < 0.015, `${size}: ${minHeight} of ${width}`)
    assert.ok(maxHeight <= width * 1.5, `${size}: at most ${maxHeight} of ${width}`)
  }
})

test('each class string says its step\'s numbers', () => {
  for (const size of DIALOG_SIZES) {
    const step = DIALOG_LADDER[size]
    assert.equal(widest(DIALOG_WIDTH[size]), step.width, `${size}: width`)
    const floor = (rem: number) => `min-h-[min(${rem}rem,max(16rem,66.67vw),calc(100dvh-3rem))]`
    const [below, from] = DIALOG_MIN_HEIGHT[size].split(' ')
    assert.equal(from ?? below, `${from ? 'lg:' : ''}${floor(step.minHeight)}`, `${size}: floor`)
    // Narrower below `lg`, its floor that width's two thirds.
    if (from) assert.equal(below, floor(Math.round(NAMED[DIALOG_WIDTH[size].match(/^max-w-(\w+)/)![1]] * 2 / 3)), `${size}: floor below lg`)
    assert.equal(DIALOG_MAX_HEIGHT[size], `max-h-[min(calc(100dvh-3rem),${step.maxHeight}rem)]`, `${size}: ceiling`)
    assert.equal(DIALOG_FILL_HEIGHT[size], `h-[min(calc(100dvh-3rem),${step.width < DIALOG_LADDER.form.width ? step.maxHeight : step.minHeight}rem)]`, `${size}: fill`)
  }
})

test('a width snaps to the nearest step, the wider of two as near', () => {
  assert.equal(nearestStep(24), 'sm')
  assert.equal(nearestStep(28), 'sm')
  assert.equal(nearestStep(30), 'md', 'between sm and md')
  assert.equal(nearestStep(32), 'md', 'the old lg')
  assert.equal(nearestStep(50), 'lg', 'the agent transcript\'s 50rem')
  assert.equal(nearestStep(64), 'form')
  assert.equal(nearestStep(90), 'full')
  assert.equal(nearestStep(200), 'full')
})

test('the Settings windows are steps of the ladder', () => {
  const src = readFileSync(new URL('./Settings.tsx', import.meta.url), 'utf8')
  const panel = (name: string) => {
    const m = src.match(new RegExp(`export const ${name} =([\\s\\S]*?)\\n\\n`))
    assert.ok(m, `${name} not found`)
    return [...m[1].matchAll(/'([^']*)'/g)].map(x => x[1]).join(' ')
  }
  const window = panel('SETTINGS_PANEL')
  assert.equal(widest(window), DIALOG_LADDER.form.width, 'the window is form wide')
  assert.match(window, new RegExp(`min-h-\\[min\\(${DIALOG_LADDER.form.minHeight}rem`), 'at least form tall')
  assert.match(window, new RegExp(`max-h-\\[min\\(calc\\(100dvh-3rem\\),${DIALOG_LADDER.form.maxHeight}rem\\)\\]`), 'at most form tall')
  const compact = panel('SETTINGS_PANEL_COMPACT')
  assert.equal(widest(compact), DIALOG_LADDER.form.width, 'an add-on\'s window is form wide')
  assert.match(compact, new RegExp(`min-h-\\[min\\(${DIALOG_LADDER.form.minHeight}rem`), 'at least form tall')
  assert.match(compact, new RegExp(`max-h-\\[min\\(${DIALOG_LADDER.form.maxHeight}rem`), 'at most form tall')
  const roomy = panel('SETTINGS_PANEL_ROOMY')
  assert.equal(widest(roomy), DIALOG_LADDER.full.width, 'an editor\'s window is full wide')
  assert.match(roomy, new RegExp(`h-\\[min\\(calc\\(100dvh-3rem\\),${DIALOG_LADDER.full.maxHeight}rem\\)\\]`), 'and full tall')
})
