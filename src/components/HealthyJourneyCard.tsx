import React, { useState } from 'react';
import type { ComputedModels, ProfileData } from '../types/reto90';
import { DAY_MS, formatKg, formatShortDate } from '../utils/mathModels';

interface HealthyJourneyCardProps {
  baseDate: string;
  profile: ProfileData;
  models: ComputedModels;
  onUpdateProfile: (patch: Partial<ProfileData>) => void;
  onZoomToHealthy: () => void;
}

export const HealthyJourneyCard: React.FC<HealthyJourneyCardProps> = ({
  baseDate,
  profile,
  models,
  onUpdateProfile,
  onZoomToHealthy,
}) => {
  const { healthyTarget, adherenceStatus, weeklyRatePct, weeklyRateKg, originRecord } = models;

  const [heightInput, setHeightInput] = useState<string>(
    typeof profile.heightCm === 'number' ? String(profile.heightCm) : ''
  );
  const [sexInput, setSexInput] = useState<ProfileData['sex']>(profile.sex ?? '');
  const [bfInput, setBfInput] = useState<string>(
    typeof profile.bodyFatPercent === 'number' ? String(profile.bodyFatPercent) : ''
  );

  const handleQuickSetup = (e: React.FormEvent) => {
    e.preventDefault();
    const h = Number(heightInput);
    const bf = bfInput.trim() ? Number(bfInput) : null;
    if (!Number.isFinite(h) || h < 110 || h > 240) return;
    onUpdateProfile({
      heightCm: h,
      sex: sexInput,
      bodyFatPercent: bf !== null && Number.isFinite(bf) && bf >= 5 && bf <= 60 ? bf : profile.bodyFatPercent,
    });
  };

  const etaDateLabel = (daysFromOrigin: number | null) => {
    if (daysFromOrigin === null || !originRecord) return null;
    if (daysFromOrigin === 0) return 'Ya alcanzado';
    const originMs = Date.parse(baseDate) + originRecord[0] * DAY_MS;
    const targetIso = new Date(originMs + daysFromOrigin * DAY_MS).toISOString().slice(0, 10);
    return `${formatShortDate(targetIso)} (~${daysFromOrigin}d)`;
  };

  const adherenceCopy: Record<
    typeof adherenceStatus,
    { title: string; detail: string; tone: string }
  > = {
    optimal: {
      title: 'Ritmo sostenible (en canal seguro)',
      detail:
        'Tu ritmo se mantiene entre -0,35% y -1,0% semanal: favorece la pérdida de grasa preservando masa muscular y adherencia.',
      tone: 'text-emerald-400',
    },
    'too-fast': {
      title: 'Ritmo intenso (>1,0% semanal)',
      detail:
        'Estás bajando más rápido que el canal recomendado. En las primeras semanas suele incluir glucógeno y agua, pero vigila la fatiga y el hambre.',
      tone: 'text-amber-300',
    },
    plateau: {
      title: 'Ritmo suave / zona de meseta',
      detail:
        'Bajada menor al 0,35% semanal. Es habitual por retención hídrica o adaptación metabólica; observa la tendencia de 14–28 días antes de recortar más.',
      tone: 'text-sky-300',
    },
    gaining: {
      title: 'Tendencia ligeramente ascendente',
      detail:
        'La pendiente reciente apunta hacia arriba. Revisa el promedio semanal frente a fluctuaciones puntuales de sodio, estrés o entrenamiento.',
      tone: 'text-amber-400',
    },
    unknown: {
      title: 'Recopilando datos',
      detail: 'Añade al menos 2–3 mediciones espaciadas para evaluar tu ritmo respecto al canal seguro.',
      tone: 'text-slate-300',
    },
  };

  const statusInfo = adherenceCopy[adherenceStatus];

  return (
    <section
      aria-label="Guía científica de adherencia y peso saludable"
      className="rounded-2xl border border-slate-800 bg-[#121b2b] p-4 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-slate-100">
            Tu punto saludable y guía de adherencia
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">{healthyTarget.methodLabel}</p>
        </div>

        {healthyTarget.hasHeight && (
          <button
            type="button"
            onClick={onZoomToHealthy}
            className="self-start sm:self-auto rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-3 py-1.5 min-h-[36px] text-xs font-semibold text-emerald-300 hover:bg-emerald-400/20 transition-colors cursor-pointer whitespace-nowrap"
          >
            Ver viaje completo en gráfica
          </button>
        )}
      </div>

      {!healthyTarget.hasHeight ? (
        <form
          onSubmit={handleQuickSetup}
          className="rounded-xl border border-slate-800 bg-[#0b1120] p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label htmlFor="quick-height" className="block text-xs text-slate-300 mb-1">
              Altura (cm) *
            </label>
            <input
              id="quick-height"
              type="number"
              min={110}
              max={240}
              placeholder="Ej. 176"
              value={heightInput}
              onChange={(e) => setHeightInput(e.target.value)}
              required
              className="w-full min-h-[42px] rounded-xl border border-slate-700 bg-[#121b2b] px-3 py-2 text-sm font-mono-tabular text-slate-100 focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="quick-sex" className="block text-xs text-slate-300 mb-1">
              Sexo fisiológico (opcional)
            </label>
            <select
              id="quick-sex"
              value={sexInput ?? ''}
              onChange={(e) => setSexInput(e.target.value as ProfileData['sex'])}
              className="w-full min-h-[42px] rounded-xl border border-slate-700 bg-[#121b2b] px-3 py-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
            >
              <option value="">Sin especificar</option>
              <option value="male">Masculino</option>
              <option value="female">Femenino</option>
            </select>
          </div>

          <div>
            <label htmlFor="quick-bf" className="block text-xs text-slate-300 mb-1">
              % grasa actual (opcional)
            </label>
            <input
              id="quick-bf"
              type="number"
              step="0.1"
              min={5}
              max={60}
              placeholder="Ej. 24"
              value={bfInput}
              onChange={(e) => setBfInput(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-slate-700 bg-[#121b2b] px-3 py-2 text-sm font-mono-tabular text-slate-100 focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="min-h-[42px] rounded-xl bg-emerald-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            Calcular mi punto saludable
          </button>
        </form>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          {/* Column 1: Scientific Target */}
          <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4 space-y-2">
            <div className="text-xs font-medium text-slate-400">Punto óptimo científico</div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-emerald-400 font-mono-tabular">
                {healthyTarget.recommendedTargetKg !== null
                  ? formatKg(healthyTarget.recommendedTargetKg)
                  : '—'}
              </span>
              <span className="text-xs text-slate-400">kg</span>
              {healthyTarget.bmiCurrent !== null && (
                <span className="ml-auto text-xs font-mono-tabular text-slate-300">
                  IMC actual: {healthyTarget.bmiCurrent.toFixed(1)}
                </span>
              )}
            </div>
            <div className="text-xs text-slate-400 space-y-1 pt-1 border-t border-slate-800/80 font-mono-tabular">
              <div>
                Zona óptima (IMC 21.5–23.5):{' '}
                <span className="text-slate-200">
                  {formatKg(healthyTarget.optimalLowKg!)}–{formatKg(healthyTarget.optimalHighKg!)} kg
                </span>
              </div>
              <div>
                Normopeso OMS (IMC 18.5–24.9):{' '}
                <span className="text-slate-300">
                  {formatKg(healthyTarget.whoMinKg!)}–{formatKg(healthyTarget.whoMaxKg!)} kg
                </span>
              </div>
              {healthyTarget.leanMassTargetKg !== null && (
                <div>
                  Ajuste por masa magra:{' '}
                  <span className="text-emerald-300">{formatKg(healthyTarget.leanMassTargetKg)} kg</span>
                </div>
              )}
            </div>
          </div>

          {/* Column 2: Adherence & Rate */}
          <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">Adherencia al canal seguro</span>
              {weeklyRatePct !== null && (
                <span className="text-xs font-mono-tabular text-slate-200">
                  {weeklyRatePct > 0 ? '+' : ''}
                  {weeklyRatePct.toFixed(2)}%/sem ({weeklyRateKg !== null ? `${weeklyRateKg > 0 ? '+' : ''}${formatKg(weeklyRateKg)} kg` : ''})
                </span>
              )}
            </div>
            <div className={`text-sm font-semibold ${statusInfo.tone}`}>{statusInfo.title}</div>
            <p className="text-xs text-slate-400 leading-relaxed">{statusInfo.detail}</p>
          </div>

          {/* Column 3: Timeline & Metabolic Equilibrium */}
          <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4 space-y-2">
            <div className="text-xs font-medium text-slate-400">Horizonte estimado de llegada</div>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Entrada en normopeso (IMC 24.9):</span>
                <span className="font-mono-tabular font-semibold text-slate-100">
                  {etaDateLabel(healthyTarget.daysToHealthyThreshold) ?? '—'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Punto óptimo (ritmo actual):</span>
                <span className="font-mono-tabular font-semibold text-emerald-300">
                  {etaDateLabel(healthyTarget.daysToOptimalTarget) ?? '—'}
                </span>
              </div>
              {healthyTarget.safeDaysToTargetMin !== null &&
                healthyTarget.safeDaysToTargetMax !== null && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">En canal seguro (-0,35% a -1%):</span>
                    <span className="font-mono-tabular text-slate-200">
                      {healthyTarget.safeDaysToTargetMin}–{healthyTarget.safeDaysToTargetMax} días
                    </span>
                  </div>
                )}
              {healthyTarget.adaptiveEquilibriumKg !== null && (
                <div className="flex justify-between gap-2 pt-1 border-t border-slate-800/80">
                  <span className="text-slate-400">Equilibrio Hall si mantienes ritmo:</span>
                  <span className="font-mono-tabular text-purple-300">
                    ~{formatKg(healthyTarget.adaptiveEquilibriumKg)} kg
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
