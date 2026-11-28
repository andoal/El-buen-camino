import React from 'react';
import type { AssumptionsData, EnergyMetrics, ProfileData } from '../types/reto90';

interface ProfileAssumptionsProps {
  profile: ProfileData;
  assumptions: AssumptionsData;
  energy: EnergyMetrics;
  onUpdateProfile: (patch: Partial<ProfileData>) => void;
  onUpdateAssumptions: (patch: Partial<AssumptionsData>) => void;
}

const PROFILE_NUM_FIELDS: Array<{ key: keyof ProfileData; label: string; step?: string }> = [
  { key: 'age', label: 'Edad (años)', step: '1' },
  { key: 'heightCm', label: 'Altura (cm)', step: '1' },
  { key: 'pal', label: 'Actividad (PAL, ej. 1.4)', step: '0.05' },
  { key: 'referenceWeightKg', label: 'Peso referencia (kg)', step: '0.1' },
  { key: 'bodyFatPercent', label: 'Grasa corporal (%)', step: '0.1' },
  { key: 'initialWeightKg', label: 'Peso inicial (kg)', step: '0.1' },
  { key: 'initialWeightGreaterThanKg', label: 'Peso inicial superior a (kg)', step: '0.1' },
];

const ASSUMPTION_NUM_FIELDS: Array<{ key: keyof AssumptionsData; label: string; step?: string }> = [
  { key: 'toastCount', label: 'Tostadas / día', step: '0.5' },
  { key: 'hamSlices', label: 'Lonchas / día', step: '0.5' },
  { key: 'nutsGrams', label: 'Frutos secos (g)', step: '1' },
  { key: 'lunchDinnerKcal', label: 'Comida y cena (kcal)', step: '10' },
  { key: 'extraKcal', label: 'Extras (kcal)', step: '10' },
  { key: 'intakeUncertaintyKcal', label: 'Incertidumbre ingesta (kcal)', step: '10' },
  { key: 'expenditureUncertaintyPercent', label: 'Incertidumbre gasto (%)', step: '1' },
  { key: 'hybridPhysiologyPercent', label: 'Peso modelo Hall en Híbrida (%)', step: '5' },
];

export const ProfileAssumptions: React.FC<ProfileAssumptionsProps> = ({
  profile,
  assumptions,
  energy,
  onUpdateProfile,
  onUpdateAssumptions,
}) => {
  const handleNum = (raw: string): number | null => {
    if (raw.trim() === '') return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  };

  return (
    <section
      aria-label="Perfil e hipótesis metabólicas"
      className="rounded-2xl border border-slate-800 bg-[#121b2b] p-4 sm:p-6 space-y-6"
    >
      <div>
        <h2 className="text-base sm:text-lg font-semibold text-slate-100">
          Perfil e hipótesis del modelo Hall
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Completa los parámetros fisiológicos y de ingesta para activar las curvas metabólicas y de sensibilidad.
        </p>
      </div>

      {/* Energy Balance Summary */}
      {energy.ready ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-3">
            <div className="text-[11px] text-slate-400">Basal (Mifflin-St Jeor)</div>
            <div className="mt-1 text-base font-semibold text-slate-100 font-mono-tabular">
              {energy.bmrKcal} kcal/d
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-3">
            <div className="text-[11px] text-slate-400">Gasto estimado (TDEE)</div>
            <div className="mt-1 text-base font-semibold text-sky-400 font-mono-tabular">
              {energy.tdeeKcal} kcal/d
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-3">
            <div className="text-[11px] text-slate-400">Ingesta hipotética</div>
            <div className="mt-1 text-base font-semibold text-slate-100 font-mono-tabular">
              {energy.intakeKcal} kcal/d
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-3">
            <div className="text-[11px] text-slate-400">Balance teórico</div>
            <div
              className={`mt-1 text-base font-semibold font-mono-tabular ${
                energy.balanceKcal <= 0 ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {energy.balanceKcal > 0 ? `+${energy.balanceKcal}` : energy.balanceKcal} kcal/d
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-800 bg-[#0b1120] px-4 py-3 text-xs text-slate-300">
          Completa Edad, Altura, Actividad (PAL), Sexo fisiológico, Tostadas, Lonchas, Frutos secos y Comida/cena para activar el modelo Hall reducido.
        </div>
      )}

      {/* Two Structured Form Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Perfil fisiológico y objetivos
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="prof-sex" className="block text-xs text-slate-400 mb-1">
                Sexo fisiológico
              </label>
              <select
                id="prof-sex"
                value={profile.sex ?? ''}
                onChange={(e) =>
                  onUpdateProfile({ sex: e.target.value as ProfileData['sex'] })
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-700 bg-[#0b1120] px-3 py-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
              >
                <option value="">Sin dato</option>
                <option value="male">Masculino</option>
                <option value="female">Femenino</option>
              </select>
            </div>

            <div>
              <label htmlFor="prof-start-month" className="block text-xs text-slate-400 mb-1">
                Mes de inicio
              </label>
              <input
                id="prof-start-month"
                type="month"
                value={profile.startMonth ?? ''}
                onChange={(e) => onUpdateProfile({ startMonth: e.target.value })}
                className="w-full min-h-[42px] rounded-xl border border-slate-700 bg-[#0b1120] px-3 py-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
              />
            </div>

            {PROFILE_NUM_FIELDS.map(({ key, label, step }) => {
              const val = profile[key];
              return (
                <div key={key}>
                  <label htmlFor={`prof-${key}`} className="block text-xs text-slate-400 mb-1">
                    {label}
                  </label>
                  <input
                    id={`prof-${key}`}
                    type="number"
                    step={step ?? 'any'}
                    value={typeof val === 'number' ? val : ''}
                    onChange={(e) => onUpdateProfile({ [key]: handleNum(e.target.value) })}
                    className="w-full min-h-[42px] rounded-xl border border-slate-700 bg-[#0b1120] px-3 py-2 text-sm font-mono-tabular text-slate-100 focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Hipótesis nutricionales e incertidumbre
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ASSUMPTION_NUM_FIELDS.map(({ key, label, step }) => {
              const val = assumptions[key];
              return (
                <div key={key}>
                  <label htmlFor={`assump-${key}`} className="block text-xs text-slate-400 mb-1">
                    {label}
                  </label>
                  <input
                    id={`assump-${key}`}
                    type="number"
                    step={step ?? 'any'}
                    value={typeof val === 'number' ? val : ''}
                    onChange={(e) => onUpdateAssumptions({ [key]: handleNum(e.target.value) })}
                    className="w-full min-h-[42px] rounded-xl border border-slate-700 bg-[#0b1120] px-3 py-2 text-sm font-mono-tabular text-slate-100 focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-400 leading-relaxed pt-2 border-t border-slate-800/80">
        Hall reducido: respuesta exponencial poblacional, no implementación NIH completa. Hall
        adaptativo: ajuste robusto (Theil-Sen) de la pendiente observada, no estimación de ingesta.
        La banda es análisis de sensibilidad, no intervalo de confianza.{' '}
        <a
          href="https://doi.org/10.1016/S0140-6736(11)60812-X"
          target="_blank"
          rel="noopener noreferrer"
          className="text-emerald-400 underline underline-offset-2 hover:text-emerald-300"
        >
          Referencia científica (Lancet, 2011)
        </a>
        .
      </p>
    </section>
  );
};
