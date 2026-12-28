/**
 * NovaSkill Sales Team Transition Report — Source Data
 * Period: June–August 2026 (7 days/week operation)
 */

export const REPORT_META = {
  company: 'NovaSkill',
  periodRange: 'Июнь–Август 2026',
  workDaysPerWeek: 7,
  dataSources: 'CRM, телефония, платформа курса',
  dailyUsefulHoursNeeded: 48,
  usefulHoursPerShift: 7,
  shiftsPerWeekSixDay: 6,
  shiftsPerWeekFiveTwo: 5,
  reserveRatioMin: 0.25,
  reserveRatioMax: 0.35,
};

export const PERIODS = {
  june: {
    id: 'june',
    label: 'Июнь',
    fullLabel: 'Июнь 2026',
    daysInMonth: 30,
    warmPerDay: 92,
    hotPerDay: 9,
    warmDeltaPct: null,
    hotDeltaPct: null,
    warmDeltaLabel: 'Базовый месяц',
    hotDeltaLabel: 'Базовый месяц',
    note: 'Спокойный базовый уровень нагрузки до масштабирования вебинаров.',
  },
  july: {
    id: 'july',
    label: 'Июль',
    fullLabel: 'Июль 2026',
    daysInMonth: 31,
    warmPerDay: 127,
    hotPerDay: 14,
    warmDeltaPct: 38,
    hotDeltaPct: 56,
    warmDeltaLabel: '+38% к июню',
    hotDeltaLabel: '+56% к июню',
    note: 'Ускорение роста: горячие заявки выросли быстрее тёплой базы.',
  },
  august: {
    id: 'august',
    label: 'Август',
    fullLabel: 'Август 2026',
    daysInMonth: 31,
    warmPerDay: 176,
    hotPerDay: 18,
    warmDeltaPct: 91,
    hotDeltaPct: 100,
    warmDeltaLabel: '+91% к июню (+39% к июлю)',
    hotDeltaLabel: '+100% к июню (+29% к июлю)',
    note: 'Поток почти удвоился: 1 горячая заявка на каждые 9,8 тёплого контакта.',
  },
};

export const PERIOD_ORDER = ['june', 'july', 'august'];

export const LAUNCH_PEAKS = {
  avgWarmPerDay: 420,
  maxWarmPerDay: 690,
  maxHotPerDay: 86,
  peakDurationDays: 2,
};

export const LOAD_PROFILE = {
  eveningSharePct: 64,
  eveningWindow: '18:30–22:30',
  otherSharePct: 36,
  workDaysPerWeek: 7,
  peakDurationDays: 2,
  // Illustrative intra-day profile strictly preserving 64% in 18:30-22:30
  slots: [
    { label: '09:00–13:00', share: 14, isEvening: false },
    { label: '13:00–18:30', share: 17, isEvening: false },
    { label: '18:30–22:30', share: 64, isEvening: true },
    { label: '22:30–09:00', share: 5, isEvening: false },
  ],
};

export const OUTSOURCE_METRICS = {
  headcount: 12,
  avgInShift: 9.2,
  callAttemptsPerManager: 96,
  messagesPerManager: 118,
  phoneMinutesPerManager: 128,
  loggedHoursPerManager: 6.2,
  medianFirstTouch: '8 ч 40 мин',
  medianFirstTouchMinutes: 520,
  within15MinPct: 6,
  within3HoursPct: 34,
  autoReplyOnlyFirstPct: 65,
};

