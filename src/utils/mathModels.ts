import type {
  ComputedModels,
  Point2D,
  Reto90Dataset,
  SeriesKey,
  SeriesMeta,
  WeightRecord,
} from '../types/reto90';

export const STORAGE_KEY = 'reto90-v9';
export const DAY_MS = 86_400_000;

export const SERIES_META: Record<SeriesKey, SeriesMeta> = {
  real: {
    key: 'real',
    label: 'Real',
    shortLabel: 'Real',
    color: '#34d399',
    description: 'Mediciones válidas registradas (círculo hueco = aproximado).',
  },
  smooth: {
    key: 'smooth',
    label: 'Tendencia',
    shortLabel: 'Tendencia',
    color: '#c084fc',
    description: 'Suavizado gaussiano que filtra variaciones diarias de agua.',
  },
  adaptive: {
    key: 'adaptive',
    label: 'Hall adaptativo',
    shortLabel: 'Adaptativo',
    color: '#a78bfa',
    description: 'Ajuste robusto (Theil-Sen) de la pendiente observada en 28 días.',
  },
  phys: {
    key: 'phys',
    label: 'Hall reducido',
    shortLabel: 'Hall red.',
    color: '#60a5fa',
    description: 'Modelo metabólico exponencial basado en perfil e ingesta.',
  },
  stat: {
    key: 'stat',
    label: 'Estadística',
    shortLabel: 'Estadíst.',
    color: '#fb923c',
    description: 'Regresión lineal reciente con amortiguación exponencial.',
  },
  hybrid: {
    key: 'hybrid',
    label: 'Híbrida',
    shortLabel: 'Híbrida',
    color: '#22d3ee',
    description: 'Combinación ponderada entre fisiología Hall y proyección estadística.',
  },
  old: {
    key: 'old',
    label: 'Anterior',
    shortLabel: 'Anterior',
    color: '#a1a1aa',
    dashed: true,
    description: 'Curva de referencia del plan anterior.',
  },
  plan: {
    key: 'plan',
    label: 'Nuevo plan',
    shortLabel: 'Nuevo plan',
    color: '#f472b6',
    dashed: true,
    description: 'Curva de referencia del nuevo plan objetivo.',
  },
};

export const SERIES_ORDER: SeriesKey[] = [
  'real',
  'smooth',
  'adaptive',
  'phys',
  'stat',
  'hybrid',
  'old',
  'plan',
];

export function formatKg(x: number): string {
  return Number(x).toFixed(1);
}

export function formatSignedKg(x: number): string {
  const formatted = Number(x).toFixed(1);
  return x > 0 ? `+${formatted}` : formatted;
}

export function parseDecimalInput(raw: string): number {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized) return NaN;
  return Number(normalized);
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function offsetToDate(baseDate: string, offsetDays: number): string {
  const baseMs = Date.parse(baseDate);
  if (!Number.isFinite(baseMs)) return todayIso();
  return new Date(baseMs + offsetDays * DAY_MS).toISOString().slice(0, 10);
}

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const monthIdx = Number(parts[1]) - 1;
  return `${Number(parts[2])} ${months[monthIdx] ?? parts[1]}`;
}

export function dateToOffset(baseDate: string, targetIso: string): number {
  const baseMs = Date.parse(baseDate);
  const targetMs = Date.parse(targetIso);
  if (!Number.isFinite(baseMs) || !Number.isFinite(targetMs)) return NaN;
  return Math.round((targetMs - baseMs) / DAY_MS);
}

export function validateDataset(raw: unknown): Reto90Dataset {
  if (!raw || typeof raw !== 'object') {
    throw new Error('El archivo no contiene un objeto JSON válido.');
  }
  const x = raw as Record<string, unknown>;
  if (
    x.schemaVersion !== 1 ||
    typeof x.baseDate !== 'string' ||
    !Number.isFinite(Date.parse(x.baseDate)) ||
    !Array.isArray(x.records) ||
    !x.records.every(
      (r) =>
        Array.isArray(r) &&
        Number.isInteger(r[0]) &&
        r[0] >= 0 &&
        Number.isFinite(r[1]) &&
        r[1] > 0 &&
        typeof r[3] === 'boolean'
    )
  ) {
    throw new Error('Formato JSON incompatible con Reto 90 (schema v1).');
  }

  return {
    schemaVersion: 1,
    baseDate: x.baseDate,
    records: (x.records as WeightRecord[]).map((r) => [r[0], r[1], Boolean(r[2]), Boolean(r[3])]),
    profile: (x.profile && typeof x.profile === 'object' ? x.profile : {}) as Reto90Dataset['profile'],
    assumptions: (
      x.assumptions && typeof x.assumptions === 'object' ? x.assumptions : {}
    ) as Reto90Dataset['assumptions'],
    references: (
      x.references && typeof x.references === 'object' ? x.references : {}
    ) as Reto90Dataset['references'],
    preferences: (
      x.preferences && typeof x.preferences === 'object' ? x.preferences : {}
    ) as Reto90Dataset['preferences'],
    invalidReasons: (
      x.invalidReasons && typeof x.invalidReasons === 'object' ? x.invalidReasons : {}
    ) as Record<string, string>,
    forecasts: Array.isArray(x.forecasts) ? (x.forecasts as Reto90Dataset['forecasts']) : [],
  };
}

