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
  const { latestRecord, initialLossText, weeklyRateKg, bandPosition, validRecords } = models;

  const latestIso = latestRecord ? offsetToDate(baseDate, latestRecord[0]) : null;
  const distToRef =
    latestRecord && typeof referenceWeightKg === 'number' && Number.isFinite(referenceWeightKg)
      ? latestRecord[1] - referenceWeightKg
      : null;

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
    <section aria-label="Resumen principal" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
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
        <div className="text-xs font-medium text-slate-400">Ritmo reciente (28 días)</div>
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
          {weeklyRateKg !== null && <span className="text-xs font-medium text-slate-400">kg/sem</span>}
        </div>
        <div className="mt-2 text-xs text-slate-400">
          {initialLossText ?? `${validRecords.length} registros válidos`}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#121b2b] p-4 sm:p-5 flex flex-col justify-between">
        <div className="text-xs font-medium text-slate-400">Referencia objetivo</div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-100 font-mono-tabular">
            {typeof referenceWeightKg === 'number' && Number.isFinite(referenceWeightKg)
              ? formatKg(referenceWeightKg)
              : '—'}
          </span>
          {typeof referenceWeightKg === 'number' && Number.isFinite(referenceWeightKg) && (
            <span className="text-xs font-medium text-slate-400">kg</span>
          )}
        </div>
        <div className="mt-2 text-xs text-slate-400">
          {distToRef !== null
            ? distToRef > 0
              ? `A ${formatKg(distToRef)} kg del objetivo`
              : `${formatKg(Math.abs(distToRef))} kg por debajo`
            : 'Configura tu peso de referencia en Perfil'}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#121b2b] p-4 sm:p-5 flex flex-col justify-between">
        <div className="text-xs font-medium text-slate-400">Posición en franja</div>
        <div className="mt-2 flex items-baseline gap-2">
          <span
            className={`text-lg sm:text-xl font-semibold tracking-tight ${
              bandPosition ? bandStatusColor : 'text-slate-400'
            }`}
          >
            {bandPosition ? bandStatusLabel : 'Sin franja'}
          </span>
        </div>
        <div className="mt-2 text-xs text-slate-400 font-mono-tabular">
          {bandPosition
            ? `${formatKg(bandPosition.low)} – ${formatKg(bandPosition.high)} kg`
            : `${validRecords.length} mediciones válidas`}
        </div>
      </div>
    </section>
  );
};
