import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SlidersHorizontalIcon as SlidersHorizontal, HelpCircleIcon as HelpCircle } from './Icons';
import type {
  ComputedModels,
  PreferencesData,
  Reto90Dataset,
  SeriesKey,
  VerticalZoomMode,
} from '../types/reto90';
import {
  DEFAULT_PROJECTION_DAYS,
  SERIES_META,
  SERIES_ORDER,
  dateToOffset,
  formatKg,
  formatShortDate,
  formatSignedKg,
  interpolateSeries,
  offsetToDate,
} from '../utils/mathModels';

interface WeightChartProps {
  dataset: Reto90Dataset;
  models: ComputedModels;
  rangeFrom: number;
  rangeTo: number;
  selectedDay: number | null;
  projectionOriginDay: number | null;
  projectionDays: number;
  onRangeChange: (from: number, to: number) => void;
  onSelectDay: (day: number) => void;
  onSetProjectionOrigin: (day: number | null) => void;
  onSetProjectionDays: (days: number) => void;
  onUpdatePreferences: (patch: Partial<PreferencesData>) => void;
}

export const WeightChart: React.FC<WeightChartProps> = ({
  dataset,
  models,
  rangeFrom,
  rangeTo,
  selectedDay,
  projectionOriginDay,
  projectionDays,
  onRangeChange,
  onSelectDay,
  onSetProjectionOrigin,
  onSetProjectionDays,
  onUpdatePreferences,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const miniSvgRef = useRef<SVGSVGElement | null>(null);
  const mainSvgRef = useRef<SVGSVGElement | null>(null);

  const [containerWidth, setContainerWidth] = useState<number>(640);
  const [showDisplayOpts, setShowDisplayOpts] = useState<boolean>(false);
  const [showCurveHelp, setShowCurveHelp] = useState<boolean>(false);
  const [customDaysInput, setCustomDaysInput] = useState<string>(String(projectionDays));

  useEffect(() => {
    setCustomDaysInput(String(projectionDays));
  }, [projectionDays]);

  const dragRef = useRef<{
    startDayFloat: number;
    origA: number;
    origB: number;
    mode: 'a' | 'b' | 'pan';
  } | null>(null);

  const chartPointerDownRef = useRef<boolean>(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const w = Math.round(el.clientWidth);
      if (w > 200) setContainerWidth(w);
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const obs = new ResizeObserver(() => update());
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const prefs = dataset.preferences ?? {};
  const showRefBand = prefs.referenceBand ?? true;
  const showUncBand = prefs.physiologyBand ?? false;
  const showSafeChannel = prefs.safeChannel ?? true;
  const showHealthyZone = prefs.healthyZoneBand ?? true;
  const zoomMode: VerticalZoomMode =
    prefs.verticalZoom === 'goal' ? 'ref' : prefs.verticalZoom ?? 'auto';
  const chartHeight = prefs.chartHeight ?? (containerWidth < 520 ? 340 : 460);
  const marginPct = prefs.verticalMarginPercent ?? 6;
  const visibleMap = prefs.visibleSeries ?? {};
  const isVisible = (k: SeriesKey) => visibleMap[k] ?? true;

  const end = models.maxDay;
  const a = Math.max(0, Math.min(end - 1, rangeFrom));
  const b = Math.min(end, Math.max(a + 1, rangeTo));

  const activeDay = useMemo(() => {
    const fallback = models.latestRecord?.[0] ?? a;
    return Math.max(a, Math.min(b, selectedDay ?? fallback));
  }, [a, b, selectedDay, models.latestRecord]);

  const visibleKeys = useMemo(
    () => SERIES_ORDER.filter((k) => isVisible(k)),
    [prefs.visibleSeries]
  );

  const { yMin, yMax } = useMemo(() => {
    const sets = visibleKeys.map((k) => models.series[k]);
    if (showRefBand) {
      sets.push(models.series.old, models.series.plan);
    }
    if (showUncBand && isVisible('phys')) {
      sets.push(models.hallLow, models.hallHigh);
    }
    if (showSafeChannel && models.safeUpper.length) {
      sets.push(models.safeUpper, models.safeLower);
    }

    const values: number[] = [];
    for (const s of sets) {
      for (const pt of s) {
        if (pt[0] >= a && pt[0] <= b && Number.isFinite(pt[1])) {
          values.push(pt[1]);
        }
      }
      const va = interpolateSeries(s, a);
      const vb = interpolateSeries(s, b);
      if (va !== null && Number.isFinite(va)) values.push(va);
      if (vb !== null && Number.isFinite(vb)) values.push(vb);
    }

    const refW = dataset.profile?.referenceWeightKg;
    if (zoomMode === 'ref' && typeof refW === 'number' && Number.isFinite(refW)) {
      values.push(refW);
    }

    if ((showHealthyZone || zoomMode === 'healthy') && models.healthyTarget.hasHeight && zoomMode !== 'fixed') {
      if (models.healthyTarget.optimalLowKg !== null) values.push(models.healthyTarget.optimalLowKg);
      if (models.healthyTarget.optimalHighKg !== null) values.push(models.healthyTarget.optimalHighKg);
      if (models.healthyTarget.recommendedTargetKg !== null)
        values.push(models.healthyTarget.recommendedTargetKg);
      if (models.healthyTarget.whoMaxKg !== null) values.push(models.healthyTarget.whoMaxKg);
    }

    if (zoomMode === 'fixed' && models.validRecords.length) {
      const rVals = models.validRecords.map((r) => r[1]);
      return {
        yMin: Math.floor(Math.min(...rVals)) - 2,
        yMax: Math.ceil(Math.max(...rVals)) + 2,
      };
    }

    if (!values.length) {
      return { yMin: 60, yMax: 90 };
    }

    let lo = Math.min(...values);
    let hi = Math.max(...values);
    const pad = Math.max(0.2, ((hi - lo) * marginPct) / 100);
    lo -= pad;
    hi += pad;
    if (hi - lo < 0.5) {
      lo -= 0.5;
      hi += 0.5;
    }
    return { yMin: lo, yMax: hi };
  }, [
    visibleKeys,
    models,
    showRefBand,
    showUncBand,
    showSafeChannel,
    showHealthyZone,
    a,
    b,
    zoomMode,
    marginPct,
    dataset.profile?.referenceWeightKg,
  ]);

  const isNarrow = containerWidth < 500;
  const padLeft = isNarrow ? 42 : 52;
  const padRight = isNarrow ? 12 : 18;
  const padTop = 18;
  const padBottom = 32;
  const plotW = Math.max(120, containerWidth - padLeft - padRight);
  const plotH = Math.max(140, chartHeight - padTop - padBottom);

  const xPos = (t: number) => padLeft + ((t - a) / (b - a)) * plotW;
  const yPos = (w: number) => padTop + plotH - ((w - yMin) / (yMax - yMin)) * plotH;

  const toPolylinePoints = (pts: [number, number][]) =>
    pts.map((pt) => `${xPos(pt[0]).toFixed(1)},${yPos(pt[1]).toFixed(1)}`).join(' ');

  const yTicks = useMemo(() => {
    const count = isNarrow ? 4 : 5;
    const list: number[] = [];
    for (let i = 0; i <= count; i++) {
      list.push(yMin + ((yMax - yMin) * i) / count);
    }
    return list;
  }, [yMin, yMax, isNarrow]);

  const xTicks = useMemo(() => {
    const count = isNarrow ? 3 : 5;
    const list: number[] = [];
    for (let i = 0; i <= count; i++) {
      list.push(Math.round(a + ((b - a) * i) / count));
    }
    return Array.from(new Set(list));
  }, [a, b, isNarrow]);

  const miniW = containerWidth;
  const miniPadX = 12;
  const miniPlotW = Math.max(120, miniW - miniPadX * 2);
  const { miniMin, miniMax } = useMemo(() => {
    const vals: number[] = [];
    for (const k of visibleKeys) {
      for (const pt of models.series[k]) {
        if (Number.isFinite(pt[1])) vals.push(pt[1]);
      }
    }
    if (showSafeChannel) {
      for (const pt of models.safeLower) if (Number.isFinite(pt[1])) vals.push(pt[1]);
      for (const pt of models.safeUpper) if (Number.isFinite(pt[1])) vals.push(pt[1]);
    }
    if (!vals.length) return { miniMin: 60, miniMax: 90 };
    return {
      miniMin: Math.min(...vals) - 0.2,
      miniMax: Math.max(...vals) + 0.2,
    };
  }, [visibleKeys, models.series, models.safeLower, models.safeUpper, showSafeChannel]);

  const miniX = (t: number) => miniPadX + (t / end) * miniPlotW;
  const miniY = (v: number) => 60 - ((v - miniMin) / Math.max(0.1, miniMax - miniMin)) * 50;

  const handleMainPointer = (clientX: number) => {
    const svg = mainSvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return;
    const svgX = ((clientX - rect.left) / rect.width) * containerWidth;
    const rawDay = a + ((svgX - padLeft) / plotW) * (b - a);
    const clamped = Math.max(a, Math.min(b, Math.round(rawDay)));
    onSelectDay(clamped);
    if (projectionOriginDay !== null) {
      // If user is in custom-origin exploration mode and clicks/drags on historical records, let them scrub live!
      const latestDay = models.latestRecord?.[0] ?? 0;
      if (clamped <= latestDay) {
        onSetProjectionOrigin(clamped);
      }
    }
  };

  const getMiniDayFromClientX = (clientX: number) => {
    const svg = miniSvgRef.current;
    if (!svg) return 0;
    const rect = svg.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * miniW;
    return { px, dayFloat: ((px - miniPadX) / miniPlotW) * end };
  };

  const handleMiniPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const res = getMiniDayFromClientX(e.clientX);
    if (!res) return;
    const { px, dayFloat } = res;
    const ax = miniX(a);
    const bx = miniX(b);

    let mode: 'a' | 'b' | 'pan' = 'pan';
    if (Math.abs(px - ax) < 22) mode = 'a';
    else if (Math.abs(px - bx) < 22) mode = 'b';

    let nextA = a;
    let nextB = b;
    if (mode === 'pan' && (dayFloat < a || dayFloat > b)) {
      const span = b - a;
      nextA = Math.max(0, Math.min(end - span, Math.round(dayFloat - span / 2)));
      nextB = nextA + span;
      onRangeChange(nextA, nextB);
    }

    dragRef.current = {
      startDayFloat: dayFloat,
      origA: nextA,
      origB: nextB,
      mode,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleMiniPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const res = getMiniDayFromClientX(e.clientX);
    if (!res) return;
    const delta = Math.round(res.dayFloat - drag.startDayFloat);
    if (drag.mode === 'a') {
      const nextA = Math.max(0, Math.min(drag.origB - 1, drag.origA + delta));
      onRangeChange(nextA, drag.origB);
    } else if (drag.mode === 'b') {
      const nextB = Math.max(drag.origA + 1, Math.min(end, drag.origB + delta));
      onRangeChange(drag.origA, nextB);
    } else {
      const span = drag.origB - drag.origA;
      const nextA = Math.max(0, Math.min(end - span, drag.origA + delta));
      onRangeChange(nextA, nextA + span);
    }
  };

  const clearMiniDrag = () => {
    dragRef.current = null;
  };

  const toggleSeries = (k: SeriesKey) => {
    onUpdatePreferences({
      visibleSeries: {
        ...visibleMap,
        [k]: !isVisible(k),
      },
    });
  };

  const latestDay = models.latestRecord?.[0] ?? 0;
  const originDay = models.originRecord?.[0] ?? latestDay;
  const isCustomOrigin = projectionOriginDay !== null && originDay < latestDay;
  const activeDateIso = offsetToDate(dataset.baseDate, activeDay);
  const originDateIso = offsetToDate(dataset.baseDate, originDay);

  const hasReferences = models.series.old.length > 0 && models.series.plan.length > 0;
  const refWeight = dataset.profile?.referenceWeightKg;

  const legendKeys = useMemo(() => {
    return SERIES_ORDER.filter((k) => {
      if ((k === 'old' || k === 'plan') && !models.series[k].length) return false;
      return true;
    });
  }, [models.series]);

  const applyCustomDays = (raw: string) => {
    setCustomDaysInput(raw);
    const n = Number(raw);
    if (Number.isInteger(n) && n >= 7 && n <= 730) {
      onSetProjectionDays(n);
    }
  };

  const { healthyTarget } = models;
  const safeValUpper = interpolateSeries(models.safeUpper, activeDay);
  const safeValLower = interpolateSeries(models.safeLower, activeDay);

  return (
    <section
      aria-label="Gráfica de evolución y proyecciones"
      className="rounded-2xl border border-slate-800 bg-[#121b2b] p-4 sm:p-6"
    >
      {/* Header & Quick Range Presets */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-100">
            Evolución y proyecciones
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 font-mono-tabular">
            {formatShortDate(offsetToDate(dataset.baseDate, a))} —{' '}
            {formatShortDate(offsetToDate(dataset.baseDate, b))} ({b - a} días)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onRangeChange(0, end)}
            className={`rounded-lg px-3 py-1.5 min-h-[38px] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              a === 0 && b === end
                ? 'bg-emerald-400/15 text-emerald-300 border border-emerald-400/40'
                : 'bg-[#0b1120] text-slate-300 border border-slate-800 hover:border-slate-600'
            }`}
          >
            Todo
          </button>
          <button
            type="button"
            onClick={() => onRangeChange(0, Math.max(1, latestDay))}
            className={`rounded-lg px-3 py-1.5 min-h-[38px] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              a === 0 && b === Math.max(1, latestDay) && b !== end
                ? 'bg-emerald-400/15 text-emerald-300 border border-emerald-400/40'
                : 'bg-[#0b1120] text-slate-300 border border-slate-800 hover:border-slate-600'
            }`}
          >
            Registros
          </button>
          <button
            type="button"
            onClick={() => onRangeChange(Math.max(0, latestDay - 30), Math.min(end, latestDay + projectionDays))}
            className="rounded-lg bg-[#0b1120] border border-slate-800 px-3 py-1.5 min-h-[38px] text-xs font-medium text-slate-300 hover:border-slate-600 transition-colors cursor-pointer whitespace-nowrap"
          >
            Últimos 30d + Proyección
          </button>
          <button
            type="button"
            onClick={() => onRangeChange(Math.max(0, originDay), Math.min(end, originDay + projectionDays))}
            className={`rounded-lg px-3 py-1.5 min-h-[38px] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              a === Math.max(0, originDay) && b === Math.min(end, originDay + projectionDays) && a > 0
                ? 'bg-emerald-400/15 text-emerald-300 border border-emerald-400/40'
                : 'bg-[#0b1120] text-slate-300 border border-slate-800 hover:border-slate-600'
            }`}
          >
            Futuro
          </button>
          <button
            type="button"
            onClick={() => setShowDisplayOpts((v) => !v)}
            aria-expanded={showDisplayOpts}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 min-h-[38px] text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              showDisplayOpts
                ? 'bg-slate-800 text-slate-100 border-slate-600'
                : 'bg-[#0b1120] text-slate-300 border-slate-800 hover:border-slate-600'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Ajustes</span>
          </button>
        </div>
      </div>

      {/* Projection Origin & Horizon Control Bar */}
      <div className="mb-4 rounded-xl border border-slate-800/90 bg-[#0b1120] p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-400">Origen de proyección:</span>
          <div className="inline-flex items-center gap-1 rounded-lg bg-[#121b2b] p-0.5 border border-slate-800">
            <button
              type="button"
              onClick={() => onSetProjectionOrigin(null)}
              className={`rounded-md px-2.5 py-1.5 min-h-[34px] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                projectionOriginDay === null
                  ? 'bg-emerald-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Último ({formatShortDate(offsetToDate(dataset.baseDate, latestDay))})
            </button>
            <button
              type="button"
              onClick={() => onSetProjectionOrigin(Math.min(latestDay, activeDay))}
              className={`rounded-md px-2.5 py-1.5 min-h-[34px] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                projectionOriginDay !== null
                  ? 'bg-emerald-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {projectionOriginDay !== null
                ? `Desde ${formatShortDate(originDateIso)}`
                : `Desde cursor (${formatShortDate(offsetToDate(dataset.baseDate, Math.min(latestDay, activeDay)))})`}
            </button>
          </div>
          {isCustomOrigin && (
            <span className="text-[11px] text-emerald-300">
              Toca cualquier punto pasado para mover el origen y comparar con lo ocurrido
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-slate-400 mr-1">Días a proyectar:</span>
          {[30, 60, 90, 180, 365].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => onSetProjectionDays(d)}
              className={`rounded-lg px-2.5 py-1 min-h-[34px] text-xs font-mono-tabular transition-colors cursor-pointer ${
                projectionDays === d
                  ? 'bg-sky-400/20 text-sky-300 border border-sky-400/50 font-semibold'
                  : 'bg-[#121b2b] text-slate-300 border border-slate-800 hover:border-slate-600'
              }`}
            >
              {d}d
            </button>
          ))}
          <input
            type="number"
            min={7}
            max={730}
            aria-label="Días personalizados a proyectar"
            value={customDaysInput}
            onChange={(e) => applyCustomDays(e.target.value)}
            onBlur={() => {
              const n = Number(customDaysInput);
              if (!Number.isFinite(n) || n < 7) {
                setCustomDaysInput(String(DEFAULT_PROJECTION_DAYS));
                onSetProjectionDays(DEFAULT_PROJECTION_DAYS);
              } else if (n > 730) {
                setCustomDaysInput('730');
                onSetProjectionDays(730);
              }
            }}
            className="w-16 min-h-[34px] rounded-lg border border-slate-700 bg-[#121b2b] px-2 py-1 text-xs font-mono-tabular text-slate-100 text-center focus:border-sky-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Collapsible Display Options & Date Inputs */}
      {showDisplayOpts && (
        <div className="mb-4 rounded-xl border border-slate-800 bg-[#0b1120] p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label htmlFor="chart-from-date" className="block text-xs text-slate-400 mb-1">
              Desde
            </label>
            <input
              id="chart-from-date"
              type="date"
              min={offsetToDate(dataset.baseDate, 0)}
              max={offsetToDate(dataset.baseDate, b - 1)}
              value={offsetToDate(dataset.baseDate, a)}
              onChange={(e) => {
                if (!e.target.value) return;
                const off = dateToOffset(dataset.baseDate, e.target.value);
                if (Number.isFinite(off)) onRangeChange(Math.min(off, b - 1), b);
              }}
              className="w-full min-h-[40px] rounded-lg border border-slate-700 bg-[#121b2b] px-2.5 py-1.5 text-xs text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="chart-to-date" className="block text-xs text-slate-400 mb-1">
              Hasta
            </label>
            <input
              id="chart-to-date"
              type="date"
              min={offsetToDate(dataset.baseDate, a + 1)}
              max={offsetToDate(dataset.baseDate, end)}
              value={offsetToDate(dataset.baseDate, b)}
              onChange={(e) => {
                if (!e.target.value) return;
                const off = dateToOffset(dataset.baseDate, e.target.value);
                if (Number.isFinite(off)) onRangeChange(a, Math.max(a + 1, off));
              }}
              className="w-full min-h-[40px] rounded-lg border border-slate-700 bg-[#121b2b] px-2.5 py-1.5 text-xs text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="chart-zoom" className="block text-xs text-slate-400 mb-1">
              Escala vertical
            </label>
            <select
              id="chart-zoom"
              value={zoomMode}
              onChange={(e) =>
                onUpdatePreferences({ verticalZoom: e.target.value as VerticalZoomMode })
              }
              className="w-full min-h-[40px] rounded-lg border border-slate-700 bg-[#121b2b] px-2.5 py-1.5 text-xs text-slate-100"
            >
              <option value="auto">Automática</option>
              <option value="healthy">Incluir punto saludable</option>
              <option value="ref">Incluir referencia</option>
              <option value="fixed">Fija (histórico)</option>
            </select>
          </div>

          <div>
            <label htmlFor="chart-height" className="block text-xs text-slate-400 mb-1">
              Altura
            </label>
            <select
              id="chart-height"
              value={chartHeight}
              onChange={(e) => onUpdatePreferences({ chartHeight: Number(e.target.value) })}
              className="w-full min-h-[40px] rounded-lg border border-slate-700 bg-[#121b2b] px-2.5 py-1.5 text-xs text-slate-100"
            >
              <option value={340}>Compacta</option>
              <option value={460}>Estándar</option>
              <option value={640}>Expandida</option>
            </select>
          </div>

          <div>
            <label htmlFor="chart-margin" className="block text-xs text-slate-400 mb-1">
              Margen vertical ({marginPct}%)
            </label>
            <input
              id="chart-margin"
              type="range"
              min={0}
              max={25}
              value={marginPct}
              onChange={(e) =>
                onUpdatePreferences({ verticalMarginPercent: Number(e.target.value) })
              }
              className="w-full h-10 accent-emerald-400 cursor-pointer"
            />
          </div>
        </div>
      )}

      {/* Main Responsive SVG Canvas */}
      <div ref={containerRef} className="w-full select-none">
        <svg
          ref={mainSvgRef}
          viewBox={`0 0 ${containerWidth} ${chartHeight}`}
          className="w-full block touch-pan-y cursor-crosshair"
          aria-label="Gráfica interactiva de evolución del peso"
          onPointerDown={(e) => {
            chartPointerDownRef.current = true;
            handleMainPointer(e.clientX);
          }}
          onPointerMove={(e) => {
            if (chartPointerDownRef.current) {
              handleMainPointer(e.clientX);
            }
          }}
          onPointerUp={() => {
            chartPointerDownRef.current = false;
          }}
          onPointerCancel={() => {
            chartPointerDownRef.current = false;
          }}
          onPointerLeave={() => {
            chartPointerDownRef.current = false;
          }}
        >
          <defs>
            <clipPath id="reto90-plot-clip">
              <rect x={padLeft - 4} y={padTop - 4} width={plotW + 8} height={plotH + 8} />
            </clipPath>
          </defs>

          {/* Horizontal Gridlines & Y Labels */}
          {yTicks.map((val, i) => {
            const py = yPos(val);
            return (
              <g key={i}>
                <line
                  x1={padLeft}
                  x2={padLeft + plotW}
                  y1={py}
                  y2={py}
                  stroke="#1e293b"
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={py + 4}
                  textAnchor="end"
                  fill="#94a3b8"
                  fontSize={isNarrow ? 10.5 : 11.5}
                  className="font-mono-tabular"
                >
                  {formatKg(val)}
                </text>
              </g>
            );
          })}

          {/* X-Axis Labels */}
          {xTicks.map((day, idx) => {
            const px = xPos(day);
            const iso = offsetToDate(dataset.baseDate, day);
            const anchor =
              xTicks.length > 1
                ? idx === 0
                  ? 'start'
                  : idx === xTicks.length - 1
                  ? 'end'
                  : 'middle'
                : 'middle';
            return (
              <text
                key={day}
                x={px}
                y={chartHeight - 8}
                textAnchor={anchor}
                fill="#94a3b8"
                fontSize={isNarrow ? 10.5 : 11.5}
                className="font-mono-tabular"
              >
                {formatShortDate(iso)}
              </text>
            );
          })}

          <g clipPath="url(#reto90-plot-clip)">
            {/* Scientific Healthy Target Zone Band */}
            {showHealthyZone &&
              healthyTarget.hasHeight &&
              healthyTarget.optimalLowKg !== null &&
              healthyTarget.optimalHighKg !== null && (
                <g>
                  <rect
                    x={padLeft}
                    y={yPos(healthyTarget.optimalHighKg)}
                    width={plotW}
                    height={Math.max(
                      4,
                      yPos(healthyTarget.optimalLowKg) - yPos(healthyTarget.optimalHighKg)
                    )}
                    fill="#34d399"
                    opacity={0.14}
                  />
                  {healthyTarget.whoMaxKg !== null && (
                    <line
                      x1={padLeft}
                      x2={padLeft + plotW}
                      y1={yPos(healthyTarget.whoMaxKg)}
                      y2={yPos(healthyTarget.whoMaxKg)}
                      stroke="#34d399"
                      strokeOpacity={0.45}
                      strokeWidth={1}
                      strokeDasharray="3 5"
                    />
                  )}
                  {healthyTarget.recommendedTargetKg !== null && (
                    <line
                      x1={padLeft}
                      x2={padLeft + plotW}
                      y1={yPos(healthyTarget.recommendedTargetKg)}
                      y2={yPos(healthyTarget.recommendedTargetKg)}
                      stroke="#34d399"
                      strokeOpacity={0.8}
                      strokeWidth={1.35}
                      strokeDasharray="6 4"
                    />
                  )}
                </g>
              )}

            {/* Safe Weight-Loss Channel Shadow (-0.35% to -1.0% per week) */}
            {showSafeChannel && models.safeUpper.length > 1 && models.safeLower.length > 1 && (
              <g>
                <polygon
                  points={`${toPolylinePoints(models.safeUpper)} ${toPolylinePoints(
                    models.safeLower.slice().reverse()
                  )}`}
                  fill="#14b8a6"
                  opacity={0.14}
                />
                <polyline
                  points={toPolylinePoints(models.safeUpper)}
                  fill="none"
                  stroke="#2dd4bf"
                  strokeOpacity={0.45}
                  strokeWidth={1.2}
                  strokeDasharray="4 4"
                />
                <polyline
                  points={toPolylinePoints(models.safeLower)}
                  fill="none"
                  stroke="#2dd4bf"
                  strokeOpacity={0.45}
                  strokeWidth={1.2}
                  strokeDasharray="4 4"
                />
              </g>
            )}

            {/* Reference Band Polygon */}
            {showRefBand && hasReferences && (
              <polygon
                points={`${toPolylinePoints(models.series.old)} ${toPolylinePoints(
                  models.series.plan.slice().reverse()
                )}`}
                fill="#f472b6"
                opacity={0.14}
              />
            )}

            {/* Hall Sensitivity Band */}
            {showUncBand && isVisible('phys') && models.hallLow.length > 0 && (
              <polygon
                points={`${toPolylinePoints(models.hallLow)} ${toPolylinePoints(
                  models.hallHigh.slice().reverse()
                )}`}
                fill="#60a5fa"
                opacity={0.14}
              />
            )}

            {/* Reference Target Line */}
            {typeof refWeight === 'number' && Number.isFinite(refWeight) && (
              <line
                x1={padLeft}
                x2={padLeft + plotW}
                y1={yPos(refWeight)}
                y2={yPos(refWeight)}
                stroke="#64748b"
                strokeWidth={1.25}
                strokeDasharray="4 5"
              />
            )}

            {/* Trend & Projection Polylines beneath the real data line & nodes */}
            {visibleKeys
              .filter((k) => k !== 'real')
              .map((k) => {
                const pts = models.series[k];
                if (!pts.length) return null;
                const meta = SERIES_META[k];
                return (
                  <polyline
                    key={k}
                    points={toPolylinePoints(pts)}
                    fill="none"
                    stroke={meta.color}
                    strokeWidth={k === 'smooth' ? 2.4 : 2.1}
                    strokeDasharray={meta.dashed ? '6 4' : undefined}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                );
              })}

            {/* Real data line & nodes on top of all other curves (highest z-index) */}
            {(() => {
              const visibleReal = isVisible('real')
                ? models.validRecords.filter((rec) => rec[0] >= a - 2 && rec[0] <= b + 2)
                : [];
              const pxPerPoint = plotW / Math.max(1, visibleReal.length);
              const isDense = pxPerPoint < 13;
              const baseDotR = isDense ? 2.1 : isNarrow ? 2.8 : 3.4;
              const trendVisible = isVisible('smooth');
              const realLineOpacity = trendVisible ? (isDense ? 0.78 : 0.9) : 0.96;
              const realLineWidth = isDense ? 1.6 : 2.15;
              const dotOpacity = isDense ? 0.92 : 0.98;

              return (
                <>
                  {isVisible('real') && models.series.real.length > 0 && (
                    <polyline
                      points={toPolylinePoints(models.series.real)}
                      fill="none"
                      stroke={SERIES_META.real.color}
                      strokeOpacity={realLineOpacity}
                      strokeWidth={realLineWidth}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  )}

                  {visibleReal.map((rec) => {
                    const isSelected = rec[0] === activeDay;
                    const isOrigin = isCustomOrigin && rec[0] === originDay;
                    if (isSelected || isOrigin) return null;
                    return (
                      <circle
                        key={rec[0]}
                        cx={xPos(rec[0])}
                        cy={yPos(rec[1])}
                        r={baseDotR}
                        fill={rec[2] ? SERIES_META.real.color : '#0b1120'}
                        fillOpacity={rec[2] ? dotOpacity : 0.95}
                        stroke={rec[2] ? '#0b1120' : SERIES_META.real.color}
                        strokeOpacity={rec[2] ? 0.85 : dotOpacity}
                        strokeWidth={isDense ? 0.9 : 1.35}
                      />
                    );
                  })}

                  {/* Highlighted Active / Origin Real Dots on the very top layer */}
                  {visibleReal.map((rec) => {
                    const isSelected = rec[0] === activeDay;
                    const isOrigin = isCustomOrigin && rec[0] === originDay;
                    if (!isSelected && !isOrigin) return null;
                    const cx = xPos(rec[0]);
                    const cy = yPos(rec[1]);
                    return (
                      <g key={`top-${rec[0]}`}>
                        {isOrigin && (
                          <circle
                            cx={cx}
                            cy={cy}
                            r={9}
                            fill="none"
                            stroke="#2dd4bf"
                            strokeWidth={2}
                          />
                        )}
                        <circle
                          cx={cx}
                          cy={cy}
                          r={isSelected ? 5.2 : baseDotR + 1}
                          fill={rec[2] ? SERIES_META.real.color : '#0b1120'}
                          stroke={isSelected ? '#ffffff' : SERIES_META.real.color}
                          strokeWidth={isSelected ? 2 : 1.75}
                        />
                      </g>
                    );
                  })}
                </>
              );
            })()}

            {/* Projection Origin Vertical Guide when projecting from past */}
            {isCustomOrigin && (
              <line
                x1={xPos(originDay)}
                x2={xPos(originDay)}
                y1={padTop}
                y2={padTop + plotH}
                stroke="#2dd4bf"
                strokeOpacity={0.65}
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
            )}

            {/* Active Day Crosshair */}
            <line
              x1={xPos(activeDay)}
              x2={xPos(activeDay)}
              y1={padTop}
              y2={padTop + plotH}
              stroke="#94a3b8"
              strokeWidth={1}
              strokeDasharray="3 4"
            />

            {/* Smart Threshold Pill Badges (rendered above curves & lines with dark backing for crisp contrast) */}
            {showHealthyZone &&
              healthyTarget.hasHeight &&
              (() => {
                const clearanceForSide = (targetKg: number, side: 'left' | 'right'): number => {
                  const targetPy = yPos(targetKg);
                  const span = b - a;
                  const t0 = side === 'left' ? a : a + span * 0.65;
                  const t1 = side === 'left' ? a + span * 0.35 : b;
                  let minDist = Infinity;
                  for (let i = 0; i <= 6; i++) {
                    const t = t0 + ((t1 - t0) * i) / 6;
                    for (const k of visibleKeys) {
                      const val = interpolateSeries(models.series[k], t);
                      if (val !== null && Number.isFinite(val)) {
                        minDist = Math.min(minDist, Math.abs(yPos(val) - targetPy));
                      }
                    }
                  }
                  return minDist;
                };

                const badges: Array<{
                  key: string;
                  label: string;
                  kg: number;
                  strokeOpacity: number;
                  textColor: string;
                  preferredSide: 'left' | 'right';
                }> = [];

                if (healthyTarget.whoMaxKg !== null) {
                  const kg = healthyTarget.whoMaxKg;
                  const leftC = clearanceForSide(kg, 'left');
                  const rightC = clearanceForSide(kg, 'right');
                  badges.push({
                    key: 'who',
                    label: `Normopeso < ${formatKg(kg)} kg`,
                    kg,
                    strokeOpacity: 0.35,
                    textColor: '#a7f3d0',
                    preferredSide: leftC >= rightC ? 'left' : 'right',
                  });
                }

                if (healthyTarget.recommendedTargetKg !== null) {
                  const kg = healthyTarget.recommendedTargetKg;
                  const leftC = clearanceForSide(kg, 'left');
                  const rightC = clearanceForSide(kg, 'right');
                  let side: 'left' | 'right' = leftC >= rightC ? 'left' : 'right';
                  if (
                    badges.length === 1 &&
                    badges[0].preferredSide === side &&
                    Math.abs(yPos(badges[0].kg) - yPos(kg)) < 24
                  ) {
                    side = side === 'left' ? 'right' : 'left';
                  }
                  badges.push({
                    key: 'opt',
                    label: isNarrow
                      ? `Óptimo ~${formatKg(kg)} kg`
                      : `Zona saludable · óptimo ~${formatKg(kg)} kg`,
                    kg,
                    strokeOpacity: 0.5,
                    textColor: '#6ee7b7',
                    preferredSide: side,
                  });
                }

                return badges.map((badge) => {
                  const lineY = yPos(badge.kg);
                  if (lineY < padTop - 4 || lineY > padTop + plotH + 4) return null;
                  const boxH = 18;
                  const boxW = Math.round(badge.label.length * 6.1 + 14);
                  const placeAbove = lineY - boxH - 4 >= padTop;
                  const boxY = Math.max(
                    padTop + 1,
                    Math.min(padTop + plotH - boxH - 1, placeAbove ? lineY - boxH - 4 : lineY + 4)
                  );
                  const boxX =
                    badge.preferredSide === 'left'
                      ? padLeft + 6
                      : padLeft + plotW - boxW - 6;

                  return (
                    <g key={badge.key} className="pointer-events-none">
                      <rect
                        x={boxX}
                        y={boxY}
                        width={boxW}
                        height={boxH}
                        rx={4}
                        fill="#0b1120"
                        fillOpacity={0.9}
                        stroke="#34d399"
                        strokeOpacity={badge.strokeOpacity}
                        strokeWidth={0.8}
                      />
                      <text
                        x={boxX + boxW / 2}
                        y={boxY + boxH / 2 + 0.5}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={badge.textColor}
                        fontSize={10}
                        className="font-mono-tabular"
                      >
                        {badge.label}
                      </text>
                    </g>
                  );
                });
              })()}
          </g>
        </svg>

        {/* Mini Timeline Scrubber */}
        <div className="mt-2">
          <svg
            ref={miniSvgRef}
            viewBox={`0 0 ${miniW} 72`}
            className="w-full h-[72px] block touch-none cursor-grab active:cursor-grabbing"
            aria-label="Selector temporal deslizable"
            onPointerDown={handleMiniPointerDown}
            onPointerMove={handleMiniPointerMove}
            onPointerUp={clearMiniDrag}
            onPointerCancel={clearMiniDrag}
            onLostPointerCapture={clearMiniDrag}
          >
            <rect
              x={miniPadX}
              y={6}
              width={miniPlotW}
              height={58}
              rx={8}
              fill="#0b1120"
              stroke="#1e293b"
            />
            {showSafeChannel && models.safeUpper.length > 1 && models.safeLower.length > 1 && (
              <polygon
                points={`${models.safeUpper
                  .map((pt) => `${miniX(pt[0]).toFixed(1)},${miniY(pt[1]).toFixed(1)}`)
                  .join(' ')} ${models.safeLower
                  .slice()
                  .reverse()
                  .map((pt) => `${miniX(pt[0]).toFixed(1)},${miniY(pt[1]).toFixed(1)}`)
                  .join(' ')}`}
                fill="#14b8a6"
                opacity={0.18}
              />
            )}
            {visibleKeys.map((k) => {
              const pts = models.series[k];
              if (!pts.length) return null;
              return (
                <polyline
                  key={k}
                  points={pts
                    .map((pt) => `${miniX(pt[0]).toFixed(1)},${miniY(pt[1]).toFixed(1)}`)
                    .join(' ')}
                  fill="none"
                  stroke={SERIES_META[k].color}
                  strokeWidth={1.4}
                  opacity={0.75}
                />
              );
            })}
            <rect
              x={miniX(a)}
              y={6}
              width={Math.max(4, miniX(b) - miniX(a))}
              height={58}
              fill="#34d399"
              fillOpacity={0.12}
              stroke="#34d399"
              strokeOpacity={0.65}
              strokeWidth={1.25}
            />
            {[a, b].map((edge, idx) => (
              <g key={idx}>
                <rect
                  x={miniX(edge) - 6}
                  y={16}
                  width={12}
                  height={38}
                  rx={4}
                  fill="#cbd5e1"
                />
                <line
                  x1={miniX(edge)}
                  x2={miniX(edge)}
                  y1={24}
                  y2={46}
                  stroke="#0f172a"
                  strokeWidth={1.5}
                />
              </g>
            ))}
          </svg>
          <p className="text-[11px] text-slate-400 text-center mt-1">
            Toca la gráfica para inspeccionar un día · Arrastra los extremos inferiores para ajustar el rango
          </p>
        </div>
      </div>

      {/* Interactive Series Legend & Band Toggles */}
      <div className="mt-4 pt-4 border-t border-slate-800/80 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {legendKeys.map((k) => {
              const meta = SERIES_META[k];
              const active = isVisible(k);
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleSeries(k)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 min-h-[36px] text-xs font-medium transition-opacity cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-slate-700 bg-[#0b1120] text-slate-100 opacity-100'
                      : 'border-slate-800/60 bg-[#0b1120]/50 text-slate-500 opacity-60'
                  }`}
                >
                  <span
                    className="inline-block h-0.5 w-3.5 shrink-0"
                    style={{
                      backgroundColor: meta.dashed ? 'transparent' : meta.color,
                      borderTop: meta.dashed ? `2px dashed ${meta.color}` : undefined,
                    }}
                    aria-hidden="true"
                  />
                  <span>{isNarrow ? meta.shortLabel : meta.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowCurveHelp((v) => !v)}
            className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 py-1 px-2 cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>¿Qué es cada curva?</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300">
          <label className="inline-flex items-center gap-2 cursor-pointer min-h-[36px]">
            <input
              type="checkbox"
              checked={showSafeChannel}
              onChange={(e) => onUpdatePreferences({ safeChannel: e.target.checked })}
              className="h-4 w-4 rounded accent-teal-400 cursor-pointer"
            />
            <span>Canal seguro (-0,35% a -1,0%/sem)</span>
          </label>
          {healthyTarget.hasHeight && (
            <label className="inline-flex items-center gap-2 cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={showHealthyZone}
                onChange={(e) => onUpdatePreferences({ healthyZoneBand: e.target.checked })}
                className="h-4 w-4 rounded accent-emerald-400 cursor-pointer"
              />
              <span>Zona saludable científica</span>
            </label>
          )}
          {hasReferences && (
            <label className="inline-flex items-center gap-2 cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={showRefBand}
                onChange={(e) => onUpdatePreferences({ referenceBand: e.target.checked })}
                className="h-4 w-4 rounded accent-pink-400 cursor-pointer"
              />
              <span>Franja original</span>
            </label>
          )}
          {models.energy.ready && (
            <label className="inline-flex items-center gap-2 cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={showUncBand}
                onChange={(e) => onUpdatePreferences({ physiologyBand: e.target.checked })}
                className="h-4 w-4 rounded accent-sky-400 cursor-pointer"
              />
              <span>Sensibilidad Hall</span>
            </label>
          )}
        </div>

        {showCurveHelp && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 rounded-xl border border-slate-800 bg-[#0b1120] p-3 text-xs">
            <div className="space-y-0.5">
              <div className="font-semibold text-teal-300">Canal seguro</div>
              <p className="text-slate-400 leading-relaxed">
                Franja recomendada de pérdida (-0,35% a -1,0% semanal del peso corporal) para perder grasa sin estancarse ni comprometer masa muscular.
              </p>
            </div>
            {legendKeys.map((k) => (
              <div key={k} className="space-y-0.5">
                <div className="font-semibold" style={{ color: SERIES_META[k].color }}>
                  {SERIES_META[k].label}
                </div>
                <p className="text-slate-400 leading-relaxed">{SERIES_META[k].description}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Selected Day Inspection Panel */}
      <div className="mt-4 pt-4 border-t border-slate-800/80">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Detalle del día seleccionado
            </span>
            <span className="ml-2 text-xs font-mono-tabular text-slate-200">
              {formatShortDate(activeDateIso)} ({activeDateIso}) · Día {activeDay}
            </span>
          </div>

          {activeDay <= latestDay && activeDay !== originDay && (
            <button
              type="button"
              onClick={() => onSetProjectionOrigin(activeDay)}
              className="rounded-lg border border-teal-400/50 bg-teal-400/10 px-3 py-1 min-h-[32px] text-xs font-semibold text-teal-300 hover:bg-teal-400/20 transition-colors cursor-pointer whitespace-nowrap"
            >
              Proyectar desde este día
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {showSafeChannel && safeValUpper !== null && safeValLower !== null && (
            <div className="rounded-xl border border-teal-500/30 bg-[#0b1120] p-2.5 text-xs">
              <div className="font-semibold text-teal-300 truncate">Canal seguro</div>
              <div className="mt-1 text-sm font-semibold text-slate-100 font-mono-tabular">
                {formatKg(safeValLower)} – {formatKg(safeValUpper)} kg
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400">
                -1,0% a -0,35% / sem
              </div>
            </div>
          )}

          {visibleKeys.map((k) => {
            const s = models.series[k];
            const valAtDay =
              k === 'real'
                ? models.validRecords.find((r) => r[0] === activeDay)?.[1] ?? null
                : interpolateSeries(s, activeDay);
            const next7 = interpolateSeries(s, activeDay + 7);
            const firstSpanDay = s.length ? Math.max(a, s[0][0]) : a;
            const lastSpanDay = s.length ? Math.min(b, s[s.length - 1][0]) : b;
            const spanDays = lastSpanDay - firstSpanDay;
            const firstVal = s.length ? interpolateSeries(s, firstSpanDay) : null;
            const lastVal = s.length ? interpolateSeries(s, lastSpanDay) : null;
            const spanRate =
              firstVal !== null && lastVal !== null && spanDays > 0
                ? ((lastVal - firstVal) * 7) / spanDays
                : null;

            if (valAtDay === null && spanRate === null && s.length === 0) return null;

            return (
              <div
                key={k}
                className="rounded-xl border border-slate-800/90 bg-[#0b1120] p-2.5 text-xs"
              >
                <div className="font-semibold truncate" style={{ color: SERIES_META[k].color }}>
                  {SERIES_META[k].label}
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-100 font-mono-tabular">
                  {valAtDay !== null ? `${formatKg(valAtDay)} kg` : '—'}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400 font-mono-tabular space-x-1.5">
                  {valAtDay !== null && next7 !== null && (
                    <span>7d: {formatSignedKg(next7 - valAtDay)}</span>
                  )}
                  {spanRate !== null && <span>· {formatSignedKg(spanRate)}/sem</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
