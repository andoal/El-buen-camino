import React, { useMemo, useState } from 'react';
import { PencilIcon as Pencil, BanIcon as Ban, RotateCcwIcon as RotateCcw } from './Icons';
import type { WeightRecord } from '../types/reto90';
import { formatKg, formatShortDate, offsetToDate } from '../utils/mathModels';

interface HistoryTableProps {
  baseDate: string;
  records: WeightRecord[];
  invalidReasons: Record<string, string>;
  onEditRecord: (offset: number) => void;
  onToggleValidity: (offset: number, reason?: string) => void;
}

type FilterMode = 'all' | 'valid' | 'invalid';

export const HistoryTable: React.FC<HistoryTableProps> = ({
  baseDate,
  records,
  invalidReasons,
  onEditRecord,
  onToggleValidity,
}) => {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [showAll, setShowAll] = useState<boolean>(false);
  const [invalidatingOffset, setInvalidatingOffset] = useState<number | null>(null);
  const [reasonText, setReasonText] = useState<string>('Error de medición');

  const sorted = useMemo(
    () => records.slice().sort((a, b) => b[0] - a[0]),
    [records]
  );

  const filtered = useMemo(() => {
    if (filter === 'valid') return sorted.filter((r) => r[3]);
    if (filter === 'invalid') return sorted.filter((r) => !r[3]);
    return sorted;
  }, [sorted, filter]);

  const invalidCount = useMemo(() => sorted.filter((r) => !r[3]).length, [sorted]);
  const visibleRows = showAll ? filtered : filtered.slice(0, 20);

  const confirmInvalidate = (e: React.FormEvent) => {
    e.preventDefault();
    if (invalidatingOffset === null) return;
    onToggleValidity(invalidatingOffset, reasonText.trim() || 'Error de medición');
    setInvalidatingOffset(null);
    setReasonText('Error de medición');
  };

  return (
    <section
      aria-label="Histórico de mediciones"
      className="rounded-2xl border border-slate-800 bg-[#121b2b] p-4 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-slate-100">
            Histórico de mediciones
          </h2>
          <p className="text-xs text-slate-400">
            {records.length} registros totales · {invalidCount} invalidados
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-[#0b1120] p-1 border border-slate-800 self-start">
          {(
            [
              ['all', 'Todos'],
              ['valid', 'Válidos'],
              ['invalid', 'Inválidos'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`rounded-md px-3 py-1.5 min-h-[36px] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filter === id
                  ? 'bg-slate-800 text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {invalidatingOffset !== null && (
        <form
          onSubmit={confirmInvalidate}
          className="mb-4 rounded-xl border border-amber-500/40 bg-amber-950/25 p-3.5 flex flex-col sm:flex-row sm:items-end gap-3"
        >
          <div className="flex-1">
            <label htmlFor="invalidate-reason" className="block text-xs font-medium text-amber-200 mb-1">
              Motivo de invalidación ({offsetToDate(baseDate, invalidatingOffset)})
            </label>
            <input
              id="invalidate-reason"
              type="text"
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              className="w-full min-h-[40px] rounded-lg border border-slate-700 bg-[#0b1120] px-3 py-1.5 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setInvalidatingOffset(null)}
              className="min-h-[40px] rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[40px] rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              Invalidar
            </button>
          </div>
        </form>
      )}

      {visibleRows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-[#0b1120] p-6 text-center text-sm text-slate-400">
          No hay mediciones en esta vista.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="py-2.5 pr-3">Fecha</th>
                <th className="py-2.5 px-3 text-right">Peso</th>
                <th className="py-2.5 px-3 hidden sm:table-cell">Estado</th>
                <th className="py-2.5 pl-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-sm">
              {visibleRows.map((rec) => {
                const iso = offsetToDate(baseDate, rec[0]);
                const reason = invalidReasons[String(rec[0])];
                return (
                  <tr
                    key={rec[0]}
                    className={`hover:bg-slate-800/30 transition-colors ${
                      rec[3] ? '' : 'opacity-60'
                    }`}
                  >
                    <td className="py-2.5 pr-3 align-middle">
                      <div className="font-medium text-slate-200 font-mono-tabular">
                        {formatShortDate(iso)}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono-tabular">
                        {iso} · Día {rec[0]}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right align-middle font-mono-tabular font-semibold text-slate-100 whitespace-nowrap">
                      {formatKg(rec[1])} kg
                      {!rec[2] && <span className="ml-1 text-xs text-slate-400">~</span>}
                    </td>
                    <td className="py-2.5 px-3 align-middle hidden sm:table-cell text-xs text-slate-400">
                      {rec[3] ? (rec[2] ? 'Exacto' : 'Aproximado') : `Inválido${reason ? ` · ${reason}` : ''}`}
                    </td>
                    <td className="py-2.5 pl-3 text-right align-middle">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditRecord(rec[0])}
                          aria-label={`Editar medición del ${iso}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0b1120] px-2.5 py-1.5 min-h-[38px] text-xs font-medium text-slate-200 hover:border-emerald-400 transition-colors cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">Editar</span>
                        </button>
                        {rec[3] ? (
                          <button
                            type="button"
                            onClick={() => {
                              setInvalidatingOffset(rec[0]);
                              setReasonText('Error de medición');
                            }}
                            aria-label={`Invalidar medición del ${iso}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0b1120] px-2.5 py-1.5 min-h-[38px] text-xs font-medium text-slate-300 hover:border-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
                          >
                            <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                            <span className="hidden sm:inline">Invalidar</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onToggleValidity(rec[0])}
                            aria-label={`Revalidar medición del ${iso}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0b1120] px-2.5 py-1.5 min-h-[38px] text-xs font-medium text-emerald-300 hover:border-emerald-400 transition-colors cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            <span className="hidden sm:inline">Revalidar</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length > 20 && (
        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="rounded-xl border border-slate-700 bg-[#0b1120] px-4 py-2 min-h-[40px] text-xs font-semibold text-slate-200 hover:border-emerald-400 transition-colors cursor-pointer"
          >
            {showAll
              ? 'Mostrar solo las 20 más recientes'
              : `Ver todos los registros (${filtered.length})`}
          </button>
        </div>
      )}
    </section>
  );
};
