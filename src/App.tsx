import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutDashboardIcon as LayoutDashboard,
  LineChartIcon as LineChart,
  ListOrderedIcon as ListOrdered,
  SlidersIcon as Sliders,
  DatabaseIcon as Database,
  XIcon as X,
} from './components/Icons';
import type {
  AssumptionsData,
  PreferencesData,
  ProfileData,
  Reto90Dataset,
} from './types/reto90';
import {
  DEFAULT_PROJECTION_DAYS,
  STORAGE_KEY,
  adaptiveValue,
  computeAllModels,
  computeMaxDay,
  createEmptyDataset,
  createSampleDataset,
  validateDataset,
} from './utils/mathModels';
import { TopBar, type AppSection } from './components/TopBar';
import { OnboardingPanel } from './components/OnboardingPanel';
import { HeroMetrics } from './components/HeroMetrics';
import { QuickLogForm } from './components/QuickLogForm';
import { WeightChart } from './components/WeightChart';
import { HealthyJourneyCard } from './components/HealthyJourneyCard';
import { OfflineIndicator } from './components/OfflineIndicator';

const HistoryTable = lazy(() =>
  import('./components/HistoryTable').then((m) => ({ default: m.HistoryTable }))
);
const ProfileAssumptions = lazy(() =>
  import('./components/ProfileAssumptions').then((m) => ({ default: m.ProfileAssumptions }))
);
const ValidationArchive = lazy(() =>
  import('./components/ValidationArchive').then((m) => ({ default: m.ValidationArchive }))
);
const DataManagerModal = lazy(() =>
  import('./components/DataManagerModal').then((m) => ({ default: m.DataManagerModal }))
);

function loadInitialDataset(): Reto90Dataset | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return validateDataset(JSON.parse(raw));
  } catch {
    return null;
  }
}

