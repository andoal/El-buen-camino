import React from 'react';
import type { ForecastEntry, ValidationMetrics, WeightRecord } from '../types/reto90';
import { formatKg, formatShortDate, offsetToDate } from '../utils/mathModels';

interface ValidationArchiveProps {
  baseDate: string;
  validation: ValidationMetrics;
  forecasts: ForecastEntry[];
  validRecords: WeightRecord[];
}

export const ValidationArchive: React.FC<ValidationArchiveProps> = ({
  baseDate,
  validation,
  forecasts,
  validRecords,
}) => {
  const recentForecasts = forecasts.slice(-15).reverse();

  return (
    <section
      aria-label="Validación y archivo de predicciones"
      className="rounded-2xl border border-slate-800 bg-[#121b2b] p-4 sm:p-6 space-y-4"
    >
      <div>
        <h2 className="text-base sm:text-lg font-semibold text-slate-100">
          Validación y archivo de predicciones
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-slate-300 leading-relaxed">
          {validation.maeKg !== null ? (
            <>
              Validación retrospectiva al siguiente registro (horizontes variables): error absoluto
              medio de{' '}
              <span className="font-mono-tabular font-semibold text-emerald-400">
                {formatKg(validation.maeKg)} kg
              </span>{' '}
              en {validation.testCount} pruebas. No equivale a validación clínica NIH.
            </>
          ) : (
            'Se necesitan al menos 4 mediciones válidas para calcular la validación retrospectiva.'
          )}
        </p>
      </div>

      {recentForecasts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {recentForecasts.map((f, idx) => {
            const actual = validRecords.find((r) => r[0] === f.target);
            const err = actual ? Math.abs(actual[1] - f.weight) : null;
            return (
              <div
                key={`${f.origin}-${f.target}-${idx}`}
                className="rounded-xl border border-slate-800 bg-[#0b1120] p-3 text-xs space-y-1"
              >
                <div className="text-slate-400 font-mono-tabular">
                  {formatShortDate(offsetToDate(baseDate, f.origin))} →{' '}
                  {formatShortDate(offsetToDate(baseDate, f.target))}
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-100 font-mono-tabular">
                    {formatKg(f.weight)} kg
                  </span>
                  <span
                    className={`font-mono-tabular ${
                      err !== null ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  >
                    {err !== null ? `Error: ${formatKg(err)} kg` : 'Pendiente'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-xs text-slate-400">
          Al guardar nuevas mediciones posteriores a las existentes se archivarán aquí las
          predicciones automáticas a 7 y 30 días para auditar su precisión.
        </p>
      )}
    </section>
  );
};
