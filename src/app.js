/**
 * NovaSkill Interactive Dashboard Controller
 * Connects all 4 required interactive controls with synchronized live calculations.
 */

import {
  PERIODS,
  PERIOD_ORDER,
  LOAD_PROFILE,
  FUNNELS,
  STAFFING_PRESETS,
  RECOMMENDATION,
} from './data.js';
import {
  getWarmPerHotRatio,
  getDailyFunnelProjection,
  evaluateShiftScenario,
} from './calculations.js';

const state = {
  periodId: 'august',
  funnelId: 'hot',
  managersInShift: 7,
};

function fmtRu(num, decimals = 1) {
  return Number(num).toLocaleString('ru-RU', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/* ---------- 1. Period Switcher & Monthly Chart ---------- */

function renderPeriodSection() {
  const period = PERIODS[state.periodId];
  const ratio = getWarmPerHotRatio(state.periodId);
  const hotSharePct = ((period.hotPerDay / period.warmPerDay) * 100).toFixed(1).replace('.', ',');

  const warmProj = getDailyFunnelProjection(state.periodId, 'warm');
  const hotProj = getDailyFunnelProjection(state.periodId, 'hot');
  const totalDailyPaid = warmProj.expectedDailyPaid + hotProj.expectedDailyPaid;

  // Update switcher tabs
  document.querySelectorAll('#period-switcher [data-period]').forEach((btn) => {
    const active = btn.dataset.period === state.periodId;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  // Update KPI cards
  document.getElementById('kpi-warm').textContent = String(period.warmPerDay);
  const warmDeltaEl = document.getElementById('kpi-warm-delta');
  warmDeltaEl.textContent = period.warmDeltaLabel;
  warmDeltaEl.classList.toggle('kpi-card__delta--up', period.warmDeltaPct !== null);

  document.getElementById('kpi-hot').textContent = String(period.hotPerDay);
  const hotDeltaEl = document.getElementById('kpi-hot-delta');
  hotDeltaEl.textContent = period.hotDeltaLabel;
  hotDeltaEl.classList.toggle('kpi-card__delta--up', period.hotDeltaPct !== null);

  document.getElementById('kpi-ratio').textContent = fmtRu(ratio, 1);
  document.getElementById('kpi-ratio-note').textContent = `Доля горячих: ${hotSharePct}%`;

  document.getElementById('kpi-paid').textContent = fmtRu(totalDailyPaid, 1);
  document.getElementById('kpi-paid-split').textContent =
    `${fmtRu(warmProj.expectedDailyPaid, 1)} тёпл. + ${fmtRu(hotProj.expectedDailyPaid, 1)} гор.`;

  document.getElementById('period-note').textContent = period.note;

  // Render clickable monthly bar chart
  const maxWarm = Math.max(...PERIOD_ORDER.map((id) => PERIODS[id].warmPerDay));
  const chartEl = document.getElementById('monthly-chart');
  chartEl.innerHTML = PERIOD_ORDER.map((id) => {
    const item = PERIODS[id];
    const isActive = id === state.periodId;
    const warmHeightPct = Math.round((item.warmPerDay / maxWarm) * 100);
    // Scale hot visually relative to max warm with a visible minimum so comparison stays honest & readable
    const hotHeightPct = Math.max(14, Math.round((item.hotPerDay / maxWarm) * 100 * 3));
    return `
      <button
        type="button"
        class="bar-col ${isActive ? 'is-active' : ''}"
        data-chart-period="${id}"
        aria-pressed="${isActive}"
      >
        <div class="bar-col__bars">
          <div class="bar-col__bar-wrap">
            <span class="bar-col__num">${item.warmPerDay}</span>
            <div class="bar-col__bar bar-col__bar--warm" style="height: ${warmHeightPct}%"></div>
          </div>
          <div class="bar-col__bar-wrap">
            <span class="bar-col__num">${item.hotPerDay}</span>
            <div class="bar-col__bar bar-col__bar--hot" style="height: ${hotHeightPct}%"></div>
          </div>
        </div>
        <div class="bar-col__label">${item.label}</div>
        <div class="bar-col__sub">${item.warmDeltaPct ? `+${item.warmDeltaPct}%` : 'база'}</div>
      </button>
    `;
  }).join('');

  chartEl.querySelectorAll('[data-chart-period]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setPeriod(btn.dataset.chartPeriod);
    });
  });
}

/* ---------- 2. Intra-day Load Profile ---------- */

function renderLoadProfile() {
  const container = document.getElementById('load-bars');
  container.innerHTML = LOAD_PROFILE.slots
    .map(
      (slot) => `
      <div class="load-row ${slot.isEvening ? 'load-row--evening' : ''}">
        <div class="load-row__top">
          <span class="load-row__label">
            ${slot.label}${slot.isEvening ? ' • вечерний пик' : ''}
          </span>
          <span class="load-row__pct">${slot.share}%</span>
        </div>
        <div class="load-row__track">
          <div class="load-row__fill" style="width: ${slot.share}%"></div>
        </div>
      </div>
    `
    )
    .join('');
}

/* ---------- 3. Interactive Funnel ---------- */

function renderFunnelSection() {
  const funnel = FUNNELS[state.funnelId];
  const period = PERIODS[state.periodId];
  const projection = getDailyFunnelProjection(state.periodId, state.funnelId);

  document.querySelectorAll('#funnel-switcher [data-funnel]').forEach((btn) => {
    const active = btn.dataset.funnel === state.funnelId;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  document.getElementById('funnel-title').textContent =
    `Воронка: ${funnel.label} (из 100 обращений)`;
  document.getElementById('funnel-period-label').textContent = period.label;
  document.getElementById('funnel-daily-leads').textContent = String(projection.dailyLeads);

  const finalValue = funnel.stages[funnel.stages.length - 1].value;
  const badgeEl = document.getElementById('funnel-final-badge');
  badgeEl.textContent = `${finalValue}% в оплату`;
  badgeEl.className = `pill ${state.funnelId === 'hot' ? 'pill--emerald' : 'pill--neutral'}`;

  const barModifier = state.funnelId === 'hot' ? 'funnel-step__bar--hot' : 'funnel-step__bar--warm';
  const barsEl = document.getElementById('funnel-bars');
  barsEl.innerHTML = projection.stages
    .map((stage, idx) => {
      const stepNote =
        idx === 0
          ? '100% базы'
          : `${stage.stepConversionPct}% от пред. этапа • −${stage.dropOffFromPrev} п.п.`;
      return `
        <div class="funnel-step">
          <div class="funnel-step__head">
            <span class="funnel-step__label">${stage.label}</span>
            <span class="funnel-step__meta">
              <strong>${stage.value} из 100</strong> (${fmtRu(stage.dailyCount, 1)}/день) • ${stepNote}
            </span>
          </div>
          <div class="funnel-step__track">
            <div class="funnel-step__bar ${barModifier}" style="width: ${Math.max(stage.value, 9)}%">
              ${stage.value}%
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  document.getElementById('funnel-insight').textContent = funnel.insight;
  document.getElementById('proj-period-name').textContent = period.label;
  document.getElementById('proj-daily-paid').textContent = fmtRu(projection.expectedDailyPaid, 1);
  document.getElementById('proj-monthly-paid').textContent = `~${projection.expectedMonthlyPaid}`;
}

/* ---------- 4. Interactive Staffing Simulator ---------- */

function renderStaffingPresets() {
  const row = document.getElementById('staffing-presets');
  row.innerHTML = STAFFING_PRESETS.map(
    (preset) => `
      <button
        type="button"
        class="preset-btn ${preset.managers === state.managersInShift ? 'is-active' : ''}"
        data-preset="${preset.managers}"
      >
        ${preset.label}
      </button>
    `
  ).join('');

  row.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setManagersInShift(Number(btn.dataset.preset));
    });
  });
}

function renderStaffingSection() {
  const scenario = evaluateShiftScenario(state.managersInShift, state.periodId);

  const slider = document.getElementById('managers-slider');
  slider.value = String(scenario.managersInShift);
  document.getElementById('managers-value').textContent = `${scenario.managersInShift} чел.`;

  const statusBadge = document.getElementById('scenario-status-badge');
  statusBadge.textContent = scenario.statusLabel;
  statusBadge.className = `status-badge status-badge--${scenario.statusKey}`;

  document.getElementById('scenario-util-pct').textContent = `${scenario.utilizationPct}%`;
  const barWidthPct = Math.min(100, Math.round((scenario.utilizationPct / 150) * 100));
  const utilBar = document.getElementById('scenario-util-bar');
  utilBar.style.width = `${barWidthPct}%`;
  utilBar.className = `utilization-bar__fill utilization-bar__fill--${scenario.statusKey}`;

  document.getElementById('scenario-status-desc').textContent = scenario.statusDescription;

  document.getElementById('scenario-hours').textContent =
    `${fmtRu(scenario.hoursPerManager, 2)} ч/смену`;

  const deltaPrefix = scenario.capacityDeltaHours >= 0 ? '+' : '';
  document.getElementById('scenario-delta').textContent =
    `${deltaPrefix}${scenario.capacityDeltaHours} ч/день`;

  document.getElementById('scenario-period').textContent = scenario.periodLabel;
  document.getElementById('scenario-leads').textContent =
    `${fmtRu(scenario.warmPerManager, 1)} тёпл. / ${fmtRu(scenario.hotPerManager, 1)} гор.`;

  document.getElementById('scenario-headcount').textContent =
    `${scenario.headcountFiveTwo} / ${scenario.headcountSixOne} чел.`;

  renderStaffingPresets();
}

/* ---------- 5. Recommendation Modal ---------- */

function populateModal() {
  document.getElementById('modal-summary').textContent = RECOMMENDATION.shortSummary;

  document.getElementById('modal-reasons').innerHTML = RECOMMENDATION.reasons
    .map(
      (r) => `
      <div class="modal-item">
        <strong>${r.title}</strong>
        <p>${r.detail}</p>
      </div>
    `
    )
    .join('');

  document.getElementById('modal-phases').innerHTML = RECOMMENDATION.phases
    .map(
      (p) => `
      <div class="modal-item">
        <strong>${p.step}: ${p.title} (${p.staff})</strong>
        <p>${p.actions}</p>
      </div>
    `
    )
    .join('');
}

let lastFocusedEl = null;

function openModal() {
  lastFocusedEl = document.activeElement;
  const modal = document.getElementById('recommendation-modal');
  const body = modal.querySelector('.modal__body');
  modal.hidden = false;
  if (body) body.scrollTop = 0;
  document.documentElement.style.overflow = 'hidden';
  document.getElementById('close-modal-btn').focus({ preventScroll: true });
}

function closeModal() {
  const modal = document.getElementById('recommendation-modal');
  modal.hidden = true;
  document.documentElement.style.overflow = '';
  if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
    lastFocusedEl.focus({ preventScroll: true });
  }
}

/* ---------- State Setters & Event Wiring ---------- */

function setPeriod(periodId) {
  if (!PERIODS[periodId]) return;
  state.periodId = periodId;
  renderPeriodSection();
  renderFunnelSection();
  renderStaffingSection();
}

function setFunnel(funnelId) {
  if (!FUNNELS[funnelId]) return;
  state.funnelId = funnelId;
  renderFunnelSection();
}

function setManagersInShift(count) {
  state.managersInShift = count;
  renderStaffingSection();
}

function init() {
  // Period buttons
  document.querySelectorAll('#period-switcher [data-period]').forEach((btn) => {
    btn.addEventListener('click', () => setPeriod(btn.dataset.period));
  });

  // Funnel buttons
  document.querySelectorAll('#funnel-switcher [data-funnel]').forEach((btn) => {
    btn.addEventListener('click', () => setFunnel(btn.dataset.funnel));
  });

  // Staffing slider
  const slider = document.getElementById('managers-slider');
  slider.addEventListener('input', (e) => {
    setManagersInShift(Number(e.target.value));
  });

  // Recommendation modal triggers
  document.querySelectorAll('[data-open-recommendation]').forEach((btn) => {
    btn.addEventListener('click', openModal);
  });

  document.getElementById('close-modal-btn').addEventListener('click', closeModal);
  document.getElementById('modal-done-btn').addEventListener('click', closeModal);
  document.getElementById('modal-jump-staffing').addEventListener('click', () => {
    closeModal();
    document.getElementById('staffing').scrollIntoView({ behavior: 'smooth' });
  });

  const modalBackdrop = document.getElementById('recommendation-modal');
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) {
      closeModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modalBackdrop.hidden) {
      closeModal();
    }
  });

  // Initial render
  populateModal();
  renderLoadProfile();
  renderPeriodSection();
  renderFunnelSection();
  renderStaffingSection();
}

document.addEventListener('DOMContentLoaded', init);