export function interpolateSeries(series: Point2D[], t: number): number | null {
  if (!series.length || t < series[0][0] || t > series[series.length - 1][0]) {
    return null;
  }
  // Binary search for O(log N) lookup
  let lo = 0;
  let hi = series.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const mt = series[mid][0];
    if (mt === t) return series[mid][1];
    if (mt < t) lo = mid + 1;
    else hi = mid - 1;
  }
  if (lo === 0 || lo >= series.length) return null;
  const a = series[lo - 1];
  const b = series[lo];
  return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]);
}

export function adaptiveFit(records: WeightRecord[]): number | null {
  const slopes: number[] = [];
  for (let a = 0; a < records.length; a++) {
    for (let b = a + 1; b < records.length; b++) {
      const dt = records[b][0] - records[a][0];
      if (dt >= 3) {
        slopes.push((records[b][1] - records[a][1]) / dt);
      }
    }
  }
  if (!slopes.length) return null;
  slopes.sort((x, y) => x - y);
  const n = slopes.length;
  return (slopes[Math.floor((n - 1) / 2)] + slopes[Math.floor(n / 2)]) / 2;
}

export function adaptiveValue(records: WeightRecord[], targetDay: number): number | null {
  if (!records.length) return null;
  const last = records[records.length - 1];
  const [t, w] = last;
  const windowRecords = records.filter((z) => z[0] >= t - 28);
  const s = adaptiveFit(windowRecords);
  if (s === null) return null;
  return w + ((s * 365) / Math.LN2) * (-Math.expm1((-Math.LN2 * (targetDay - t)) / 365));
}

export function computeMaxDay(dataset: Reto90Dataset): number {
  const recordMax = dataset.records.length
    ? Math.max(...dataset.records.map((r) => r[0] + 30))
    : 0;
  const stepDays = dataset.references?.stepDays || 1;
  const prevLen = dataset.references?.previous?.length ?? 0;
  const refMax = prevLen > 1 ? (prevLen - 1) * stepDays : 0;
  return Math.max(114, recordMax, refMax);
}

