import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getWarmPerHotRatio,
  getDailyFunnelProjection,
  getBaselineStaffing,
  evaluateShiftScenario,
} from '../src/calculations.js';

test('August warm-to-hot ratio matches TZ figure (9.8)', () => {
  assert.equal(getWarmPerHotRatio('august'), 9.8);
  assert.equal(getWarmPerHotRatio('july'), 9.1);
  assert.equal(getWarmPerHotRatio('june'), 10.2);
});

test('Daily funnel projections are consistent for warm and hot segments', () => {
  const augWarm = getDailyFunnelProjection('august', 'warm');
  assert.equal(augWarm.dailyLeads, 176);
  assert.equal(augWarm.expectedDailyPaid, 12.3);

  const augHot = getDailyFunnelProjection('august', 'hot');
  assert.equal(augHot.dailyLeads, 18);
  assert.equal(augHot.expectedDailyPaid, 7.7);

  const juneHot = getDailyFunnelProjection('june', 'hot');
  assert.equal(juneHot.dailyLeads, 9);
  assert.equal(juneHot.expectedDailyPaid, 3.9);
});

test('Baseline staffing calculation matches TZ assumptions', () => {
  const s = getBaselineStaffing();
  assert.equal(s.dailyUsefulHoursNeeded, 48);
  assert.equal(s.usefulHoursPerShift, 7);
  assert.equal(s.weeklyHoursNeeded, 336);
  assert.equal(s.exactManagersPerShift, 6.86);
  assert.equal(s.recommendedPerShift, 7);
  assert.equal(s.headcountSixDayMin, 8);
  assert.equal(s.headcountSixDaySafe, 9);
  assert.equal(s.baseHeadcountFiveTwo, 10);
  assert.equal(s.reserveMin, 12);
  assert.equal(s.reserveMax, 13);
});

test('Shift scenarios transition cleanly between deficit, balance, and reserve', () => {
  const deficit = evaluateShiftScenario(5, 'august');
  assert.equal(deficit.statusKey, 'deficit');
  assert.equal(deficit.statusLabel, 'Дефицит');
  assert.equal(deficit.hoursPerManager, 9.6);
  assert.ok(deficit.utilizationPct > 100);

  const balance7 = evaluateShiftScenario(7, 'august');
  assert.equal(balance7.statusKey, 'balance');
  assert.equal(balance7.statusLabel, 'Баланс');
  assert.equal(balance7.hoursPerManager, 6.86);
  assert.equal(balance7.headcountFiveTwo, 10);

  const balance8 = evaluateShiftScenario(8, 'august');
  assert.equal(balance8.statusKey, 'balance');

  const reserve9 = evaluateShiftScenario(9, 'august');
  assert.equal(reserve9.statusKey, 'reserve');
  assert.equal(reserve9.statusLabel, 'Резерв');
  assert.equal(reserve9.hoursPerManager, 5.33);
  assert.equal(reserve9.headcountFiveTwo, 13);
});
