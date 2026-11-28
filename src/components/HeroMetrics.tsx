import React from 'react';
import type { ComputedModels } from '../types/reto90';
import { formatKg, formatShortDate, formatSignedKg, offsetToDate } from '../utils/mathModels';

interface HeroMetricsProps {
  baseDate: string;
  models: ComputedModels;
  referenceWeightKg?: number | null;
}

export const HeroMetrics: React.FC<HeroMetricsProps> = ({
  baseDate,
  models,
  referenceWeightKg,
}) => {
  const {
    latestRecord,
    initialLossText,
    weeklyRateKg,
    weeklyRatePct,
    adherenceStatus,
    healthyTarget,
    bandPosition,
    validRecords,
  } = models;

  const latestIso = latestRecord ? offsetToDate(baseDate, latestRecord[0]) : null;
  const targetWeight =
    typeof referenceWeightKg === 'number' && Number.isFinite(referenceWeightKg)
      ? referenceWeightKg
      : healthyTarget.recommendedTargetKg;

  const distToTarget =
    latestRecord && targetWeight !== null ? latestRecord[1] - targetWeight : null;

  const rateStatusLabel =
    adherenceStatus === 'optimal'
      ? 'En canal seguro'
      : adherenceStatus === 'too-fast'
      ? 'Ritmo intenso (>1%/sem)'
      : adherenceStatus === 'plateau'
      ? 'Ritmo lento / meseta'
      : adherenceStatus === 'gaining'
      ? 'Tendencia al alza'
      : null;

  const rateStatusColor =
    adherenceStatus === 'optimal'
      ? 'text-emerald-400'
      : adherenceStatus === 'too-fast' || adherenceStatus === 'gaining'
      ? 'text-amber-300'
      : 'text-sky-300';

  const bandStatusLabel =
    bandPosition?.status === 'below'
      ? 'Por debajo de franja'
      : bandPosition?.status === 'above'
      ? 'Por encima de franja'
      : 'Dentro de franja';

  const bandStatusColor =
    bandPosition?.status === 'below'
      ? 'text-emerald-400'
      : bandPosition?.status === 'above'
      ? 'text-amber-400'
      : 'text-sky-400';

  return (
    <section
      aria-label="Resumen principal"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
    >
      <div className="rounded-2xl border border-slate-800 bg-[#121b2b] p-4 sm:p-5 flex flex-col justify-between">
        <div className="text-xs font-medium text-slate-400">Último registro válido</div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-3xl sm:text-4xl font-bold tracking-tight text-emerald-400 font-mono-tabular">
            {latestRecord ? formatKg(latestRecord[1]) : '—'}
          </span>
          {latestRecord && <span className="text-sm font-medium text-slate-400">kg</span>}
        </div>
        <div className="mt-2 text-xs text-slate-400">
          {latestIso ? (
            <>
              <span>{formatShortDate(latestIso)}</span>
              <span aria-hidden="true"> · </span>
              <span>Día {latestRecord?.[0]}</span>
              {!latestRecord?.[2] && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>Aproximado</span>
                </>
              )}
            </>
          ) : (
            'Añade tu primera medición'
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#121b2b] p-4 sm:p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-400">Ritmo reciente (28d)</span>
          {rateStatusLabel && (
            <span className={`text-[11px] font-semibold ${rateStatusColor}`}>
              {rateStatusLabel}
            </span>
          )}
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span
            className={`text-2xl sm:text-3xl font-bold tracking-tight font-mono-tabular ${
              weeklyRateKg === null
                ? 'text-slate-400'
                : weeklyRateKg <= 0
                ? 'text-slate-100'
                : 'text-amber-300'
            }`}
          >
            {weeklyRateKg !== null ? formatSignedKg(weeklyRateKg) : '—'}
          </span>
          {weeklyRateKg !== null && (
            <span className="text-xs font-medium text-slate-400">
              kg/sem
              {weeklyRatePct !== null ? ` (${weeklyRatePct.toFixed(2)}%)` : ''}
            </span>
          )}
        </div>
        <div className="mt-2 text-xs text-slate-400">
          {initialLossText ?? `${validRecords.length} registros válidos`}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#121b2b] p-4 sm:p-5 flex flex-col justify-between">
        <div className="text-xs font-medium text-slate-400">
          {typeof referenceWeightKg === 'number' && Number.isFinite(referenceWeightKg)
            ? 'Referencia objetivo'
            : 'Punto saludable estimado'}
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-100 font-mono-tabular">
            {targetWeight !== null ? formatKg(targetWeight) : '—'}
          </span>
          {targetWeight !== null && <span className="text-xs font-medium text-slate-400">kg</span>}
          {healthyTarget.bmiCurrent !== null && (
            <span className="ml-auto text-xs font-mono-tabular text-slate-400">
              IMC {healthyTarget.bmiCurrent.toFixed(1)}
            </span>
          )}
        </div>
        <div className="mt-2 text-xs text-slate-400">
          {distToTarget !== null
            ? distToTarget > 0
              ? `A ${formatKg(distToTarget)} kg del objetivo`
              : `${formatKg(Math.abs(distToTarget))} kg por debajo`
            : 'Añade tu altura en la guía inferior'}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#121b2b] p-4 sm:p-5 flex flex-col justify-between">
        <div className="text-xs font-medium text-slate-400">
          {bandPosition ? 'Posición en franja' : 'Equilibrio Hall actual'}
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          {bandPosition ? (
            <span className={`text-lg sm:text-xl font-semibold tracking-tight ${bandStatusColor}`}>
              {bandStatusLabel}
            </span>
          ) : (
            <span className="text-2xl sm:text-3xl font-bold tracking-tight text-purple-300 font-mono-tabular">
              {healthyTarget.adaptiveEquilibriumKg !== null
                ? `~${formatKg(healthyTarget.adaptiveEquilibriumKg)}`
                : '—'}
            </span>
          )}
          {!bandPosition && healthyTarget.adaptiveEquilibriumKg !== null && (
            <span className="text-xs font-medium text-slate-400">kg</span>
          )}
        </div>
        <div className="mt-2 text-xs text-slate-400 font-mono-tabular">
          {bandPosition
            ? `${formatKg(bandPosition.low)} – ${formatKg(bandPosition.high)} kg`
            : healthyTarget.daysToHealthyThreshold !== null
            ? healthyTarget.daysToHealthyThreshold === 0
              ? 'Ya en rango normopeso (IMC < 25)'
              : `Normopeso (IMC 24.9) en ~${healthyTarget.daysToHealthyThreshold}d`
            : `${validRecords.length} mediciones válidas`}
        </div>
      </div>
    </section>
  );
};
