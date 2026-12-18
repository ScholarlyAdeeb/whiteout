import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  AppPage,
  JourneyPreference,
  ROUTE_OPTIONS,
  RouteId,
  ThemePreference,
} from '../data/whiteoutData';
import { TopNav } from '../components/TopNav';
import { ThemeSwitcher } from '../components/ThemeSwitcher';

interface ComparisonScreenProps {
  onNavigate: (page: AppPage) => void;
  theme: ThemePreference;
  onThemeChange: (next: ThemePreference) => void;
  selectedRoute: RouteId;
  onSelectRoute: (route: RouteId) => void;
  origin: string;
  destination: string;
}

export const ComparisonScreen: React.FC<ComparisonScreenProps> = ({
  onNavigate,
  theme,
  onThemeChange,
  selectedRoute,
  onSelectRoute,
  origin,
  destination,
}) => {
  const [scrubberStep, setScrubberStep] = useState<number>(7); // 05:45 IST
  const [tableOpen, setTableOpen] = useState<boolean>(true);

  const selectedRouteObj = useMemo(
    () => ROUTE_OPTIONS.find((r) => r.id === selectedRoute) ?? ROUTE_OPTIONS[0],
    [selectedRoute]
  );

  const activePref: JourneyPreference = selectedRouteObj.preference;

  const timeline = useMemo(() => {
    const mins = 240 + scrubberStep * 15;
    const hh = String(Math.floor(mins / 60)).padStart(2, '0');
    const mm = String(mins % 60).padStart(2, '0');
    const factor = 0.6 + (scrubberStep / 20) * 2.2;
    const fogOpacity = Math.max(0.12, 0.94 - (scrubberStep / 20) * 0.82);

    const dynamicRoutes = ROUTE_OPTIONS.map((r) => ({
      ...r,
      dynamicMinVis: Math.round(r.minVis * factor),
      dynamicBelow200: Math.max(0, Math.round(r.below200Km * Math.max(0, 1 - scrubberStep / 18))),
    }));

    return {
      timeStr: `${hh}:${mm} IST`,
      fogOpacity,
      dynamicRoutes,
      selectedDynamic:
        dynamicRoutes.find((r) => r.id === selectedRoute) ?? dynamicRoutes[0],
    };
  }, [scrubberStep, selectedRoute]);

  const prefTabs: { pref: JourneyPreference; target: RouteId; label: string }[] = [
    { pref: 'fastest', target: 'nh44', label: 'Fastest arrival' },
    { pref: 'lowest-fog', target: 'yamunanagar', label: 'Lowest fog exposure' },
    { pref: 'balanced', target: 'nh152d', label: 'Balanced journey' },
  ];

  const getStroke = (id: RouteId) => {
    if (selectedRoute === id) return 'var(--wo-accent)';
    if (id === 'nh44') return 'var(--wo-on-surface)';
    return 'var(--wo-outline)';
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-[var(--wo-surface)] text-[var(--wo-on-surface)]">
      <TopNav
        currentPage="comparison"
        onNavigate={onNavigate}
        theme={theme}
        onThemeChange={onThemeChange}
      />

      <div className="flex-1 w-full max-w-[1440px] mx-auto flex flex-col border-x border-[var(--wo-outline)] bg-[var(--wo-surface)]">
        {/* Sub-header Scenario Context Strip */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-[var(--wo-outline)] bg-[var(--wo-surface-pure)] flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)] tabular-nums">
            {origin.toUpperCase()} → {destination.toUpperCase()} · ILLUSTRATIVE SCENARIO · {timeline.timeStr}
          </span>
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="font-mono text-[11px] uppercase text-[var(--wo-on-surface)] hover:text-[var(--wo-accent)] transition-colors duration-150"
          >
            ← Back to planner
          </button>
        </div>

        {/* SPLIT-SCREEN BODY: 60% MONOCHROME MAP / 40% ROUTE COMPARISON PANEL */}
        <div className="flex-1 flex flex-col lg:flex-row">
          {/* LEFT 60%: DETAILED MONOCHROME GEOGRAPHICAL MAP */}
          <section
            aria-label="Alternative routes map"
            className="relative w-full lg:w-[60%] bg-[var(--wo-surface)] border-b lg:border-b-0 lg:border-r border-[var(--wo-outline)] flex flex-col"
          >
            {/* Map Legend Overlay */}
            <div className="px-4 sm:px-6 py-2.5 border-b border-[var(--wo-outline)] bg-[var(--wo-surface-pure)] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--wo-on-surface)]">
                  <span className="w-4 h-1 bg-[var(--wo-accent)] inline-block" aria-hidden="true" />
                  Selected route
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--wo-on-surface)]">
                  <span className="w-4 h-0.5 bg-[var(--wo-on-surface)] inline-block" aria-hidden="true" />
                  Alternative
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--wo-on-surface-muted)]">
                  <span className="w-4 h-0.5 bg-[var(--wo-outline)] inline-block" aria-hidden="true" />
                  Inactive
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--wo-on-surface-muted)]">
                  <span
                    className="w-4 h-0.5 border-t-2 border-dashed border-[var(--wo-on-surface-muted)] inline-block"
                    aria-hidden="true"
                  />
                  Forecast unavailable
                </span>
              </div>
              <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)] tabular-nums">
                3 CORRIDORS · 28.5°N – 31.1°N
              </span>
            </div>

            {/* Interactive SVG Map */}
            <div className="relative flex-1 min-h-[380px] sm:min-h-[520px] bg-[var(--wo-surface)]">
              <svg
                viewBox="0 0 860 720"
                preserveAspectRatio="xMidYMid slice"
                className="w-full h-full block select-none"
                role="img"
                aria-label="Monochromatic map of Northern India comparing three alternative routes between New Delhi and Chandigarh"
              >
                <defs>
                  <pattern id="wo-comp-grid" width="72" height="72" patternUnits="userSpaceOnUse">
                    <path
                      d="M 72 0 L 0 0 0 72"
                      fill="none"
                      stroke="var(--wo-map-grid)"
                      strokeWidth="0.6"
                    />
                  </pattern>
                </defs>

                <rect width="860" height="720" fill="var(--wo-surface)" />
                <rect width="860" height="720" fill="url(#wo-comp-grid)" />

                {/* Shivalik Foothill Contours */}
                <g fill="none" stroke="var(--wo-map-contour)" strokeWidth="1">
                  <path d="M 460 0 C 510 42, 575 84, 650 118 C 720 150, 795 172, 860 202" />
                  <path d="M 505 0 C 555 38, 620 76, 695 106 C 760 132, 815 152, 860 176" />
                  <path d="M 555 0 C 602 32, 665 64, 735 90 C 790 110, 830 128, 860 146" />
                </g>

                {/* Rivers */}
                <g fill="none" stroke="var(--wo-map-river)" strokeWidth="1.5">
                  <path d="M 595 36 C 575 150, 560 265, 552 365 C 544 465, 526 570, 538 720" />
                  <path d="M 495 28 C 425 46, 340 62, 240 68 C 150 74, 70 66, 0 58" />
                  <path d="M 472 122 C 412 176, 342 244, 238 294 C 145 338, 65 358, 0 374" />
                  <path d="M 468 168 C 446 216, 428 260, 392 290" />
                </g>

                <text
                  x="562"
                  y="328"
                  fontFamily="Spline Sans Mono, monospace"
                  fontSize="8.5"
                  fill="var(--wo-on-surface-muted)"
                  letterSpacing="1.2"
                  transform="rotate(-85 562 328)"
                >
                  YAMUNA R.
                </text>
                <text
                  x="150"
                  y="58"
                  fontFamily="Spline Sans Mono, monospace"
                  fontSize="8.5"
                  fill="var(--wo-on-surface-muted)"
                  letterSpacing="1.2"
                >
                  SUTLEJ R.
                </text>

                {/* Secondary Roads */}
                <g fill="none" stroke="var(--wo-outline-subtle)" strokeWidth="1.2">
                  <ellipse cx="495" cy="590" rx="74" ry="44" />
                  <path d="M 495 590 C 390 558, 285 516, 180 472 C 95 436, 40 408, 0 388" />
                  <path d="M 495 590 L 355 720" />
                  <path d="M 390 148 L 270 124 L 150 96" />
                  <path d="M 412 92 L 520 26" />
                </g>

                {/* Dense Fog Zone */}
                <g style={{ opacity: timeline.fogOpacity }} className="transition-opacity duration-200">
                  <ellipse cx="450" cy="375" rx="125" ry="78" fill="var(--wo-map-fog-1)" opacity="0.58" />
                  <ellipse cx="430" cy="272" rx="102" ry="62" fill="var(--wo-map-fog-2)" opacity="0.48" />
                </g>

                {/* ROUTE C: NH-344 via Yamunanagar */}
                <g
                  onClick={() => onSelectRoute('yamunanagar')}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label="Select NH-344 via Yamunanagar route"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectRoute('yamunanagar');
                    }
                  }}
                >
                  <path
                    d="M 495 590 C 535 530, 565 455, 575 375 C 585 305, 565 245, 520 198 L 412 92"
                    fill="none"
                    stroke="transparent"
                    strokeWidth="20"
                  />
                  <path
                    d="M 495 590 C 535 530, 565 455, 575 375 C 585 305, 565 245, 520 198 L 412 92"
                    fill="none"
                    stroke={getStroke('yamunanagar')}
                    strokeWidth={selectedRoute === 'yamunanagar' ? '4.5' : '3.5'}
                    strokeLinecap="square"
                  />
                  <path
                    d="M 555 268 C 542 238, 530 216, 520 198"
                    fill="none"
                    stroke="var(--wo-surface)"
                    strokeWidth="3.5"
                    strokeDasharray="6 5"
                  />
                  <rect
                    x="572"
                    y="340"
                    width="52"
                    height="15"
                    fill="var(--wo-surface-pure)"
                    stroke={selectedRoute === 'yamunanagar' ? 'var(--wo-accent)' : 'var(--wo-outline)'}
                    strokeWidth="1"
                  />
                  <text
                    x="577"
                    y="350"
                    fontFamily="Spline Sans Mono, monospace"
                    fontSize="8.5"
                    fill="var(--wo-on-surface)"
                  >
                    NH-344
                  </text>
                </g>

                {/* ROUTE B: NH-44 Direct Expressway */}
                <g
                  onClick={() => onSelectRoute('nh44')}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label="Select NH-44 Direct Expressway route"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectRoute('nh44');
                    }
                  }}
                >
                  <path
                    d="M 495 590 L 472 490 L 444 420 L 438 348 L 412 280 L 390 185 L 402 128 L 412 92"
                    fill="none"
                    stroke="transparent"
                    strokeWidth="20"
                  />
                  <path
                    d="M 495 590 L 472 490 L 444 420 L 438 348 L 412 280 L 390 185 L 402 128 L 412 92"
                    fill="none"
                    stroke={getStroke('nh44')}
                    strokeWidth={selectedRoute === 'nh44' ? '4.5' : '3.5'}
                    strokeLinecap="square"
                  />
                  <path
                    d="M 438 348 L 412 280"
                    fill="none"
                    stroke="var(--wo-surface)"
                    strokeWidth="3.5"
                    strokeDasharray="6 5"
                  />
                  <rect
                    x="448"
                    y="382"
                    width="42"
                    height="15"
                    fill="var(--wo-surface-pure)"
                    stroke={selectedRoute === 'nh44' ? 'var(--wo-accent)' : 'var(--wo-on-surface)'}
                    strokeWidth="1"
                  />
                  <text
                    x="453"
                    y="392"
                    fontFamily="Spline Sans Mono, monospace"
                    fontSize="8.5"
                    fill="var(--wo-on-surface)"
                  >
                    NH-44
                  </text>
                </g>

                {/* ROUTE A: NH-152D Trans-Haryana */}
                <g
                  onClick={() => onSelectRoute('nh152d')}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label="Select NH-152D Trans-Haryana route"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectRoute('nh152d');
                    }
                  }}
                >
                  <path
                    d="M 495 590 L 418 540 C 378 450, 355 348, 332 232 L 390 185 L 412 92"
                    fill="none"
                    stroke="transparent"
                    strokeWidth="20"
                  />
                  <path
                    d="M 495 590 L 418 540 C 378 450, 355 348, 332 232 L 390 185 L 412 92"
                    fill="none"
                    stroke={getStroke('nh152d')}
                    strokeWidth={selectedRoute === 'nh152d' ? '4.5' : '3.5'}
                    strokeLinecap="square"
                  />
                  <rect
                    x="292"
                    y="336"
                    width="52"
                    height="15"
                    fill="var(--wo-surface-pure)"
                    stroke={selectedRoute === 'nh152d' ? 'var(--wo-accent)' : 'var(--wo-outline)'}
                    strokeWidth="1"
                  />
                  <text
                    x="297"
                    y="346"
                    fontFamily="Spline Sans Mono, monospace"
                    fontSize="8.5"
                    fill="var(--wo-on-surface)"
                  >
                    NH-152D
                  </text>
                </g>

                {/* Town & City Labels */}
                <g
                  fill="var(--wo-on-surface-muted)"
                  fontFamily="Spline Sans Mono, monospace"
                  fontSize="9"
                  letterSpacing="0.8"
                >
                  <rect x="518" y="196" width="5" height="5" fill="var(--wo-on-surface)" />
                  <text x="530" y="200" fill="var(--wo-on-surface)">YAMUNANAGAR</text>
                  <rect x="440" y="418" width="5" height="5" fill="var(--wo-on-surface)" />
                  <text x="450" y="424" fill="var(--wo-on-surface)">PANIPAT</text>
                  <rect x="434" y="345" width="5" height="5" fill="var(--wo-on-surface)" />
                  <text x="445" y="350" fill="var(--wo-on-surface)">KARNAL</text>
                  <rect x="387" y="182" width="6" height="6" fill="var(--wo-on-surface)" />
                  <text x="330" y="186" fill="var(--wo-on-surface)">AMBALA</text>
                </g>

                {/* Origin & Destination Markers */}
                <rect x="489" y="584" width="12" height="12" fill="var(--wo-on-surface)" />
                <text
                  x="508"
                  y="594"
                  fontFamily="Spline Sans Mono, monospace"
                  fontSize="11"
                  fontWeight="500"
                  fill="var(--wo-on-surface)"
                  letterSpacing="1"
                >
                  {origin.toUpperCase()}
                </text>

                <rect x="406" y="86" width="12" height="12" fill="var(--wo-on-surface)" />
                <text
                  x="425"
                  y="96"
                  fontFamily="Spline Sans Mono, monospace"
                  fontSize="11"
                  fontWeight="500"
                  fill="var(--wo-on-surface)"
                  letterSpacing="1"
                >
                  {destination.toUpperCase()}
                </text>
              </svg>
            </div>
          </section>

          {/* RIGHT 40%: STRUCTURED ROUTE COMPARISON PANEL */}
          <section
            aria-label="Route comparison panel"
            className="w-full lg:w-[40%] bg-[var(--wo-surface-pure)] flex flex-col justify-between"
          >
            <div className="flex flex-col">
              {/* Screen Title & Supporting Copy */}
              <div className="px-6 pt-6 pb-4 border-b border-[var(--wo-outline)] flex flex-col gap-1.5">
                <h1 className="font-headline font-bold text-[28px] leading-[34px] tracking-[-0.5px] text-[var(--wo-on-surface)] text-balance">
                  Choose your route.
                </h1>
                <p className="font-body text-[14px] leading-[20px] text-[var(--wo-on-surface-muted)] text-pretty">
                  Compare travel time, visibility and atmospheric conditions before you leave.
                </p>
              </div>

              {/* Three Selectable Journey Preferences */}
              <div className="px-6 py-4 border-b border-[var(--wo-outline)] flex flex-col gap-2">
                <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                  Journey preference
                </span>
                <div role="tablist" aria-label="Journey preference" className="grid grid-cols-3 border border-[var(--wo-outline)]">
                  {prefTabs.map((tab, i) => {
                    const isActive = activePref === tab.pref;
                    return (
                      <button
                        key={tab.pref}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => onSelectRoute(tab.target)}
                        className={`py-2 px-2 font-label text-[12px] sm:text-[13px] font-medium text-center transition-colors duration-150 ${
                          i === 1 ? 'border-x border-[var(--wo-outline)]' : ''
                        } ${
                          isActive
                            ? 'bg-[var(--wo-primary)] text-[var(--wo-on-primary)]'
                            : 'text-[var(--wo-on-surface)] hover:bg-[var(--wo-surface)]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Editorial Route Rows */}
              <div className="divide-y divide-[var(--wo-outline)] border-b border-[var(--wo-outline)]">
                {timeline.dynamicRoutes.map((route) => {
                  const isSelected = route.id === selectedRoute;
                  return (
                    <button
                      key={route.id}
                      type="button"
                      onClick={() => onSelectRoute(route.id)}
                      className={`w-full text-left px-6 py-4 flex flex-col gap-1.5 transition-colors duration-150 ${
                        isSelected
                          ? 'bg-[var(--wo-surface)] ring-1 ring-inset ring-[var(--wo-accent)]'
                          : 'bg-[var(--wo-surface-pure)] hover:bg-[var(--wo-surface)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className={`w-2 h-2 inline-block shrink-0 ${
                              isSelected
                                ? 'bg-[var(--wo-accent)]'
                                : route.id === 'nh44'
                                  ? 'bg-[var(--wo-on-surface)]'
                                  : 'bg-[var(--wo-outline)]'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="font-body text-[15px] font-medium text-[var(--wo-on-surface)]">
                            {route.label}
                          </span>
                        </span>
                        <span className="font-mono text-[12px] text-[var(--wo-on-surface)] tabular-nums shrink-0">
                          {route.durationStr} · {route.baseArrival} IST
                        </span>
                      </div>

                      <div className="grid grid-cols-4 gap-2 pt-1 font-mono text-[11px] text-[var(--wo-on-surface-muted)] tabular-nums">
                        <span>{route.distanceKm} km</span>
                        <span
                          className={
                            route.dynamicMinVis < 200 ? 'text-[var(--wo-danger)] font-medium' : ''
                          }
                        >
                          Min {route.dynamicMinVis} m
                        </span>
                        <span>&lt;200m: {route.dynamicBelow200} km</span>
                        <span>Cov: {route.coveragePct}%</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Editorial Recommendation Section */}
              <div className="px-6 py-4 border-b border-[var(--wo-outline)] bg-[var(--wo-surface)] flex flex-col gap-1.5">
                <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)] inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-[var(--wo-accent)] inline-block" aria-hidden="true" />
                  ILLUSTRATIVE RECOMMENDATION
                </span>
                <p className="font-body text-[24px] leading-[30px] tracking-[-0.5px] font-medium text-[var(--wo-on-surface)] text-balance">
                  {selectedRouteObj.recHeadlineLine1}
                  <br />
                  {selectedRouteObj.recHeadlineLine2}
                </p>
                <p className="font-body text-[13px] leading-[19px] text-[var(--wo-on-surface-muted)] text-pretty">
                  {selectedRouteObj.recSubcopy}
                </p>
              </div>

              {/* Detailed Quantitative Comparison Table */}
              <div className="px-6 py-3">
                <button
                  type="button"
                  aria-expanded={tableOpen}
                  onClick={() => setTableOpen((o) => !o)}
                  className="w-full py-2 flex items-center justify-between font-mono text-[11px] uppercase text-[var(--wo-on-surface)] lg:hidden"
                >
                  <span>Full route comparison table</span>
                  {tableOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>

                {tableOpen && (
                  <div className="overflow-x-auto pb-2">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[var(--wo-outline)] font-mono text-[11px] text-[var(--wo-on-surface-muted)] uppercase">
                          <th className="py-1.5 font-medium">Metric</th>
                          {timeline.dynamicRoutes.map((r) => (
                            <th
                              key={r.id}
                              className={`py-1.5 text-right font-medium ${
                                r.id === selectedRoute
                                  ? 'text-[var(--wo-accent)]'
                                  : 'text-[var(--wo-on-surface-muted)]'
                              }`}
                            >
                              {r.code}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--wo-outline-subtle)] font-mono text-[11px] tabular-nums">
                        <tr>
                          <td className="py-1.5 text-[var(--wo-on-surface-muted)]">Distance</td>
                          {timeline.dynamicRoutes.map((r) => (
                            <td key={r.id} className="py-1.5 text-right text-[var(--wo-on-surface)]">
                              {r.distanceKm} km
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-1.5 text-[var(--wo-on-surface-muted)]">Duration</td>
                          {timeline.dynamicRoutes.map((r) => (
                            <td key={r.id} className="py-1.5 text-right text-[var(--wo-on-surface)]">
                              {r.durationStr}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-1.5 text-[var(--wo-on-surface-muted)]">Est. arrival</td>
                          {timeline.dynamicRoutes.map((r) => (
                            <td key={r.id} className="py-1.5 text-right text-[var(--wo-on-surface)]">
                              {r.baseArrival}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-1.5 text-[var(--wo-on-surface-muted)]">Min. visibility</td>
                          {timeline.dynamicRoutes.map((r) => (
                            <td key={r.id} className="py-1.5 text-right text-[var(--wo-on-surface)]">
                              {r.dynamicMinVis} m
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-1.5 text-[var(--wo-on-surface-muted)]">Below 200 m</td>
                          {timeline.dynamicRoutes.map((r) => (
                            <td key={r.id} className="py-1.5 text-right text-[var(--wo-on-surface)]">
                              {r.dynamicBelow200} km
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-1.5 text-[var(--wo-on-surface-muted)]">Below 1 km</td>
                          {timeline.dynamicRoutes.map((r) => (
                            <td key={r.id} className="py-1.5 text-right text-[var(--wo-on-surface)]">
                              {r.below1kmKm} km
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-1.5 text-[var(--wo-on-surface-muted)]">PM2.5 exposure</td>
                          {timeline.dynamicRoutes.map((r) => (
                            <td key={r.id} className="py-1.5 text-right text-[var(--wo-on-surface)]">
                              {r.pm25} µg/m³
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-1.5 text-[var(--wo-on-surface-muted)]">Forecast coverage</td>
                          {timeline.dynamicRoutes.map((r) => (
                            <td key={r.id} className="py-1.5 text-right text-[var(--wo-on-surface)]">
                              {r.coveragePct}%
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* BOTTOM TIMELINE + SELECT ROUTE CTA */}
        <footer className="w-full bg-[var(--wo-surface-pure)] border-t border-[var(--wo-outline)] px-4 sm:px-6 py-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-6">
          <div className="flex-1 flex flex-col gap-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] text-[var(--wo-on-surface)] uppercase">
                <span className="w-2 h-2 bg-[var(--wo-accent)] inline-block" aria-hidden="true" />
                MORNING FORECAST TIMELINE (04:00 – 09:00 IST)
              </span>
              <span className="font-mono text-[12px] text-[var(--wo-on-surface)] tabular-nums">
                {timeline.timeStr} · {selectedRouteObj.code} MIN{' '}
                {timeline.selectedDynamic.dynamicMinVis.toLocaleString('en-US')} M
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={20}
              step={1}
              value={scrubberStep}
              onChange={(e) => setScrubberStep(Number(e.target.value))}
              aria-label="Simulate morning departure time from 04:00 to 09:00 IST"
              className="whiteout-scrubber"
            />

            <div className="flex items-center justify-between font-mono text-[11px] text-[var(--wo-on-surface-muted)] tabular-nums">
              <button type="button" onClick={() => setScrubberStep(0)} className="hover:text-[var(--wo-on-surface)]">
                04:00 IST
              </button>
              <button
                type="button"
                onClick={() => setScrubberStep(7)}
                className="text-[var(--wo-on-surface)] font-medium"
              >
                05:45 IST (RECOMMENDED)
              </button>
              <button type="button" onClick={() => setScrubberStep(14)} className="hover:text-[var(--wo-on-surface)]">
                07:30 IST
              </button>
              <button type="button" onClick={() => setScrubberStep(20)} className="hover:text-[var(--wo-on-surface)]">
                09:00 IST
              </button>
            </div>
          </div>

          <div className="shrink-0 flex flex-wrap items-center justify-between sm:justify-end gap-4">
            <ThemeSwitcher theme={theme} onChange={onThemeChange} compact />
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="inline-flex items-center justify-center gap-2 bg-[var(--wo-primary)] text-[var(--wo-on-primary)] px-8 py-3.5 font-label text-[14px] font-medium transition-colors duration-150 hover:bg-[var(--wo-accent)] hover:text-white"
            >
              <span>Confirm {selectedRouteObj.code} ↗</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
