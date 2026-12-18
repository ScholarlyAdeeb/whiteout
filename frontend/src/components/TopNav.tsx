import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AppPage, ThemePreference } from '../data/whiteoutData';
import { ThemeSwitcher } from './ThemeSwitcher';

interface TopNavProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  theme: ThemePreference;
  onThemeChange: (next: ThemePreference) => void;
  transparentOverHero?: boolean;
}

export const TopNav: React.FC<TopNavProps> = ({
  currentPage,
  onNavigate,
  theme,
  onThemeChange,
  transparentOverHero = false,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems: { id: AppPage; label: string; code: string }[] = [
    { id: 'landing', label: 'Overview', code: '01' },
    { id: 'planner', label: 'Route planner', code: '02' },
    { id: 'comparison', label: 'Comparison', code: '03' },
    { id: 'research', label: 'Research', code: '04' },
  ];

  const handleNav = (page: AppPage) => {
    setDrawerOpen(false);
    onNavigate(page);
  };

  return (
    <header
      className={`relative z-30 w-full transition-colors duration-200 ${
        transparentOverHero
          ? 'bg-transparent border-b border-[var(--wo-outline-subtle)]/70'
          : 'bg-[var(--wo-surface-pure)] border-b border-[var(--wo-outline)]'
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--wo-on-surface)]"
        >
          <span
            className="w-2.5 h-2.5 bg-[var(--wo-accent)] inline-block shrink-0"
            aria-hidden="true"
          />
          <span className="font-headline font-extrabold text-[17px] wordmark-wide text-[var(--wo-on-surface)] uppercase">
            WHITEOUT
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8"
        >
          {navItems.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`font-body text-[15px] whitespace-nowrap shrink-0 py-1 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--wo-on-surface)] ${
                  isActive
                    ? 'text-[var(--wo-on-surface)] font-semibold border-b-2 border-[var(--wo-accent)]'
                    : 'text-[var(--wo-on-surface-muted)] hover:text-[var(--wo-on-surface)] font-medium'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Menu Button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav(currentPage === 'planner' ? 'comparison' : 'planner')}
            className="hidden sm:inline-flex items-center gap-1.5 bg-[var(--wo-primary)] text-[var(--wo-on-primary)] px-4 py-2 font-label text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--wo-accent)] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--wo-on-surface)]"
          >
            <span>{currentPage === 'planner' ? 'Compare routes ↗' : 'Open planner ↗'}</span>
          </button>

          <button
            type="button"
            aria-expanded={drawerOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setDrawerOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[var(--wo-on-surface)] border border-[var(--wo-outline)] bg-[var(--wo-surface-pure)]"
          >
            {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Collapsible Mobile Swiss Navigation Drawer */}
      {drawerOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="md:hidden bg-[var(--wo-surface)] border-t border-b border-[var(--wo-outline)] px-4 py-3 flex flex-col"
        >
          {navItems.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className="min-h-[48px] flex items-center justify-between border-b border-[var(--wo-outline-subtle)] font-body text-[16px] text-left text-[var(--wo-on-surface)]"
              >
                <span className="inline-flex items-center gap-2.5">
                  {isActive && (
                    <span
                      className="w-2 h-2 bg-[var(--wo-accent)] inline-block"
                      aria-hidden="true"
                    />
                  )}
                  <span className={isActive ? 'font-semibold' : ''}>{item.label}</span>
                </span>
                <span className="font-mono text-[12px] text-[var(--wo-on-surface-muted)]">
                  {item.code}
                </span>
              </button>
            );
          })}
          <div className="pt-4 pb-2 flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--wo-on-surface-muted)]">
              Appearance
            </span>
            <ThemeSwitcher theme={theme} onChange={onThemeChange} compact />
          </div>
        </nav>
      )}
    </header>
  );
};
