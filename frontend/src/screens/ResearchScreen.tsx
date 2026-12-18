import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Pause, Play } from 'lucide-react';
import {
  AppPage,
  DATA_SOURCES,
  HERO_IMAGES,
  MODEL_LIMITATIONS,
  PALAM_REPLAY_DATA,
  ThemePreference,
} from '../data/whiteoutData';
import { TopNav } from '../components/TopNav';
import { ThemeSwitcher } from '../components/ThemeSwitcher';

interface ResearchScreenProps {
  onNavigate: (page: AppPage) => void;
  theme: ThemePreference;
  isDark: boolean;
  onThemeChange: (next: ThemePreference) => void;
}

export const ResearchScreen: React.FC<ResearchScreenProps> = ({
  onNavigate,
  theme,
  isDark,
  onThemeChange,
}) => {
  const [replayIdx, setReplayIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [limitationsOpen, setLimitationsOpen] = useState<boolean>(true);
  const [imgFailed, setImgFailed] = useState<boolean>(false);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setReplayIdx((prev) => (prev + 1) % PALAM_REPLAY_DATA.length);
    }, 900);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const currentReplay = PALAM_REPLAY_DATA[replayIdx] ?? PALAM_REPLAY_DATA[0];
  const docImgSrc = isDark ? HERO_IMAGES.nightLandscape : HERO_IMAGES.dayLandscape;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--wo-surface)] text-[var(--wo-on-surface)]">
      <TopNav
        currentPage="research"
        onNavigate={onNavigate}
        theme={theme}
        onThemeChange={onThemeChange}
      />

      <main className="flex-1">
        {/* SECTION 01 — THE PROBLEM */}
        <section className="w-full bg-[var(--wo-surface)] py-16 lg:py-28 border-b border-[var(--wo-outline)]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 flex flex-col gap-12 lg:gap-16">
            <div className="grid grid-cols-12 gap-x-6 gap-y-6 items-end">
              <div className="col-span-12 lg:col-span-8 flex flex-col gap-3">
                <span className="font-mono text-[12px] uppercase text-[var(--wo-on-surface-muted)]">
                  SECTION 01 · THE PROBLEM · TECHNICAL MONOGRAPH
                </span>
                <h1 className="font-headline font-bold text-[32px] leading-[36px] lg:text-[48px] lg:leading-[54px] tracking-[-1.5px] text-[var(--wo-on-surface)] text-balance">
                  When the forecast says clear, but the road disappears.
                </h1>
              </div>
              <div className="col-span-12 lg:col-span-4 lg:text-right flex flex-col gap-1">
                <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface)]">
                  Palam Airport, New Delhi
                </span>
                <span className="font-mono text-[11px] text-[var(--wo-on-surface-muted)] tabular-nums">
                  04 January 2025
                </span>
                <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                  Historical model comparison
                </span>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-x-6 gap-y-10 items-stretch">
              <div className="col-span-12 lg:col-span-6 flex flex-col justify-between gap-10 border-t border-[var(--wo-outline)] pt-8">
                <div className="flex flex-col gap-1">
                  <p className="font-headline font-bold text-[52px] leading-[52px] sm:text-[84px] sm:leading-[84px] lg:text-[108px] lg:leading-[104px] tracking-[-4px] text-[var(--wo-on-surface)] tabular-nums">
                    24,140 m
                  </p>
                  <p className="font-body text-[24px] leading-[32px] font-medium text-[var(--wo-on-surface)]">
                    Predicted visibility
                  </p>
                </div>

                <div className="border-t border-[var(--wo-outline-subtle)] pt-8 flex flex-col gap-1">
                  <p className="font-headline font-bold text-[52px] leading-[52px] sm:text-[84px] sm:leading-[84px] lg:text-[108px] lg:leading-[104px] tracking-[-4px] text-[var(--wo-accent)] tabular-nums">
                    0 m
                  </p>
                  <p className="font-body text-[24px] leading-[32px] font-medium text-[var(--wo-accent)]">
                    Observed visibility
                  </p>
                </div>
              </div>

              <div className="col-span-12 lg:col-span-6 border border-[var(--wo-outline)] bg-[var(--wo-surface-pure)] overflow-hidden flex flex-col">
                {!imgFailed ? (
                  <img
                    src={docImgSrc}
                    alt="Monochromatic documentary photograph of a Northern Indian expressway disappearing into dense winter fog"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-72 lg:h-full object-cover grayscale"
                  />
                ) : (
                  <div
                    className="w-full h-72 lg:h-full"
                    style={{
                      background:
                        'linear-gradient(135deg, var(--wo-surface-container) 0%, var(--wo-surface) 100%)',
                    }}
                  />
                )}
                <div className="px-4 py-2.5 border-t border-[var(--wo-outline)] bg-[var(--wo-surface)] flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                    FIG 1.1 · RADIATION FOG ONSET
                  </span>
                  <span className="font-mono text-[11px] text-[var(--wo-on-surface)] tabular-nums">
                    28.5562° N, 77.1000° E
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 02 — HISTORICAL EVIDENCE */}
        <section className="w-full bg-[var(--wo-surface)] py-16 lg:py-28 border-b border-[var(--wo-outline)]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 grid grid-cols-12 gap-x-6 gap-y-10">
            <div className="col-span-12 lg:col-span-4 flex flex-col gap-4">
              <span className="font-mono text-[12px] uppercase text-[var(--wo-on-surface-muted)]">
                SECTION 02 · HISTORICAL EVIDENCE
              </span>
              <h2 className="font-headline font-bold text-[32px] leading-[36px] lg:text-[48px] lg:leading-[54px] tracking-[-1.5px] text-[var(--wo-on-surface)] text-balance">
                Verified benchmark.
              </h2>
              <div className="border-t border-[var(--wo-outline)] pt-4 flex flex-col gap-1 font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                <span>Location: Delhi Airport</span>
                <span>Period: January 2025</span>
                <span>Observation window: 04:30–09:30 IST</span>
              </div>
              <p className="font-body text-[14px] leading-[20px] text-[var(--wo-on-surface-muted)] pt-1 text-pretty">
                These benchmark results apply specifically to Delhi Airport during the January 2025 morning evaluation period and do not represent year-round or nationwide performance.
              </p>
            </div>

            <div className="col-span-12 lg:col-span-8 flex flex-col gap-8">
              <div className="border-t border-[var(--wo-outline)] pt-5 flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                  Matched hourly observations
                </span>
                <span className="font-headline font-bold text-[36px] lg:text-[48px] text-[var(--wo-on-surface)] tabular-nums">
                  185
                </span>
              </div>

              <div className="border-t border-[var(--wo-outline)] pt-5 flex flex-col gap-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-body text-[16px] text-[var(--wo-on-surface)]">
                    Observations below 200 metres
                  </span>
                  <span className="font-mono text-[12px] text-[var(--wo-on-surface)] tabular-nums">
                    51 / 51 missed by archived weather model
                  </span>
                </div>
                <div className="w-full h-8 bg-[var(--wo-surface-container)] border border-[var(--wo-outline)] flex">
                  <div className="h-full bg-[var(--wo-accent)] w-full" />
                </div>
                <div className="flex items-center justify-between font-mono text-[11px] text-[var(--wo-on-surface-muted)] tabular-nums">
                  <span>51 OBSERVED EVENTS</span>
                  <span>51 MISSED (100.0%)</span>
                </div>
              </div>

              <div className="border-t border-[var(--wo-outline)] pt-5 flex flex-col gap-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-body text-[16px] text-[var(--wo-on-surface)]">
                    Observations below 1,000 metres
                  </span>
                  <span className="font-mono text-[12px] text-[var(--wo-on-surface)] tabular-nums">
                    118 / 119 missed by archived weather model
                  </span>
                </div>
                <div className="w-full h-8 bg-[var(--wo-surface-container)] border border-[var(--wo-outline)] flex">
                  <div className="h-full bg-[var(--wo-accent)]" style={{ width: '99.16%' }} />
                  <div className="h-full bg-[var(--wo-on-surface)]" style={{ width: '0.84%' }} />
                </div>
                <div className="flex items-center justify-between font-mono text-[11px] text-[var(--wo-on-surface-muted)] tabular-nums">
                  <span>119 OBSERVED EVENTS</span>
                  <span>118 MISSED (99.2%)</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="max-w-[1440px] mx-auto px-5 lg:px-12 py-16 grid gap-10 lg:grid-cols-2">
          <div className="space-y-5">
            <small className="font-mono">03 / WINTER ENDING FEBRUARY 2026</small>
            <h2 className="text-4xl font-semibold">How often did we catch low visibility?</h2>
            <p>2,125 morning reports from Delhi, Amritsar, Jaipur and Lucknow airports. December–February, 04:00–09:59 IST. Stitched forecasts have varying lead times.</p>
            <table className="w-full text-left text-sm">
              <thead><tr><th>Threshold</th><th>Recall</th><th>Precision</th><th>Misses</th></tr></thead>
              <tbody>{[['Raw <1 km','49.8%','89.5%',471],['Ranked <1 km','90.8%','72.5%',86],['Raw <200 m','58.9%','55.6%',150],['Ranked <200 m','81.1%','50.2%',69]].map(row=><tr className="border-b" key={row[0]}>{row.map((v,i)=><td className="py-3" key={i}>{v}</td>)}</tr>)}</tbody>
            </table>
            <p>The ranking uses the lower of forecast and model median. At 200 m it caught 296 events with 294 false alarms. Mean absolute error was 561 m. The 90% range, calibrated per visibility band, covered 89.7% of held-out hours.</p>
          </div>
          <div className="space-y-5">
            <small className="font-mono">04 / PRIOR-DAY EXPERIMENT</small>
            <h2 className="text-4xl font-semibold">What changes overnight?</h2>
            <p>Across 8,603 airport hours, adding three- and six-hour changes in temperature, humidity and wind cut mean absolute error from 754 to 720 m. The model uses previous-day weather without archived visibility.</p>
            <p>Split conformal calibration widened the range. Coverage rose from 87.4% to 95.8%, with an average width of 3.49 km. The median caught just 98 of 644 hours below 200 m. This experiment does not select departures.</p>
            <p>Only 75 November reports were available. Neither test measures highway accuracy. Both reserve dates from winter 2025 for calibration and evaluate on winter 2026.</p>
          </div>
        </section>
        {/* SECTION 05 — INTERACTIVE HISTORICAL REPLAY */}
        <section className="w-full bg-[var(--wo-surface)] py-16 lg:py-28 border-b border-[var(--wo-outline)]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 flex flex-col gap-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-col gap-2">
                <span className="font-mono text-[12px] uppercase text-[var(--wo-on-surface-muted)]">
                  SECTION 05 · INTERACTIVE HISTORICAL REPLAY
                </span>
                <h2 className="font-headline font-bold text-[28px] leading-[34px] lg:text-[42px] lg:leading-[48px] tracking-[-1px] text-[var(--wo-on-surface)]">
                  Delhi Palam Airport · 04 January 2025
                </h2>
              </div>
              <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                Archived model vs. observed METAR
              </span>
            </div>

            <div className="border border-[var(--wo-outline)] bg-[var(--wo-surface-pure)] grid grid-cols-12">
              {/* Left Telemetry Readout */}
              <div className="col-span-12 lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-8 border-b lg:border-b-0 lg:border-r border-[var(--wo-outline)]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="flex flex-col gap-1">
                    <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                      Archived model visibility
                    </span>
                    <span className="font-headline font-bold text-[36px] lg:text-[44px] text-[var(--wo-on-surface)] tabular-nums">
                      {currentReplay.pred}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-mono text-[11px] uppercase text-[var(--wo-on-surface-muted)]">
                      Observed airport visibility
                    </span>
                    <span className="font-headline font-bold text-[36px] lg:text-[44px] text-[var(--wo-accent)] tabular-nums">
                      {currentReplay.obs}
                    </span>
                  </div>
                </div>

                <div className="border-t border-[var(--wo-outline-subtle)] pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono text-[12px] tabular-nums">
                  <div className="flex flex-col gap-1">
                    <span className="text-[var(--wo-on-surface-muted)] uppercase">
                      Forecast discrepancy
                    </span>
                    <span className="text-[var(--wo-on-surface)]">{currentReplay.diff}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[var(--wo-on-surface-muted)] uppercase">
                      Historical atmospheric conditions
                    </span>
                    <span className="text-[var(--wo-on-surface)]">{currentReplay.cond}</span>
                  </div>
                </div>
              </div>

              {/* Right Location Map + Time Series */}
              <div className="col-span-12 lg:col-span-5 bg-[var(--wo-surface)] flex flex-col justify-between">
                <svg
                  viewBox="0 0 420 220"
                  className="w-full h-auto block select-none"
                  role="img"
                  aria-label="Location map and time-series trace for Delhi Palam Airport"
                >
                  <rect width="420" height="220" fill="var(--wo-surface)" />
                  <path d="M 40 160 L 180 120 L 360 90" fill="none" stroke="var(--wo-outline)" strokeWidth="1.2" />
                  <path d="M 210 20 L 240 200" fill="none" stroke="var(--wo-outline-subtle)" strokeWidth="1.2" />
                  {/* Predicted vs Observed line trace at bottom */}
                  <line x1="30" y1="185" x2="390" y2="185" stroke="var(--wo-outline)" strokeWidth="1" />
                  <polyline
                    fill="none"
                    stroke="var(--wo-on-surface)"
                    strokeWidth="1.5"
                    strokeDasharray="5 4"
                    points="30,145 102,145 174,145 246,145 318,145 390,145"
                  />
                  <polyline
                    fill="none"
                    stroke="var(--wo-accent)"
                    strokeWidth="2.5"
                    points="30,184 102,184 174,184 246,184 318,184 390,180"
                  />
                  <circle
                    cx={30 + replayIdx * 72}
                    cy={replayIdx === 5 ? 180 : 184}
                    r="4.5"
                    fill="var(--wo-accent)"
                    stroke="var(--wo-on-surface)"
                    strokeWidth="1.5"
                  />

                  <rect
                    x="198"
                    y="88"
                    width="12"
                    height="12"
                    fill="var(--wo-accent)"
                    stroke="var(--wo-on-surface)"
                    strokeWidth="1.5"
                  />
                  <text
                    x="218"
                    y="98"
                    fontFamily="Spline Sans Mono, monospace"
                    fontSize="10"
                    fill="var(--wo-on-surface)"
                  >
                    PALAM AIRPORT (VIDP)
                  </text>
                </svg>
                <div className="px-4 py-2 border-t border-[var(--wo-outline)] bg-[var(--wo-surface-pure)] flex justify-between font-mono text-[11px] text-[var(--wo-on-surface-muted)] tabular-nums">
                  <span>28.5562° N, 77.1000° E</span>
                  <span className="text-[var(--wo-on-surface)] font-medium">{currentReplay.time}</span>
                </div>
              </div>

              {/* Bottom Replay Controls */}
              <div className="col-span-12 border-t border-[var(--wo-outline)] px-6 py-4 bg-[var(--wo-surface)] flex flex-col gap-3">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    aria-label={isPlaying ? 'Pause historical replay' : 'Play historical replay'}
                    onClick={() => setIsPlaying((p) => !p)}
                    className="w-10 h-10 border border-[var(--wo-outline)] bg-[var(--wo-surface-pure)] inline-flex items-center justify-center text-[var(--wo-on-surface)] hover:border-[var(--wo-on-surface)] transition-colors duration-150"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={5}
                    step={1}
                    value={replayIdx}
                    onChange={(e) => {
                      setIsPlaying(false);
                      setReplayIdx(Number(e.target.value));
                    }}
                    aria-label="Select hour from 04:00 to 09:00 IST"
                    className="whiteout-scrubber flex-1"
                  />
                </div>
                <div className="grid grid-cols-6 font-mono text-[11px] text-[var(--wo-on-surface-muted)] tabular-nums">
                  {PALAM_REPLAY_DATA.map((pt, idx) => (
                    <button
                      key={pt.time}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setReplayIdx(idx);
                      }}
                      className={`${
                        idx === 0 ? 'text-left' : idx === 5 ? 'text-right' : 'text-center'
                      } ${
                        replayIdx === idx
                          ? 'text-[var(--wo-on-surface)] font-semibold'
                          : 'hover:text-[var(--wo-on-surface)]'
                      }`}
                    >
                      {pt.time}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 06 — METHODOLOGY, LIMITATIONS & DATA SOURCES */}
        <section id="methodology" className="w-full bg-[var(--wo-surface)] py-16 lg:py-28">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 grid grid-cols-12 gap-x-6 gap-y-10">
            <div className="col-span-12 lg:col-span-7 flex flex-col gap-6">
              <span className="font-mono text-[12px] uppercase text-[var(--wo-on-surface-muted)]">
                SECTION 06 · METHODOLOGY & LIMITATIONS
              </span>

              <div className="border-y border-[var(--wo-outline)] bg-[var(--wo-surface-pure)]">
                <button
                  type="button"
                  aria-expanded={limitationsOpen}
                  onClick={() => setLimitationsOpen((o) => !o)}
                  className="w-full px-6 py-4 font-headline font-semibold text-[20px] sm:text-[24px] text-[var(--wo-on-surface)] flex items-center justify-between text-left"
                >
                  <span>Scope, assumptions, and limitations</span>
                  <span className="inline-flex items-center gap-2 font-mono text-[11px] text-[var(--wo-on-surface-muted)] uppercase">
                    <span>{limitationsOpen ? 'Collapse' : 'Expand'}</span>
                    {limitationsOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </span>
                </button>
                {limitationsOpen && (
                  <ul className="px-6 pb-6 pt-3 border-t border-[var(--wo-outline-subtle)] flex flex-col gap-2.5 font-body text-[15px] text-[var(--wo-on-surface-muted)] list-disc pl-10">
                    {MODEL_LIMITATIONS.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="col-span-12 lg:col-span-5 flex flex-col justify-between gap-10">
              <div className="flex flex-col gap-4">
                <span className="font-mono text-[12px] uppercase text-[var(--wo-on-surface-muted)]">
                  DATA SOURCES
                </span>
                <ul className="border-t border-[var(--wo-outline)] divide-y divide-[var(--wo-outline-subtle)] font-mono text-[13px] text-[var(--wo-on-surface)]">
                  {DATA_SOURCES.map((src) => (
                    <li key={src} className="py-3">
                      {src}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-[var(--wo-outline)] pt-6 flex flex-col items-start gap-4">
                <h2 className="font-headline font-bold text-[32px] leading-[36px] tracking-[-1px] text-[var(--wo-on-surface)]">
                  Explore your journey.
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('planner')}
                  className="inline-flex items-center justify-center gap-2 bg-[var(--wo-primary)] text-[var(--wo-on-primary)] px-8 py-3.5 font-label text-[14px] font-medium transition-colors duration-150 hover:bg-[var(--wo-accent)] hover:text-white"
                >
                  <span>Open route planner ↗</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="w-full bg-[var(--wo-surface)] border-t border-[var(--wo-outline)] py-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <span className="font-mono text-[12px] uppercase text-[var(--wo-on-surface-muted)]">
            WHITEOUT RESEARCH / WINTER 2026
          </span>
          <div className="flex items-center gap-5">
            <ThemeSwitcher theme={theme} onChange={onThemeChange} compact />
            <span className="font-mono text-[11px] text-[var(--wo-on-surface-muted)]">© 2026</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