export const FUNNELS = {
  warm: {
    id: 'warm',
    label: 'Тёплые контакты',
    shortLabel: 'Тёплые',
    base: 100,
    insight:
      'Более трети тёплой базы (36%) отваливается ещё до начала диалога — в основном из-за 65% автоответов и задержки касания.',
    stages: [
      { id: 'incoming', label: 'Новые контакты', value: 100 },
      { id: 'dialog', label: 'Начали диалог', value: 64 },
      { id: 'order', label: 'Оформили заказ / внесли деньги', value: 18 },
      { id: 'paid', label: 'Полностью оплатили за 14 дней', value: 7 },
    ],
  },
  hot: {
    id: 'hot',
    label: 'Горячие заявки',
    shortLabel: 'Горячие',
    base: 100,
    insight:
      'Конверсия в полную оплату в 6,1× выше (43% против 7%). При этом 18% горячих заявок даже не доходят до живого диалога из-за медленного SLA.',
    stages: [
      { id: 'incoming', label: 'Горячие заявки', value: 100 },
      { id: 'dialog', label: 'Начали диалог', value: 82 },
      { id: 'order', label: 'Оформили заказ / внесли деньги', value: 61 },
      { id: 'paid', label: 'Полностью оплатили за 14 дней', value: 43 },
    ],
  },
};

export const STAFFING_PRESETS = [
  { managers: 5, label: '5 — дефицит' },
  { managers: 7, label: '7 — расчётный оптимум' },
  { managers: 9, label: '9 — резерв / как аутсорс' },
  { managers: 11, label: '11 — усиление на запуск' },
];

export const RECOMMENDATION = {
  verdictTitle: 'Переходить к собственной команде — поэтапно за 6–8 недель',
  verdictBadge: 'Рекомендация: ДА (гибридный переход)',
  shortSummary:
    'Собственный отдел продаж экономически и операционно оправдан: за 3 месяца поток почти удвоился (+91% тёплых и +100% горячих заявок), 64% лидов приходят вечером с 18:30 до 22:30, а аутсорс отвечает с медианой 8 ч 40 мин и лишь в 6% случаев укладывается в 15 минут. Для покрытия 48 полезных часов в день нужно 7 менеджеров в смене (10 в базе при 5/2 и 12–13 с резервом на отпуска, болезни и пики). Рекомендуется мягкий переход: сначала перевести горячие заявки и вечерний слот на своё ядро, затем забрать регулярный поток, а 2-дневные пики запусков закрывать гибким резервом.',
  reasons: [
    {
      title: 'Потери в горячем сегменте (43% в оплату)',
      detail:
        'Горячая заявка конвертируется в 6,1× лучше тёплого контакта, но при медиане 8 ч 40 мин и 65% автоответов 18% горячих лидов не доходят даже до диалога.',
    },
    {
      title: 'Аутсорс не закрывает вечернее окно 18:30–22:30',
      detail:
        '64% обращений приходят за 4 вечерних часа. Текущие 9,2 менеджера подрядчика дают 6,2 ч активности, но лишь 6% лидов получают живой ответ за 15 минут.',
    },
    {
      title: 'Собственный штат сопоставим по численности, но управляем',
      detail:
        '10 базовых менеджеров (5/2) и 12–13 с резервом сопоставимы с текущими 12 в аутсорсе, но позволяют жёстко выстроить вечерние смены, скрипты и SLA ≤ 15 мин.',
    },
  ],
  phases: [
    {
      step: 'Этап 1 • Недели 1–3',
      title: 'Вечернее ядро на горячие заявки',
      staff: '4–5 своих менеджеров',
      actions:
        'Запуск смен 15:00–23:00, перехват 100% горячих заявок (целевой SLA ≤ 15 мин). Аутсорс продолжает обрабатывать тёплую базу без риска провала выручки.',
    },
    {
      step: 'Этап 2 • Недели 4–6',
      title: 'Выход на базовый штат 5/2',
      staff: '10 менеджеров (7 в смене)',
      actions:
        'Покрытие всех 48 полезных часов/день по графику 7 дней в неделю, замена 65% автоответов на живой первый контакт, отказ от регулярного аутсорса.',
    },
    {
      step: 'Этап 3 • Недели 7–8+',
      title: 'Резерв и стратегия на запуски',
      staff: '12–13 менеджеров (резерв +25–30%)',
      actions:
        'Защита от отпусков и болезней. Двухдневные пики запусков (420–690 контактов, до 86 горячих) закрываются смещением выходных + гибким внешним пулом только на тёплый дожим.',
    },
  ],
};
