import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  Crosshair,
  Layers,
  LocateFixed,
  Maximize2,
  Minimize2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from 'lucide-react';
import {
  AppPage,
  NH44_NODES,
  NORTHERN_CORRIDOR_CITIES,
  PLANNER_STEPS,
  ROUTE_OPTIONS,
  RouteId,
  ThemePreference,
  WeatherLayer,
  formatMinutesAsClock,
} from '../data/whiteoutData';
import { PlannerCartographicMap } from '../components/NorthernIndiaMap';
import { ThemeSwitcher } from '../components/ThemeSwitcher';

interface PlannerScreenProps {
  onNavigate: (page: AppPage) => void;
  theme: ThemePreference;
  onThemeChange: (next: ThemePreference) => void;
  origin: string;
  destination: string;
  departureDate: string;
  departureTime: string;
  selectedRoute: RouteId;
  onUpdateJourney: (origin: string, destination: string, date: string, time: string) => void;
  onSelectRoute: (route: RouteId) => void;
}

export const PlannerScreen: React.FC<PlannerScreenProps> = ({
  onNavigate,
  theme,
  onThemeChange,
  origin,
  destination,
  departureDate,
  departureTime,
  selectedRoute,
  onUpdateJourney,
  onSelectRoute,
}) => {
  const [localOrigin, setLocalOrigin] = useState(origin);
  const [localDestination, setLocalDestination] = useState(destination);
  const [localDate, setLocalDate] = useState(departureDate);
  const [stepIdx, setStepIdx] = useState<number>(() => {
    const [hh, mm] = (departureTime || '04:30').split(':').map(Number);
    if (!Number.isNaN(hh) && !Number.isNaN(mm)) {
      const mins = hh * 60 + mm;
      const clamped = Math.max(240, Math.min(480, mins));
      return Math.round((clamped - 240) / 15);
    }
    return 2; // 04:30 IST
  });

  const [activeLayer, setActiveLayer] = useState<WeatherLayer>('Visibility');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('karnal');
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [analysisNote, setAnalysisNote] = useState<string | null>(null);

  useEffect(() => {
    setLocalOrigin(origin);
    setLocalDestination(destination);
    setLocalDate(departureDate);
  }, [origin, destination, departureDate]);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % PLANNER_STEPS.length);
    }, 650);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const currentStep = PLANNER_STEPS[stepIdx] ?? PLANNER_STEPS[2];
  const selectedNode = useMemo(
    () => NH44_NODES.find((n) => n.id === selectedNodeId) ?? NH44_NODES[3],
    [selectedNodeId]
  );

  const nodeTelemetry = useMemo(() => {
    const [hh, mm] = currentStep.time.split(':').map(Number);
    const arrivalMins = hh * 60 + mm + selectedNode.offsetMin;
    const vis = Math.round(currentStep.minVis * selectedNode.visMultiplier);
    const humidity = Math.min(99, Math.max(42, currentStep.humidity + selectedNode.humidityDelta));
    const pm25 = Math.max(38, currentStep.pm25 + selectedNode.pm25Delta);
    const pm10 = Math.max(72, currentStep.pm10 + Math.round(selectedNode.pm25Delta * 1.4));
    const fogRisk = Math.min(98, Math.max(4, Math.round(currentStep.fogRiskPct / selectedNode.visMultiplier)));

    return {
      arrival: formatMinutesAsClock(arrivalMins),
      vis,
      humidity,
      pm25,
      pm10,
      fogRisk,
      severity: vis < 200 ? 'Dense fog' : vis < 1000 ? 'Reduced' : 'Normal',
    };
  }, [currentStep, selectedNode]);

  const handleSwap = () => {
    const nextOrigin = localDestination;
    const nextDest = localOrigin;
    setLocalOrigin(nextOrigin);
    setLocalDestination(nextDest);
    onUpdateJourney(nextOrigin, nextDest, localDate, currentStep.time);
  };

  const handleAnalyse = () => {
    const o = localOrigin.trim() || 'New Delhi';
    const d = localDestination.trim() || 'Chandigarh';
    onUpdateJourney(o, d, localDate, currentStep.time);
    setAnalysisNote(
      `Forecast refreshed for ${o} → ${d} at ${currentStep.time} IST`
    );
    window.setTimeout(() => setAnalysisNote(null), 3200);
  };

  const handleTimeInput = (val: string) => {
    const [hh, mm] = val.split(':').map(Number);
    if (!Number.isNaN(hh) && !Number.isNaN(mm)) {
      const mins = Math.max(240, Math.min(480, hh * 60 + mm));
      const idx = Math.round((mins - 240) / 15);
      setStepIdx(idx);
      onUpdateJourney(localOrigin, localDestination, localDate, PLANNER_STEPS[idx].time);
    }
  };

  const handleJumpRecommended = () => {
    setIsPlaying(false);
    setStepIdx(13); // 07:15 IST
  };

  const handleReset = () => {
    setIsPlaying(false);
    setLocalOrigin('New Delhi');
    setLocalDestination('Chandigarh');
    setLocalDate('2026-12-18');
    setStepIdx(2);
    setSelectedNodeId('karnal');
    setActiveLayer('Visibility');
    setZoomScale(1);
    onSelectRoute('nh44');
    onUpdateJourney('New Delhi', 'Chandigarh', '2026-12-18', '04:30');
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const weatherLayers: WeatherLayer[] = ['Visibility', 'PM2.5', 'PM10', 'Humidity', 'Fog risk'];
  const activeRouteObj = ROUTE_OPTIONS.find((r) => r.id === selectedRoute) ?? ROUTE_OPTIONS[1];

  return (
    <div className="min-h-screen lg:h-screen w-full flex flex-col lg:flex-row lg:overflow-hidden bg-[var(--wo-surface)] text-[var(--wo-on-surface)]">
      {/* LEFT CONTROL PANEL (380px on Desktop) */}
      <aside className="w-full lg:w-[380px] shrink-0 bg-[var(--wo-surface-pure)] border-b lg:border-b-0 lg:border-r border-[var(--wo-outline)] flex flex-col justify-between lg:overflow-y-auto z-20">
        <div className="flex flex-col">
          {/* Panel Header */}
          <header className="px-6 py-4 border-b border-[var(--wo-outline)] flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--wo-on-surface)]"
            >
              <span className="w-2.5 h-2.5 bg-[var(--wo-accent)] inline-block shrink-0" aria-hidden="true" />
              <span className="font-headline font-extrabold text-[16px] wordmark-wide text-[var(--wo-on-surface)] uppercase">
                WHITEOUT
              </span>
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset route parameters"
                title="Reset corridor defaults"
                className="w-9 h-9 border border-[var(--wo-outline)] bg-[var(--wo-surface)] text-[var(--wo-on-surface)] inline-flex items-center justify-center hover:border-[var(--wo-on-surface)] transition-colors duration-150"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('landing')}
                className="inline-flex items-center gap-1 font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)] hover:text-[var(--wo-on-surface)] whitespace-nowrap transition-colors duration-150"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Home</span>
              </button>
            </div>
          </header>

          {/* Journey Inputs */}
          <section className="px-6 py-4 border-b border-[var(--wo-outline)] flex flex-col gap-3">
            <div className="flex items-stretch gap-2">
              <label className="flex-1 flex flex-col gap-1">
                <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                  Origin
                </span>
                <input
                  type="text"
                  list="wo-planner-cities"
                  value={localOrigin}
                  onChange={(e) => setLocalOrigin(e.target.value)}
                  className="w-full bg-[var(--wo-surface)] border border-[var(--wo-outline)] px-3 py-2 font-body text-[14px] text-[var(--wo-on-surface)] focus:border-[var(--wo-accent)] focus:outline-none"
                />
              </label>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleSwap}
                  aria-label="Swap origin and destination"
                  className="w-10 h-[38px] border border-[var(--wo-outline)] bg-[var(--wo-surface-pure)] text-[var(--wo-on-surface)] inline-flex items-center justify-center hover:border-[var(--wo-on-surface)] transition-colors duration-150"
                >
                  <ArrowUpDown className="w-4 h-4" />
                </button>
              </div>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                Destination
              </span>
              <input
                type="text"
                list="wo-planner-cities"
                value={localDestination}
                onChange={(e) => setLocalDestination(e.target.value)}
                className="w-full bg-[var(--wo-surface)] border border-[var(--wo-outline)] px-3 py-2 font-body text-[14px] text-[var(--wo-on-surface)] focus:border-[var(--wo-accent)] focus:outline-none"
              />
            </label>

            <datalist id="wo-planner-cities">
              {NORTHERN_CORRIDOR_CITIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1">
                <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                  Date
                </span>
                <input
                  type="date"
                  value={localDate}
                  onChange={(e) => setLocalDate(e.target.value)}
                  className="w-full bg-[var(--wo-surface)] border border-[var(--wo-outline)] px-2.5 py-2 font-mono text-[12px] text-[var(--wo-on-surface)] tabular-nums focus:border-[var(--wo-accent)] focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                  Departure
                </span>
                <input
                  type="time"
                  min="04:00"
                  max="08:00"
                  step={900}
                  value={currentStep.time}
                  onChange={(e) => handleTimeInput(e.target.value)}
                  className="w-full bg-[var(--wo-surface)] border border-[var(--wo-outline)] px-2.5 py-2 font-mono text-[12px] text-[var(--wo-on-surface)] tabular-nums focus:border-[var(--wo-accent)] focus:outline-none"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={handleAnalyse}
              className="mt-1 w-full bg-[var(--wo-primary)] text-[var(--wo-on-primary)] px-4 py-2.5 font-label text-[14px] font-medium transition-colors duration-150 hover:bg-[var(--wo-accent)] hover:text-white"
            >
              Analyse journey ↗
            </button>

            {analysisNote && (
              <p
                role="status"
                className="font-mono text-[11px] text-[var(--wo-accent)] border border-[var(--wo-accent)] bg-[var(--wo-surface)] px-2.5 py-1.5"
              >
                {analysisNote}
              </p>
            )}
          </section>

          {/* Selected Route Summary */}
          <section className="px-6 py-4 border-b border-[var(--wo-outline)] flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface)] inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-[var(--wo-accent)] inline-block" aria-hidden="true" />
                SELECTED · {activeRouteObj.code}
              </span>
              <span className="font-mono text-[11px] text-[var(--wo-on-surface)] tabular-nums">
                {activeRouteObj.distanceKm} KM · ETA {currentStep.eta}
              </span>
            </div>

            <div className="border-t border-[var(--wo-outline-subtle)] divide-y divide-[var(--wo-outline-subtle)]">
              <div className="py-2 flex items-center justify-between">
                <span className="font-body text-[14px] text-[var(--wo-on-surface-muted)]">
                  Lowest predicted visibility
                </span>
                <span
                  className={`font-mono text-[13px] font-medium tabular-nums ${
                    currentStep.minVis < 200
                      ? 'text-[var(--wo-danger)]'
                      : 'text-[var(--wo-on-surface)]'
                  }`}
                >
                  {currentStep.minVis.toLocaleString('en-US')} m
                </span>
              </div>
              <div className="py-2 flex items-center justify-between">
                <span className="font-body text-[14px] text-[var(--wo-on-surface-muted)]">
                  Distance below 200 m
                </span>
                <span className="font-mono text-[13px] text-[var(--wo-on-surface)] tabular-nums">
                  {currentStep.below200} km
                </span>
              </div>
              <div className="py-2 flex items-center justify-between">
                <span className="font-body text-[14px] text-[var(--wo-on-surface-muted)]">
                  Recommended departure
                </span>
                <button
                  type="button"
                  onClick={handleJumpRecommended}
                  className="font-mono text-[13px] text-[var(--wo-on-surface)] underline decoration-[var(--wo-accent)] underline-offset-4 tabular-nums hover:text-[var(--wo-accent)] transition-colors duration-150"
                >
                  07:15 IST
                </button>
              </div>
            </div>
          </section>

          {/* Alternative Corridors */}
          <section className="px-6 py-4 flex flex-col gap-2.5 border-b lg:border-b-0 border-[var(--wo-outline)]">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                Alternative Corridors
              </span>
              <button
                type="button"
                onClick={() => onNavigate('comparison')}
                className="font-mono text-[11px] uppercase text-[var(--wo-on-surface)] underline decoration-[var(--wo-accent)] underline-offset-4 hover:text-[var(--wo-accent)]"
              >
                Compare all ↗
              </button>
            </div>

            {ROUTE_OPTIONS.filter((r) => r.id !== 'nh44').map((alt) => {
              const isSelected = selectedRoute === alt.id;
              return (
                <button
                  key={alt.id}
                  type="button"
                  onClick={() => onSelectRoute(isSelected ? 'nh44' : alt.id)}
                  className={`w-full text-left border px-3 py-2.5 flex items-center justify-between transition-colors duration-150 ${
                    isSelected
                      ? 'border-[var(--wo-accent)] bg-[var(--wo-surface-pure)]'
                      : 'border-[var(--wo-outline)] bg-[var(--wo-surface)] hover:border-[var(--wo-on-surface)]'
                  }`}
                >
                  <div className="flex flex-col">
                    <span className="font-body text-[14px] text-[var(--wo-on-surface)] font-medium">
                      {alt.label}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--wo-on-surface-muted)] tabular-nums">
                      {alt.distanceKm} km · +{alt.durationDeltaMin} min
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[var(--wo-on-surface)] tabular-nums">
                    MIN {alt.minVis} M
                  </span>
                </button>
              );
            })}
          </section>
        </div>

        {/* Bottom Appearance + Data Notice */}
        <div className="px-6 py-3 border-t border-[var(--wo-outline)] bg-[var(--wo-surface)] flex items-center justify-between gap-3">
          <ThemeSwitcher theme={theme} onChange={onThemeChange} compact />
          <button
            type="button"
            onClick={() => onNavigate('research')}
            className="font-mono text-[11px] text-[var(--wo-on-surface-muted)] hover:text-[var(--wo-on-surface)] uppercase underline underline-offset-4"
          >
            Validation
          </button>
        </div>
      </aside>

      {/* MAIN MAP CANVAS + BOTTOM TIMELINE INSTRUMENT */}
      <main className="relative flex-1 flex flex-col overflow-hidden bg-[var(--wo-surface)] min-h-[540px] lg:min-h-0">
        {/* Top-Left Map Overlay: Weather Layer Selector & Route Legend */}
        <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-10 flex flex-col gap-2 max-w-[calc(100%-64px)]">
          <div
            role="tablist"
            aria-label="Weather layer"
            className="inline-flex flex-wrap border border-[var(--wo-outline)] bg-[var(--wo-surface-pure)]"
          >
            {weatherLayers.map((layer, idx) => {
              const active = activeLayer === layer;
              return (
                <button
                  key={layer}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveLayer(layer)}
                  className={`px-3 py-1.5 font-mono text-[11px] uppercase whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    idx > 0 ? 'border-l border-[var(--wo-outline)]' : ''
                  } ${
                    active
                      ? 'bg-[var(--wo-primary)] text-[var(--wo-on-primary)] font-medium'
                      : 'text-[var(--wo-on-surface)] hover:bg-[var(--wo-surface)]'
                  }`}
                >
                  {layer}
                </button>
              );
            })}
          </div>

          <div className="inline-flex flex-wrap items-center gap-4 border border-[var(--wo-outline)] bg-[var(--wo-surface-pure)] px-3 py-1.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--wo-on-surface)]">
              <span className="w-3 h-0.5 bg-[var(--wo-on-surface)] inline-block" aria-hidden="true" />
              Normal
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--wo-on-surface)]">
              <span className="w-3 h-0.5 bg-[var(--wo-accent)] inline-block" aria-hidden="true" />
              Reduced
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--wo-on-surface)]">
              <span className="w-3 h-0.5 bg-[var(--wo-danger)] inline-block" aria-hidden="true" />
              Dense fog
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--wo-on-surface-muted)]">
              <span className="w-3 h-0.5 border-t border-dashed border-[var(--wo-on-surface-muted)] inline-block" aria-hidden="true" />
              No data
            </span>
          </div>
        </div>

        {/* Top-Right Map Controls */}
        <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10 flex flex-col border border-[var(--wo-outline)] bg-[var(--wo-surface-pure)] divide-y divide-[var(--wo-outline)]">
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => setZoomScale((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
            className="w-10 h-10 inline-flex items-center justify-center text-[var(--wo-on-surface)] hover:bg-[var(--wo-surface)] transition-colors duration-150"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => setZoomScale((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
            className="w-10 h-10 inline-flex items-center justify-center text-[var(--wo-on-surface)] hover:bg-[var(--wo-surface)] transition-colors duration-150"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Focus critical sector"
            onClick={() => setSelectedNodeId('karnal')}
            className="w-10 h-10 inline-flex items-center justify-center text-[var(--wo-on-surface)] hover:bg-[var(--wo-surface)] transition-colors duration-150"
          >
            <LocateFixed className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Recenter map"
            onClick={() => setZoomScale(1)}
            className="w-10 h-10 inline-flex items-center justify-center text-[var(--wo-on-surface)] hover:bg-[var(--wo-surface)] transition-colors duration-150"
          >
            <Crosshair className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Toggle map labels"
            aria-pressed={showLabels}
            onClick={() => setShowLabels((v) => !v)}
            className={`w-10 h-10 inline-flex items-center justify-center transition-colors duration-150 ${
              showLabels
                ? 'text-[var(--wo-on-surface)] hover:bg-[var(--wo-surface)]'
                : 'text-[var(--wo-on-surface-muted)] bg-[var(--wo-surface-container)]'
            }`}
          >
            <Layers className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Toggle fullscreen"
            onClick={toggleFullscreen}
            className="w-10 h-10 inline-flex items-center justify-center text-[var(--wo-on-surface)] hover:bg-[var(--wo-surface)] transition-colors duration-150"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>

        {/* Cartographic SVG Viewport */}
        <div className="relative flex-1 overflow-hidden bg-[var(--wo-surface)]">
          <PlannerCartographicMap
            stepData={currentStep}
            activeLayer={activeLayer}
            selectedNodeId={selectedNodeId}
            onSelectNode={setSelectedNodeId}
            zoomScale={zoomScale}
            showLabels={showLabels}
            activeAltRoute={selectedRoute === 'nh44' ? null : selectedRoute}
            originName={localOrigin || 'New Delhi'}
            destinationName={localDestination || 'Chandigarh'}
          />

          {/* Selected Sector Telemetry Tooltip */}
          <div className="absolute z-10 bottom-4 right-4 sm:top-[28%] sm:bottom-auto sm:right-16 bg-[var(--wo-surface-pure)] border border-[var(--wo-on-surface)] p-4 w-64 flex flex-col gap-2">
            <div className="flex items-center justify-between border-b border-[var(--wo-outline-subtle)] pb-2">
              <div className="flex flex-col">
                <span className="font-label text-[14px] font-medium text-[var(--wo-on-surface)]">
                  {selectedNode.name}, {selectedNode.region}
                </span>
                <span className="font-mono text-[10px] uppercase text-[var(--wo-on-surface-muted)]">
                  KM {String(selectedNode.km).padStart(3, '0')} · {nodeTelemetry.severity}
                </span>
              </div>
              <span
                className={`w-2.5 h-2.5 inline-block shrink-0 ${
                  nodeTelemetry.vis < 200
                    ? 'bg-[var(--wo-danger)]'
                    : nodeTelemetry.vis < 1000
                      ? 'bg-[var(--wo-accent)]'
                      : 'bg-[var(--wo-on-surface)]'
                }`}
                aria-hidden="true"
              />
            </div>

            <div className="flex flex-col gap-1 font-mono text-[11px] tabular-nums">
              <div className="flex items-center justify-between">
                <span className="text-[var(--wo-on-surface-muted)]">Expected arrival</span>
                <span className="text-[var(--wo-on-surface)]">{nodeTelemetry.arrival}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--wo-on-surface-muted)]">Predicted visibility</span>
                <span className="text-[var(--wo-on-surface)] font-medium">
                  {nodeTelemetry.vis.toLocaleString('en-US')} m
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--wo-on-surface-muted)]">Humidity</span>
                <span className="text-[var(--wo-on-surface)]">{nodeTelemetry.humidity}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--wo-on-surface-muted)]">
                  {activeLayer === 'PM10' ? 'PM10' : activeLayer === 'Fog risk' ? 'Fog risk' : 'PM2.5'}
                </span>
                <span className="text-[var(--wo-on-surface)]">
                  {activeLayer === 'PM10'
                    ? `${nodeTelemetry.pm10} µg/m³`
                    : activeLayer === 'Fog risk'
                      ? `${nodeTelemetry.fogRisk}%`
                      : `${nodeTelemetry.pm25} µg/m³`}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM TIMELINE: PRECISION AUTOMOTIVE INSTRUMENT (04:00 - 08:00 IST) */}
        <section
          aria-label="Departure simulation timeline"
          className="w-full bg-[var(--wo-surface-pure)] border-t border-[var(--wo-outline)] px-4 sm:px-6 py-4 z-10 flex flex-col gap-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label={isPlaying ? 'Pause departure simulation' : 'Play departure simulation'}
                onClick={() => setIsPlaying((p) => !p)}
                className="w-9 h-9 border border-[var(--wo-outline)] bg-[var(--wo-surface)] text-[var(--wo-on-surface)] inline-flex items-center justify-center hover:border-[var(--wo-on-surface)] transition-colors duration-150"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>

              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                  Selected departure
                </span>
                <span className="font-mono text-[12px] text-[var(--wo-on-surface)] bg-[var(--wo-surface-container)] border border-[var(--wo-outline)] px-2.5 py-0.5 tabular-nums">
                  {currentStep.time} IST
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={handleJumpRecommended}
                className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--wo-on-surface)] hover:text-[var(--wo-accent)] transition-colors duration-150 tabular-nums"
              >
                <span className="w-2 h-2 bg-[var(--wo-accent)] inline-block" aria-hidden="true" />
                <span>RECOMMENDED: 07:15 IST</span>
              </button>
              <span className="hidden sm:inline font-mono text-[11px] text-[var(--wo-on-surface-muted)] uppercase">
                15-MIN INTERVALS
              </span>
            </div>
          </div>

          {/* 17-Bar Fog Exposure Chart + Range Scrubber */}
          <div className="flex flex-col">
            <div
              className="h-10 w-full grid items-end gap-1 border-b border-[var(--wo-outline-subtle)] pb-1"
              style={{ gridTemplateColumns: 'repeat(17, minmax(0, 1fr))' }}
            >
              {PLANNER_STEPS.map((s) => {
                const isSelected = s.step === stepIdx;
                const heightPx = Math.max(4, s.barLevel * 4);
                const bgColor =
                  s.minVis < 200
                    ? 'bg-[var(--wo-danger)]'
                    : s.minVis < 500
                      ? 'bg-[var(--wo-accent)]'
                      : s.minVis < 1500
                        ? 'bg-[var(--wo-on-surface)]'
                        : 'bg-[var(--wo-on-surface-muted)]';

                return (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIdx(s.step);
                    }}
                    aria-label={`Select ${s.time} IST departure (${s.minVis} m min visibility)`}
                    title={`${s.time} IST · Min ${s.minVis} m`}
                    style={{ height: `${heightPx}px` }}
                    className={`w-full transition-opacity duration-150 ${bgColor} ${
                      isSelected ? 'opacity-100 ring-1 ring-[var(--wo-on-surface)]' : 'opacity-70 hover:opacity-100'
                    }`}
                  />
                );
              })}
            </div>

            <input
              type="range"
              min={0}
              max={16}
              step={1}
              value={stepIdx}
              onChange={(e) => {
                setIsPlaying(false);
                setStepIdx(Number(e.target.value));
              }}
              aria-label="Simulate departure time between 04:00 and 08:00 IST"
              className="whiteout-scrubber"
            />

            <div className="flex items-center justify-between">
              {[0, 4, 8, 12, 16].map((tickStep) => (
                <button
                  key={tickStep}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIdx(tickStep);
                  }}
                  className={`font-mono text-[11px] tabular-nums ${
                    stepIdx === tickStep
                      ? 'text-[var(--wo-on-surface)] font-semibold'
                      : 'text-[var(--wo-on-surface-muted)] hover:text-[var(--wo-on-surface)]'
                  }`}
                >
                  {PLANNER_STEPS[tickStep].time}
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