export function computeAllModels(dataset: Reto90Dataset): ComputedModels {
  const validRecords = dataset.records
    .filter((r) => r[3])
    .slice()
    .sort((a, b) => a[0] - b[0]);

  const p = dataset.profile ?? {};
  const q = dataset.assumptions ?? {};
  const refs = dataset.references ?? {};
  const step = refs.stepDays || 1;
  const maxDay = computeMaxDay(dataset);

  const oldSeries: Point2D[] = (refs.previous ?? []).map((w, i) => [i * step, w]);
  const planSeries: Point2D[] = (refs.newPlan ?? []).map((w, i) => [i * step, w]);
  const realSeries: Point2D[] = validRecords.map((r) => [r[0], r[1]]);

  const smooth: Point2D[] = [];
  const phys: Point2D[] = [];
  const adaptive: Point2D[] = [];
  const stat: Point2D[] = [];
  const hybrid: Point2D[] = [];
  const hallLow: Point2D[] = [];
  const hallHigh: Point2D[] = [];

  let energy = {
    ready: false,
    bmrKcal: 0,
    tdeeKcal: 0,
    intakeKcal: 0,
    balanceKcal: 0,
  };
  let validation = {
    maeKg: null as number | null,
    testCount: 0,
  };
  let weeklyRateKg: number | null = null;
  let initialLossText: string | null = null;
  let bandPosition: ComputedModels['bandPosition'] = null;

  const latestRecord = validRecords.length ? validRecords[validRecords.length - 1] : null;

  if (latestRecord) {
    const [t, w] = latestRecord;

    if (typeof p.initialWeightKg === 'number' && Number.isFinite(p.initialWeightKg)) {
      const diff = w - p.initialWeightKg;
      initialLossText = `${formatSignedKg(diff)} kg desde inicio`;
    } else if (
      typeof p.initialWeightGreaterThanKg === 'number' &&
      Number.isFinite(p.initialWeightGreaterThanKg) &&
      w < p.initialWeightGreaterThanKg
    ) {
      initialLossText = `Pérdida > ${formatKg(p.initialWeightGreaterThanKg - w)} kg`;
    } else if (validRecords.length >= 2) {
      const first = validRecords[0];
      initialLossText = `${formatSignedKg(w - first[1])} kg desde día ${first[0]}`;
    }

    const lowRef = interpolateSeries(oldSeries, t);
    const highRef = interpolateSeries(planSeries, t);
    if (lowRef !== null && highRef !== null) {
      const lo = Math.min(lowRef, highRef);
      const hi = Math.max(lowRef, highRef);
      bandPosition = {
        low: lo,
        high: hi,
        status: w < lo ? 'below' : w > hi ? 'above' : 'inside',
      };
    }

    // 28-day OLS slope for statistical projection & weekly rate
    const recent = validRecords.filter((z) => z[0] >= t - 28);
    const mx = recent.reduce((acc, z) => acc + z[0], 0) / recent.length;
    const my = recent.reduce((acc, z) => acc + z[1], 0) / recent.length;
    const den = recent.reduce((acc, z) => acc + (z[0] - mx) ** 2, 0);
    const slope = den ? recent.reduce((acc, z) => acc + (z[0] - mx) * (z[1] - my), 0) / den : 0;

    // Prefer Theil-Sen adaptive slope if available for weekly rate indicator, fallback to OLS
    const adaptiveSlope = adaptiveFit(recent);
    if (adaptiveSlope !== null) {
      weeklyRateKg = adaptiveSlope * 7;
    } else if (recent.length >= 2) {
      weeklyRateKg = slope * 7;
    }

    const ok =
      [
        p.age,
        p.heightCm,
        p.pal,
        q.toastCount,
        q.hamSlices,
        q.nutsGrams,
        q.lunchDinnerKcal,
      ].every((v) => typeof v === 'number' && Number.isFinite(v)) && Boolean(p.sex);

    const tdee = ok
      ? (10 * w + 6.25 * (p.heightCm ?? 0) - 5 * (p.age ?? 0) + (p.sex === 'male' ? 5 : -161)) *
        (p.pal ?? 1)
      : 0;
    const bmr = ok && p.pal ? tdee / p.pal : 0;
    const intake = ok
      ? (q.toastCount ?? 0) * (q.toastKcal ?? 37.5) +
        (q.hamSlices ?? 0) * (q.hamSliceKcal ?? 32.5) +
        (q.nutsGrams ?? 0) * (q.nutsKcalPerGram ?? 6) +
        (q.lunchDinnerKcal ?? 0) +
        (q.extraKcal ?? 0)
      : 0;

    if (ok) {
      energy = {
        ready: true,
        bmrKcal: Math.round(bmr),
        tdeeKcal: Math.round(tdee),
        intakeKcal: Math.round(intake),
        balanceKcal: Math.round(intake - tdee),
      };
    }

    const eu = (q.expenditureUncertaintyPercent ?? 15) / 100;
    const iu = q.intakeUncertaintyKcal ?? 400;
    const m = (q.hybridPhysiologyPercent ?? 50) / 100;

    // Gaussian smoothing across recorded span
    const firstDay = validRecords[0][0];
    for (let j = firstDay; j <= t; j++) {
      let num = 0;
      let denom = 0;
      for (let idx = 0; idx < validRecords.length; idx++) {
        const dt = validRecords[idx][0] - j;
        if (Math.abs(dt) > 15) continue; // Negligible Gaussian weight beyond 5 sigma (sigma=3)
        const weight = Math.exp(-0.5 * (dt / 3) ** 2);
        num += validRecords[idx][1] * weight;
        denom += weight;
      }
      if (denom > 0) {
        smooth.push([j, num / denom]);
      }
    }

    // Precompute adaptive slope once for the current validRecords window
    const activeAdaptiveSlope = adaptiveFit(recent);

    for (let j = t; j <= maxDay; j++) {
      const dt = j - t;
      const st = w + slope * 60 * (1 - Math.exp(-dt / 60));
      stat.push([j, st]);

      let av: number | null = null;
      if (activeAdaptiveSlope !== null) {
        av = w + ((activeAdaptiveSlope * 365) / Math.LN2) * (-Math.expm1((-Math.LN2 * dt) / 365));
        adaptive.push([j, av]);
      }

      if (ok) {
        const hallFn = (ee: number, ii: number) =>
          w - ((ee - ii) / 22) * (1 - Math.exp((-Math.LN2 * dt) / 365));
        const v = hallFn(tdee, intake);
        phys.push([j, v]);
        hybrid.push([j, m * (av ?? v) + (1 - m) * st]);
        hallLow.push([j, hallFn(tdee * (1 + eu), Math.max(0, intake - iu))]);
        hallHigh.push([j, hallFn(tdee * (1 - eu), intake + iu)]);
      }
    }

    // Retrospective validation (memoized once per dataset change)
    if (validRecords.length >= 4) {
      let sumErr = 0;
      let count = 0;
      for (let k = 3; k < validRecords.length; k++) {
        const past = validRecords.slice(0, k);
        const pred = adaptiveValue(past, validRecords[k][0]);
        if (pred !== null) {
          sumErr += Math.abs(pred - validRecords[k][1]);
          count++;
        }
      }
      if (count > 0) {
        validation = {
          maeKg: sumErr / count,
          testCount: count,
        };
      }
    }
  }

  return {
    validRecords,
    maxDay,
    series: {
      old: oldSeries,
      plan: planSeries,
      real: realSeries,
      smooth,
      phys,
      adaptive,
      stat,
      hybrid,
    },
    hallLow,
    hallHigh,
    energy,
    validation,
    weeklyRateKg,
    latestRecord,
    initialLossText,
    bandPosition,
  };
}

