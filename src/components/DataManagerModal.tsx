import React, { useEffect, useRef, useState } from 'react';
import {
  XIcon as X,
  UploadIcon as Upload,
  DownloadIcon as Download,
  Trash2Icon as Trash2,
  SparklesIcon as Sparkles,
  AlertTriangleIcon as AlertTriangle,
  FileTextIcon as FileText,
  CopyIcon as Copy,
  CheckIcon as Check,
  ArrowLeftIcon as ArrowLeft,
} from './Icons';
import type { Reto90Dataset } from '../types/reto90';
import { AI_JSON_SCHEMA_PROMPT, validateDataset } from '../utils/mathModels';
import { PWAInstallButton } from './PWAInstallButton';

export type DataModalView = 'menu' | 'ai-prompt';

interface DataManagerModalProps {
  isOpen: boolean;
  hasData: boolean;
  dataset: Reto90Dataset | null;
  initialView?: DataModalView;
  onClose: () => void;
  onImport: (data: Reto90Dataset) => void;
  onLoadSample: () => void;
  onResetFresh: () => void;
}

export const DataManagerModal: React.FC<DataManagerModalProps> = ({
  isOpen,
  hasData,
  dataset,
  initialView = 'menu',
  onClose,
  onImport,
  onLoadSample,
  onResetFresh,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const promptRef = useRef<HTMLTextAreaElement | null>(null);
  const [view, setView] = useState<DataModalView>(initialView);
  const [copied, setCopied] = useState<boolean>(false);
  const [pastedJson, setPastedJson] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<null | {
    type: 'import' | 'reset' | 'sample';
    payload?: Reto90Dataset;
  }>(null);

  useEffect(() => {
    if (isOpen) {
      setView(initialView);
      setError(null);
      setPendingAction(null);
      setCopied(false);
    }
  }, [isOpen, initialView]);

  if (!isOpen) return null;

  const parseAndTriggerImport = (rawText: string) => {
    setError(null);
    try {
      // Strip optional markdown ```json fences if the user pasted straight from an AI chat
      const cleaned = rawText
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      const parsed = validateDataset(JSON.parse(cleaned));
      if (hasData) {
        setPendingAction({ type: 'import', payload: parsed });
      } else {
        onImport(parsed);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'El texto no es un JSON compatible con Reto 90.');
    }
  };

  const handleFile = async (file?: File) => {
    if (!file) return;
    try {
      const text = await file.text();
      parseAndTriggerImport(text);
    } catch {
      setError('No se pudo leer el archivo JSON.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleCopyPrompt = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(AI_JSON_SCHEMA_PROMPT);
      } else if (promptRef.current) {
        promptRef.current.select();
        document.execCommand('copy');
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      if (promptRef.current) {
        promptRef.current.select();
        try {
          document.execCommand('copy');
          setCopied(true);
          setTimeout(() => setCopied(false), 2200);
        } catch {
          setError('No se pudo copiar automáticamente; selecciona el texto manualmente.');
        }
      }
    }
  };

  const handleExport = () => {
    if (!dataset) return;
    const blob = new Blob([JSON.stringify(dataset, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reto90-copia-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const confirmPending = () => {
    if (!pendingAction) return;
    if (pendingAction.type === 'import' && pendingAction.payload) {
      onImport(pendingAction.payload);
    } else if (pendingAction.type === 'reset') {
      onResetFresh();
    } else if (pendingAction.type === 'sample') {
      onLoadSample();
    }
    setPendingAction(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="data-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${
          view === 'ai-prompt' ? 'sm:max-w-xl' : 'sm:max-w-md'
        } max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-slate-800 bg-[#121b2b] p-5 sm:p-6 space-y-4`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {view === 'ai-prompt' && (
              <button
                type="button"
                onClick={() => {
                  setView('menu');
                  setError(null);
                  setPendingAction(null);
                }}
                aria-label="Volver al menú de datos"
                className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border border-slate-700 bg-[#0b1120] text-slate-300 hover:border-slate-500 cursor-pointer shrink-0"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div className="min-w-0">
              <h2 id="data-modal-title" className="text-lg font-semibold text-slate-100 truncate">
                {view === 'ai-prompt' ? 'Prompt JSON para IA' : 'Copia de seguridad local'}
              </h2>
              <p className="text-xs text-slate-400">
                {view === 'ai-prompt'
                  ? 'Copia este prompt, añádele tus pesos y pega aquí el resultado.'
                  : 'Los datos viven únicamente en el almacenamiento local de tu navegador.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-slate-700 bg-[#0b1120] text-slate-300 hover:border-slate-500 cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />

        {pendingAction ? (
          <div className="rounded-xl border border-amber-500/40 bg-amber-950/25 p-4 space-y-3">
            <div className="flex items-start gap-2.5 text-sm text-amber-100">
              <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">¿Sustituir los datos actuales?</p>
                <p className="text-xs text-amber-200/80 mt-1">
                  Esta acción reemplazará los registros guardados actualmente en este dispositivo.
                  Si no tienes copia, exporta antes.
                </p>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="min-h-[40px] rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmPending}
                className="min-h-[40px] rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300 cursor-pointer"
              >
                Confirmar cambio
              </button>
            </div>
          </div>
        ) : view === 'ai-prompt' ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="ai-prompt-box" className="text-xs font-medium text-slate-300">
                  1. Copia este prompt y pásalo a tu IA favorita
                </label>
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3 py-1.5 min-h-[36px] text-xs font-semibold text-slate-950 hover:bg-emerald-300 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copiar prompt</span>
                    </>
                  )}
                </button>
              </div>
              <textarea
                id="ai-prompt-box"
                ref={promptRef}
                readOnly
                value={AI_JSON_SCHEMA_PROMPT}
                rows={9}
                onClick={(e) => e.currentTarget.select()}
                className="w-full rounded-xl border border-slate-700 bg-[#0b1120] p-3 text-xs font-mono-tabular text-slate-200 leading-relaxed focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div className="pt-3 border-t border-slate-800 space-y-2">
              <label htmlFor="ai-paste-json" className="block text-xs font-medium text-slate-300">
                2. Pega aquí el JSON devuelto por la IA (o importa el archivo)
              </label>
              <textarea
                id="ai-paste-json"
                value={pastedJson}
                onChange={(e) => {
                  setPastedJson(e.target.value);
                  if (error) setError(null);
                }}
                rows={4}
                placeholder='{"schemaVersion": 1, "baseDate": "2026-01-10", "records": [...]}'
                className="w-full rounded-xl border border-slate-700 bg-[#0b1120] p-3 text-xs font-mono-tabular text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              />
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  disabled={!pastedJson.trim()}
                  onClick={() => parseAndTriggerImport(pastedJson)}
                  className="flex-1 min-h-[42px] rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  Cargar JSON pegado
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] rounded-xl border border-slate-700 bg-[#0b1120] px-4 py-2 text-xs font-medium text-slate-200 hover:border-emerald-400 transition-colors cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Subir .json</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <PWAInstallButton variant="card" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full flex items-center justify-between rounded-xl border border-slate-700 bg-[#0b1120] px-4 py-3 min-h-[48px] text-left hover:border-emerald-400 transition-colors cursor-pointer"
            >
              <div>
                <div className="text-sm font-semibold text-slate-100">Importar JSON</div>
                <div className="text-xs text-slate-400">Cargar archivo de copia previa</div>
              </div>
              <Upload className="h-4 w-4 text-emerald-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                setError(null);
                setView('ai-prompt');
              }}
              className="w-full flex items-center justify-between rounded-xl border border-slate-700 bg-[#0b1120] px-4 py-3 min-h-[48px] text-left hover:border-emerald-400 transition-colors cursor-pointer"
            >
              <div>
                <div className="text-sm font-semibold text-slate-100">Prompt JSON para IA</div>
                <div className="text-xs text-slate-400">
                  Instrucciones de formato para que una IA prepare tus datos
                </div>
              </div>
              <FileText className="h-4 w-4 text-amber-300 shrink-0" />
            </button>

            {hasData && (
              <button
                type="button"
                onClick={handleExport}
                className="w-full flex items-center justify-between rounded-xl border border-slate-700 bg-[#0b1120] px-4 py-3 min-h-[48px] text-left hover:border-emerald-400 transition-colors cursor-pointer"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-100">Exportar copia JSON</div>
                  <div className="text-xs text-slate-400">Descargar todos los registros y ajustes</div>
                </div>
                <Download className="h-4 w-4 text-sky-400 shrink-0" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (hasData) setPendingAction({ type: 'sample' });
                else {
                  onLoadSample();
                  onClose();
                }
              }}
              className="w-full flex items-center justify-between rounded-xl border border-slate-700 bg-[#0b1120] px-4 py-3 min-h-[48px] text-left hover:border-emerald-400 transition-colors cursor-pointer"
            >
              <div>
                <div className="text-sm font-semibold text-slate-100">Cargar datos de ejemplo</div>
                <div className="text-xs text-slate-400">Simulación de 48 días para probar modelos</div>
              </div>
              <Sparkles className="h-4 w-4 text-purple-400 shrink-0" />
            </button>

            {hasData && (
              <button
                type="button"
                onClick={() => setPendingAction({ type: 'reset' })}
                className="w-full flex items-center justify-between rounded-xl border border-rose-900/60 bg-rose-950/20 px-4 py-3 min-h-[48px] text-left hover:border-rose-500 transition-colors cursor-pointer"
              >
                <div>
                  <div className="text-sm font-semibold text-rose-200">Empezar de cero</div>
                  <div className="text-xs text-rose-300/70">Vaciar registros y crear nuevo inicio</div>
                </div>
                <Trash2 className="h-4 w-4 text-rose-400 shrink-0" />
              </button>
            )}
          </div>
        )}

        {error && (
          <p className="text-xs text-rose-400" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
};
