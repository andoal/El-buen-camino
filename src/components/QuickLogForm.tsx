import React, { useEffect, useState } from 'react';
import { CheckIcon as Check, AlertTriangleIcon as AlertTriangle } from './Icons';
import type { WeightRecord } from '../types/reto90';
import {
  dateToOffset,
  offsetToDate,
  parseDecimalInput,
  todayIso,
  DAY_MS,
} from '../utils/mathModels';

interface QuickLogFormProps {
  baseDate: string;
  records: WeightRecord[];
  editingOffset: number | null;
  onClearEditing: () => void;
  onSaveRecord: (offset: number, weightKg: number, isExact: boolean) => void;
  compact?: boolean;
}

export const QuickLogForm: React.FC<QuickLogFormProps> = ({
  baseDate,
  records,
  editingOffset,
  onClearEditing,
  onSaveRecord,
  compact = false,
}) => {
  const [dateStr, setDateStr] = useState<string>(todayIso());
  const [weightStr, setWeightStr] = useState<string>('');
  const [isExact, setIsExact] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingOverwrite, setPendingOverwrite] = useState<{
    offset: number;
    weight: number;
    isExact: boolean;
    existingWeight: number;
  } | null>(null);
  const [savedFeedback, setSavedFeedback] = useState<boolean>(false);

  useEffect(() => {
    if (editingOffset !== null) {
      const rec = records.find((r) => r[0] === editingOffset);
      setDateStr(offsetToDate(baseDate, editingOffset));
      if (rec) {
        setWeightStr(String(rec[1]));
        setIsExact(rec[2]);
      }
      setError(null);
      setPendingOverwrite(null);
    }
  }, [editingOffset, baseDate, records]);

  const setQuickDate = (daysAgo: number) => {
    const target = new Date(Date.now() - daysAgo * DAY_MS).toISOString().slice(0, 10);
    setDateStr(target);
    setPendingOverwrite(null);
    setError(null);
  };

  const commitSave = (offset: number, weight: number, exact: boolean) => {
    onSaveRecord(offset, weight, exact);
    setWeightStr('');
    setPendingOverwrite(null);
    setError(null);
    onClearEditing();
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2200);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const offset = dateToOffset(baseDate, dateStr);
    const weight = parseDecimalInput(weightStr);

    if (!Number.isInteger(offset) || offset < 0) {
      setError(`La fecha debe ser igual o posterior al inicio (${baseDate}).`);
      return;
    }
    if (!Number.isFinite(weight) || weight <= 0 || weight > 400) {
      setError('Introduce un peso válido en kg (ej. 78,4).');
      return;
    }

    const existing = records.find((r) => r[0] === offset);
    if (existing && editingOffset !== offset) {
      setPendingOverwrite({
        offset,
        weight,
        isExact,
        existingWeight: existing[1],
      });
      return;
    }

    commitSave(offset, weight, isExact);
  };

  return (
    <div className={compact ? '' : 'rounded-2xl border border-slate-800 bg-[#121b2b] p-4 sm:p-5'}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            {editingOffset !== null ? 'Editar medición' : 'Nueva medición'}
          </h2>
          <p className="text-xs text-slate-400">Acepta coma o punto decimal</p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setQuickDate(1)}
            className="rounded-lg border border-slate-700 bg-[#0b1120] px-2.5 py-1.5 min-h-[36px] text-xs font-medium text-slate-300 hover:border-slate-500 transition-colors cursor-pointer"
          >
            Ayer
          </button>
          <button
            type="button"
            onClick={() => setQuickDate(0)}
            className="rounded-lg border border-slate-700 bg-[#0b1120] px-2.5 py-1.5 min-h-[36px] text-xs font-medium text-slate-300 hover:border-slate-500 transition-colors cursor-pointer"
          >
            Hoy
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div className="sm:col-span-4">
          <label htmlFor="log-date" className="block text-xs font-medium text-slate-400 mb-1.5">
            Fecha
          </label>
          <input
            id="log-date"
            type="date"
            min={baseDate}
            value={dateStr}
            onChange={(e) => {
              setDateStr(e.target.value);
              setPendingOverwrite(null);
              setError(null);
            }}
            className="w-full min-h-[44px] rounded-xl border border-slate-700 bg-[#0b1120] px-3 py-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
          />
        </div>

        <div className="sm:col-span-3">
          <label htmlFor="log-weight" className="block text-xs font-medium text-slate-400 mb-1.5">
            Peso (kg)
          </label>
          <input
            id="log-weight"
            type="text"
            inputMode="decimal"
            placeholder="00,0"
            value={weightStr}
            onChange={(e) => {
              setWeightStr(e.target.value);
              setPendingOverwrite(null);
              setError(null);
            }}
            className="w-full min-h-[44px] rounded-xl border border-slate-700 bg-[#0b1120] px-3 py-2 text-base font-mono-tabular text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2 flex items-center min-h-[44px]">
          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={!isExact}
              onChange={(e) => setIsExact(!e.target.checked)}
              className="h-4 w-4 rounded accent-emerald-400 cursor-pointer"
            />
            <span>Aproximado</span>
          </label>
        </div>

        <div className="sm:col-span-3 flex gap-2">
          {editingOffset !== null && (
            <button
              type="button"
              onClick={() => {
                onClearEditing();
                setWeightStr('');
                setError(null);
              }}
              className="min-h-[44px] rounded-xl border border-slate-700 bg-[#0b1120] px-3 py-2 text-xs font-semibold text-slate-300 hover:border-slate-500 cursor-pointer"
            >
              Cancelar
            </button>
          )}
          <button
            type="submit"
            className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-xl bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-300 active:scale-[0.98] transition-all duration-150 whitespace-nowrap cursor-pointer"
          >
            {savedFeedback ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Guardado</span>
              </>
            ) : (
              <span>{editingOffset !== null ? 'Actualizar' : 'Guardar peso'}</span>
            )}
          </button>
        </div>
      </form>

      {error && (
        <p className="mt-2.5 text-xs text-rose-400" role="alert">
          {error}
        </p>
      )}

      {pendingOverwrite && (
        <div
          role="alertdialog"
          aria-label="Confirmar sustitución"
          className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-950/30 px-4 py-3 text-xs text-amber-100"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span>
              Ya existe un registro ese día ({pendingOverwrite.existingWeight.toFixed(1)} kg). ¿Deseas
              sustituirlo por {pendingOverwrite.weight.toFixed(1)} kg?
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPendingOverwrite(null)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 min-h-[36px] font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() =>
                commitSave(
                  pendingOverwrite.offset,
                  pendingOverwrite.weight,
                  pendingOverwrite.isExact
                )
              }
              className="rounded-lg bg-amber-400 px-3 py-1.5 min-h-[36px] font-semibold text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              Sustituir
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