export function createEmptyDataset(initialWeightKg?: number): Reto90Dataset {
  const baseDate = todayIso();
  const records: WeightRecord[] =
    initialWeightKg && Number.isFinite(initialWeightKg) && initialWeightKg > 0
      ? [[0, initialWeightKg, true, true]]
      : [];

  return {
    schemaVersion: 1,
    baseDate,
    records,
    profile: initialWeightKg ? { initialWeightKg } : {},
    assumptions: {},
    references: {},
    preferences: {
      referenceBand: true,
      physiologyBand: false,
      verticalZoom: 'auto',
      chartHeight: 460,
      verticalMarginPercent: 6,
    },
    invalidReasons: {},
    forecasts: [],
  };
}

export function createSampleDataset(): Reto90Dataset {
  const baseMs = Date.now() - 48 * DAY_MS;
  const baseDate = new Date(baseMs).toISOString().slice(0, 10);

  // Realistic 48-day weight trajectory from ~88.5 kg down toward ~84.3 kg with natural daily fluctuations
  const offsets: Array<[number, number, boolean]> = [
    [0, 88.5, true],
    [1, 88.4, true],
    [3, 88.1, true],
    [5, 88.3, true],
    [7, 87.8, true],
    [9, 87.6, false],
    [11, 87.5, true],
    [13, 87.1, true],
    [15, 87.3, true],
    [17, 86.9, true],
    [19, 86.6, true],
    [21, 86.4, true],
    [24, 86.5, false],
    [26, 86.1, true],
    [28, 85.8, true],
    [30, 85.7, true],
    [33, 85.4, true],
    [35, 85.6, true],
    [37, 85.1, true],
    [40, 84.9, true],
    [42, 84.7, true],
    [44, 84.8, true],
    [46, 84.4, true],
    [48, 84.3, true],
  ];

  const records: WeightRecord[] = offsets.map(([d, w, exact]) => [d, w, exact, true]);

  // Reference plans over 114 days (step 7 days)
  const previous: number[] = [];
  const newPlan: number[] = [];
  for (let i = 0; i <= 17; i++) {
    const day = i * 7;
    previous.push(Number((88.5 - day * 0.055).toFixed(1)));
    newPlan.push(Number((88.5 - day * 0.085).toFixed(1)));
  }

  return {
    schemaVersion: 1,
    baseDate,
    records,
    profile: {
      age: 34,
      heightCm: 176,
      pal: 1.45,
      sex: 'male',
      initialWeightKg: 88.5,
      referenceWeightKg: 79.0,
      startMonth: baseDate.slice(0, 7),
    },
    assumptions: {
      toastCount: 2,
      hamSlices: 2,
      nutsGrams: 25,
      lunchDinnerKcal: 1550,
      extraKcal: 120,
      intakeUncertaintyKcal: 350,
      expenditureUncertaintyPercent: 12,
      hybridPhysiologyPercent: 50,
    },
    references: {
      stepDays: 7,
      previous,
      newPlan,
    },
    preferences: {
      referenceBand: true,
      physiologyBand: true,
      verticalZoom: 'auto',
      chartHeight: 460,
      verticalMarginPercent: 6,
    },
    invalidReasons: {},
    forecasts: [
      { origin: 28, target: 35, weight: 85.3, model: 'adaptive-v11' },
      { origin: 35, target: 42, weight: 84.8, model: 'adaptive-v11' },
      { origin: 42, target: 49, weight: 84.2, model: 'adaptive-v11' },
    ],
  };
}

