export type WeightRecord = [dayOffset: number, weightKg: number, isExact: boolean, isValid: boolean];

export type SeriesKey =
  | 'old'
  | 'plan'
  | 'real'
  | 'smooth'
  | 'phys'
  | 'adaptive'
  | 'stat'
  | 'hybrid';

export type Point2D = [dayOffset: number, weightKg: number];

export type VerticalZoomMode = 'auto' | 'ref' | 'healthy' | 'fixed';

export interface ProfileData {
  age?: number | null;
  heightCm?: number | null;
  pal?: number | null;
  referenceWeightKg?: number | null;
  bodyFatPercent?: number | null;
  initialWeightKg?: number | null;
  initialWeightGreaterThanKg?: number | null;
  sex?: '' | 'male' | 'female';
  startMonth?: string;
}

export interface AssumptionsData {
  toastCount?: number | null;
  toastKcal?: number | null;
  hamSlices?: number | null;
  hamSliceKcal?: number | null;
  nutsGrams?: number | null;
  nutsKcalPerGram?: number | null;
  lunchDinnerKcal?: number | null;
  extraKcal?: number | null;
  intakeUncertaintyKcal?: number | null;
  expenditureUncertaintyPercent?: number | null;
  hybridPhysiologyPercent?: number | null;
}

export interface ReferencesData {
  stepDays?: number;
  previous?: number[];
  newPlan?: number[];
}

export interface PreferencesData {
  referenceBand?: boolean;
  physiologyBand?: boolean;
  safeChannel?: boolean;
  healthyZoneBand?: boolean;
  projectionDays?: number;
  verticalZoom?: VerticalZoomMode | 'goal';
  chartHeight?: number;
  verticalMarginPercent?: number;
  visibleSeries?: Partial<Record<SeriesKey, boolean>>;
}

export interface ForecastEntry {
  origin: number;
  target: number;
  weight: number;
  model?: string;
}

export interface Reto90Dataset {
  schemaVersion: 1;
  baseDate: string;
  records: WeightRecord[];
  profile: ProfileData;
  assumptions: AssumptionsData;
  references?: ReferencesData;
  preferences?: PreferencesData;
  invalidReasons?: Record<string, string>;
  forecasts?: ForecastEntry[];
}

export interface SeriesMeta {
  key: SeriesKey;
  label: string;
  shortLabel: string;
  color: string;
  dashed?: boolean;
  description: string;
}

export interface EnergyMetrics {
  ready: boolean;
  bmrKcal: number;
  tdeeKcal: number;
  intakeKcal: number;
  balanceKcal: number;
}

export interface ValidationMetrics {
  maeKg: number | null;
  testCount: number;
}

export type RateAdherenceStatus = 'optimal' | 'too-fast' | 'plateau' | 'gaining' | 'unknown';

export interface HealthyTargetInfo {
  hasHeight: boolean;
  bmiCurrent: number | null;
  whoMinKg: number | null;
  whoMaxKg: number | null;
  optimalLowKg: number | null;
  optimalHighKg: number | null;
  optimalCenterKg: number | null;
  leanMassTargetKg: number | null;
  recommendedTargetKg: number | null;
  methodLabel: string;
  adaptiveEquilibriumKg: number | null;
  daysToHealthyThreshold: number | null;
  daysToOptimalTarget: number | null;
  safeDaysToTargetMin: number | null;
  safeDaysToTargetMax: number | null;
}

export interface ComputedModels {
  validRecords: WeightRecord[];
  maxDay: number;
  originRecord: WeightRecord | null;
  projectionEndDay: number;
  series: Record<SeriesKey, Point2D[]>;
  hallLow: Point2D[];
  hallHigh: Point2D[];
  safeUpper: Point2D[];
  safeLower: Point2D[];
  energy: EnergyMetrics;
  validation: ValidationMetrics;
  weeklyRateKg: number | null;
  weeklyRatePct: number | null;
  adherenceStatus: RateAdherenceStatus;
  healthyTarget: HealthyTargetInfo;
  latestRecord: WeightRecord | null;
  initialLossText: string | null;
  bandPosition: {
    low: number;
    high: number;
    status: 'below' | 'inside' | 'above';
  } | null;
}
