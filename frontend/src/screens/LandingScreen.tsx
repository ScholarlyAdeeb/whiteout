import React, { useMemo, useState } from 'react';
import {
  AppPage,
  HERO_IMAGES,
  LANDING_ROUTE_WAYPOINTS,
  NORTHERN_CORRIDOR_CITIES,
  ThemePreference,
  formatStepTime24,
} from '../data/whiteoutData';
import { TopNav } from '../components/TopNav';
import { ThemeSwitcher } from '../components/ThemeSwitcher';

interface LandingScreenProps {
  onNavigate: (page: AppPage) => void;
  theme: ThemePreference;
  isDark: boolean;
  onThemeChange: (next: ThemePreference) => void;
  origin: string;
  destination: string;
  departureTime: string;
  onLaunchPlanner: (origin: string, destination: string, time: string) => void;
}

function interpolateRoute(t: number): [number, number] {
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (LANDING_ROUTE_WAYPOINTS.length - 1);
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  if (idx >= LANDING_ROUTE_WAYPOINTS.length - 1) {
    return LANDING_ROUTE_WAYPOINTS[LANDING_ROUTE_WAYPOINTS.length - 1];
  }
  const p0 = LANDING_ROUTE_WAYPOINTS[idx];
  const p1 = LANDING_ROUTE_WAYPOINTS[idx + 1];
  return [
    Math.round(p0[0] + (p1[0] - p0[0]) * frac),
    Math.round(p0[1] + (p1[1] - p0[1]) * frac),
  ];
}