export const AI_JSON_SCHEMA_PROMPT = `Necesito que conviertas mis datos de seguimiento de peso en un archivo JSON válido y estrictamente compatible con la aplicación "Reto 90" (schemaVersion: 1).

Devuelve ÚNICAMENTE el JSON final en un bloque de código \`\`\`json ... \`\`\`, sin comentarios dentro del JSON, sin comas finales y usando punto decimal en los números.

### 1. Estructura obligatoria del JSON
- "schemaVersion": debe ser exactamente 1 (número entero).
- "baseDate": fecha de inicio en formato ISO "YYYY-MM-DD" (corresponde al día 0). Debe ser igual o anterior al primer registro.
- "records": array de tuplas de 4 elementos con el formato:
  [dayOffset, weightKg, isExact, isValid]
  • dayOffset (entero >= 0): días transcurridos desde "baseDate" (0 = mismo día de baseDate, 1 = día siguiente, etc.).
  • weightKg (número > 0): peso en kilogramos (ej. 84.3).
  • isExact (booleano): true si es medición exacta, false si es estimada/aproximada.
  • isValid (booleano): true si el registro es válido, false si se descarta por error de medición.

### 2. Campos opcionales (inclúyelos solo si te doy esos datos; si no, usa {} o [])
- "profile": {
    "age": number | null,
    "heightCm": number | null,
    "pal": number | null,                // Factor de actividad física (ej. 1.35, 1.55)
    "sex": "male" | "female" | "",       // Sexo fisiológico para Mifflin-St Jeor
    "initialWeightKg": number | null,
    "initialWeightGreaterThanKg": number | null,
    "referenceWeightKg": number | null,  // Peso objetivo/referencia en kg
    "bodyFatPercent": number | null,
    "startMonth": "YYYY-MM"
  }
- "assumptions": {
    "toastCount": number | null,
    "toastKcal": number | null,          // Por defecto 37.5 si se omite
    "hamSlices": number | null,
    "hamSliceKcal": number | null,       // Por defecto 32.5 si se omite
    "nutsGrams": number | null,
    "nutsKcalPerGram": number | null,    // Por defecto 6 si se omite
    "lunchDinnerKcal": number | null,
    "extraKcal": number | null,
    "intakeUncertaintyKcal": number | null,
    "expenditureUncertaintyPercent": number | null,
    "hybridPhysiologyPercent": number | null
  }
- "references": {
    "stepDays": number,                  // Días entre puntos (ej. 7)
    "previous": number[],                // Pesos de referencia del plan anterior
    "newPlan": number[]                  // Pesos de referencia del nuevo plan
  }
- "invalidReasons": { "<dayOffset>": "motivo" }
- "forecasts": []
- "preferences": {}

### 3. Ejemplo mínimo válido
{
  "schemaVersion": 1,
  "baseDate": "2026-01-10",
  "records": [
    [0, 88.5, true, true],
    [2, 88.1, true, true],
    [5, 87.8, false, true]
  ],
  "profile": {
    "age": 34,
    "heightCm": 176,
    "pal": 1.45,
    "sex": "male",
    "initialWeightKg": 88.5,
    "referenceWeightKg": 79.0
  },
  "assumptions": {},
  "references": {},
  "invalidReasons": {},
  "forecasts": [],
  "preferences": {}
}

### 4. Mis datos sin procesar (conviértelos siguiendo exactamente las reglas anteriores):
[PEGA AQUÍ TUS DATOS, FECHAS, PESOS O NOTAS]`;