export default function App() {
  const [dataset, setDataset] = useState<Reto90Dataset | null>(() => loadInitialDataset());
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const initialMax = dataset ? computeMaxDay(dataset) : 114;
  const [rangeFrom, setRangeFrom] = useState<number>(0);
  const [rangeTo, setRangeTo] = useState<number>(initialMax);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [projectionOriginDay, setProjectionOriginDay] = useState<number | null>(null);

  const [mobileTab, setMobileTab] = useState<AppSection>('overview');
  const [editingOffset, setEditingOffset] = useState<number | null>(null);
  const [isQuickLogModalOpen, setIsQuickLogModalOpen] = useState<boolean>(false);
  const [isDataModalOpen, setIsDataModalOpen] = useState<boolean>(false);
  const [dataModalView, setDataModalView] = useState<'menu' | 'ai-prompt'>('menu');

  const openDataModal = useCallback((initialView: 'menu' | 'ai-prompt' = 'menu') => {
    setDataModalView(initialView);
    setIsDataModalOpen(true);
  }, []);

  const overviewRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<HTMLDivElement | null>(null);
  const historyRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  // Persist dataset changes to localStorage
  useEffect(() => {
    if (!dataset) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dataset));
      setStorageWarning(null);
    } catch {
      setStorageWarning(
        'No se pudo guardar en el almacenamiento local. Exporta una copia JSON para no perder tus datos.'
      );
    }
  }, [dataset]);

  const projectionDays = dataset?.preferences?.projectionDays ?? DEFAULT_PROJECTION_DAYS;

  const models = useMemo(
    () =>
      dataset
        ? computeAllModels(dataset, {
            originDay: projectionOriginDay,
            projectionDays,
          })
        : null,
    [dataset, projectionOriginDay, projectionDays]
  );

  const resetViewportRange = useCallback((nextData: Reto90Dataset) => {
    const max = computeMaxDay(nextData);
    setRangeFrom(0);
    setRangeTo(max);
    setSelectedDay(null);
    setProjectionOriginDay(null);
  }, []);

  const handleLoadDataset = useCallback(
    (nextData: Reto90Dataset) => {
      setDataset(nextData);
      resetViewportRange(nextData);
      setEditingOffset(null);
      setMobileTab('overview');
    },
    [resetViewportRange]
  );

  const handleStartFresh = useCallback(
    (initialWeightKg?: number) => {
      handleLoadDataset(createEmptyDataset(initialWeightKg));
    },
    [handleLoadDataset]
  );

  const handleLoadSample = useCallback(() => {
    handleLoadDataset(createSampleDataset());
  }, [handleLoadDataset]);

  const handleSaveRecord = useCallback(
    (offset: number, weightKg: number, isExact: boolean) => {
      setDataset((prev) => {
        if (!prev) return prev;
        const priorValid = prev.records
          .filter((r) => r[3])
          .slice()
          .sort((a, b) => a[0] - b[0]);

        const nextForecasts = [...(prev.forecasts ?? [])];
        if (priorValid.length && offset > priorValid[priorValid.length - 1][0]) {
          const origin = priorValid[priorValid.length - 1][0];
          for (const target of [origin + 7, origin + 30, offset]) {
            const pred = adaptiveValue(priorValid, target);
            if (
              pred !== null &&
              !nextForecasts.some((f) => f.origin === origin && f.target === target)
            ) {
              nextForecasts.push({
                origin,
                target,
                weight: pred,
                model: 'adaptive-v11',
              });
            }
          }
        }

        const nextRecords = prev.records.filter((r) => r[0] !== offset);
        nextRecords.push([offset, weightKg, isExact, true]);

        const nextInvalidReasons = { ...(prev.invalidReasons ?? {}) };
        delete nextInvalidReasons[String(offset)];

        const updated: Reto90Dataset = {
          ...prev,
          records: nextRecords,
          forecasts: nextForecasts,
          invalidReasons: nextInvalidReasons,
        };

        const nextMax = computeMaxDay(updated);
        setRangeFrom((a) => Math.min(a, offset));
        setRangeTo((b) => Math.min(nextMax, Math.max(b, offset + 7)));
        setSelectedDay(offset);

        return updated;
      });
      setIsQuickLogModalOpen(false);
    },
    []
  );

  const handleToggleValidity = useCallback((offset: number, reason?: string) => {
    setDataset((prev) => {
      if (!prev) return prev;
      const nextInvalidReasons = { ...(prev.invalidReasons ?? {}) };
      const nextRecords = prev.records.map((rec) => {
        if (rec[0] !== offset) return rec;
        const nextValid = !rec[3];
        if (!nextValid) {
          nextInvalidReasons[String(offset)] = reason || 'Error de medición';
        } else {
          delete nextInvalidReasons[String(offset)];
        }
        return [rec[0], rec[1], rec[2], nextValid] as typeof rec;
      });

      return {
        ...prev,
        records: nextRecords,
        invalidReasons: nextInvalidReasons,
      };
    });
  }, []);

  const handleEditRecord = useCallback((offset: number) => {
    setEditingOffset(offset);
    setIsQuickLogModalOpen(true);
  }, []);

  const handleUpdatePreferences = useCallback((patch: Partial<PreferencesData>) => {
    setDataset((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        preferences: {
          ...(prev.preferences ?? {}),
          ...patch,
        },
      };
    });
  }, []);

  const handleUpdateProfile = useCallback((patch: Partial<ProfileData>) => {
    setDataset((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        profile: {
          ...(prev.profile ?? {}),
          ...patch,
        },
      };
    });
  }, []);

  const handleUpdateAssumptions = useCallback((patch: Partial<AssumptionsData>) => {
    setDataset((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        assumptions: {
          ...(prev.assumptions ?? {}),
          ...patch,
        },
      };
    });
  }, []);

  const handleNavigate = useCallback((section: AppSection) => {
    setMobileTab(section);
    const map: Record<AppSection, React.RefObject<HTMLDivElement | null>> = {
      overview: overviewRef,
      chart: chartRef,
      history: historyRef,
      profile: profileRef,
    };
    const target = map[section].current;
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  return (
    <div id="top" className="min-h-screen bg-[#0b1120] text-[#edf3fa] flex flex-col">
      <TopBar
        hasData={Boolean(dataset)}
        onNavigate={handleNavigate}
        onOpenQuickLog={() => {
          setEditingOffset(null);
          setIsQuickLogModalOpen(true);
        }}
        onOpenDataModal={() => openDataModal('menu')}
      />

      <main className="flex-1 mx-auto w-full max-w-7xl px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24 md:pb-12">
        {storageWarning && (
          <div
            role="status"
            className="mb-4 rounded-xl border border-amber-500/40 bg-amber-950/30 px-4 py-2.5 text-xs text-amber-200"
          >
            {storageWarning}
          </div>
        )}

        {!dataset || !models ? (
          <OnboardingPanel
            onStartFresh={handleStartFresh}
            onLoadSample={handleLoadSample}
            onOpenImport={() => openDataModal('menu')}
            onOpenAiPrompt={() => openDataModal('ai-prompt')}
          />
        ) : (
          <div className="space-y-6">
            {/* Overview & Quick Entry (Visible on Desktop OR Mobile 'overview' tab) */}
            <div
              ref={overviewRef}
              className={`space-y-4 scroll-mt-16 ${
                mobileTab === 'overview' ? 'block' : 'hidden md:block'
              }`}
            >
              <HeroMetrics
                baseDate={dataset.baseDate}
                models={models}
                referenceWeightKg={dataset.profile?.referenceWeightKg}
              />

              <QuickLogForm
                baseDate={dataset.baseDate}
                records={dataset.records}
                editingOffset={editingOffset}
                onClearEditing={() => setEditingOffset(null)}
                onSaveRecord={handleSaveRecord}
              />
            </div>

            {/* Interactive Chart & Healthy Journey (Visible on Desktop OR Mobile 'chart' or 'overview' tab) */}
            <div
              ref={chartRef}
              className={`space-y-6 scroll-mt-16 ${
                mobileTab === 'chart' || mobileTab === 'overview' ? 'block' : 'hidden md:block'
              }`}
            >
              <WeightChart
                dataset={dataset}
                models={models}
                rangeFrom={rangeFrom}
                rangeTo={rangeTo}
                selectedDay={selectedDay}
                projectionOriginDay={projectionOriginDay}
                projectionDays={projectionDays}
                onRangeChange={(a, b) => {
                  setRangeFrom(a);
                  setRangeTo(b);
                }}
                onSelectDay={setSelectedDay}
                onSetProjectionOrigin={(day) => {
                  setProjectionOriginDay(day);
                  if (day !== null) {
                    setSelectedDay(day);
                    const nextMax = computeMaxDay(dataset, projectionDays, day);
                    setRangeTo((prev) => Math.max(prev, Math.min(nextMax, day + projectionDays)));
                  }
                }}
                onSetProjectionDays={(days) => {
                  const clamped = Math.max(7, Math.min(730, Math.round(days)));
                  handleUpdatePreferences({ projectionDays: clamped });
                  const nextMax = computeMaxDay(dataset, clamped, projectionOriginDay);
                  const anchor = models.originRecord?.[0] ?? 0;
                  const latest = models.latestRecord?.[0] ?? 0;
                  setRangeTo(Math.min(nextMax, Math.max(anchor + clamped, latest + clamped)));
                }}
                onUpdatePreferences={handleUpdatePreferences}
              />

              <HealthyJourneyCard
                baseDate={dataset.baseDate}
                profile={dataset.profile}
                models={models}
                onUpdateProfile={handleUpdateProfile}
                onZoomToHealthy={() => {
                  const suggestedDays = Math.max(
                    projectionDays,
                    Math.min(
                      365,
                      models.healthyTarget.daysToOptimalTarget
                        ? models.healthyTarget.daysToOptimalTarget + 14
                        : 180
                    )
                  );
                  handleUpdatePreferences({
                    verticalZoom: 'healthy',
                    healthyZoneBand: true,
                    safeChannel: true,
                    projectionDays: suggestedDays,
                  });
                  const nextMax = computeMaxDay(dataset, suggestedDays, projectionOriginDay);
                  setRangeFrom(0);
                  setRangeTo(nextMax);
                  chartRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              />
            </div>

            {/* History Table (Visible on Desktop OR Mobile 'history' tab) */}
            <div
              ref={historyRef}
              className={`scroll-mt-16 ${
                mobileTab === 'history' ? 'block' : 'hidden md:block'
              }`}
            >
              <Suspense
                fallback={
                  <div className="h-48 rounded-2xl border border-slate-800 bg-[#121b2b] p-6 animate-pulse" />
                }
              >
                <HistoryTable
                  baseDate={dataset.baseDate}
                  records={dataset.records}
                  invalidReasons={dataset.invalidReasons ?? {}}
                  onEditRecord={handleEditRecord}
                  onToggleValidity={handleToggleValidity}
                />
              </Suspense>
            </div>

            {/* Profile, Hall Assumptions & Validation (Visible on Desktop OR Mobile 'profile' tab) */}
            <div
              ref={profileRef}
              className={`space-y-6 scroll-mt-16 ${
                mobileTab === 'profile' ? 'block' : 'hidden md:block'
              }`}
            >
              <Suspense
                fallback={
                  <div className="h-64 rounded-2xl border border-slate-800 bg-[#121b2b] p-6 animate-pulse" />
                }
              >
                <ProfileAssumptions
                  profile={dataset.profile}
                  assumptions={dataset.assumptions}
                  energy={models.energy}
                  onUpdateProfile={handleUpdateProfile}
                  onUpdateAssumptions={handleUpdateAssumptions}
                />

                <ValidationArchive
                  baseDate={dataset.baseDate}
                  validation={models.validation}
                  forecasts={dataset.forecasts ?? []}
                  validRecords={models.validRecords}
                />
              </Suspense>

              {/* Mobile-friendly Data Backup Trigger */}
              <div className="md:hidden">
                <button
                  type="button"
                  onClick={() => openDataModal('menu')}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-800 bg-[#121b2b] px-4 py-3.5 min-h-[48px] text-sm font-semibold text-slate-200 hover:border-emerald-400 cursor-pointer"
                >
                  <Database className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  <span>Importar, exportar o reiniciar datos</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Thumb-Zone Navigation Bar (<= 15% viewport height) */}
      {dataset && (
        <nav
          aria-label="Navegación móvil"
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-800 bg-[#0b1120]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-4 h-14">
            {(
              [
                ['overview', 'Resumen', LayoutDashboard],
                ['chart', 'Gráfica', LineChart],
                ['history', 'Historial', ListOrdered],
                ['profile', 'Perfil', Sliders],
              ] as const
            ).map(([id, label, Icon]) => {
              const active = mobileTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setMobileTab(id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                    active ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Quick Log Modal / Mobile Bottom Sheet (for Header CTA & Edit triggers) */}
      {isQuickLogModalOpen && dataset && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Registrar o editar medición"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsQuickLogModalOpen(false);
              setEditingOffset(null);
            }
          }}
        >
          <div className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl border border-slate-800 bg-[#121b2b] p-5 sm:p-6">
            <div className="flex justify-end mb-2 sm:hidden">
              <div className="h-1 w-10 rounded-full bg-slate-700 mx-auto" aria-hidden="true" />
            </div>
            <div className="flex justify-end mb-1">
              <button
                type="button"
                onClick={() => {
                  setIsQuickLogModalOpen(false);
                  setEditingOffset(null);
                }}
                aria-label="Cerrar formulario"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-700 bg-[#0b1120] text-slate-300 hover:border-slate-500 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <QuickLogForm
              baseDate={dataset.baseDate}
              records={dataset.records}
              editingOffset={editingOffset}
              onClearEditing={() => setEditingOffset(null)}
              onSaveRecord={handleSaveRecord}
              compact
            />
          </div>
        </div>
      )}

      {/* JSON Backup / Import / Sample / Reset Modal */}
      {isDataModalOpen && (
        <Suspense fallback={null}>
          <DataManagerModal
            isOpen={isDataModalOpen}
            hasData={Boolean(dataset)}
            dataset={dataset}
            initialView={dataModalView}
            onClose={() => setIsDataModalOpen(false)}
            onImport={handleLoadDataset}
            onLoadSample={handleLoadSample}
            onResetFresh={() => handleStartFresh(undefined)}
          />
        </Suspense>
      )}
      <OfflineIndicator />
    </div>
  );
}
