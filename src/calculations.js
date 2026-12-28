/**
 * Pure calculation engine for NovaSkill dashboard.
 * Tested independently via Node test runner to ensure zero metric contradictions.
 */

import { REPORT_META, PERIODS, FUNNELS } from './data.js';

/**
 * Computes warm-to-hot ratio for a given period (e.g. 9.8 in August).
 */
export function getWarmPerHotRatio(periodId) {
  const p = PERIODS[periodId];
  if (!p || p.hotPerDay <= 0) return 0;
  return Number((p.warmPerDay / p.hotPerDay).toFixed(1));
}

/**
 * Computes expected daily funnel outputs for a period and funnel type ('warm' | 'hot').
 */
export function getDailyFunnelProjection(periodId, funnelId) {
  const period = PERIODS[periodId];
  const funnel = FUNNELS[funnelId];
  if (!period || !funnel) return null;

  const dailyLeads = funnelId === 'warm' ? period.warmPerDay : period.hotPerDay;
  const stages = funnel.stages.map((stage, idx) => {
    const prevValue = idx === 0 ? stage.value : funnel.stages[idx - 1].value;
    const stepConversionPct = idx === 0 ? 100 : Math.round((stage.value / prevValue) * 100);
    const dropOffFromPrev = idx === 0 ? 0 : prevValue - stage.value;
    const dailyCount = Number(((dailyLeads * stage.value) / 100).toFixed(1));
    return {
      ...stage,
      stepConversionPct,
      dropOffFromPrev,
      dailyCount,
    };
  });

  const paidStage = stages[stages.length - 1];
  return {
    periodId,
    funnelId,
    dailyLeads,
    expectedDailyPaid: paidStage.dailyCount,
    expectedMonthlyPaid: Math.round(paidStage.dailyCount * period.daysInMonth),
    stages,
  };
}

/**
 * Computes baseline staffing requirements directly from TZ assumptions:
 * - 48 useful hours/day needed
 * - 7 useful hours per shift per manager
 * - 7 days/week department operation
 * - 6 shifts/week assumption vs 5/2 base schedule vs reserve (+25-30%)
 */
export function getBaselineStaffing() {
  const {
    dailyUsefulHoursNeeded,
    usefulHoursPerShift,
    workDaysPerWeek,
    shiftsPerWeekSixDay,
    shiftsPerWeekFiveTwo,
    reserveRatioMin,
    reserveRatioMax,
  } = REPORT_META;

  const exactManagersPerShift = dailyUsefulHoursNeeded / usefulHoursPerShift; // 6.857
  const recommendedPerShift = Math.ceil(exactManagersPerShift); // 7
  const weeklyHoursNeeded = dailyUsefulHoursNeeded * workDaysPerWeek; // 336

  const exactHeadcountSixDay = (exactManagersPerShift * workDaysPerWeek) / shiftsPerWeekSixDay; // 8.0
  const headcountSixDayMin = Math.ceil(exactHeadcountSixDay); // 8
  const headcountSixDaySafe = Math.ceil((recommendedPerShift * workDaysPerWeek) / shiftsPerWeekSixDay); // 9

  const exactHeadcountFiveTwo = (exactManagersPerShift * workDaysPerWeek) / shiftsPerWeekFiveTwo; // 9.6
  const baseHeadcountFiveTwo = Math.ceil(exactHeadcountFiveTwo); // 10

  const reserveMin = Math.ceil(exactHeadcountFiveTwo * (1 + reserveRatioMin)); // 12
  const reserveMax = Math.ceil(exactHeadcountFiveTwo * (1 + reserveRatioMax)); // 13

  return {
    dailyUsefulHoursNeeded,
    usefulHoursPerShift,
    weeklyHoursNeeded,
    exactManagersPerShift: Number(exactManagersPerShift.toFixed(2)),
    recommendedPerShift,
    exactHeadcountSixDay: Number(exactHeadcountSixDay.toFixed(1)),
    headcountSixDayMin,
    headcountSixDaySafe,
    exactHeadcountFiveTwo: Number(exactHeadcountFiveTwo.toFixed(1)),
    baseHeadcountFiveTwo,
    reserveMin,
    reserveMax,
  };
}

/**
 * Evaluates a shift staffing scenario for N managers in shift.
 * Returns workload per manager, utilization %, status ('deficit' | 'balance' | 'reserve'),
 * required headcount for 5/2 and 6/1, and per-manager lead load for the selected period.
 */
export function evaluateShiftScenario(managersInShift, periodId = 'august') {
  const n = Math.max(4, Math.min(12, Math.round(Number(managersInShift) || 7)));
  const { dailyUsefulHoursNeeded, usefulHoursPerShift, workDaysPerWeek } = REPORT_META;
  const period = PERIODS[periodId] || PERIODS.august;

  const hoursPerManager = Number((dailyUsefulHoursNeeded / n).toFixed(2));
  const utilizationPct = Math.round((hoursPerManager / usefulHoursPerShift) * 100);
  const shiftCapacityHours = n * usefulHoursPerShift;
  const capacityDeltaHours = shiftCapacityHours - dailyUsefulHoursNeeded;

  let statusKey;
  let statusLabel;
  let statusDescription;

  if (n <= 6) {
    statusKey = 'deficit';
    statusLabel = 'Дефицит';
    statusDescription = `Не хватает ${Math.abs(capacityDeltaHours)} полезн. ч/день. Нагрузка ${hoursPerManager.toFixed(1)} ч на человека выше нормы 7 ч — очередь и медиана ответа снова вырастут.`;
  } else if (n <= 8) {
    statusKey = 'balance';
    statusLabel = 'Баланс';
    statusDescription =
      n === 7
        ? 'Расчётный оптимум: 7 человек закрывают 48 полезных часов в рамках 7-часовой нормы (98% загрузки) без лишнего ФОТ.'
        : 'Устойчивый рабочий баланс: 8 человек в смене дают небольшой буфер (+8 ч/день) на вечерний пик 18:30–22:30.';
  } else {
    statusKey = 'reserve';
    statusLabel = 'Резерв';
    statusDescription =
      n <= 10
        ? `Запас мощности +${capacityDeltaHours} ч/день: комфортно гасит болезни, вечерние всплески и рост трафика.`
        : `Высокий резерв (+${capacityDeltaHours} ч/день): оправдан только в 2-дневные пики запусков (420–690 лидов), в обычные дни будет недозагрузка.`;
  }

  const headcountFiveTwo = Math.ceil((n * workDaysPerWeek) / 5);
  const headcountSixOne = Math.ceil((n * workDaysPerWeek) / 6);
  const warmPerManager = Number((period.warmPerDay / n).toFixed(1));
  const hotPerManager = Number((period.hotPerDay / n).toFixed(1));

  return {
    managersInShift: n,
    hoursPerManager,
    utilizationPct,
    shiftCapacityHours,
    capacityDeltaHours,
    statusKey,
    statusLabel,
    statusDescription,
    headcountFiveTwo,
    headcountSixOne,
    warmPerManager,
    hotPerManager,
    periodLabel: period.label,
  };
}
