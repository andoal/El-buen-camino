import React, { useState } from 'react';
import {
  ArrowRightIcon as ArrowRight,
  UploadIcon as Upload,
  SparklesIcon as Sparkles,
  FileTextIcon as FileText,
} from './Icons';
import { parseDecimalInput } from '../utils/mathModels';

interface OnboardingPanelProps {
  onStartFresh: (initialWeightKg?: number) => void;
  onLoadSample: () => void;
  onOpenImport: () => void;
  onOpenAiPrompt: () => void;
}

export const OnboardingPanel: React.FC<OnboardingPanelProps> = ({
  onStartFresh,
  onLoadSample,
  onOpenImport,
  onOpenAiPrompt,
}) => {
  const [weightStr, setWeightStr] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!weightStr.trim()) {
      onStartFresh(undefined);
      return;
    }
    const parsed = parseDecimalInput(weightStr);
    if (!Number.isFinite(parsed) || parsed < 25 || parsed > 350) {
      setError('Introduce un peso válido entre 25 y 350 kg.');
      return;
    }
    setError(null);
    onStartFresh(parsed);
  };

  return (
    <section className="mx-auto max-w-4xl py-8 sm:py-14">
      <div className="grid gap-8 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#121b2b] p-6 sm:p-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
              Seguimiento local y privado
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-slate-50 text-balance">
              Tu evolución de peso, a tu ritmo y con rigor fisiológico
            </h1>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-300">
              Registra tus mediciones diarias en segundos, filtra las oscilaciones de agua con
              suavizado gaussiano y visualiza proyecciones adaptativas basadas en el modelo
              metabólico de Hall. Todo se guarda únicamente en este dispositivo.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div>
              <label htmlFor="onboarding-weight" className="block text-xs font-medium text-slate-300">
                Peso inicial de hoy en kg (opcional)
              </label>
              <div className="mt-2 flex flex-col sm:flex-row gap-3">
                <input
                  id="onboarding-weight"
                  type="text"
                  inputMode="decimal"
                  placeholder="Ej. 82,4"
                  value={weightStr}
                  onChange={(e) => {
                    setWeightStr(e.target.value);
                    if (error) setError(null);
                  }}
                  className="flex-1 min-h-[44px] rounded-xl border border-slate-700 bg-[#0b1120] px-4 py-2.5 text-base font-mono-tabular text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-slate-950 hover:bg-emerald-300 active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Empezar reto</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              {error && (
                <p className="mt-2 text-xs text-rose-400" role="alert">
                  {error}
                </p>
              )}
            </div>
          </form>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-[#121b2b] p-6 sm:p-8">
          <div>
            <h2 className="text-base font-semibold text-slate-100">Otras opciones de inicio</h2>
            <p className="mt-2 text-sm text-slate-400">
              ¿Ya usabas Reto 90 o quieres explorar las gráficas antes de introducir tus datos?
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={onOpenImport}
              className="flex w-full items-center justify-between rounded-xl border border-slate-700/80 bg-[#0b1120] px-4 py-3.5 min-h-[48px] text-left hover:border-emerald-400/70 transition-colors duration-150 cursor-pointer"
            >
              <div>
                <div className="text-sm font-semibold text-slate-100">Importar copia JSON</div>
                <div className="text-xs text-slate-400">Compatible con archivos de versiones v9–v11</div>
              </div>
              <Upload className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenAiPrompt}
              className="flex w-full items-center justify-between rounded-xl border border-slate-700/80 bg-[#0b1120] px-4 py-3.5 min-h-[48px] text-left hover:border-emerald-400/70 transition-colors duration-150 cursor-pointer"
            >
              <div>
                <div className="text-sm font-semibold text-slate-100">Preparar datos con una IA</div>
                <div className="text-xs text-slate-400">Copiar prompt con la estructura JSON exacta</div>
              </div>
              <FileText className="h-4 w-4 text-amber-300 shrink-0" />
            </button>

            <button
              type="button"
              onClick={onLoadSample}
              className="flex w-full items-center justify-between rounded-xl border border-slate-700/80 bg-[#0b1120] px-4 py-3.5 min-h-[48px] text-left hover:border-emerald-400/70 transition-colors duration-150 cursor-pointer"
            >
              <div>
                <div className="text-sm font-semibold text-slate-100">Explorar datos de ejemplo</div>
                <div className="text-xs text-slate-400">Simulación realista de 48 días con modelo Hall</div>
              </div>
              <Sparkles className="h-4 w-4 text-emerald-400 shrink-0" />
            </button>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            Sin cuentas, sin servidores externos ni rastreo. Puedes exportar una copia JSON en cualquier momento.
          </p>
        </div>
      </div>
    </section>
  );
};
