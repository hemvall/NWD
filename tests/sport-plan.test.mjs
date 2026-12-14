import test from 'node:test'
import assert from 'node:assert/strict'
import { TRAINING_WEEKS, TRAINING_SESSIONS, RACE_DATE, currentTrainingWeek, remainingDays } from '../lib/sport/half-marathon-plan.ts'

test('Namur plan contains 16 chronological weeks and 48 unique sessions', () => {
  assert.equal(TRAINING_WEEKS.length, 16)
  assert.equal(TRAINING_SESSIONS.length, 48)
  assert.equal(new Set(TRAINING_SESSIONS.map(s => s.id)).size, 48)
  assert.equal(TRAINING_WEEKS[0].startDate, '2026-12-14')
  assert.equal(TRAINING_WEEKS[15].sessions[2].date, RACE_DATE)
  for (const week of TRAINING_WEEKS) {
    assert.equal(week.sessions.length, 3)
    assert.deepEqual(week.sessions.map(s => s.week), [week.number, week.number, week.number])
    assert.deepEqual(week.sessions.map(s => s.kind).slice(0, 2), ['intervals', 'easy'])
    assert.ok(week.sessions.every(s => s.distanceKm > 0 && s.pace && s.details))
    assert.ok(week.totalKm > 0)
  }
})

test('recovery weeks, pace-specific peak and taper are present', () => {
  assert.deepEqual(TRAINING_WEEKS.filter(w => w.phase === 'Allégée').map(w => w.number), [4, 8, 12])
  assert.match(TRAINING_WEEKS[12].sessions[0].pace, /4:44/)
  assert.equal(TRAINING_WEEKS[13].sessions[2].kind, 'test')
  assert.equal(TRAINING_WEEKS[15].sessions[2].kind, 'race')
  assert.ok(TRAINING_WEEKS[14].totalKm < TRAINING_WEEKS[12].totalKm)
})

test('week selection and countdown are clamped', () => {
  assert.equal(currentTrainingWeek('2026-12-01'), 1)
  assert.equal(currentTrainingWeek('2026-12-14'), 1)
  assert.equal(currentTrainingWeek('2026-12-21'), 2)
  assert.equal(currentTrainingWeek('2027-04-04'), 16)
  assert.equal(currentTrainingWeek('2027-06-01'), 16)
  assert.equal(remainingDays('2027-04-04'), 0)
  assert.equal(remainingDays('2027-04-05'), 0)
})