export const LandingScreen: React.FC<LandingScreenProps> = ({
  onNavigate,
  theme,
  isDark,
  onThemeChange,
  origin: initialOrigin,
  destination: initialDestination,
  departureTime: initialTime,
  onLaunchPlanner,
}) => {
  const [simStep, setSimStep] = useState<number>(8); // 06:00 IST
  const [formOrigin, setFormOrigin] = useState<string>(initialOrigin);
  const [formDestination, setFormDestination] = useState<string>(initialDestination);
  const [formTime, setFormTime] = useState<string>(initialTime || '06:00');
  const [heroImgFailed, setHeroImgFailed] = useState<boolean>(false);

  const sim = useMemo(() => {
    const t = simStep / 28;
    const timeStr = `${formatStepTime24(simStep)} IST`;
    const visMeters = Math.round(30 + Math.pow(t, 3.1) * 8170);

    let density = 'SEVERE WHITEOUT';
    let sector = 'Panipat – Karnal (KM 88–125)';
    let rec = 'Delay to 09:00 IST';

    if (visMeters >= 2000) {
      density = 'CLEAR CORRIDOR';
      sector = 'All sectors > 2,000 m';
      rec = 'Optimal window';
    } else if (visMeters >= 500) {
      density = 'LIFTING MIST';
      sector = 'Ambala – Kurukshetra (KM 155–202)';
      rec = 'Caution advised';
    } else if (visMeters >= 150) {
      density = 'DENSE CORRIDOR FOG';
      sector = 'Karnal – Ambala (KM 125–202)';
      rec = 'Delay to 08:45 IST';
    }

    const fogOpacity = Math.max(0, 0.85 * (1 - Math.pow(t, 1.35)));
    const markerPos = interpolateRoute(0.15 + t * 0.85);

    return {
      timeStr,
      visFormatted: `${visMeters.toLocaleString('en-US')} m`,
      visMeters,
      density,
      sector,
      rec,
      fogOpacity,
      markerPos,
    };
  }, [simStep]);

  const hourTicks = [
    { step: 0, label: '04:00' },
    { step: 4, label: '05:00' },
    { step: 8, label: '06:00' },
    { step: 12, label: '07:00' },
    { step: 16, label: '08:00' },
    { step: 20, label: '09:00' },
    { step: 24, label: '10:00' },
    { step: 28, label: '11:00' },
  ];

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const o = formOrigin.trim();
    const d = formDestination.trim();
    const t = formTime.trim() || '06:00';
    onLaunchPlanner(o, d, t);
  };

  const heroLandscapeSrc = isDark ? HERO_IMAGES.nightLandscape : HERO_IMAGES.dayLandscape;
  const heroPortraitSrc = isDark ? HERO_IMAGES.nightPortrait : HERO_IMAGES.dayPortrait;

  return (
    <div className="min-h-screen flex flex-col w-full bg-[var(--wo-surface)] text-[var(--wo-on-surface)]">
      {/* HERO SECTION */}
      <section className="relative min-h-[100svh] flex flex-col justify-between overflow-hidden bg-[var(--wo-surface)]">
        {/* Background Fog Photography with graceful CSS fallback */}
        <div className="absolute inset-0 z-0 pointer-events-none select-none">
          {!heroImgFailed ? (
            <>
              <img
                src={heroLandscapeSrc}
                alt="Expressway disappearing into dense winter fog"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="hidden sm:block w-full h-full object-cover object-center"
              />
              <img
                src={heroPortraitSrc}
                alt="Expressway disappearing into dense winter fog"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="sm:hidden w-full h-full object-cover object-center"
              />
            </>
          ) : (
            <div
              className="w-full h-full"
              style={{
                background: isDark
                  ? 'linear-gradient(180deg, #101110 0%, #1F211F 55%, #101110 100%)'
                  : 'linear-gradient(180deg, #F3F3F0 0%, #D9DAD6 55%, #F3F3F0 100%)',
              }}
            />
          )}
          <div
            className="absolute inset-0"
            style={{
              background: isDark
                ? 'linear-gradient(180deg, rgba(16,17,16,0.82) 0%, rgba(16,17,16,0.38) 52%, rgba(16,17,16,0.92) 100%)'
                : 'linear-gradient(180deg, rgba(243,243,240,0.86) 0%, rgba(243,243,240,0.40) 52%, rgba(243,243,240,0.88) 100%)',
            }}
          />
        </div>

        <TopNav
          currentPage="landing"
          onNavigate={onNavigate}
          theme={theme}
          onThemeChange={onThemeChange}
          transparentOverHero
        />

        {/* Hero Typography & CTA */}
        <main className="relative z-10 flex-1 flex items-center">
          <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-12 lg:py-20 grid grid-cols-12 gap-x-6 gap-y-10 items-end">
            <div className="col-span-12 lg:col-span-8 flex flex-col items-start gap-6 lg:gap-8">
              <span className="font-mono text-[12px] tracking-[0.08em] uppercase text-[var(--wo-on-surface)] tabular-nums">
                CORRIDOR TELEMETRY · 28.61°N 77.20°E
              </span>

              <h1 className="font-headline font-bold text-[56px] leading-[56px] tracking-[-2px] sm:text-[84px] sm:leading-[82px] lg:text-[128px] lg:leading-[120px] lg:tracking-[-5px] text-[var(--wo-on-surface)] text-balance">
                See beyond
                <br />
                the fog.
              </h1>

              <div className="flex flex-col items-start gap-6">
                <p className="font-body text-[17px] sm:text-[20px] leading-[28px] font-medium text-[var(--wo-on-surface)] max-w-md text-pretty">
                  Forecast road visibility and find a better time to leave.
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onNavigate('planner')}
                    className="inline-flex items-center justify-center gap-2 bg-[var(--wo-primary)] text-[var(--wo-on-primary)] px-7 py-3.5 font-label text-[14px] font-medium transition-colors duration-150 hover:bg-[var(--wo-accent)] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--wo-on-surface)]"
                  >
                    <span>Plan your journey ↗</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('research')}
                    className="inline-flex items-center justify-center gap-2 border border-[var(--wo-outline)] bg-[var(--wo-surface-pure)]/85 text-[var(--wo-on-surface)] px-6 py-3.5 font-label text-[14px] font-medium transition-colors duration-150 hover:border-[var(--wo-on-surface)]"
                  >
                    <span>Read validation</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Corridor Snapshot Card */}
            <div className="col-span-12 lg:col-span-4 border border-[var(--wo-outline)] bg-[var(--wo-surface-pure)]/92 p-6">
              <div className="flex items-center justify-between border-b border-[var(--wo-outline-subtle)] pb-3 mb-4">
                <span className="font-mono text-[11px] tracking-[0.08em] uppercase text-[var(--wo-on-surface-muted)]">
                  DEMO · NH-44 · KARNAL SECTOR
                </span>
                <span className="w-2 h-2 bg-[var(--wo-accent)] inline-block" aria-hidden="true" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="font-mono text-[11px] tracking-[0.08em] uppercase text-[var(--wo-on-surface-muted)] block">
                    MIN VISIBILITY
                  </span>
                  <span className="font-headline font-bold text-[36px] leading-[42px] tracking-[-1px] text-[var(--wo-accent)] tabular-nums">
                    180 m
                  </span>
                </div>
                <div>
                  <span className="font-mono text-[11px] tracking-[0.08em] uppercase text-[var(--wo-on-surface-muted)] block">
                    HUMIDITY
                  </span>
                  <span className="font-headline font-bold text-[36px] leading-[42px] tracking-[-1px] text-[var(--wo-on-surface)] tabular-nums">
                    96%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* Bottom Technical Information Strip */}
        <div className="relative z-10 w-full bg-[var(--wo-surface)] border-t border-[var(--wo-outline)]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 grid grid-cols-12 gap-x-6">
            <div className="col-span-12 md:col-span-4 py-4 border-b md:border-b-0 md:border-r border-[var(--wo-outline)] md:pr-6 flex items-center justify-between">
              <span className="font-mono text-[12px] tracking-[0.06em] uppercase text-[var(--wo-on-surface)]">
                01 · ROAD VISIBILITY
              </span>
              <span className="w-1.5 h-1.5 bg-[var(--wo-accent)] inline-block" aria-hidden="true" />
            </div>
            <div className="col-span-12 md:col-span-4 py-4 border-b md:border-b-0 md:border-r border-[var(--wo-outline)] md:px-2 flex items-center justify-between">
              <span className="font-mono text-[12px] tracking-[0.06em] uppercase text-[var(--wo-on-surface)]">
                02 · DEPARTURE OPTIMISATION
              </span>
              <span className="font-mono text-[11px] text-[var(--wo-on-surface-muted)] tabular-nums">
                THRESH 200 M
              </span>
            </div>
            <div className="col-span-12 md:col-span-4 py-4 md:pl-2 flex items-center justify-between">
              <span className="font-mono text-[12px] tracking-[0.06em] uppercase text-[var(--wo-on-surface)]">
                03 · ATMOSPHERIC INTELLIGENCE
              </span>
              <span className="font-mono text-[11px] text-[var(--wo-on-surface-muted)] tabular-nums">
                NH-44 / DEL–IXC
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 02: EDITORIAL STORYTELLING (24,140 m vs 0 m) */}
      <section id="story" className="w-full bg-[var(--wo-surface)] py-16 lg:py-32 border-t border-[var(--wo-outline)]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 grid grid-cols-12 gap-y-12 lg:gap-x-8 items-end">
          <div className="col-span-12 lg:col-span-8 flex flex-col gap-8">
            <div className="flex flex-col">
              <p className="font-headline font-bold text-[52px] leading-[52px] sm:text-[84px] sm:leading-[82px] lg:text-[112px] lg:leading-[108px] tracking-[-4px] text-[var(--wo-on-surface)] tabular-nums">
                24,140 m
              </p>
              <p className="font-headline font-bold text-[28px] leading-[34px] lg:text-[48px] lg:leading-[54px] tracking-[-1.5px] text-[var(--wo-on-surface)]">
                predicted.
              </p>
            </div>

            <div className="flex flex-col">
              <p className="font-headline font-bold text-[52px] leading-[52px] sm:text-[84px] sm:leading-[82px] lg:text-[112px] lg:leading-[108px] tracking-[-4px] text-[var(--wo-accent)] tabular-nums">
                0 m
              </p>
              <p className="font-headline font-bold text-[28px] leading-[34px] lg:text-[48px] lg:leading-[54px] tracking-[-1.5px] text-[var(--wo-accent)]">
                observed.
              </p>
            </div>
          </div>

          <aside className="col-span-12 lg:col-span-4 border-t border-[var(--wo-outline)] pt-6 flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <p className="font-mono text-[12px] uppercase text-[var(--wo-on-surface)]">
                Palam Airport, New Delhi
              </p>
              <p className="font-mono text-[12px] text-[var(--wo-on-surface)] tabular-nums">
                04 January 2025
              </p>
              <p className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                Historical visibility comparison
              </p>
            </div>
            <p className="font-body text-[16px] leading-[24px] text-[var(--wo-on-surface-muted)] text-pretty">
              On 4 January 2025, an archived model estimated 24,140 m at the nearest grid point while Palam airport reported zero visibility.
            </p>
            <div className="pt-3 border-t border-[var(--wo-outline-subtle)] flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                METAR / RVR DELTA
              </span>
              <span className="font-mono text-[12px] text-[var(--wo-on-surface)] tabular-nums">
                −100.0%
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('research')}
              className="mt-2 self-start font-mono text-[12px] uppercase tracking-[0.06em] text-[var(--wo-on-surface)] underline underline-offset-4 decoration-[var(--wo-accent)] hover:text-[var(--wo-accent)] transition-colors duration-150"
            >
              Inspect historical validation ↗
            </button>
          </aside>
        </div>
      </section>

      {/* SECTION 03: NORTHERN INDIA MAP & DEPARTURE-TIME SIMULATION */}
      <section id="map-preview" className="w-full bg-[var(--wo-surface)] py-16 lg:py-32 border-t border-[var(--wo-outline)]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 grid grid-cols-12 gap-y-10 lg:gap-x-8">
          {/* Left Column: Corridor Specification & Live Simulation Telemetry */}
          <div className="col-span-12 lg:col-span-4 flex flex-col justify-between gap-10">
            <div className="flex flex-col gap-4">
              <span className="font-mono text-[12px] uppercase tracking-[0.06em] text-[var(--wo-on-surface-muted)]">
                02 · ILLUSTRATIVE CORRIDOR SIMULATION
              </span>
              <h2 className="font-headline font-bold text-[32px] leading-[36px] lg:text-[48px] lg:leading-[54px] tracking-[-1.5px] text-[var(--wo-on-surface)]">
                Delhi to
                <br />
                Chandigarh.
              </h2>
              <p className="font-body text-[16px] leading-[24px] text-[var(--wo-on-surface-muted)] text-pretty">
                248 km along NH-44. Scrub departure time to inspect ground-level fog dissipation across the Yamuna–Sutlej basin.
              </p>
            </div>

            <div className="border-t border-[var(--wo-outline)]" aria-live="polite">
              <div className="py-4 border-b border-[var(--wo-outline)] flex items-baseline justify-between gap-4">
                <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                  Departure
                </span>
                <span className="font-mono text-[12px] text-[var(--wo-on-surface)] tabular-nums">
                  {sim.timeStr}
                </span>
              </div>
              <div className="py-4 border-b border-[var(--wo-outline)] flex items-baseline justify-between gap-4">
                <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                  Min. corridor visibility
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-2 h-2 bg-[var(--wo-accent)] inline-block" aria-hidden="true" />
                  <span className="font-mono text-[12px] text-[var(--wo-on-surface)] tabular-nums">
                    {sim.visFormatted}
                  </span>
                </span>
              </div>
              <div className="py-4 border-b border-[var(--wo-outline)] flex items-baseline justify-between gap-4">
                <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                  Fog density
                </span>
                <span className="font-mono text-[12px] text-[var(--wo-on-surface)] uppercase">
                  {sim.density}
                </span>
              </div>
              <div className="py-4 border-b border-[var(--wo-outline)] flex items-baseline justify-between gap-4">
                <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                  Critical sector
                </span>
                <span className="font-mono text-[12px] text-[var(--wo-on-surface)] tabular-nums text-right">
                  {sim.sector}
                </span>
              </div>
              <div className="py-4 border-b border-[var(--wo-outline)] flex items-baseline justify-between gap-4">
                <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                  Recommended window
                </span>
                <span className="font-mono text-[12px] text-[var(--wo-on-surface)] tabular-nums">
                  {sim.rec}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Monochrome Cartographic Map + Continuous Timeline */}
          <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
            <div className="relative w-full border border-[var(--wo-outline)] bg-[var(--wo-surface-pure)] overflow-hidden">
              <div className="relative sm:absolute sm:top-4 sm:left-4 z-10 flex items-center gap-2 bg-[var(--wo-surface)]/95 px-2.5 py-1 border-b sm:border border-[var(--wo-outline-subtle)]">
                <span className="w-1.5 h-1.5 bg-[var(--wo-accent)] inline-block shrink-0" aria-hidden="true" />
                <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface)] tabular-nums">
                  NORTHERN INDIA · 28.5°N – 31.1°N
                </span>
              </div>

              <svg
                viewBox="0 0 880 540"
                className="w-full h-auto block select-none"
                role="img"
                aria-label="Monochromatic map of Northern India showing NH-44 route from New Delhi to Chandigarh"
              >
                <rect width="880" height="540" fill="var(--wo-surface)" />

                {/* Coordinate Graticules */}
                <g stroke="var(--wo-outline-subtle)" strokeWidth="0.6" strokeDasharray="2 4">
                  <line x1="0" y1="90" x2="880" y2="90" />
                  <line x1="0" y1="180" x2="880" y2="180" />
                  <line x1="0" y1="270" x2="880" y2="270" />
                  <line x1="0" y1="360" x2="880" y2="360" />
                  <line x1="0" y1="450" x2="880" y2="450" />
                  <line x1="146" y1="0" x2="146" y2="540" />
                  <line x1="292" y1="0" x2="292" y2="540" />
                  <line x1="438" y1="0" x2="438" y2="540" />
                  <line x1="584" y1="0" x2="584" y2="540" />
                  <line x1="730" y1="0" x2="730" y2="540" />
                </g>

                <g fontFamily="Spline Sans Mono, monospace" fontSize="8.5" fill="var(--wo-on-surface-muted)">
                  <text x="10" y="86">31°N</text>
                  <text x="10" y="266">30°N</text>
                  <text x="10" y="446">29°N</text>
                  <text x="296" y="530">76°E</text>
                  <text x="588" y="530">77°E</text>
                </g>

                {/* Shivalik Foothill Topographic Contours */}
                <g fill="none" stroke="var(--wo-map-contour)" strokeWidth="0.9">
                  <path d="M 430 0 C 468 24, 512 48, 558 68 C 618 94, 672 118, 725 148 C 782 180, 832 204, 880 228" />
                  <path d="M 465 0 C 504 22, 546 42, 594 64 C 650 90, 706 112, 760 140 C 808 164, 848 184, 880 202" />
                  <path d="M 505 0 C 542 18, 584 36, 632 58 C 686 82, 742 104, 795 128 C 832 145, 858 160, 880 172" />
                  <path d="M 548 0 C 588 18, 632 34, 676 52 C 728 74, 782 94, 834 116 C 854 124, 868 132, 880 140" />
                </g>

                {/* River Systems */}
                <g fill="none" stroke="var(--wo-map-river)" strokeWidth="1.35">
                  <path d="M 382 14 C 365 36, 338 56, 304 68 C 268 80, 236 86, 196 92 C 154 98, 108 112, 56 128 L 0 144" />
                  <path d="M 468 92 C 446 118, 426 142, 404 166 C 378 194, 344 218, 306 238 C 264 260, 218 282, 168 302 C 118 322, 64 338, 0 356" />
                  <path d="M 612 64 C 588 102, 570 138, 558 176 C 548 210, 542 244, 536 278 C 532 308, 536 338, 540 368 C 544 398, 546 426, 552 454 C 558 482, 574 510, 594 540" />
                </g>

                {/* Dynamic Fog Band Overlay */}
                <g>
                  <ellipse
                    cx="468"
                    cy="272"
                    rx="115"
                    ry="64"
                    fill="var(--wo-map-fog-1)"
                    fillOpacity={sim.fogOpacity.toFixed(2)}
                  />
                  <ellipse
                    cx="508"
                    cy="346"
                    rx="95"
                    ry="52"
                    fill="var(--wo-map-fog-2)"
                    fillOpacity={Math.max(0, sim.fogOpacity - 0.08).toFixed(2)}
                  />
                </g>

                {/* Secondary Highways */}
                <g fill="none" stroke="var(--wo-map-road)" strokeWidth="1.2">
                  <path d="M 518 392 C 484 402, 466 426, 470 456 C 474 484, 502 504, 540 506 C 578 508, 606 482, 602 444 C 598 414, 574 396, 518 392 Z" />
                  <path d="M 538 450 L 478 432 L 418 416 L 336 394 L 254 374 L 146 352" />
                  <path d="M 538 450 L 496 476 L 456 502 L 404 540" />
                  <path d="M 412 178 L 382 224 L 356 286 L 348 348 L 356 418 L 366 486" />
                  <path d="M 412 178 L 362 152 L 304 126 L 240 100 L 166 72 L 96 44" />
                  <path d="M 432 104 L 392 128 L 348 164 L 288 202 L 222 238" />
                  <path d="M 432 104 L 464 98 L 502 82 L 548 58 L 598 32" />
                  <path d="M 412 178 L 486 176 L 558 176 L 626 168 L 692 154" />
                  <path d="M 538 450 L 584 412 L 626 376 L 642 324 L 652 262 L 664 198" />
                </g>

                {/* Primary NH-44 Route */}
                <path
                  d="M 538 450 L 526 414 L 516 378 L 502 332 L 486 298 L 476 266 L 452 224 L 412 178 L 424 142 L 432 104"
                  fill="none"
                  stroke="var(--wo-accent)"
                  strokeWidth="3.25"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                />

                {/* Active Simulated Vehicle Position Marker */}
                <g transform={`translate(${sim.markerPos[0]}, ${sim.markerPos[1]})`}>
                  <rect x="-5" y="-5" width="10" height="10" fill="var(--wo-accent)" />
                  <rect x="-10" y="-10" width="20" height="20" fill="none" stroke="var(--wo-on-surface)" strokeWidth="1" />
                  <line x1="-15" y1="0" x2="-10" y2="0" stroke="var(--wo-on-surface)" strokeWidth="1" />
                  <line x1="10" y1="0" x2="15" y2="0" stroke="var(--wo-on-surface)" strokeWidth="1" />
                </g>

                {/* Primary Corridor Nodes */}
                <rect x="533" y="445" width="10" height="10" fill="var(--wo-on-surface)" />
                <text x="550" y="454" fontFamily="Spline Sans Mono, monospace" fontSize="11.5" fontWeight="500" fill="var(--wo-on-surface)">
                  NEW DELHI
                </text>
                <text x="550" y="467" fontFamily="Spline Sans Mono, monospace" fontSize="9" fill="var(--wo-on-surface-muted)">
                  KM 000 · DEL
                </text>

                <circle cx="516" cy="378" r="2.75" fill="var(--wo-on-surface)" />
                <text x="528" y="381" fontFamily="Spline Sans Mono, monospace" fontSize="9.5" fill="var(--wo-on-surface)">
                  SONIPAT
                </text>

                <circle cx="502" cy="332" r="3" fill="var(--wo-on-surface)" />
                <text x="514" y="335" fontFamily="Spline Sans Mono, monospace" fontSize="9.5" fill="var(--wo-on-surface)">
                  PANIPAT · 88
                </text>

                <circle cx="476" cy="266" r="3" fill="var(--wo-on-surface)" />
                <text x="488" y="269" fontFamily="Spline Sans Mono, monospace" fontSize="9.5" fill="var(--wo-on-surface)">
                  KARNAL · 125
                </text>

                <circle cx="452" cy="224" r="2.5" fill="var(--wo-on-surface)" />
                <text x="464" y="227" fontFamily="Spline Sans Mono, monospace" fontSize="9" fill="var(--wo-on-surface-muted)">
                  KURUKSHETRA
                </text>

                <circle cx="412" cy="178" r="3.25" fill="var(--wo-on-surface)" />
                <text x="336" y="182" fontFamily="Spline Sans Mono, monospace" fontSize="9.5" fill="var(--wo-on-surface)">
                  AMBALA · 202
                </text>

                <rect x="427" y="99" width="10" height="10" fill="var(--wo-on-surface)" />
                <text x="444" y="106" fontFamily="Spline Sans Mono, monospace" fontSize="11.5" fontWeight="500" fill="var(--wo-on-surface)">
                  CHANDIGARH
                </text>
                <text x="444" y="119" fontFamily="Spline Sans Mono, monospace" fontSize="9" fill="var(--wo-on-surface-muted)">
                  KM 248 · IXC
                </text>

                {/* Cartographic Scale */}
                <g transform="translate(720, 492)">
                  <line x1="0" y1="0" x2="112" y2="0" stroke="var(--wo-on-surface)" strokeWidth="1.5" />
                  <line x1="0" y1="-4" x2="0" y2="4" stroke="var(--wo-on-surface)" strokeWidth="1.5" />
                  <line x1="56" y1="-3" x2="56" y2="3" stroke="var(--wo-on-surface)" strokeWidth="1" />
                  <line x1="112" y1="-4" x2="112" y2="4" stroke="var(--wo-on-surface)" strokeWidth="1.5" />
                  <text x="0" y="-9" fontFamily="Spline Sans Mono, monospace" fontSize="9.5" fill="var(--wo-on-surface)">0</text>
                  <text x="48" y="-9" fontFamily="Spline Sans Mono, monospace" fontSize="9.5" fill="var(--wo-on-surface-muted)">25</text>
                  <text x="84" y="-9" fontFamily="Spline Sans Mono, monospace" fontSize="9.5" fill="var(--wo-on-surface)">50 KM</text>
                </g>
              </svg>
            </div>

            {/* Continuous Interactive Departure Simulation Timeline */}
            <div className="flex flex-col gap-4 border border-[var(--wo-outline)] bg-[var(--wo-surface-pure)] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-[var(--wo-accent)] inline-block" aria-hidden="true" />
                  <label
                    htmlFor="landing-departure-scrubber"
                    className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--wo-on-surface)]"
                  >
                    Continuous departure simulation (04:00 – 11:00 IST)
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                    Selected
                  </span>
                  <span className="font-mono text-[12px] font-medium text-[var(--wo-on-surface)] bg-[var(--wo-surface-container)] border border-[var(--wo-outline)] px-2.5 py-1 tabular-nums">
                    {sim.timeStr}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <input
                  id="landing-departure-scrubber"
                  type="range"
                  min={0}
                  max={28}
                  step={1}
                  value={simStep}
                  onChange={(e) => setSimStep(Number(e.target.value))}
                  aria-label="Simulate departure time between 04:00 and 11:00 IST"
                  className="whiteout-scrubber"
                />

                <div className="grid grid-cols-4 sm:grid-cols-8 border-t border-[var(--wo-outline-subtle)] pt-2">
                  {hourTicks.map((tick, idx) => {
                    const isActive = Math.abs(tick.step - simStep) <= 1;
                    const hideOnMobile = idx === 1 || idx === 3 || idx === 5 || idx === 6;
                    return (
                      <button
                        key={tick.step}
                        type="button"
                        onClick={() => setSimStep(tick.step)}
                        className={`${hideOnMobile ? 'hidden sm:block' : ''} font-mono text-[11px] tabular-nums min-h-[32px] transition-colors duration-150 ${
                          idx === 0
                            ? 'text-left'
                            : idx === hourTicks.length - 1
                              ? 'text-right'
                              : 'text-center'
                        } ${
                          isActive
                            ? 'text-[var(--wo-on-surface)] font-semibold'
                            : 'text-[var(--wo-on-surface-muted)] hover:text-[var(--wo-on-surface)]'
                        }`}
                      >
                        {tick.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 04: MINIMAL JOURNEY PLANNER */}
      <section id="journey-form" className="w-full bg-[var(--wo-surface)] py-16 lg:py-32 border-t border-[var(--wo-outline)]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 grid grid-cols-12 gap-y-10 lg:gap-x-8 items-start">
          <div className="col-span-12 lg:col-span-5 flex flex-col gap-4">
            <span className="font-mono text-[12px] uppercase tracking-[0.06em] text-[var(--wo-on-surface-muted)]">
              03 · JOURNEY PLANNER
            </span>
            <h2 className="font-headline font-bold text-[32px] leading-[36px] lg:text-[48px] lg:leading-[54px] tracking-[-1.5px] text-[var(--wo-on-surface)] text-balance">
              Choose when to leave.
            </h2>
            <p className="font-body text-[16px] leading-[24px] text-[var(--wo-on-surface-muted)] max-w-sm text-pretty">
              Compare your planned departure against real-time fog dissipation along the corridor.
            </p>
          </div>

          <div className="col-span-12 lg:col-span-7 flex flex-col gap-8">
            <form onSubmit={handleFormSubmit} className="grid grid-cols-12 gap-5 items-end">
              <div className="col-span-12 sm:col-span-4">
                <label className="flex flex-col gap-2 w-full">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--wo-on-surface)]">
                    Origin
                  </span>
                  <input
                    type="text"
                    list="wo-corridor-cities"
                    value={formOrigin}
                    onChange={(e) => setFormOrigin(e.target.value)}
                    required pattern=".*\S.*" placeholder="City or coordinates"
                    className="w-full bg-[var(--wo-surface-pure)] border border-[var(--wo-on-surface)] px-4 py-4 font-body text-[17px] text-[var(--wo-on-surface)] placeholder:text-[var(--wo-on-surface-muted)] focus:border-[var(--wo-accent)] focus:outline-none"
                  />
                </label>
              </div>

              <div className="col-span-12 sm:col-span-4">
                <label className="flex flex-col gap-2 w-full">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--wo-on-surface)]">
                    Destination
                  </span>
                  <input
                    type="text"
                    list="wo-corridor-cities"
                    value={formDestination}
                    onChange={(e) => setFormDestination(e.target.value)}
                    required pattern=".*\S.*" placeholder="City or coordinates"
                    className="w-full bg-[var(--wo-surface-pure)] border border-[var(--wo-on-surface)] px-4 py-4 font-body text-[17px] text-[var(--wo-on-surface)] placeholder:text-[var(--wo-on-surface-muted)] focus:border-[var(--wo-accent)] focus:outline-none"
                  />
                </label>
              </div>

              <div className="col-span-12 sm:col-span-4">
                <label className="flex flex-col gap-2 w-full">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--wo-on-surface)]">
                    Departure time
                  </span>
                  <input
                    type="time"
                    value={formTime}
                    onChange={(e) => setFormTime(e.target.value)}
                    className="w-full bg-[var(--wo-surface-pure)] border border-[var(--wo-on-surface)] px-4 py-4 font-mono text-[17px] text-[var(--wo-on-surface)] tabular-nums focus:border-[var(--wo-accent)] focus:outline-none"
                  />
                </label>
              </div>

              <datalist id="wo-corridor-cities">
                {NORTHERN_CORRIDOR_CITIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>

              <div className="col-span-12 flex flex-col sm:flex-row sm:items-center justify-between gap-5 pt-4 border-t border-[var(--wo-outline)]">
                <div className="flex items-center gap-2.5" aria-live="polite">
                  <span className="w-2.5 h-2.5 bg-[var(--wo-accent)] inline-block shrink-0" aria-hidden="true" />
                  <span className="font-mono text-[12px] text-[var(--wo-on-surface)] tabular-nums">
                    Next occurrence in IST · Forecasts may miss local fog.
                  </span>
                </div>

                <button
                  type="submit"
                  className="shrink-0 inline-flex items-center justify-center gap-2 bg-[var(--wo-primary)] text-[var(--wo-on-primary)] px-8 py-4 font-label text-[15px] font-medium transition-colors duration-150 hover:bg-[var(--wo-accent)] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--wo-on-surface)]"
                >
                  <span>Plan visibility window ↗</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* MINIMAL SWISS FOOTER */}
      <footer className="w-full bg-[var(--wo-surface)] border-t border-[var(--wo-outline)] py-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 bg-[var(--wo-accent)] inline-block" aria-hidden="true" />
            <span className="font-mono text-[12px] uppercase tracking-[0.08em] text-[var(--wo-on-surface)]">
              WHITEOUT
            </span>
            <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
              · Winter Road Visibility Intelligence
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-3">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--wo-on-surface-muted)]">
                Appearance
              </span>
              <ThemeSwitcher theme={theme} onChange={onThemeChange} compact />
            </div>
            <span className="font-mono text-[11px] text-[var(--wo-on-surface-muted)] tabular-nums">
              28.6139° N, 77.2090° E · © 2026
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};
